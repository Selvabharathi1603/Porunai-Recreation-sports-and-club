import { Router } from "express";
import { query } from "../db";
export const coworkingCmsRouter = Router();
// Public aggregate bundle for /coworking
coworkingCmsRouter.get("/cms/coworking", async (_req, res) => {
    try {
        const [cmsRes, resourcesRes, pricingRes] = await Promise.all([
            query(`SELECT section_key, content_json, is_visible, updated_at
         FROM cms_sections
         WHERE page_key = 'coworking'
         ORDER BY section_key ASC`),
            query(`SELECT id, service_slug, name, capacity, metadata_json, is_active
         FROM service_resources
         WHERE service_slug = 'coworking' AND is_active = TRUE
         ORDER BY name ASC`),
            query(`SELECT * FROM pricing_configs WHERE service_slug IN ('coworking', 'cowork') ORDER BY service_slug DESC LIMIT 1`),
        ]);
        const sections = {};
        for (const row of cmsRes.rows) {
            sections[row.section_key] = {
                is_visible: row.is_visible !== false,
                updated_at: row.updated_at,
                ...(row.content_json || {}),
            };
        }
        res.json({
            sections,
            resources: resourcesRes.rows,
            pricing: pricingRes.rows[0] || null,
        });
    }
    catch (err) {
        console.error("GET /api/cms/coworking failed:", err);
        res.status(500).json({ error: "Failed to load coworking CMS bundle." });
    }
});
// Admin: Upsert a specific coworking CMS section
coworkingCmsRouter.put("/cms/coworking/:sectionKey", async (req, res) => {
    try {
        const { sectionKey } = req.params;
        const { content_json, is_visible = true } = req.body ?? {};
        if (!content_json || typeof content_json !== "object") {
            res.status(400).json({ error: "content_json object is required." });
            return;
        }
        const { rows } = await query(`INSERT INTO cms_sections (page_key, section_key, content_json, is_visible, updated_at)
       VALUES ('coworking', $1, $2::jsonb, $3, NOW())
       ON CONFLICT (page_key, section_key) DO UPDATE
       SET content_json = EXCLUDED.content_json,
           is_visible = EXCLUDED.is_visible,
           updated_at = NOW()
       RETURNING *`, [sectionKey, JSON.stringify(content_json), Boolean(is_visible)]);
        res.json({ ok: true, section: rows[0] });
    }
    catch (err) {
        console.error("PUT /api/cms/coworking/:sectionKey failed:", err);
        res.status(500).json({ error: "Failed to save coworking CMS section." });
    }
});
// Public: Membership / Suite / Virtual Office enquiry & club_subscribers capture
coworkingCmsRouter.post("/coworking/enquiry", async (req, res) => {
    try {
        const { contact, contact_type = "whatsapp", full_name = "", plan_slug = "", notes = "" } = req.body ?? {};
        const trimmed = String(contact || "").trim();
        if (!trimmed) {
            res.status(400).json({ error: "Contact phone or email is required." });
            return;
        }
        const { rows } = await query(`INSERT INTO club_subscribers (contact, contact_type)
       VALUES ($1, $2)
       ON CONFLICT (contact) DO UPDATE SET contact_type = EXCLUDED.contact_type
       RETURNING *`, [trimmed, String(contact_type)]);
        res.status(201).json({
            ok: true,
            subscriber: rows[0],
            meta: { full_name, plan_slug, notes },
        });
    }
    catch (err) {
        console.error("POST /api/coworking/enquiry failed:", err);
        res.status(500).json({ error: "Failed to submit coworking enquiry." });
    }
});
