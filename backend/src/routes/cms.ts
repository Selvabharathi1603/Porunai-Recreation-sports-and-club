import { Router } from "express";
import { query } from "../db";

export const cmsRouter = Router();

function presentationError(content:Record<string,unknown>) {
  const limits:Record<string,[number,number]>={rotationMs:[1500,30000],opacity:[0,100],blur:[0,40],transitionMs:[0,1200]};
  for(const [key,value] of Object.entries(content)){
    if(!["number","string","boolean"].includes(typeof value) || String(value).length>2048) return "Invalid content for "+key;
    const text=String(value).trim();
    const range=Object.hasOwn(limits,key) ? limits[key] : undefined;
    if(range && (!/^\d+$/.test(text) || Number(value)<range[0] || Number(value)>range[1])) return key+" must be between "+range.join(" and ");
    if(["tint","accent"].includes(key) && !/^#[0-9a-f]{6}$/i.test(text)) return "Choose a valid colour.";
    if(/^(autoRotate|tilt|scrollLayers|glass)$|_visible$/.test(key) && !["true","false"].includes(text)) return "Invalid switch for "+key;
    if(/^(backgroundImage)$|_(imageSrc|ballImg|img)$/.test(key) && text){
      if(!/^(\/(?!\/)|https?:\/\/)/.test(text) || text.includes("\\") || text!==value) return "Choose a valid image URL.";
      try {new URL(text,"https://porunai.local")} catch {return "Invalid image URL."}
    }
  }
  return null;
}

// CMS: List all sections
cmsRouter.get("/cms", async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, page_key, section_key, content_json, is_visible, updated_at
       FROM cms_sections
       ORDER BY page_key ASC, section_key ASC`
    );
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.json({ sections: rows });
  } catch (err) {
    console.error("GET /api/cms failed:", err);
    res.status(500).json({ error: "Failed to list CMS sections" });
  }
});

// CMS: Get single section
cmsRouter.get("/cms/:pageKey/:sectionKey", async (req, res) => {
  try {
    const { pageKey, sectionKey } = req.params;
    const { rows } = await query(
      `SELECT id, page_key, section_key, content_json, is_visible, updated_at
       FROM cms_sections
       WHERE page_key = $1 AND section_key = $2
       LIMIT 1`,
      [pageKey, sectionKey]
    );

    if (rows.length === 0) {
      res.status(404).json({ error: "CMS section not found" });
      return;
    }

    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.json({ section: rows[0], data: rows[0].content_json, is_visible: rows[0].is_visible });
  } catch (err) {
    console.error("GET /api/cms failed:", err);
    res.status(500).json({ error: "Failed to load CMS section" });
  }
});

// CMS: Upsert section + visibility
cmsRouter.put("/cms/:pageKey/:sectionKey", async (req, res) => {
  try {
    const { pageKey, sectionKey } = req.params;
    const { content_json, is_visible = true } = req.body ?? {};

    if (!content_json || typeof content_json !== "object" || Array.isArray(content_json)) {
      res.status(400).json({ error: "content_json must be a JSON object" });
      return;
    }

    if(pageKey==="turf" && ["hero","arena","facilities"].includes(sectionKey)){
      const error=presentationError(content_json);
      if(error || typeof is_visible!=="boolean"){
        res.status(400).json({error:error || "Visibility must be a boolean."});
        return;
      }
    }

    const { rows } = await query(
      `INSERT INTO cms_sections (page_key, section_key, content_json, is_visible, updated_at)
       VALUES ($1, $2, $3::jsonb, $4, NOW())
       ON CONFLICT (page_key, section_key)
       DO UPDATE SET
         content_json = EXCLUDED.content_json,
         is_visible = EXCLUDED.is_visible,
         updated_at = NOW()
       RETURNING id, page_key, section_key, content_json, is_visible, updated_at`,
      [pageKey, sectionKey, JSON.stringify(content_json), Boolean(is_visible)]
    );

    res.json({ section: rows[0] });
  } catch (err) {
    console.error("PUT /api/cms failed:", err);
    res.status(500).json({ error: "Failed to save CMS section" });
  }
});

// CMS: Toggle visibility
cmsRouter.patch("/cms/:pageKey/:sectionKey/visibility", async (req, res) => {
  try {
    const { pageKey, sectionKey } = req.params;
    const { is_visible } = req.body ?? {};
    const { rows } = await query(
      `INSERT INTO cms_sections (page_key, section_key, content_json, is_visible, updated_at)
       VALUES ($1, $2, '{}'::jsonb, $3, NOW())
       ON CONFLICT (page_key, section_key)
       DO UPDATE SET is_visible = EXCLUDED.is_visible, updated_at = NOW()
       RETURNING id, page_key, section_key, content_json, is_visible, updated_at`,
      [pageKey, sectionKey, Boolean(is_visible)]
    );
    res.json({ section: rows[0] });
  } catch (err) {
    console.error("PATCH /api/cms visibility failed:", err);
    res.status(500).json({ error: "Failed to update visibility" });
  }
});
