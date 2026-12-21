import crypto from "node:crypto";
import { Request, Response, Router } from "express";
import { query } from "../db";
import {
  AuthenticatedStaff,
  requireStaffPermission,
  resolveAuthenticatedStaff,
  signStaffJwt,
  STAFF_COOKIE_NAME,
} from "../middleware/staffAuth";

export const staffRouter = Router();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(derived, "hex"));
}

async function ensureDefaultSuperAdminExists() {
  const { rows } = await query<{ id: number }>(
    `SELECT id FROM staff_users WHERE role = 'Super Admin' LIMIT 1`
  );
  if (rows.length > 0) return;

  const bootstrapSecret = process.env.SUPER_ADMIN_KEY || "porunai-super-admin-2026";
  const passwordHash = hashPassword(bootstrapSecret);
  await query(
    `INSERT INTO staff_users (staff_code, full_name, username, password_hash, role, status, permissions_json)
     VALUES ('PSC-ADM-001', 'Selva (Super Admin)', 'selva.admin', $1, 'Super Admin', 'Active', $2::jsonb)
     ON CONFLICT (username) DO NOTHING`,
    [
      passwordHash,
      JSON.stringify({
        overview: true,
        activity: true,
        cms: true,
        turf: true,
        pool: true,
        cowork: true,
        banquet: true,
        cafe: true,
        passes: true,
        finance: true,
        staff: true,
      }),
    ]
  );
}

staffRouter.get("/staff", requireStaffPermission("staff"), async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, staff_code, full_name, username, role, status, permissions_json, created_at
       FROM staff_users
       ORDER BY id DESC`
    );
    res.json({ staff: rows });
  } catch (err) {
    console.error("GET /api/staff failed:", err);
    res.status(500).json({ error: "Failed to fetch staff" });
  }
});

staffRouter.post("/staff", requireStaffPermission("staff"), async (req, res) => {
  try {
    const { staff_code, full_name, username, password, role, status = "Active", permissions_json = {} } =
      req.body ?? {};
    if (!staff_code || !full_name || !username || !password || !role) {
      res.status(400).json({ error: "Missing required staff fields" });
      return;
    }
    const password_hash = hashPassword(password);
    const { rows } = await query(
      `INSERT INTO staff_users (staff_code, full_name, username, password_hash, role, status, permissions_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       RETURNING id, staff_code, full_name, username, role, status, permissions_json, created_at`,
      [staff_code, full_name, username, password_hash, role, status, JSON.stringify(permissions_json)]
    );
    res.status(201).json({ staff: rows[0] });
  } catch (err) {
    console.error("POST /api/staff failed:", err);
    res.status(500).json({ error: "Failed to create staff user" });
  }
});

staffRouter.put("/staff/:id", requireStaffPermission("staff"), async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ error: "Invalid staff ID" });
      return;
    }
    const { role, status, permissions_json, full_name } = req.body ?? {};
    const existingRes = await query<{ id: number; role: string; status: string }>(
      `SELECT id, role, status FROM staff_users WHERE id = $1 LIMIT 1`,
      [id]
    );
    if (!existingRes.rows[0]) {
      res.status(404).json({ error: "Staff member not found" });
      return;
    }

    // Protect last active Super Admin from deactivation or demotion
    const isCurrentlySuper =
      existingRes.rows[0].role.toLowerCase().includes("super") &&
      existingRes.rows[0].status === "Active";
    const willStopBeingActiveSuper =
      (status !== undefined && status !== "Active") ||
      (role !== undefined && !String(role).toLowerCase().includes("super"));

    if (isCurrentlySuper && willStopBeingActiveSuper) {
      const superCountRes = await query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt FROM staff_users WHERE LOWER(role) LIKE '%super%' AND status = 'Active'`
      );
      if (Number(superCountRes.rows[0]?.cnt || 0) <= 1) {
        res.status(409).json({
          error: "Cannot deactivate or demote the last active Super Admin.",
        });
        return;
      }
    }

    const { rows } = await query(
      `UPDATE staff_users
       SET full_name = COALESCE($1, full_name),
           role = COALESCE($2, role),
           status = COALESCE($3, status),
           permissions_json = COALESCE($4::jsonb, permissions_json)
       WHERE id = $5
       RETURNING id, staff_code, full_name, username, role, status, permissions_json, created_at`,
      [
        full_name ?? null,
        role ?? null,
        status ?? null,
        permissions_json ? JSON.stringify(permissions_json) : null,
        id,
      ]
    );
    res.json({ staff: rows[0] });
  } catch (err) {
    console.error("PUT /api/staff/:id failed:", err);
    res.status(500).json({ error: "Failed to update staff user" });
  }
});

staffRouter.post("/staff/login", async (req: Request, res: Response) => {
  try {
    await ensureDefaultSuperAdminExists();

    const { identifier, password } = req.body ?? {};
    if (!identifier || !password) {
      res.status(400).json({ error: "Username/Staff ID and password required" });
      return;
    }
    const { rows } = await query(
      `SELECT * FROM staff_users WHERE username = $1 OR staff_code = $1 LIMIT 1`,
      [String(identifier).trim()]
    );
    const user = rows[0];
    if (!user || !verifyPassword(String(password), user.password_hash)) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    if (user.status !== "Active") {
      res.status(403).json({ error: "Staff account is suspended" });
      return;
    }

    const token = signStaffJwt({
      id: user.id,
      staff_code: user.staff_code,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
    });

    res.cookie(STAFF_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 12 * 1000,
      path: "/",
    });

    res.json({
      token,
      user: {
        id: user.id,
        staff_code: user.staff_code,
        full_name: user.full_name,
        username: user.username,
        role: user.role,
        status: user.status,
        permissions_json: user.permissions_json,
      } satisfies AuthenticatedStaff,
    });
  } catch (err) {
    console.error("POST /api/staff/login failed:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

staffRouter.get("/staff/me", async (req: Request, res: Response) => {
  try {
    const staff = await resolveAuthenticatedStaff(req);
    if (!staff) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    res.json({ user: staff });
  } catch (err) {
    console.error("GET /api/staff/me failed:", err);
    res.status(500).json({ error: "Session check failed" });
  }
});

staffRouter.post("/staff/logout", (_req: Request, res: Response) => {
  res.clearCookie(STAFF_COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});
