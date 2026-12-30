import { DEFAULT_POOL_HOURS, cleanPoolWording, poolContentHours, poolWindowError } from "../services/poolHours";
import { requireStaffPermission } from "../middleware/staffAuth";
import { Router } from "express";
import { query } from "../db";

export const poolRouter = Router();

poolRouter.get("/pool/cms", async (_req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM pool_cms_sections ORDER BY section_key ASC`);
    const schedule=(await query("SELECT * FROM facility_schedules WHERE service_slug='pool'")).rows[0] || DEFAULT_POOL_HOURS;
res.json({sections:rows.map(row=>({...row,content_json:poolContentHours(cleanPoolWording(row.content_json),schedule)})),schedule});
  } catch (err) {
    console.error("GET /api/pool/cms failed:", err);
    res.status(500).json({ error: "Failed to fetch pool CMS" });
  }
});

poolRouter.put("/pool/cms/:sectionKey", async (req, res) => {
  try {
    const { sectionKey } = req.params;
    if(req.body?.status==="draft"){res.status(409).json({error:"Use the private draft editor."});return}
    const { is_visible = true, content_json = {} } = req.body ?? {};
    const { rows } = await query(
      `INSERT INTO pool_cms_sections (section_key, is_visible, content_json, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW())
       ON CONFLICT (section_key)
       DO UPDATE SET is_visible = EXCLUDED.is_visible, content_json = EXCLUDED.content_json, updated_at = NOW()
       RETURNING *`,
      [sectionKey, Boolean(is_visible), JSON.stringify(poolContentHours(cleanPoolWording(content_json),(await query("SELECT * FROM facility_schedules WHERE service_slug='pool'")).rows[0]||DEFAULT_POOL_HOURS))]
    );
    res.json({ section: rows[0] });
  } catch (err) {
    console.error("PUT /api/pool/cms failed:", err);
    res.status(500).json({ error: "Failed to save pool CMS" });
  }
});

poolRouter.get("/pool/slots", async (_req, res) => {
  try {
    const [slotsRes, blocksRes] = await Promise.all([
      query(`SELECT * FROM pool_slots ORDER BY id ASC`),
      query(`SELECT * FROM pool_academy_blocks ORDER BY id DESC`),
    ]);
    res.json({ slots: slotsRes.rows, academy_blocks: blocksRes.rows });
  } catch (err) {
    console.error("GET /api/pool/slots failed:", err);
    res.status(500).json({ error: "Failed to fetch pool slots" });
  }
});

poolRouter.post("/pool/academy-blocks", async (req, res) => {
  try {
    const { batch_name, days_pattern, start_time, end_time, lanes } = req.body ?? {};
const schedule=(await query("SELECT * FROM facility_schedules WHERE service_slug='pool'")).rows[0];const error=poolWindowError(schedule,start_time,end_time);if(error){res.status(400).json({error});return;}
    const { rows } = await query(
      `INSERT INTO pool_academy_blocks (batch_name, days_pattern, start_time, end_time, lanes, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING *`,
      [batch_name, days_pattern, start_time, end_time, lanes]
    );
    res.status(201).json({ block: rows[0] });
  } catch (err) {
    console.error("POST /api/pool/academy-blocks failed:", err);
    res.status(500).json({ error: "Failed to create academy block" });
  }
});

poolRouter.get("/pool/pricing", async (_req, res) => {
  try {
    // pricing_configs is the canonical pricing table used by booking calculations
    // and the Super Admin pricing editor. Keep this public response aligned with it.
    const { rows } = await query(
      `SELECT service_slug, base_rate, peak_rate, pass_rate, gst_mode,
              gst_percentage, updated_at
       FROM pricing_configs
       WHERE service_slug = 'pool'
       LIMIT 1`
    );
    res.json({
      pricing: rows[0] || {
        service_slug: "pool",
        base_rate: 300,
        peak_rate: 350,
        pass_rate: 2400,
        gst_mode: "INCLUSIVE",
        gst_percentage: 18,
      },
    });
  } catch (err) {
    console.error("GET /api/pool/pricing failed:", err);
    res.status(500).json({ error: "Failed to fetch pool pricing" });
  }
});

poolRouter.put("/pool/pricing", requireStaffPermission("pool"), async (req, res) => {
  try {
    const {
      base_rate = 300,
      peak_rate = 350,
      pass_rate = 2400,
      gst_mode = "INCLUSIVE",
      gst_percentage = req.body?.gst_percent ?? 18,
    } = req.body ?? {};
    const { rows } = await query(
      `INSERT INTO pricing_configs (service_slug, base_rate, peak_rate, pass_rate, gst_mode, gst_percentage, updated_at)
       VALUES ('pool', $1, $2, $3, $4, $5, NOW())
       ON CONFLICT (service_slug)
       DO UPDATE SET base_rate = EXCLUDED.base_rate,
         peak_rate = EXCLUDED.peak_rate,
         pass_rate = EXCLUDED.pass_rate,
         gst_mode = EXCLUDED.gst_mode,
         gst_percentage = EXCLUDED.gst_percentage,
         updated_at = NOW()
       RETURNING *`,
      [base_rate, peak_rate, pass_rate, gst_mode, gst_percentage]
    );
    await query(
      `UPDATE pool_pricing_config
       SET base_rate = $1, peak_rate = $2, pass_rate = $3,
           gst_mode = $4, gst_percent = $5, updated_at = NOW()
       WHERE id = (SELECT id FROM pool_pricing_config ORDER BY id DESC LIMIT 1)`,
      [base_rate, peak_rate, pass_rate, gst_mode, gst_percentage]
    );
    res.json({ pricing: rows[0] });
  } catch (err) {
    console.error("PUT /api/pool/pricing failed:", err);
    res.status(500).json({ error: "Failed to update pool pricing" });
  }
});

poolRouter.get("/pool/bookings", async (_req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM pool_bookings ORDER BY created_at DESC LIMIT 100`);
    res.json({ bookings: rows });
  } catch (err) {
    console.error("GET /api/pool/bookings failed:", err);
    res.status(500).json({ error: "Failed to fetch pool bookings" });
  }
});

poolRouter.post("/pool/bookings", async (req, res) => {
  try {
    const { swimmer_name, phone, swimmers_count = 1, total_amount = 300, gst_amount = 0, whatsapp_delivery_mode = "AUTO" } = req.body ?? {};
    const slot=(await query("SELECT * FROM pool_slots WHERE id=$1",[req.body?.slot_id||null])).rows[0];if(!slot){res.status(400).json({error:"Choose an available swimming slot."});return;}const schedule=(await query("SELECT * FROM facility_schedules WHERE service_slug='pool'")).rows[0];const error=poolWindowError(schedule,String(slot.start_time),String(slot.end_time));if(error){res.status(400).json({error});return;}
    const booking_ref = `POR-POO-${Math.floor(100000 + Math.random() * 900000)}`;
    const qr_code_token = `QR-POOL-${Date.now().toString(36).toUpperCase()}`;
    const whatsapp_status = whatsapp_delivery_mode === "AUTO" ? "SENT" : "MANUAL_PENDING";
    const { rows } = await query(
      `INSERT INTO pool_bookings (booking_ref, swimmer_name, phone, swimmers_count, total_amount, gst_amount, qr_code_token, whatsapp_delivery_mode, whatsapp_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [booking_ref, swimmer_name, phone, swimmers_count, total_amount, gst_amount, qr_code_token, whatsapp_delivery_mode, whatsapp_status]
    );
    res.status(201).json({ booking: rows[0] });
  } catch (err) {
    console.error("POST /api/pool/bookings failed:", err);
    res.status(500).json({ error: "Failed to create pool booking" });
  }
});

poolRouter.post("/pool/bookings/:token/verify-qr", async (req, res) => {
  try {
    const { token } = req.params;
    const { rows } = await query(
      `UPDATE pool_bookings SET qr_checked_in = TRUE WHERE qr_code_token = $1 AND qr_checked_in = FALSE RETURNING *`,
      [token]
    );
    if (rows.length === 0) {
      res.status(409).json({ error: "QR token invalid or already checked in" });
      return;
    }
    res.json({ booking: rows[0] });
  } catch (err) {
    console.error("POST /api/pool/bookings/:token/verify-qr failed:", err);
    res.status(500).json({ error: "QR verification failed" });
  }
});

poolRouter.get("/pool/members", async (_req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM pool_members ORDER BY created_at DESC LIMIT 100`);
    res.json({ members: rows });
  } catch (err) {
    console.error("GET /api/pool/members failed:", err);
    res.status(500).json({ error: "Failed to fetch pool members" });
  }
});

poolRouter.get("/pool/ledger", async (_req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM pool_ledger ORDER BY recorded_at DESC LIMIT 100`);
    res.json({ ledger: rows });
  } catch (err) {
    console.error("GET /api/pool/ledger failed:", err);
    res.status(500).json({ error: "Failed to fetch pool ledger" });
  }
});

poolRouter.post("/pool/ledger", async (req, res) => {
  try {
    const { entry_type, category, amount, notes = "" } = req.body ?? {};
    const { rows } = await query(
      `INSERT INTO pool_ledger (entry_type, category, amount, notes) VALUES ($1, $2, $3, $4) RETURNING *`,
      [entry_type, category, amount, notes]
    );
    res.status(201).json({ entry: rows[0] });
  } catch (err) {
    console.error("POST /api/pool/ledger failed:", err);
    res.status(500).json({ error: "Failed to record pool ledger entry" });
  }
});

poolRouter.get("/admin/pool/hours",requireStaffPermission("pool"),async(_req,res)=>{res.json({schedule:(await query("SELECT * FROM facility_schedules WHERE service_slug='pool'")).rows[0]||DEFAULT_POOL_HOURS});});
poolRouter.put("/admin/pool/hours",requireStaffPermission("pool"),async(req,res)=>{
const open=Number(req.body.open_hour),close=Number(req.body.close_hour);
if(!Number.isInteger(open)||!Number.isInteger(close)||open<0||close>24||close<=open){res.status(400).json({error:"Choose valid opening and closing hours."});return;}
const blocks=await query("SELECT start_time,end_time FROM pool_academy_blocks WHERE is_active=TRUE");if(blocks.rows.some(row=>poolWindowError({open_hour:open,close_hour:close},row.start_time,row.end_time))){res.status(409).json({error:"Update academy sessions outside these hours before saving."});return;}
const saved=await query("UPDATE facility_schedules SET open_hour=$1,close_hour=$2,peak_start_hour=GREATEST($1,LEAST(peak_start_hour,$2-1)),peak_end_hour=$2,updated_at=NOW() WHERE service_slug='pool' RETURNING *",[open,close]);if(!saved.rows[0]){res.status(409).json({error:"Pool schedule is missing. Run database migrations."});return;}res.json({schedule:saved.rows[0]});});
