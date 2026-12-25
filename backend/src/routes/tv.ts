import { Request, Response, Router } from "express";
import { query } from "../db";
import {
  expireStalePendingBookings,
  formatTime12h,
  generateTimeWindows,
  getIstParts,
  minutesToHHMM,
  parseTimeToMinutes,
} from "../services/bookingHelpers";
import {
  getCanonicalTurfResource,
  getTurfConfig,
  loadBlockedIntervalsForOperatingDate,
  offsetToIstTimestamp,
  resolveEffectiveDayRules,
} from "../services/turfEngine";

export const tvRouter = Router();

interface TvServiceFlag {
  mode: "LIVE" | "COMING_SOON";
  label?: string;
  note?: string;
}

interface TvDisplayConfig {
  animation: { enabled: boolean; url: string; seconds: number };
  boardTitle?: string;
  turfNote?: string;
  poolNote?: string;
  bookingQrUrl: string;
  bookingQrLabel: string;
  bookingQrSubtext: string;
  services: {
    turf: TvServiceFlag;
    pool: TvServiceFlag;
    coworking: TvServiceFlag;
    banquet: TvServiceFlag;
    cafe: TvServiceFlag;
  };
}

const DEFAULT_TV_CONFIG: TvDisplayConfig = {
  animation: {enabled:true,url:"/tv-mascot.webm",seconds:18},
  boardTitle: "Porunai Sports & Recreation Club · Tirunelveli",
  turfNote: "Football · Cricket · Volleyball · Non-marking shoes only",
  poolNote: "Shower & proper swimwear compulsory",
  bookingQrUrl: "/book-now",
  bookingQrLabel: "Scan to Book Online",
  bookingQrSubtext: "Book Turf & Pool Slots Instantly",
  services: {
    turf: { mode: "LIVE" },
    pool: { mode: "LIVE" },
    coworking: {
      mode: "COMING_SOON",
      label: "Coming Soon",
      note: "Premium desks, meeting rooms & high-speed Wi-Fi",
    },
    banquet: {
      mode: "COMING_SOON",
      label: "Coming Soon",
      note: "Grand events, private dining & acoustic hall",
    },
    cafe: {
      mode: "COMING_SOON",
      label: "Coming Soon",
      note: "Fresh menu, club lounge & viewing deck",
    },
  },
};

function validAnimation(a: TvDisplayConfig["animation"]) {
  if(typeof a.enabled !== "boolean" || !Number.isInteger(a.seconds) || a.seconds<8 || a.seconds>60 || typeof a.url!=="string" || a.url.length>2048) return false;
  if (!a.url) return !a.enabled;
  if(a.url==="/tv-mascot.webm") return true;
  if(!/\.webm$/i.test(a.url)) return false;
  try {
    const url=new URL(a.url,"https://local.invalid");
    return (a.url.startsWith("/uploads/") && url.pathname.startsWith("/uploads/") && url.origin==="https://local.invalid") ||
      (!!process.env.SUPABASE_URL && url.origin===new URL(process.env.SUPABASE_URL).origin && url.pathname.startsWith("/storage/v1/object/public/"));
  } catch { return false; }
}

function mergeTvConfig(raw: unknown): TvDisplayConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_TV_CONFIG;
  const r = raw as Partial<TvDisplayConfig>;
  return {
    animation: r.animation && validAnimation(r.animation) ? r.animation : DEFAULT_TV_CONFIG.animation,
    boardTitle: String(r.boardTitle || DEFAULT_TV_CONFIG.boardTitle),
    turfNote: String(r.turfNote || DEFAULT_TV_CONFIG.turfNote),
    poolNote: String(r.poolNote || DEFAULT_TV_CONFIG.poolNote),
    bookingQrUrl: String(r.bookingQrUrl || DEFAULT_TV_CONFIG.bookingQrUrl),
    bookingQrLabel: String(r.bookingQrLabel || DEFAULT_TV_CONFIG.bookingQrLabel),
    bookingQrSubtext: String(r.bookingQrSubtext || DEFAULT_TV_CONFIG.bookingQrSubtext),
    services: {
      turf: { ...DEFAULT_TV_CONFIG.services.turf, ...(r.services?.turf || {}) },
      pool: { ...DEFAULT_TV_CONFIG.services.pool, ...(r.services?.pool || {}) },
      coworking: { ...DEFAULT_TV_CONFIG.services.coworking, ...(r.services?.coworking || {}) },
      banquet: { ...DEFAULT_TV_CONFIG.services.banquet, ...(r.services?.banquet || {}) },
      cafe: { ...DEFAULT_TV_CONFIG.services.cafe, ...(r.services?.cafe || {}) },
    },
  };
}

// Shared source for the lobby display and the public home summary.
async function loadTvStatus() {
    await expireStalePendingBookings();
    const ist = getIstParts();
    const todayIso = ist.dateStr;
    const nowMins = ist.totalMinutes;

    const { rows: cfgRows } = await query<{ content_json: unknown }>(
      `SELECT content_json FROM cms_sections WHERE page_key = 'tv_display' AND section_key = 'config' LIMIT 1`
    );
    const config = mergeTvConfig(cfgRows[0]?.content_json);

    // 1. Turf Live Slots for today (includes ongoing slot + upcoming slots)
    const turfCfg = await getTurfConfig("PUBLISHED");
    const turfRes = await getCanonicalTurfResource();
    const turfRules = await resolveEffectiveDayRules(todayIso, turfCfg, []);
    const turfSlots: Array<{
      startTime: string;
      endTime: string;
      label: string;
      status: "AVAILABLE" | "ONGOING" | "HELD" | "BOOKED" | "CLOSED";
      isOngoing: boolean;
      remainingMins: number | null;
      reason: string | null;
      bookingState: "AVAILABLE" | "HELD" | "BOOKED" | "CLOSED";
    }> = [];

    if (!turfRules.isClosed && turfRes) {
      const blocked = await loadBlockedIntervalsForOperatingDate(
        todayIso,
        turfRes.id,
        turfRules.openTimeMins,
        turfRules.closeTimeMins,
        []
      );
      const duration = Math.max(1, Number(turfCfg.fixed_duration_mins || 75));
      for (
        let start = turfRules.openTimeMins;
        start + duration <= turfRules.closeTimeMins;
        start += duration
      ) {
        const end = start + duration;
        // Skip slots that have completely ended
        if (end <= nowMins) {
          continue;
        }
        const isOngoing = start <= nowMins && nowMins < end;
        const remainingMins = isOngoing ? Math.max(1, end - nowMins) : null;
        const hhmm = minutesToHHMM(start);
        const endHhmm = minutesToHHMM(end);

        const sAt = offsetToIstTimestamp(todayIso, start).epochMs;
        const eAt = offsetToIstTimestamp(todayIso, end).epochMs;
        const conflict = blocked.find((b) => {
          const bs = new Date(b.startAtIso).getTime();
          const be = new Date(b.endAtIso).getTime();
          return sAt < be && eAt > bs;
        });

        let status: "AVAILABLE" | "ONGOING" | "HELD" | "BOOKED" | "CLOSED" = "AVAILABLE";
        let reason: string | null = null;
        if (isOngoing) {
          status = "ONGOING";
          reason = conflict ? conflict.label || "In Play" : "Live Window";
        } else if (conflict) {
          status = conflict.kind === "MAINTENANCE" ? "CLOSED" : conflict.kind === "HELD" ? "HELD" : "BOOKED";
          reason = conflict.label || (status === "HELD" ? "Held" : "Reserved");
        }

        turfSlots.push({
          startTime: hhmm,
          endTime: endHhmm,
          label: `${formatTime12h(hhmm)} – ${formatTime12h(endHhmm)}`,
          status,
          isOngoing,
          remainingMins,
          reason,
          bookingState: conflict
            ? conflict.kind === "MAINTENANCE" ? "CLOSED" : conflict.kind === "HELD" ? "HELD" : "BOOKED"
            : "AVAILABLE",
        });
      }
    }

    const currentTurfSlot = turfSlots.find((s) => s.isOngoing) || null;

    // 2. Swimming Pool Live Sessions for today (includes ongoing session + upcoming)
    const [poolResRows, poolSchedRows, poolSlotRows] = await Promise.all([
      query<{ id: string; capacity: number }>(
        `SELECT id, capacity FROM service_resources WHERE service_slug = 'pool' AND is_active = TRUE`
      ),
      query<{ open_hour: number; close_hour: number; slot_duration_mins: number }>(
        `SELECT open_hour, close_hour, slot_duration_mins FROM facility_schedules WHERE service_slug = 'pool' LIMIT 1`
      ),
      query<{ start_time: string; slot_status: string; guest_count: number }>(
        `SELECT bs.start_time, bs.slot_status, bs.guest_count
         FROM booking_slots bs
         JOIN service_resources sr ON sr.id = bs.resource_id
         WHERE sr.service_slug = 'pool'
           AND bs.booking_date = $1::date
           AND bs.slot_status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'BLOCKED_ADMIN')`,
        [todayIso]
      ),
    ]);

    const totalPoolCapacity =
      poolResRows.rows.reduce((sum, r) => sum + Number(r.capacity || 0), 0);
    const sched = poolSchedRows.rows[0] || {
      open_hour: 6,
      close_hour: 21,
      slot_duration_mins: 60,
    };
    const poolWindows = generateTimeWindows(
      Number(sched.open_hour || 6),
      Number(sched.close_hour || 21),
      Number(sched.slot_duration_mins || 60)
    );

    const poolSessions = poolWindows
      .filter((w) => parseTimeToMinutes(w.end_time) > nowMins)
      .map((w) => {
        const startMins = parseTimeToMinutes(w.start_time);
        const endMins = parseTimeToMinutes(w.end_time);
        const isOngoing = startMins <= nowMins && nowMins < endMins;
        const remainingMins = isOngoing ? Math.max(1, endMins - nowMins) : null;

        const matching = poolSlotRows.rows.filter(
          (b) => String(b.start_time).slice(0, 5) === w.start_time
        );
        const isAdminBlocked = !totalPoolCapacity || matching.some((m) => m.slot_status === "BLOCKED_ADMIN");
        const bookedCount = matching.reduce((sum, m) => sum + Number(m.guest_count || 1), 0);
        const openSpots = isAdminBlocked ? 0 : Math.max(0, totalPoolCapacity - bookedCount);
        const hasPending = matching.some((m) => m.slot_status === "PENDING");
        const status: "AVAILABLE" | "ONGOING" | "HELD" | "BOOKED" | "CLOSED" = isAdminBlocked
          ? "CLOSED"
          : isOngoing
            ? "ONGOING"
            : openSpots === 0
              ? hasPending
                ? "HELD"
                : "BOOKED"
              : "AVAILABLE";

        return {
          startTime: w.start_time,
          endTime: w.end_time,
          label: `${formatTime12h(w.start_time)} – ${formatTime12h(w.end_time)}`,
          openSpots,
          totalCapacity: totalPoolCapacity,
          status,
          isOngoing,
          remainingMins,
        };
      });

    const currentSession = poolSessions.find((s) => s.isOngoing) || poolSessions[0] || null;
    const openSpotsNow = currentSession ? currentSession.openSpots : 0;

    // 3. Optional Phase-2 LIVE services (Coworking, Banquet, Cafe)
    let coworkingData: {
      spaces: Array<{
        name: string;
        totalCapacity: number;
        openCount: number;
        status: "AVAILABLE" | "BOOKED";
      }>;
    } | null = null;
    if (config.services.coworking.mode === "LIVE") {
      const { rows: cwRows } = await query<{ id: string; name: string; capacity: number }>(
        `SELECT id, name, capacity FROM service_resources WHERE service_slug = 'coworking' AND is_active = TRUE ORDER BY name ASC LIMIT 6`
      );
      const { rows: cwBooked } = await query<{ resource_id: string; used: number }>(
        `SELECT bs.resource_id, COALESCE(SUM(bs.guest_count), 0)::int AS used
         FROM booking_slots bs
         JOIN service_resources sr ON sr.id = bs.resource_id
         WHERE sr.service_slug = 'coworking'
           AND bs.booking_date = $1::date
           AND bs.slot_status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN')
         GROUP BY bs.resource_id`,
        [todayIso]
      );
      const usedMap = new Map(cwBooked.map((r) => [r.resource_id, Number(r.used || 0)]));
      coworkingData = {
        spaces: cwRows.map((sp) => {
          const cap = Number(sp.capacity || 1);
          const openCount = Math.max(0, cap - (usedMap.get(sp.id) || 0));
          return {
            name: sp.name,
            totalCapacity: cap,
            openCount,
            status: openCount > 0 ? "AVAILABLE" : "BOOKED",
          };
        }),
      };
    }

    let banquetData: { todayReserved: boolean; sessionCount: number; headline: string } | null = null;
    if (config.services.banquet.mode === "LIVE") {
      const { rows: bqRows } = await query<{ cnt: number }>(
        `SELECT COUNT(*)::int AS cnt FROM banquet_enquiries WHERE event_date = $1::text AND UPPER(status) = 'CONFIRMED'`,
        [todayIso]
      );
      const cnt = Number(bqRows[0]?.cnt || 0);
      banquetData = {
        todayReserved: cnt > 0,
        sessionCount: cnt,
        headline: cnt > 0 ? "Private Event Reserved Today" : "Available for Bookings & Walkthroughs",
      };
    }

    let cafeData: { statusLabel: string; hoursLabel: string; specialNote: string } | null = null;
    if (config.services.cafe.mode === "LIVE") {
      cafeData = {
        statusLabel: "OPEN NOW",
        hoursLabel: "6:00 AM – 10:30 PM",
        specialNote: "Match-day refreshments, cold brews & recovery bowls",
      };
    }

    return {
      date: todayIso,
      generatedAt: new Date().toISOString(),
      config,
      turf: {
        closed: turfRules.isClosed,
        closureReason: turfRules.closureReason || null,
        arenaName: turfRes?.name || "Porunai Turf",
        availableCount: turfSlots.filter((s) => s.status === "AVAILABLE").length,
        totalCount: turfSlots.length,
        currentSlot: currentTurfSlot,
        slots: turfSlots,
      },
      pool: {
        totalCapacity: totalPoolCapacity,
        openSpotsNow,
        currentSession,
        currentSessionLabel: currentSession ? currentSession.label : "Next Session Tomorrow",
        sessions: poolSessions,
      },
      coworking: coworkingData,
      banquet: banquetData,
      cafe: cafeData,
    };
}

// Public read-only Lobby TV status feed
tvRouter.get("/tv", async (_req: Request, res: Response) => {
  try {
    const data = await loadTvStatus();
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.json(data);
  } catch (err) {
    console.error("GET /api/tv failed:", err);
    res.status(500).json({ error: "Failed to load Lobby TV status." });
  }
});

type HomeAvailability = {
  date: string;
  updatedAt: string;
  turf: { live: boolean; closed: boolean; available: number; total: number; next: string | null; slots: HomeSlot[] };
  pool: { live: boolean; spots: number; capacity: number; session: string | null; ongoing: boolean; slots: HomeSlot[] };
  coworking: { live: boolean; available: number | null; capacity: number | null };
  banquet: { live: boolean };
  cafe: { live: boolean; hours: string | null; open: boolean | null };
};

type HomeSlot = {
  time: string;
  state: "AVAILABLE" | "BOOKED" | "HELD" | "CLOSED" | "ONGOING";
  spots?: number;
  ongoing?: boolean;
  remainingMins?: number | null;
};

let homeCache: { expires: number; data: HomeAvailability } | null = null;
let homePending: Promise<HomeAvailability> | null = null;

async function getHomeCafeHours(date: string, minutes: number): Promise<{ hours: string | null; open: boolean | null }> {
  const day = new Date(date + "T00:00:00Z").getUTCDay();
  const [schedule, closure] = await Promise.all([
    query<{ day_of_week: number; is_closed: boolean; periods_json: unknown }>(
      `SELECT day_of_week, is_closed, periods_json FROM cafe_operating_hours
       WHERE scope = 'PUBLISHED' AND day_of_week IN ($1, $2)`, [day, (day + 6) % 7]
    ),
    query(`SELECT 1 FROM cafe_closed_dates WHERE scope = 'PUBLISHED' AND closed_date = $1::date LIMIT 1`, [date]),
  ]);
  if (closure.rows.length) return { hours: "Closed today", open: false };
  const today = schedule.rows.find(row => row.day_of_week === day);
  if (!today) return { hours: null, open: null };
  function periods(row: { is_closed: boolean; periods_json: unknown } | undefined) {
    if (!row || row.is_closed || !Array.isArray(row.periods_json)) return [];
    return row.periods_json.filter((p): p is { open: string; close: string } =>
      p && /^([01]\d|2[0-3]):[0-5]\d$/.test(String(p.open)) &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(String(p.close))
    );
  }
  const current = periods(today);
  const previous = periods(schedule.rows.find(row => row.day_of_week === (day + 6) % 7));
  const open = current.some(p => {
    const start = parseTimeToMinutes(p.open), end = parseTimeToMinutes(p.close);
    return end > start ? minutes >= start && minutes < end : end < start && minutes >= start;
  }) || previous.some(p => parseTimeToMinutes(p.close) < parseTimeToMinutes(p.open) && minutes < parseTimeToMinutes(p.close));
  const hours = current.length
    ? current.map(p => `${formatTime12h(p.open)} – ${formatTime12h(p.close)}`).join(" / ")
    : today.is_closed ? "Closed today" : null;
  return { hours, open: current.length || previous.length || today.is_closed ? open : null };
}

async function loadHomeAvailability(): Promise<HomeAvailability> {
  const tv = await loadTvStatus();
  const live = (key: keyof TvDisplayConfig["services"]) => tv.config.services[key].mode === "LIVE";
  const next = tv.turf.slots.find(s => s.status === "AVAILABLE" && !s.isOngoing);
  const session = tv.pool.currentSession;
  const ist = getIstParts();
  const cafeHours = live("cafe") ? await getHomeCafeHours(ist.dateStr, ist.totalMinutes) : { hours: null, open: null };
  let desks: { available: number; capacity: number } | null = null;
  if (live("coworking")) {
    const { rows } = await query<{ capacity: number; used: number }>(
      `SELECT sr.capacity, COALESCE(SUM(CASE WHEN bs.is_exclusive OR bs.slot_status = 'BLOCKED_ADMIN'
          THEN sr.capacity ELSE bs.guest_count END), 0)::int AS used
       FROM service_resources sr
       LEFT JOIN booking_slots bs ON bs.resource_id = sr.id
         AND bs.booking_date = $1::date
         AND bs.slot_status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'BLOCKED_ADMIN')
         AND (split_part(bs.start_time, ':', 1)::int * 60 + split_part(bs.start_time, ':', 2)::int) <= $2
         AND (split_part(bs.end_time, ':', 1)::int * 60 + split_part(bs.end_time, ':', 2)::int) > $2
       WHERE sr.service_slug IN ('coworking', 'cowork') AND sr.is_active = TRUE
       GROUP BY sr.id, sr.capacity`,
      [ist.dateStr, ist.totalMinutes]
    );
    desks = rows.reduce((sum, row) => {
      const capacity = Math.max(0, Number(row.capacity || 0));
      return { capacity: sum.capacity + capacity, available: sum.available + Math.max(0, capacity - Number(row.used || 0)) };
    }, { capacity: 0, available: 0 });
  }
  return {
    date: tv.date,
    updatedAt: tv.generatedAt,
    turf: { live: live("turf"), closed: tv.turf.closed, available: tv.turf.availableCount,
      total: tv.turf.totalCount, next: next?.label || null,
      slots: tv.turf.slots.map(s => ({
        time: s.label,
        state: s.isOngoing && s.bookingState === "AVAILABLE" ? "ONGOING" : s.bookingState,
        ongoing: s.isOngoing,
        remainingMins: s.remainingMins,
      })) },
    pool: { live: live("pool"), spots: session?.openSpots || 0, capacity: session?.totalCapacity || 0,
      session: session?.label || null, ongoing: Boolean(session?.isOngoing),
      slots: tv.pool.sessions.map(s => ({
        time: s.label,
        state: s.status === "CLOSED" ? "CLOSED" : s.status === "HELD" ? "HELD" : s.openSpots === 0 ? "BOOKED" : s.isOngoing ? "ONGOING" : "AVAILABLE",
        spots: s.openSpots,
        ongoing: s.isOngoing,
        remainingMins: s.remainingMins,
      })) },
    coworking: { live: live("coworking"), available: desks?.available ?? null, capacity: desks?.capacity ?? null },
    banquet: { live: live("banquet") },
    cafe: { live: live("cafe"), ...cafeHours },
  };
}

tvRouter.get("/home/availability", async (_req: Request, res: Response) => {
  try {
    if (!homeCache || homeCache.expires <= Date.now()) {
      if (!homePending) {
        homePending = loadHomeAvailability().then(data => {
          homeCache = { data, expires: Date.now() + 20_000 };
          return data;
        }).finally(() => { homePending = null; });
      }
      await homePending;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(homeCache!.data);
  } catch (err) {
    console.error("GET /api/home/availability failed:", err);
    res.status(503).json({ error: "Availability temporarily unavailable." });
  }
});

// Admin: Update Lobby TV configuration
tvRouter.put("/admin/tv/config", async (req: Request, res: Response) => {
  try {
    const role=(req as Request & {staffUser?:{role:string}}).staffUser?.role || "";
    if(!/^super[\s_]*admin$/i.test(role)){res.status(403).json({error:"Super Admin access required."});return;}
    if(!req.body?.animation || !validAnimation(req.body.animation)){
      res.status(400).json({error:"Choose an uploaded WebM and a travel time between 8 and 60 seconds."});return;
    }
    const nextConfig = mergeTvConfig(req.body);
    const qrUrl = nextConfig.bookingQrUrl.trim();
    if (qrUrl.length>512 || !/^(https?:\/\/|\/(?!\/))/i.test(qrUrl)) {
      res.status(400).json({ error: "QR URL must start with https://, http://, or /." });
      return;
    }

    const { rows } = await query(
      `INSERT INTO cms_sections (page_key, section_key, content_json, is_visible, updated_at)
       VALUES ('tv_display', 'config', $1::jsonb, true, NOW())
       ON CONFLICT (page_key, section_key)
       DO UPDATE SET content_json = EXCLUDED.content_json, updated_at = NOW()
       RETURNING content_json, updated_at`,
      [JSON.stringify(nextConfig)]
    );

    res.json({ ok: true, config: rows[0]?.content_json || nextConfig });
  } catch (err) {
    console.error("PUT /api/admin/tv/config failed:", err);
    res.status(500).json({ error: "Failed to save Lobby TV config." });
  }
});
