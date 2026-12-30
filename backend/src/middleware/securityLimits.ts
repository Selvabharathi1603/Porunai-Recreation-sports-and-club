import crypto from "node:crypto";
import { RequestHandler } from "express";
import { query } from "../db";

// Fixed windows are stored in PostgreSQL so limits are shared across instances.
export const securityLimits: RequestHandler = async (req, res, next) => {
  if (req.method !== "POST") return next();
  const path = req.path.toLowerCase().replace(/\/+$/, "");
  const login = path === "/staff/login";
  const send = ["/auth/send-otp", "/auth/whatsapp/send-otp"].includes(path);
  const verify = ["/auth/verify-otp", "/auth/whatsapp/verify-otp"].includes(path);
  const booking = ["/book-now/hold", "/bookings/initiate", "/book-now/checkout/order"].includes(path);
  if (!login && !send && !verify && !booking) return next();
  const windowSeconds = 15 * 60;
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const action = login ? "login" : send ? "otp-send" : verify ? "otp-verify" : "booking";
  const limits: [string, number][] = [[`${action}:ip:${ip}`, login ? 20 : send ? 8 : 60]];
  const raw = login ? req.body?.identifier : send || verify ? req.body?.phone || req.body?.whatsapp_phone : null;
  if (typeof raw === "string" && raw.length <= 200) {
    const normalized = login ? raw.trim().toLowerCase() : raw.replace(/\D/g, "").slice(-10);
    if (normalized) limits.push([`${action}:account:${normalized}`, login ? 8 : send ? 3 : 20]);
  }
  try {
    for (const [identity, limit] of limits) {
      const key = crypto.createHash("sha256").update(identity).digest("hex");
      const { rows } = await query<{ hits: number; retry: number }>(
        `INSERT INTO security_rate_limits (key, window_start, hits, expires_at)
         VALUES ($1, floor(extract(epoch from now()) / $2::int)::bigint, 1,
           to_timestamp((floor(extract(epoch from now()) / $2::int) + 1) * $2::int))
         ON CONFLICT (key) DO UPDATE SET
           hits = CASE WHEN security_rate_limits.window_start = EXCLUDED.window_start
             THEN LEAST(security_rate_limits.hits + 1, 1000000) ELSE 1 END,
           window_start = EXCLUDED.window_start, expires_at = EXCLUDED.expires_at
         RETURNING hits, greatest(1, ceil(extract(epoch from expires_at - now())))::int AS retry`,
        [key, windowSeconds]
      );
      if (rows[0].hits > limit) {
        res.set("Retry-After", String(rows[0].retry)).status(429).json({
          error: "Too many requests. Please try again later.",
          retry_after_seconds: rows[0].retry,
        });
        return;
      }
    }
    // Periodic cleanup without a separate scheduled job.
    if (crypto.randomInt(100) === 0) {
      await query("DELETE FROM security_rate_limits WHERE expires_at < now()").catch(() => {});
    }
    next();
  } catch {
    res.status(503).json({ error: "Security check unavailable. Please try again shortly." });
  }
};
