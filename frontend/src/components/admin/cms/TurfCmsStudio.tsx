"use client";
import {staffFetch} from '../staffFetch';

import { API_BASE_URL } from "@/lib/api";
import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  Image as ImageIcon,
  Languages,
  Loader2,
  MessageCircle,
  RefreshCw,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { TurfConfigData } from "@/components/client/turf/turfData";
import { useToast } from "@/components/shared/ToastContext";
import { formatBytes, prepareUploadPayload } from "@/lib/mediaCompress";

const API_BASE = API_BASE_URL;

type CmsStudioTab = "booking_ui" | "mascot" | "hero" | "whatsapp" | "media" | "split_footer";

interface MediaAssetRow {
  id: string;
  url: string;
  filename: string;
  section_tag: string;
  alt_text: string;
  is_protected: boolean;
  created_at: string;
}

const DEFAULT_BOOKING_UI: Record<string, string> = {
  headingEn: "Book Porunai Turf",
  headingTa: "பொருநை டர்ஃப் முன்பதிவு",
  subheadingEn: "One unified arena for Football, Cricket & Volleyball. Live availability & instant QR pass.",
  subheadingTa: "ஃபுட்பால், கிரிக்கெட் மற்றும் வாலிபால் விளையாட்டுகளுக்கு ஒரே மைதானம். உடனடி QR அனுமதி.",
  sportStageTitleEn: "Select Sport",
  sportStageTitleTa: "விளையாட்டைத் தேர்ந்தெடுக்கவும்",
  dateTimeStageTitleEn: "Date & Time",
  dateTimeStageTitleTa: "தேதி & நேரம்",
  reviewStageTitleEn: "Review & Payment",
  reviewStageTitleTa: "சரிபார்ப்பு & கட்டணம்",
  calendarLabelEn: "Choose Date",
  calendarLabelTa: "தேதியைத் தேர்ந்தெடுக்கவும்",
  durationDescEn: "Standard session is configured via Booking Settings",
  durationDescTa: "அமைப்புகளின் படி விளையாட்டு நேரம் நிர்ணயிக்கப்படும்",
  availabilityAvailableEn: "Available",
  availabilityAvailableTa: "கிடைக்கிறது",
  availabilityBookedEn: "Booked",
  availabilityBookedTa: "முன்பதிவு செய்யப்பட்டது",
  availabilityHeldEn: "Temporarily Held",
  availabilityHeldTa: "தற்காலிகமாக நிறுத்தி வைக்கப்பட்டுள்ளது",
  instructionsEn: "Arrive 10 minutes before kick-off. Non-marking turf shoes or studs recommended.",
  instructionsTa: "ஆட்டத்திற்கு 10 நிமிடங்கள் முன்பாக வரவும். டர்ஃப் காலணிகள் அணியவும்.",
  termsEn: "Cancellations up to 4 hours prior qualify for refund per club policy.",
  termsTa: "4 மணி நேரத்திற்கு முன் ரத்து செய்தால் விதிமுறைகளின்படி பணம் திரும்பப் பெறலாம்.",
  summaryHeadingEn: "Your Reservation",
  summaryHeadingTa: "உங்கள் முன்பதிவு சுருக்கம்",
  paymentNoteEn: "10-minute slot hold while completing secure Razorpay payment.",
  paymentNoteTa: "பாதுகாப்பான கட்டணத்திற்கு 10 நிமிட இடம் ஒதுக்கீடு.",
  confirmationMsgEn: "Booking confirmed! Present your QR pass at the Turf gate.",
  confirmationMsgTa: "முன்பதிவு உறுதிசெய்யப்பட்டது! நுழைவு வாயிலில் QR குறியீட்டைக் காட்டவும்.",
  emptyStateEn: "No open slots remaining for this date. Try another date on the calendar.",
  emptyStateTa: "இந்தத் தேதியில் நேரங்கள் இல்லை. வேறு தேதியைத் தேர்ந்தெடுக்கவும்.",
  errorConflictEn: "This timing has just been booked. Please choose another available time.",
  errorConflictTa: "இந்த நேரம் இப்போதுதான் முன்பதிவு செய்யப்பட்டது. வேறு நேரத்தைத் தேர்ந்தெடுக்கவும்.",
  continueBtnEn: "Continue",
  continueBtnTa: "தொடரவும்",
  backBtnEn: "Back",
  backBtnTa: "பின்செல்",
  confirmBtnEn: "Confirm & Pay",
  confirmBtnTa: "உறுதி செய்து பணம் செலுத்து",
};

const BILINGUAL_FIELD_GROUPS: {
  title: string;
  pairs: { enKey: string; taKey: string; label: string; multiline?: boolean }[];
}[] = [
  {
    title: "Booking Header & Stages",
    pairs: [
      { enKey: "headingEn", taKey: "headingTa", label: "Booking Section Heading" },
      { enKey: "subheadingEn", taKey: "subheadingTa", label: "Supporting Subheading", multiline: true },
      { enKey: "sportStageTitleEn", taKey: "sportStageTitleTa", label: "Stage 1 Title (Sport)" },
      { enKey: "dateTimeStageTitleEn", taKey: "dateTimeStageTitleTa", label: "Stage 2 Title (Date & Time)" },
      { enKey: "reviewStageTitleEn", taKey: "reviewStageTitleTa", label: "Stage 3 Title (Review & Payment)" },
    ],
  },
  {
    title: "Calendar, Duration & Availability Labels",
    pairs: [
      { enKey: "calendarLabelEn", taKey: "calendarLabelTa", label: "Calendar Button Label" },
      { enKey: "durationDescEn", taKey: "durationDescTa", label: "Duration Description Note" },
      { enKey: "availabilityAvailableEn", taKey: "availabilityAvailableTa", label: "Status: Available" },
      { enKey: "availabilityBookedEn", taKey: "availabilityBookedTa", label: "Status: Booked" },
      { enKey: "availabilityHeldEn", taKey: "availabilityHeldTa", label: "Status: Temporarily Held" },
    ],
  },
  {
    title: "Instructions, Terms, Summary & Payment",
    pairs: [
      { enKey: "instructionsEn", taKey: "instructionsTa", label: "Arrival & Footwear Instructions", multiline: true },
      { enKey: "termsEn", taKey: "termsTa", label: "Terms & Cancellation Policy", multiline: true },
      { enKey: "summaryHeadingEn", taKey: "summaryHeadingTa", label: "Reservation Summary Heading" },
      { enKey: "paymentNoteEn", taKey: "paymentNoteTa", label: "Payment Hold Note" },
    ],
  },
  {
    title: "Buttons, Confirmations & Empty/Error States",
    pairs: [
      { enKey: "continueBtnEn", taKey: "continueBtnTa", label: "Continue Button" },
      { enKey: "backBtnEn", taKey: "backBtnTa", label: "Back Button" },
      { enKey: "confirmBtnEn", taKey: "confirmBtnTa", label: "Confirm & Pay Button" },
      { enKey: "confirmationMsgEn", taKey: "confirmationMsgTa", label: "Booking Confirmation Message", multiline: true },
      { enKey: "emptyStateEn", taKey: "emptyStateTa", label: "Empty Slots Message", multiline: true },
      { enKey: "errorConflictEn", taKey: "errorConflictTa", label: "Conflict Error Message", multiline: true },
    ],
  },
];

export default function TurfCmsStudio() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<CmsStudioTab>("booking_ui");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // CMS sections
  const [bookingUi, setBookingUi] = useState<Record<string, string>>(DEFAULT_BOOKING_UI);
  const [bookingUiVisible, setBookingUiVisible] = useState(true);

  const [heroFields, setHeroFields] = useState<Record<string, string>>({
    heroTitle: "ONE TURF. THREE SPORTS.",
    heroTamil: "பொருநை விளையாட்டு மைதானம்",
    heroSubcopy:
      "FIFA-grade shock-pad turf shared seamlessly across Football, Cricket & Volleyball from 6 AM to 2 AM.",
    heroPrimaryCta: "Book Porunai Turf",
    heroSecondaryCta: "Explore Turf Layers",
  });
  const [heroVisible, setHeroVisible] = useState(true);

  const [splitFields, setSplitFields] = useState<Record<string, string>>({
    splitEyebrow: "Squad Bill Splitter",
    splitTitle: "Split the session fairly across players",
    mateEyebrow: "Find Teammates",
    mateTitle: "Fill your squad before kick-off",
  });
  const [footerFields, setFooterFields] = useState<Record<string, string>>({
    footAddress: "Porunai Sports & Recreation Club, Tirunelveli",
    footPhone: "+91 98421 00000",
    footHours: "06:00 AM – 02:00 AM Next Day",
    footCopyright: "© Porunai Sports & Recreation Club",
  });

  // Mascot (stored cleanly inside turf_config)
  const [publishedConfig, setPublishedConfig] = useState<TurfConfigData | null>(null);
  const [mascotVisible, setMascotVisible] = useState(true);
  const [mascotAnim, setMascotAnim] = useState(true);
  const [mascotUrl, setMascotUrl] = useState("/images/mascot/turf-mascot.png");
  const [uploadingMascot, setUploadingMascot] = useState(false);

  // WhatsApp Template
  const [waBody, setWaBody] = useState(
    "Hi {{full_name}}, your Porunai Turf ({{sport}}) session on {{booking_date}} ({{start_time}} – {{end_time}}) is confirmed! Amount: ₹{{total_amount}} | Ref: {{booking_reference}} | Entry QR: {{qr_token}}"
  );
  const [waDispatchMode, setWaDispatchMode] = useState<"AUTO" | "MANUAL">("AUTO");

  // Media Assets
  const [mediaAssets, setMediaAssets] = useState<MediaAssetRow[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [newAssetAlt, setNewAssetAlt] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cmsRes, cfgRes, intRes, mediaRes] = await Promise.all([
        staffFetch(`${API_BASE}/api/turf/cms`),
        staffFetch(`${API_BASE}/api/admin/turf/config`),
        staffFetch(`${API_BASE}/api/admin/integrations`),
        staffFetch(`${API_BASE}/api/admin/turf/media`),
      ]);

      if (cmsRes.ok) {
        const cmsData = await cmsRes.json();
        const secs = cmsData.sections || {};
        if (secs.booking_ui) {
          const { is_visible, ...rest } = secs.booking_ui as Record<string, unknown>;
          setBookingUiVisible(is_visible !== false);
          setBookingUi({
            ...DEFAULT_BOOKING_UI,
            ...(Object.fromEntries(
              Object.entries(rest).map(([k, v]) => [k, String(v ?? "")])
            )),
          });
        }
        if (secs.hero) {
          const { is_visible, ...rest } = secs.hero as Record<string, unknown>;
          setHeroVisible(is_visible !== false);
          setHeroFields((prev) => ({
            ...prev,
            ...(Object.fromEntries(
              Object.entries(rest).map(([k, v]) => [k, String(v ?? "")])
            )),
          }));
        }
        if (secs.split) {
          const { is_visible: _v, ...rest } = secs.split as Record<string, unknown>;
          setSplitFields((prev) => ({
            ...prev,
            ...(Object.fromEntries(
              Object.entries(rest).map(([k, v]) => [k, String(v ?? "")])
            )),
          }));
        }
        if (secs.footer) {
          const { is_visible: _v, ...rest } = secs.footer as Record<string, unknown>;
          setFooterFields((prev) => ({
            ...prev,
            ...(Object.fromEntries(
              Object.entries(rest).map(([k, v]) => [k, String(v ?? "")])
            )),
          }));
        }
      }

      if (cfgRes.ok) {
        const cfgData = await cfgRes.json();
        const pub = cfgData.published as TurfConfigData | undefined;
        if (pub) {
          setPublishedConfig(pub);
          setMascotVisible(pub.mascot_visible);
          setMascotAnim(pub.mascot_animation_enabled);
          setMascotUrl(pub.mascot_image_url || "/images/mascot/turf-mascot.png");
        }
      }

      if (intRes.ok) {
        const intData = await intRes.json();
        const tpl = (intData.templates || []).find(
          (x: { service_slug: string; template_key: string }) =>
            x.service_slug === "turf" && x.template_key === "BOOKING_QR_CONFIRMATION"
        );
        if (tpl?.body_text) setWaBody(tpl.body_text);
        if (tpl?.dispatch_mode === "MANUAL" || tpl?.dispatch_mode === "AUTO") {
          setWaDispatchMode(tpl.dispatch_mode);
        }
      }

      if (mediaRes.ok) {
        const mData = await mediaRes.json();
        setMediaAssets(mData.assets || []);
      }
    } catch {
      showToast("Could not load CMS Studio data from backend.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const start=window.setTimeout(()=>{
    void loadAll();
    },60);
    return ()=>window.clearTimeout(start);
  }, [loadAll]);

  const saveCmsSection = async (
    sectionKey: string,
    contentJson: Record<string, string>,
    isVisible = true
  ) => {
    setSaving(true);
    try {
      const res = await staffFetch(`${API_BASE}/api/cms/turf/${sectionKey}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content_json: contentJson, is_visible: isVisible }),
      });
      if (!res.ok) throw new Error("Save failed");
      showToast(`${sectionKey.toUpperCase()} copy saved live to database.`, "success");
    } catch {
      showToast(`Failed to save ${sectionKey} CMS section.`, "error");
    } finally {
      setSaving(false);
    }
  };

  const uploadFileToServer = async (file: File, sectionTag: string, altText = "") => {
    const prepared = await prepareUploadPayload(file, true);
    const res = await staffFetch(`${API_BASE}/api/admin/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: prepared.filename, dataBase64: prepared.dataBase64 }),
    });
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");

    const fullUrl = data.url.startsWith("http") ? data.url : `${API_BASE}${data.url}`;
    await staffFetch(`${API_BASE}/api/admin/turf/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: fullUrl,
        filename: data.filename || prepared.filename,
        section_tag: sectionTag,
        alt_text: altText || file.name,
      }),
    });
    if (prepared.compressed) {
      showToast(
        `Compressed ${formatBytes(prepared.originalBytes)} → ${formatBytes(prepared.compressedBytes)} (${prepared.savingsPercent}% saved)`,
        "success"
      );
    }
    return fullUrl;
  };

  const saveMascotConfig = async () => {
    if (!publishedConfig) return;
    setSaving(true);
    try {
      const updated = {
        ...publishedConfig,
        mascot_visible: mascotVisible,
        mascot_animation_enabled: mascotAnim,
        mascot_image_url: mascotUrl,
      };
      const draftRes = await staffFetch(`${API_BASE}/api/admin/turf/config/draft`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (!draftRes.ok) throw new Error("Draft update failed");
      const pubRes = await staffFetch(`${API_BASE}/api/admin/turf/config/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ effectiveStrategy: "IMMEDIATE" }),
      });
      if (!pubRes.ok) throw new Error("Publish failed");
      showToast("Mascot settings published live to /turf.", "success");
      await loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to save mascot config.", "error");
    } finally {
      setSaving(false);
    }
  };

  const saveWhatsAppTemplate = async () => {
    setSaving(true);
    try {
      const res = await staffFetch(`${API_BASE}/api/admin/turf/whatsapp-template`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template_key: "BOOKING_QR_CONFIRMATION",
          body_text: waBody,
          dispatch_mode: waDispatchMode,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      showToast("Turf WhatsApp confirmation template saved.", "success");
    } catch {
      showToast("Could not save WhatsApp template.", "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteMediaAsset = async (asset: MediaAssetRow) => {
    if (asset.is_protected) {
      showToast("Protected shared asset cannot be deleted.", "error");
      return;
    }
    try {
      const res = await staffFetch(`${API_BASE}/api/admin/turf/media/${asset.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Cannot delete asset.", "error");
        return;
      }
      setMediaAssets((prev) => prev.filter((x) => x.id !== asset.id));
      showToast("Unused asset deleted.", "success");
    } catch {
      showToast("Delete failed.", "error");
    }
  };

  return (
    <div className="space-y-6 text-white">
      {/* Header */}
      <div className="rounded-3xl border border-white/15 bg-[#142D27]/75 backdrop-blur-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FED93C]/15 border border-[#FED93C]/35 px-3 py-1 text-[11px] font-bold text-[#FED93C]">
            <Languages className="w-3.5 h-3.5" /> Bilingual Turf CMS Studio (EN & TA)
          </div>
          <h2 className="text-xl font-bold mt-2">Customer Copy, Mascot, WhatsApp & Media</h2>
          <p className="text-xs text-[#ADC6BC] mt-0.5">
            Operational pricing, session duration, and operating hours live inside Booking Settings & Pricing — zero duplicate prices stored here.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1F19]/80 px-3 py-2 text-xs font-semibold text-[#ADC6BC] hover:text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Sync
          </button>
          <a
            href="/turf#book-slots"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FED93C] text-[#0B1F19] px-3.5 py-2 text-xs font-extrabold hover:brightness-105"
          >
            View Live Turf Page <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-[#0B1F19]/85 p-1.5">
        {(
          [
            ["booking_ui", "Booking Flow Copy (EN & TA)"],
            ["mascot", "Mascot & Animations"],
            ["hero", "Turf Hero Copy"],
            ["whatsapp", "WhatsApp Templates"],
            ["media", "Media Library"],
            ["split_footer", "Split-Bill & Footer"],
          ] as [CmsStudioTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === id
                ? "bg-[#FED93C] text-[#0B1F19]"
                : "text-[#ADC6BC] hover:text-white hover:bg-white/5"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-3xl border border-white/10 bg-[#142D27]/50 p-12 flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#FED93C]" />
          <span className="text-sm text-[#ADC6BC]">Loading CMS records...</span>
        </div>
      ) : (
        <>
          {/* BILINGUAL BOOKING UI COPY */}
          {activeTab === "booking_ui" && (
            <div className="rounded-3xl border border-white/15 bg-[#142D27]/70 backdrop-blur-xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Booking Interface English & Tamil Copy
                  </h3>
                  <p className="text-xs text-[#ADC6BC]">
                    Directly controls customer labels when toggling English / தமிழ் on `/turf`.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setBookingUiVisible((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      bookingUiVisible
                        ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                        : "border-rose-400/35 bg-rose-500/15 text-rose-200"
                    }`}
                  >
                    {bookingUiVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {bookingUiVisible ? "Visible" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveCmsSection("booking_ui", bookingUi, bookingUiVisible)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FED93C] text-[#0B1F19] px-5 py-2 text-xs font-extrabold hover:brightness-105 disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Publish Copy Live
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {BILINGUAL_FIELD_GROUPS.map((group) => (
                  <div
                    key={group.title}
                    className="rounded-2xl border border-white/10 bg-[#0B1F19]/65 p-5 space-y-4"
                  >
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FED93C]">
                      {group.title}
                    </h4>
                    <div className="space-y-3">
                      {group.pairs.map((p) => (
                        <div key={p.enKey} className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-[#ADC6BC]">
                              {p.label} (English)
                            </label>
                            {p.multiline ? (
                              <textarea
                                rows={2}
                                value={bookingUi[p.enKey] || ""}
                                onChange={(e) =>
                                  setBookingUi((prev) => ({ ...prev, [p.enKey]: e.target.value }))
                                }
                                className="mt-1 w-full rounded-xl border border-white/15 bg-[#142D27]/75 px-3 py-2 text-xs text-white focus:border-[#FED93C] outline-none"
                              />
                            ) : (
                              <input
                                type="text"
                                value={bookingUi[p.enKey] || ""}
                                onChange={(e) =>
                                  setBookingUi((prev) => ({ ...prev, [p.enKey]: e.target.value }))
                                }
                                className="mt-1 w-full rounded-xl border border-white/15 bg-[#142D27]/75 px-3 py-2 text-xs text-white focus:border-[#FED93C] outline-none"
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-[#ADC6BC]">
                              {p.label} (தமிழ்)
                            </label>
                            {p.multiline ? (
                              <textarea
                                rows={2}
                                value={bookingUi[p.taKey] || ""}
                                onChange={(e) =>
                                  setBookingUi((prev) => ({ ...prev, [p.taKey]: e.target.value }))
                                }
                                className="mt-1 w-full rounded-xl border border-white/15 bg-[#142D27]/75 px-3 py-2 text-xs text-white focus:border-[#FED93C] outline-none"
                              />
                            ) : (
                              <input
                                type="text"
                                value={bookingUi[p.taKey] || ""}
                                onChange={(e) =>
                                  setBookingUi((prev) => ({ ...prev, [p.taKey]: e.target.value }))
                                }
                                className="mt-1 w-full rounded-xl border border-white/15 bg-[#142D27]/75 px-3 py-2 text-xs text-white focus:border-[#FED93C] outline-none"
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MASCOT CONTROLS */}
          {activeTab === "mascot" && (
            <div className="rounded-3xl border border-white/15 bg-[#142D27]/70 backdrop-blur-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0B1F19]/80 p-6 flex flex-col items-center justify-center gap-4">
                {mascotUrl ? (
                  <img
                    src={mascotUrl}
                    alt="Porunai Turf Mascot"
                    className={`h-48 w-auto object-contain transition-transform ${
                      mascotAnim && mascotVisible ? "animate-pulse" : ""
                    }`}
                  />
                ) : (
                  <div className="h-48 flex items-center justify-center text-xs text-[#ADC6BC]">
                    No mascot asset selected
                  </div>
                )}
                <div className="flex flex-wrap gap-2 justify-center">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#FED93C] text-[#0B1F19] px-4 py-2 text-xs font-extrabold cursor-pointer hover:brightness-105">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingMascot ? "Uploading..." : "Upload / Replace"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingMascot(true);
                        try {
                          const url = await uploadFileToServer(file, "mascot", "Porunai Turf Mascot");
                          setMascotUrl(url);
                          showToast("Mascot uploaded. Click Save & Publish Mascot.", "success");
                        } catch {
                          showToast("Mascot upload failed.", "error");
                        } finally {
                          setUploadingMascot(false);
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setMascotUrl("/images/mascot/turf-mascot.png")}
                    className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#ADC6BC] hover:text-white"
                  >
                    Restore Default
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMascotVisible(false);
                      setMascotUrl("");
                    }}
                    className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#FED93C]" /> Mascot Visibility & Micro-Interactions
                </h3>
                <p className="text-xs text-[#ADC6BC]">
                  Positioned cleanly along the booking panel edge without obstructing inputs, slot cards, or mobile navigation. Respects user `prefers-reduced-motion`.
                </p>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0B1F19]/65 p-4">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <div className="text-sm font-bold text-white">Show Mascot on Turf Page</div>
                      <div className="text-[11px] text-[#ADC6BC]">
                        Toggle visibility on customer `/turf` booking flow
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={mascotVisible}
                      onChange={(e) => setMascotVisible(e.target.checked)}
                      className="accent-[#FED93C] w-5 h-5"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer border-t border-white/10 pt-3">
                    <div>
                      <div className="text-sm font-bold text-white">Interactive Animations Enabled</div>
                      <div className="text-[11px] text-[#ADC6BC]">
                        Gentle float + reactive bounce on sport selection, timing selection, and confirmation
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={mascotAnim}
                      onChange={(e) => setMascotAnim(e.target.checked)}
                      className="accent-[#FED93C] w-5 h-5"
                    />
                  </label>

                  <div className="border-t border-white/10 pt-3">
                    <label className="text-[11px] font-semibold text-[#ADC6BC]">
                      Mascot Image URL
                    </label>
                    <input
                      type="text"
                      value={mascotUrl}
                      onChange={(e) => setMascotUrl(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#142D27]/75 px-3 py-2 text-xs text-white focus:border-[#FED93C] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveMascotConfig()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FED93C] text-[#0B1F19] px-5 py-2.5 text-xs font-extrabold hover:brightness-105 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Save & Publish Mascot Settings
                </button>
              </div>
            </div>
          )}

          {/* HERO COPY */}
          {activeTab === "hero" && (
            <div className="rounded-3xl border border-white/15 bg-[#142D27]/70 backdrop-blur-xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-base font-bold">Turf Hero Section Copy</h3>
                  <p className="text-xs text-[#ADC6BC]">
                    Keep copy aligned with Porunai&apos;s single unified Turf arena.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHeroVisible((v) => !v)}
                  className="rounded-xl border border-white/15 bg-[#0B1F19]/80 px-3 py-1.5 text-xs font-semibold text-[#ADC6BC]"
                >
                  {heroVisible ? "Visible" : "Hidden"}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(heroFields).map(([k, v]) => (
                  <div key={k} className={k === "heroSubcopy" ? "md:col-span-2" : ""}>
                    <label className="text-[11px] font-semibold text-[#ADC6BC]">{k}</label>
                    {k === "heroSubcopy" ? (
                      <textarea
                        rows={2}
                        value={v}
                        onChange={(e) => setHeroFields((p) => ({ ...p, [k]: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-white/15 bg-[#0B1F19]/75 px-3 py-2 text-xs text-white focus:border-[#FED93C] outline-none"
                      />
                    ) : (
                      <input
                        type="text"
                        value={v}
                        onChange={(e) => setHeroFields((p) => ({ ...p, [k]: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-white/15 bg-[#0B1F19]/75 px-3 py-2 text-xs text-white focus:border-[#FED93C] outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCmsSection("hero", heroFields, heroVisible)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FED93C] text-[#0B1F19] px-5 py-2.5 text-xs font-extrabold hover:brightness-105"
              >
                <Save className="w-4 h-4" /> Save Hero Copy
              </button>
            </div>
          )}

          {/* WHATSAPP TEMPLATES */}
          {activeTab === "whatsapp" && (
            <div className="rounded-3xl border border-white/15 bg-[#142D27]/70 backdrop-blur-xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-[#FED93C]" /> Turf Booking Confirmation WhatsApp Template
                  </h3>
                  <p className="text-xs text-[#ADC6BC]">
                    Includes exact sport, actual start/end date, timing, paid amount, and secure QR token.
                  </p>
                </div>
                <select
                  value={waDispatchMode}
                  onChange={(e) => setWaDispatchMode(e.target.value as "AUTO" | "MANUAL")}
                  className="rounded-xl border border-white/15 bg-[#0B1F19] px-3 py-2 text-xs font-bold text-[#FED93C]"
                >
                  <option value="AUTO">Auto Dispatch</option>
                  <option value="MANUAL">Manual Trigger Only</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  "{{full_name}}",
                  "{{sport}}",
                  "{{booking_date}}",
                  "{{start_time}}",
                  "{{end_time}}",
                  "{{total_amount}}",
                  "{{booking_reference}}",
                  "{{qr_token}}",
                ].map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => setWaBody((prev) => `${prev} ${token}`)}
                    className="rounded-lg border border-[#FED93C]/30 bg-[#0B1F19]/80 px-2.5 py-1 text-[11px] font-mono text-[#FED93C] hover:bg-[#FED93C]/15"
                  >
                    + {token}
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                value={waBody}
                onChange={(e) => setWaBody(e.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-[#0B1F19]/80 p-4 text-sm text-white focus:border-[#FED93C] outline-none"
              />

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveWhatsAppTemplate()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FED93C] text-[#0B1F19] px-5 py-2.5 text-xs font-extrabold hover:brightness-105"
              >
                <Save className="w-4 h-4" /> Save WhatsApp Template
              </button>
            </div>
          )}

          {/* MEDIA LIBRARY */}
          {activeTab === "media" && (
            <div className="rounded-3xl border border-white/15 bg-[#142D27]/70 backdrop-blur-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#FED93C]" /> Protected Turf Media Library
                  </h3>
                  <p className="text-xs text-[#ADC6BC]">
                    Upload, preview, copy URLs, and manage unused assets. Protected shared club assets cannot be deleted.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Alt text for upload..."
                    value={newAssetAlt}
                    onChange={(e) => setNewAssetAlt(e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#0B1F19]/85 px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#FED93C] text-[#0B1F19] px-4 py-2 text-xs font-extrabold cursor-pointer hover:brightness-105">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingMedia ? "Uploading..." : "Upload Media"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingMedia(true);
                        try {
                          await uploadFileToServer(file, "turf_cms", newAssetAlt);
                          setNewAssetAlt("");
                          showToast("Media asset uploaded & registered.", "success");
                          await loadAll();
                        } catch {
                          showToast("Media upload failed.", "error");
                        } finally {
                          setUploadingMedia(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {mediaAssets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-xs text-[#ADC6BC]">
                  No uploaded assets in library yet. Upload an image above to register it here.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {mediaAssets.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-2xl border border-white/15 bg-[#0B1F19]/75 overflow-hidden flex flex-col"
                    >
                      <div className="h-36 bg-[#06130F] relative">
                        <img src={a.url} alt={a.alt_text || a.filename} className="w-full h-full object-cover" />
                        {a.is_protected && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#0B1F19]/90 border border-[#FED93C]/40 px-2 py-0.5 text-[10px] font-bold text-[#FED93C]">
                            <Shield className="w-3 h-3" /> Protected
                          </span>
                        )}
                      </div>
                      <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-xs font-bold text-white truncate">{a.filename}</div>
                          <div className="text-[11px] text-[#ADC6BC] truncate">
                            {a.section_tag} • {a.alt_text || "No alt text"}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(a.url);
                              showToast("Image URL copied.", "success");
                            }}
                            className="text-[11px] font-semibold text-[#FED93C] hover:underline"
                          >
                            Copy URL
                          </button>
                          <button
                            type="button"
                            disabled={a.is_protected}
                            onClick={() => void deleteMediaAsset(a)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300 disabled:opacity-40 hover:underline"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SPLIT BILL & FOOTER */}
          {activeTab === "split_footer" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-3xl border border-white/15 bg-[#142D27]/70 p-6 space-y-4">
                <h3 className="text-base font-bold">Split-Bill & Teammate Finder Copy</h3>
                {Object.entries(splitFields).map(([k, v]) => (
                  <div key={k}>
                    <label className="text-[11px] font-semibold text-[#ADC6BC]">{k}</label>
                    <input
                      type="text"
                      value={v}
                      onChange={(e) => setSplitFields((p) => ({ ...p, [k]: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#0B1F19]/80 px-3 py-2 text-xs text-white"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveCmsSection("split", splitFields, true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FED93C] text-[#0B1F19] px-4 py-2 text-xs font-extrabold"
                >
                  <Save className="w-3.5 h-3.5" /> Save Split Copy
                </button>
              </div>

              <div className="rounded-3xl border border-white/15 bg-[#142D27]/70 p-6 space-y-4">
                <h3 className="text-base font-bold">Turf Footer Copy</h3>
                {Object.entries(footerFields).map(([k, v]) => (
                  <div key={k}>
                    <label className="text-[11px] font-semibold text-[#ADC6BC]">{k}</label>
                    <input
                      type="text"
                      value={v}
                      onChange={(e) => setFooterFields((p) => ({ ...p, [k]: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#0B1F19]/80 px-3 py-2 text-xs text-white"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveCmsSection("footer", footerFields, true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FED93C] text-[#0B1F19] px-4 py-2 text-xs font-extrabold"
                >
                  <Save className="w-3.5 h-3.5" /> Save Footer Copy
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
