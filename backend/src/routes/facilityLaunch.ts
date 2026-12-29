import { Router } from "express";
import { query } from "../db";
import { requireStaffPermission } from "../middleware/staffAuth";

export const facilityLaunchRouter = Router();
const facilities = ["banquet", "cafe", "coworking"] as const;
async function readStatus() {
  const { rows } = await query(`SELECT content_json FROM cms_sections WHERE page_key='facility_launch' AND section_key='status' LIMIT 1`);
  return Object.fromEntries(facilities.map(key => [key, rows[0]?.content_json?.[key] === "LIVE" ? "LIVE" : "COMING_SOON"]));
}
facilityLaunchRouter.get("/facility-launch", async (_req, res) => {
  try { res.set("Cache-Control", "no-store").json(await readStatus()); }
  catch { res.status(503).json({ error: "Unable to load facility status" }); }
});
facilityLaunchRouter.put("/admin/facilities/launch", requireStaffPermission("cms"), async (req, res) => {
  const staff = (req as typeof req & { staffUser?: { role: string } }).staffUser;
  if (staff?.role !== "Super Admin") { res.status(403).json({ error: "Super Admin required" }); return; }
  if (!facilities.every(key => ["LIVE", "COMING_SOON"].includes(req.body?.[key]))) {
    res.status(400).json({ error: "Choose Coming Soon or Live for every facility" }); return;
  }
  const status = Object.fromEntries(facilities.map(key => [key, req.body[key]]));
  try {
    await query(`INSERT INTO cms_sections(page_key,section_key,content_json,is_visible,updated_at)
      VALUES('facility_launch','status',$1::jsonb,true,NOW()) ON CONFLICT(page_key,section_key)
      DO UPDATE SET content_json=EXCLUDED.content_json,updated_at=NOW()`, [JSON.stringify(status)]);
    res.json(status);
  } catch { res.status(500).json({ error: "Unable to save facility status" }); }
});
