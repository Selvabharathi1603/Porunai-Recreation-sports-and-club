import crypto from "node:crypto";
import { Router } from "express";
import { query } from "../db";

export const staffRouter = Router();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(derived, "hex"));
}

staffRouter.get("/staff", async (_req, res) => {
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

staffRouter.post("/staff", async (req, res) => {
  try {
    const { staff_code, full_name, username, password, role, status = "Active", permissions_json = {} } = req.body ?? {};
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

staffRouter.post("/staff/login", async (req, res) => {
  try {
    const { identifier, password } = req.body ?? {};
    if (!identifier || !password) {
      res.status(400).json({ error: "Username/Staff ID and password required" });
      return;
    }
    const { rows } = await query(
      `SELECT * FROM staff_users WHERE username = $1 OR staff_code = $1 LIMIT 1`,
      [identifier]
    );
    const user = rows[0];
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    res.json({
      user: {
        id: user.id,
        staff_code: user.staff_code,
        full_name: user.full_name,
        username: user.username,
        role: user.role,
        status: user.status,
        permissions_json: user.permissions_json,
      },
    });
  } catch (err) {
    console.error("POST /api/staff/login failed:", err);
    res.status(500).json({ error: "Login failed" });
  }
});
