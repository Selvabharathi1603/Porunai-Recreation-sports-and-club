import crypto from "node:crypto";
import { Request, Response, Router } from "express";
import { pool,query } from "../db";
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
  if (!salt || !key || !/^[a-f0-9]{128}$/i.test(key)) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(derived, "hex"));
}

async function ensureDefaultSuperAdminExists() {
  const { rows } = await query<{ id: number }>(
    `SELECT id FROM staff_users WHERE role = 'Super Admin' LIMIT 1`
  );
  if (rows.length > 0) return;

  const bootstrapSecret = process.env.SUPER_ADMIN_KEY;
  if(!bootstrapSecret)return;
  if (process.env.NODE_ENV === "production" && bootstrapSecret.length < 32) return;
  const passwordHash = hashPassword(bootstrapSecret);
  await query(
    `INSERT INTO staff_users (staff_code, full_name, username, password_hash, role, status, permissions_json)
     VALUES ('PSC-ADM-001', 'Owner', 'Owner', $1, 'Super Admin', 'Active', $2::jsonb)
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

let staffColumnsReady = false;
async function ensureStaffColumns() {
  if (staffColumnsReady) return;
  await query(`ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS phone VARCHAR(32) NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS email VARCHAR(120) NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT ''`);
  staffColumnsReady = true;
}

staffRouter.get("/staff", requireStaffPermission("staff"), async (_req, res) => {
  try {
    await ensureStaffColumns();
    const { rows } = await query(
      `SELECT id, staff_code, full_name, username, phone, email, notes, role, status, permissions_json, created_at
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
    await ensureStaffColumns();
    const {
      staff_code,
      full_name,
      username,
      phone = "",
      email = "",
      notes = "",
      password,
      role,
      status = "Active",
      permissions_json = {},
    } = req.body ?? {};
    if (!staff_code || !full_name || !username || !password || !role) {
      res.status(400).json({ error: "Missing required staff fields" });
      return;
    }
    const actor=(req as Request & {staffUser:AuthenticatedStaff}).staffUser;
    if(actor.role!=="Super Admin"&&(role==="Super Admin"||permissions_json.staff===true||Object.keys(permissions_json).some(k=>permissions_json[k]===true&&actor.permissions_json[k]!==true))){res.status(403).json({error:"Cannot grant elevated access"});return}
    if(typeof password!=="string"||password.length<12){res.status(400).json({error:"Use at least 12 characters"});return}
    const password_hash = hashPassword(password);
    const { rows } = await query(
      `INSERT INTO staff_users (staff_code, full_name, username, phone, email, notes, password_hash, role, status, permissions_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
       RETURNING id, staff_code, full_name, username, phone, email, notes, role, status, permissions_json, created_at`,
      [
        String(staff_code).trim(),
        String(full_name).trim(),
        String(username).trim(),
        String(phone || "").trim(),
        String(email || "").trim(),
        String(notes || "").trim(),
        password_hash,
        role,
        status,
        JSON.stringify(permissions_json),
      ]
    );
    res.status(201).json({ staff: rows[0] });
  } catch (err) {
    console.error("POST /api/staff failed:", err);
    res.status(500).json({ error: "Failed to create staff user" });
  }
});

staffRouter.put("/staff/:id", requireStaffPermission("staff"), async (req: Request, res: Response) => {
  await ensureStaffColumns();
  const client=await pool.connect();
  let committed=false;
  try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE staff_users IN SHARE ROW EXCLUSIVE MODE");
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ error: "Invalid staff ID" });
      return;
    }
    const { role, status, permissions_json, full_name, staff_code, username, phone, email, notes, password } = req.body ?? {};
    const existingRes = await client.query<{ id: number; role: string; status: string }>(
      `SELECT id, role, status FROM staff_users WHERE id = $1 LIMIT 1`,
      [id]
    );
    if (!existingRes.rows[0]) {
      res.status(404).json({ error: "Staff member not found" });
      return;
    }

    const actor=(req as Request & {staffUser:AuthenticatedStaff}).staffUser;
    if(actor.role!=="Super Admin"){
     const target=await client.query("select permissions_json from staff_users where id=$1",[id]);
     const all={...target.rows[0]?.permissions_json,...permissions_json};
     if(existingRes.rows[0].role==="Super Admin"||role==="Super Admin"||target.rows[0]?.permissions_json?.staff===true||permissions_json?.staff===true||Object.keys(all).some(k=>all[k]===true&&actor.permissions_json[k]!==true)){res.status(403).json({error:"Cannot modify elevated access"});return}
    }
    if (password !== undefined && String(password).length > 0) {
      if (typeof password !== "string" || password.length < 12) {
        res.status(400).json({ error: "Password must be at least 12 characters" });
        return;
      }
    }
    // Protect last active Super Admin from deactivation or demotion
    const isCurrentlySuper =
      existingRes.rows[0].role==="Super Admin" &&
      existingRes.rows[0].status === "Active";
    const willStopBeingActiveSuper =
      (status !== undefined && status !== "Active") ||
      (role !== undefined && role!=="Super Admin");

    if (isCurrentlySuper && willStopBeingActiveSuper) {
      const superCountRes = await client.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt FROM staff_users WHERE role = 'Super Admin' AND status = 'Active'`
      );
      if (Number(superCountRes.rows[0]?.cnt || 0) <= 1) {
        res.status(409).json({
          error: "Cannot deactivate or demote the last active Super Admin.",
        });
        return;
      }
    }

    const nextPasswordHash =
      typeof password === "string" && password.length > 0 ? hashPassword(password) : null;

    const { rows } = await client.query(
      `UPDATE staff_users
       SET full_name = COALESCE($1, full_name),
           staff_code = COALESCE($2, staff_code),
           username = COALESCE($3, username),
           phone = COALESCE($4, phone),
           email = COALESCE($5, email),
           notes = COALESCE($6, notes),
           role = COALESCE($7, role),
           status = COALESCE($8, status),
           permissions_json = COALESCE($9::jsonb, permissions_json),
           password_hash = COALESCE($10, password_hash)
       WHERE id = $11
       RETURNING id, staff_code, full_name, username, phone, email, notes, role, status, permissions_json, created_at`,
      [
        full_name !== undefined ? String(full_name).trim() : null,
        staff_code !== undefined ? String(staff_code).trim() : null,
        username !== undefined ? String(username).trim() : null,
        phone !== undefined ? String(phone).trim() : null,
        email !== undefined ? String(email).trim() : null,
        notes !== undefined ? String(notes).trim() : null,
        role ?? null,
        status ?? null,
        permissions_json ? JSON.stringify(permissions_json) : null,
        nextPasswordHash,
        id,
      ]
    );
    await client.query("COMMIT");committed=true;
    res.json({ staff: rows[0] });
  } catch (err) {
    console.error("PUT /api/staff/:id failed:", err);
    res.status(500).json({ error: "Failed to update staff user" });
  } finally {if(!committed)await client.query("ROLLBACK").catch(()=>{});client.release()}
});

staffRouter.delete("/staff/:id", requireStaffPermission("staff"), async (req: Request, res: Response) => {
  const client = await pool.connect();
  let committed = false;
  try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE staff_users IN SHARE ROW EXCLUSIVE MODE");
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ error: "Invalid staff ID" });
      return;
    }
    const actor = (req as Request & { staffUser: AuthenticatedStaff }).staffUser;
    if (actor.id === id) {
      res.status(409).json({ error: "You cannot delete your own signed-in account." });
      return;
    }
    const existingRes = await client.query<{ id: number; role: string; status: string; permissions_json: Record<string, boolean> }>(
      `SELECT id, role, status, permissions_json FROM staff_users WHERE id = $1 LIMIT 1`,
      [id]
    );
    const target = existingRes.rows[0];
    if (!target) {
      res.status(404).json({ error: "Staff member not found" });
      return;
    }
    if (actor.role !== "Super Admin" && (target.role === "Super Admin" || target.permissions_json?.staff === true)) {
      res.status(403).json({ error: "Cannot delete elevated staff account" });
      return;
    }
    if (target.role === "Super Admin" && target.status === "Active") {
      const superCountRes = await client.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt FROM staff_users WHERE role = 'Super Admin' AND status = 'Active'`
      );
      if (Number(superCountRes.rows[0]?.cnt || 0) <= 1) {
        res.status(409).json({ error: "Cannot delete the last active Super Admin." });
        return;
      }
    }
    await client.query(`DELETE FROM staff_users WHERE id = $1`, [id]);
    await client.query("COMMIT");
    committed = true;
    res.json({ ok: true, id });
  } catch (err) {
    console.error("DELETE /api/staff/:id failed:", err);
    const pgErr = err as { code?: string };
    if (pgErr?.code === "23503") {
      res.status(409).json({
        error: "Cannot delete staff member because they are referenced by existing records. Suspend their account instead.",
      });
      return;
    }
    res.status(500).json({ error: "Failed to delete staff user" });
  } finally {
    if (!committed) await client.query("ROLLBACK").catch(() => {});
    client.release();
  }
});

staffRouter.post("/staff/login", async (req: Request, res: Response) => {
  try {
    await ensureDefaultSuperAdminExists();

    const { identifier, password } = req.body ?? {};
    if (typeof identifier !== "string" || identifier.length > 200 ||
        typeof password !== "string" || !password || password.length > 1024) {
      res.status(400).json({ error: "Username/Staff ID and password required" });
      return;
    }
    const { rows } = await query(
      `SELECT * FROM staff_users WHERE LOWER(username) = LOWER($1) OR LOWER(staff_code) = LOWER($1) LIMIT 1`,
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

staffRouter.post("/staff/change-password", async (req: Request, res: Response) => {
  try {
    const staff = await resolveAuthenticatedStaff(req);
    if (!staff) {
      res.status(401).json({ error: "Please sign in to Super Admin first to change your password." });
      return;
    }

    const { currentPassword, newPassword } = req.body ?? {};
    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: "Current password and new password are required." });
      return;
    }
    if (typeof newPassword !== "string" || newPassword.length < 8) {
      res.status(400).json({ error: "New password must be at least 8 characters." });
      return;
    }

    const { rows } = await query<{
      id: number;
      password_hash: string;
      status: string;
    }>(
      `SELECT id, password_hash, status
       FROM staff_users
       WHERE id = $1
       LIMIT 1`,
      [staff.id]
    );
    const user = rows[0];
    if (!user || !verifyPassword(String(currentPassword), user.password_hash)) {
      res.status(401).json({ error: "Current password is incorrect." });
      return;
    }
    if (user.status !== "Active") {
      res.status(403).json({ error: "Staff account is suspended." });
      return;
    }

    const nextHash = hashPassword(String(newPassword));
    await query(
      `UPDATE staff_users SET password_hash = $1 WHERE id = $2`,
      [nextHash, user.id]
    );

    res.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    console.error("POST /api/staff/change-password failed:", err);
    res.status(500).json({ error: "Unable to update password." });
  }
});
