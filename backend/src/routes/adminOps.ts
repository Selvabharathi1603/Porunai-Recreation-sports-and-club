import { Request, Response, Router } from "express";
import { query } from "../db";
import { requireStaffPermission } from "../middleware/staffAuth";
import { findMediaUsage, listUploadedMedia } from "../services/storage";

export const adminOpsRouter = Router();

// ============================================================================
// PHASE 02: REAL SERVER-SIDE DASHBOARD OVERVIEW
// ============================================================================

adminOpsRouter.get("/admin/overview", requireStaffPermission("overview"), async (req: Request, res: Response) => {
  try {
    const daysRaw = Number(req.query.days || 7);
    const days = [1, 7, 14, 30].includes(daysRaw) ? daysRaw : 7;

    // 1. Real Revenue & Bookings Aggregates (captured receipts less completed refunds)
    const kpiRes = await query<{
      revenue_gross: string;
      refunds_total: string;
      bookings_count: string;
      distinct_customers: string;
    }>(
      `SELECT
         COALESCE(SUM(CASE WHEN payment_status IN ('PAID', 'PARTIALLY_PAID') THEN total_amount ELSE 0 END), 0)::text AS revenue_gross,
         COALESCE(SUM(CASE WHEN refund_status = 'COMPLETED' OR refund_amount > 0 THEN refund_amount ELSE 0 END), 0)::text AS refunds_total,
         COUNT(*)::text AS bookings_count,
         COUNT(DISTINCT NULLIF(TRIM(customer_phone), ''))::text AS distinct_customers
       FROM service_bookings
       WHERE created_at >= NOW() - ($1 || ' days')::interval`,
      [String(days)]
    );

    const kpiRow = kpiRes.rows[0] || {
      revenue_gross: "0",
      refunds_total: "0",
      bookings_count: "0",
      distinct_customers: "0",
    };

    const revenueGross = Number(kpiRow.revenue_gross || 0);
    const refundsTotal = Number(kpiRow.refunds_total || 0);
    const revenueNet = Math.max(0, Number((revenueGross - refundsTotal).toFixed(2)));

    const usersCountRes = await query<{ cnt: string }>(`SELECT COUNT(*)::text AS cnt FROM users`);
    const enquiriesRes = await query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM banquet_enquiries WHERE status IN ('New', 'Pending', 'Contacted')`
    );

    // 2. Daily Revenue Trend
    const trendRes = await query<{ day: string; net_revenue: string; bookings: string }>(
      `SELECT
         TO_CHAR(created_at::date, 'YYYY-MM-DD') AS day,
         COALESCE(SUM(CASE WHEN payment_status IN ('PAID', 'PARTIALLY_PAID') THEN (total_amount - COALESCE(refund_amount, 0)) ELSE 0 END), 0)::text AS net_revenue,
         COUNT(*)::text AS bookings
       FROM service_bookings
       WHERE created_at >= NOW() - ($1 || ' days')::interval
       GROUP BY created_at::date
       ORDER BY created_at::date ASC`,
      [String(days)]
    );

    // 3. Next Arrivals ordered by visit date/start time
    const arrivalsRes = await query(
      `SELECT id, booking_reference, service_slug, customer_name, customer_phone, booking_date, start_time, end_time, booking_status, payment_status, checked_in_at, total_amount
       FROM service_bookings
       WHERE booking_date >= CURRENT_DATE
         AND booking_status IN ('CONFIRMED', 'PENDING')
       ORDER BY booking_date ASC, start_time ASC
       LIMIT 10`
    );

    // 4. Recent Bookings (separate from KPI totals)
    const recentRes = await query(
      `SELECT id, booking_reference, service_slug, customer_name, customer_phone, booking_date, start_time, end_time, booking_status, payment_status, total_amount, source, created_at
       FROM service_bookings
       ORDER BY created_at DESC
       LIMIT 8`
    );

    // 5. Real Facility Availability & Visibility Matrix (Cafe explicitly VISIT_ONLY)
    const [svcCmsRes, slotCountsRes] = await Promise.all([
      query<{ content_json: { items?: Array<{ id?: string; title?: string; href?: string; isVisible?: boolean }> } }>(
        `SELECT content_json FROM cms_sections WHERE page_key = 'global' AND section_key = 'services' LIMIT 1`
      ),
      query<{ service_slug: string; open_slots: string; booked_slots: string }>(
        `SELECT
           sr.service_slug,
           COUNT(*) FILTER (WHERE ss.status = 'AVAILABLE')::text AS open_slots,
           COUNT(*) FILTER (WHERE ss.status = 'BOOKED')::text AS booked_slots
         FROM service_slots ss
         JOIN service_resources sr ON sr.id = ss.resource_id
         WHERE ss.slot_date = CURRENT_DATE
         GROUP BY sr.service_slug`
      ).catch(() => ({ rows: [] as Array<{ service_slug: string; open_slots: string; booked_slots: string }> })),
    ]);

    const svcItems = svcCmsRes.rows[0]?.content_json?.items || [];
    const visBySlug = new Map<string, boolean>();
    for (const item of svcItems) {
      const h = String(item.href || "").toLowerCase();
      if (h.includes("turf")) visBySlug.set("turf", item.isVisible !== false);
      if (h.includes("pool")) visBySlug.set("pool", item.isVisible !== false);
      if (h.includes("cowork")) visBySlug.set("cowork", item.isVisible !== false);
      if (h.includes("banquet")) visBySlug.set("banquet", item.isVisible !== false);
      if (h.includes("cafe")) visBySlug.set("cafe", item.isVisible !== false);
    }

    const slotMap = new Map(slotCountsRes.rows.map((r) => [r.service_slug, r]));
    const facilityAvailability = [
      {
        slug: "turf",
        label: "Sports Turf",
        mode: "BOOKABLE",
        isVisible: visBySlug.get("turf") ?? true,
        openSlotsToday: Number(slotMap.get("turf")?.open_slots ?? 0),
        bookedSlotsToday: Number(slotMap.get("turf")?.booked_slots ?? 0),
      },
      {
        slug: "pool",
        label: "Swimming Pool",
        mode: "BOOKABLE",
        isVisible: visBySlug.get("pool") ?? true,
        openSlotsToday: Number(slotMap.get("pool")?.open_slots ?? 0),
        bookedSlotsToday: Number(slotMap.get("pool")?.booked_slots ?? 0),
      },
      {
        slug: "cowork",
        label: "Co-working",
        mode: "BOOKABLE",
        isVisible: visBySlug.get("cowork") ?? true,
        openSlotsToday: Number(slotMap.get("coworking")?.open_slots ?? 0),
        bookedSlotsToday: Number(slotMap.get("coworking")?.booked_slots ?? 0),
      },
      {
        slug: "banquet",
        label: "Banquet Hall",
        mode: "BOOKABLE",
        isVisible: visBySlug.get("banquet") ?? true,
        openSlotsToday: Number(slotMap.get("banquet")?.open_slots ?? 0),
        bookedSlotsToday: Number(slotMap.get("banquet")?.booked_slots ?? 0),
      },
      {
        slug: "cafe",
        label: "Porunai Café",
        mode: "VISIT_ONLY",
        isVisible: visBySlug.get("cafe") ?? true,
        openSlotsToday: null,
        bookedSlotsToday: null,
      },
    ];

    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.json({
      ok: true,
      periodDays: days,
      kpis: {
        revenueNet,
        revenueGross,
        refundsTotal,
        bookingsCount: Number(kpiRow.bookings_count || 0),
        customersCount: Number(usersCountRes.rows[0]?.cnt || 0),
        activePeriodCustomers: Number(kpiRow.distinct_customers || 0),
        openEnquiriesCount: Number(enquiriesRes.rows[0]?.cnt || 0),
      },
      revenueTrend: trendRes.rows.map((r) => ({
        day: r.day,
        netRevenue: Number(r.net_revenue || 0),
        bookings: Number(r.bookings || 0),
      })),
      nextArrivals: arrivalsRes.rows,
      recentBookings: recentRes.rows,
      facilityAvailability,
      lastRefreshedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("GET /api/admin/overview failed:", err);
    res.status(500).json({ error: "Failed to load admin overview." });
  }
});

// Persist facility visibility on global services CMS
adminOpsRouter.put("/admin/facilities/:slug/visibility", requireStaffPermission("cms"), async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase();
    const isVisible = Boolean(req.body?.isVisible);

    const { rows } = await query<{ content_json: Record<string, unknown> }>(
      `SELECT content_json FROM cms_sections WHERE page_key = 'global' AND section_key = 'services' LIMIT 1`
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Global services CMS section not found." });
      return;
    }

    const content = { ...(rows[0].content_json || {}) };
    const items = Array.isArray(content.items) ? (content.items as Array<Record<string, unknown>>) : [];
    let updatedMatch = false;

    const nextItems = items.map((item) => {
      const href = String(item.href || "").toLowerCase();
      const id = String(item.id || "").toLowerCase();
      const matches =
        href.includes(`/${slug}`) ||
        id.includes(slug) ||
        (slug === "cowork" && (href.includes("cowork") || id.includes("cowork")));
      if (matches) {
        updatedMatch = true;
        return { ...item, isVisible };
      }
      return item;
    });

    if (!updatedMatch) {
      res.status(404).json({ error: `Facility '${slug}' not found in global services.` });
      return;
    }

    content.items = nextItems;
    await query(
      `UPDATE cms_sections SET content_json = $1::jsonb, updated_at = NOW() WHERE page_key = 'global' AND section_key = 'services'`,
      [JSON.stringify(content)]
    );

    res.json({ ok: true, slug, isVisible });
  } catch (err) {
    console.error("PUT /api/admin/facilities/:slug/visibility failed:", err);
    res.status(500).json({ error: "Failed to persist facility visibility." });
  }
});

// ============================================================================
// PHASE 03: SERVER-SIDE PAGINATED BOOKINGS DESK & RECORD DRAWER
// ============================================================================

adminOpsRouter.get("/admin/bookings/desk", requireStaffPermission("overview"), async (req: Request, res: Response) => {
  try {
    const view = String(req.query.view || "all").toLowerCase();
    const q = String(req.query.q || "").trim();
    const facility = String(req.query.facility || "all").toLowerCase();
    const status = String(req.query.status || "all").toUpperCase();
    const paymentStatus = String(req.query.paymentStatus || "all").toUpperCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;

    const where: string[] = ["1=1"];
    const params: unknown[] = [];

    if (view === "today") {
      where.push(`sb.booking_date = CURRENT_DATE`);
    } else if (view === "upcoming") {
      where.push(`sb.booking_date >= CURRENT_DATE AND sb.booking_status IN ('CONFIRMED', 'PENDING')`);
    } else if (view === "completed") {
      where.push(`(sb.booking_status = 'COMPLETED' OR sb.checked_in_at IS NOT NULL)`);
    } else if (view === "cancelled") {
      where.push(`sb.booking_status = 'CANCELLED'`);
    } else if (view === "refunds") {
      where.push(`(sb.refund_amount > 0 OR sb.refund_status <> 'NONE')`);
    }

    if (facility !== "all") {
      params.push(facility);
      where.push(`sb.service_slug = $${params.length}`);
    }
    if (status !== "ALL") {
      params.push(status);
      where.push(`sb.booking_status = $${params.length}`);
    }
    if (paymentStatus !== "ALL") {
      params.push(paymentStatus);
      where.push(`sb.payment_status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      const p = `$${params.length}`;
      where.push(`(sb.booking_reference ILIKE ${p} OR sb.customer_name ILIKE ${p} OR sb.customer_phone ILIKE ${p})`);
    }

    const whereSql = where.join(" AND ");
    const countRes = await query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM service_bookings sb WHERE ${whereSql}`,
      params
    );
    const total = Number(countRes.rows[0]?.total || 0);

    const rowsRes = await query(
      `SELECT sb.*, sr.name AS resource_name
       FROM service_bookings sb
       LEFT JOIN service_resources sr ON sr.id = sb.resource_id
       WHERE ${whereSql}
       ORDER BY sb.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    res.json({
      ok: true,
      items: rowsRes.rows,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    console.error("GET /api/admin/bookings/desk failed:", err);
    res.status(500).json({ error: "Failed to load bookings desk." });
  }
});

adminOpsRouter.get("/admin/bookings/:id", requireStaffPermission("overview"), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id || "");
    const { rows } = await query(
      `SELECT sb.*, sr.name AS resource_name
       FROM service_bookings sb
       LEFT JOIN service_resources sr ON sr.id = sb.resource_id
       WHERE sb.id = $1::uuid LIMIT 1`,
      [id]
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Booking not found." });
      return;
    }
    res.json({ ok: true, booking: rows[0] });
  } catch (err) {
    console.error("GET /api/admin/bookings/:id failed:", err);
    res.status(500).json({ error: "Failed to load booking details." });
  }
});

// ============================================================================
// PHASE 05 & 08: UNIFIED MEDIA LIBRARY & GENUINE ACTIVITY LOGS
// ============================================================================

adminOpsRouter.get("/admin/media/library", requireStaffPermission("cms"), async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || "").trim().toLowerCase();
    const items = await listUploadedMedia();
    const filtered = q
      ? items.filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            (i.sectionTag || "").toLowerCase().includes(q) ||
            (i.altText || "").toLowerCase().includes(q)
        )
      : items;
    res.json({ ok: true, items: filtered });
  } catch (err) {
    console.error("GET /api/admin/media/library failed:", err);
    res.status(500).json({ error: "Failed to load media library." });
  }
});

adminOpsRouter.get("/admin/media/usage", requireStaffPermission("cms"), async (req: Request, res: Response) => {
  try {
    const url = String(req.query.url || "").trim();
    if (!url) {
      res.status(400).json({ error: "url query param is required." });
      return;
    }
    const usages = await findMediaUsage(url);
    res.json({ ok: true, usages });
  } catch (err) {
    console.error("GET /api/admin/media/usage failed:", err);
    res.status(500).json({ error: "Failed to inspect media usage." });
  }
});

adminOpsRouter.get("/admin/activity-logs", requireStaffPermission("activity"), async (_req: Request, res: Response) => {
  try {
    const [cafeLogs, aboutLogs, revisions] = await Promise.all([
      query(
        `SELECT id::text, actor, action, entity_type, entity_id, details_json, created_at, 'Cafe CMS' AS source_area
         FROM cafe_audit_logs
         ORDER BY created_at DESC LIMIT 25`
      ).catch(() => ({ rows: [] })),
      query(
        `SELECT id::text, actor, action, entity_type, entity_id, details_json, created_at, 'About CMS' AS source_area
         FROM about_audit_logs
         ORDER BY created_at DESC LIMIT 25`
      ).catch(() => ({ rows: [] })),
      query(
        `SELECT id::text, editor_name AS actor, 'PUBLISH_REVISION' AS action, page_key AS entity_type, ('#' || revision_number)::text AS entity_id, jsonb_build_object('summary', summary) AS details_json, created_at, 'CMS Publish' AS source_area
         FROM cms_revisions
         ORDER BY created_at DESC LIMIT 25`
      ).catch(() => ({ rows: [] })),
    ]);

    const merged = [...cafeLogs.rows, ...aboutLogs.rows, ...revisions.rows]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 60);

    res.json({ ok: true, logs: merged });
  } catch (err) {
    console.error("GET /api/admin/activity-logs failed:", err);
    res.status(500).json({ error: "Failed to load activity history." });
  }
});
