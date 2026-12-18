"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ExternalLink,
  Film,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ReelItem, ReelsGridCmsData } from "@/types/homeCms";
import { useToast } from "@/components/ui/ToastContext";

function getInstagramEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/instagram\.com\/(?:reel|reels|p)\/([a-zA-Z0-9_-]+)/i);
  if (!match) return null;
  return `https://www.instagram.com/reel/${match[1]}/embed/`;
}

function getYouTubeId(url?: string): string | null {
  if (!url) return null;
  const shorts = url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/i);
  if (shorts) return shorts[1];
  const watch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/i);
  if (watch) return watch[1];
  const shortLink = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/i);
  if (shortLink) return shortLink[1];
  const embed = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]+)/i);
  if (embed) return embed[1];
  return null;
}

function isDirectVideoUrl(url?: string): boolean {
  if (!url) return false;
  if (getInstagramEmbedUrl(url) || getYouTubeId(url)) return false;
  return (
    url.startsWith("/uploads/") ||
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url)
  );
}

export default function ReelsGridSection({
  data,
  loading,
}: {
  data?: ReelsGridCmsData;
  loading: boolean;
}) {
  const { showToast } = useToast();
  const reels = (data?.items || [])
    .filter((r) => r.isVisible !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const lastWheelAtRef = useRef<number>(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxReel, setLightboxReel] = useState<ReelItem | null>(null);
  const [muted, setMuted] = useState(true);

  const safeActive = reels.length > 0 ? Math.min(activeIndex, reels.length - 1) : 0;

  const goPrev = () => {
    if (reels.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + reels.length) % reels.length);
  };

  const goNext = () => {
    if (reels.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % reels.length);
  };

  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (reels.length <= 1) return;
    // Only respond to horizontal swipe gestures so up/down page scrolling stays 100% smooth
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) return;
    const now = Date.now();
    if (now - lastWheelAtRef.current < 320) return;
    lastWheelAtRef.current = now;
    if (e.deltaX > 0) goNext();
    else goPrev();
  };

  const renderCardMedia = (reel: ReelItem, isCenter: boolean) => {
    const cleanUrl = reel.videoUrl?.trim();
    const ytId = getYouTubeId(cleanUrl);
    const igEmbed = getInstagramEmbedUrl(cleanUrl);
    const directVideo = isDirectVideoUrl(cleanUrl);

    if (isCenter && ytId) {
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#0b1b14]">
          <iframe
            key={ytId}
            src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&modestbranding=1&playsinline=1`}
            title={reel.title}
            scrolling="no"
            allow="autoplay; encrypted-media"
            className="absolute inset-0 h-full w-full scale-[1.22] border-0 overflow-hidden pointer-events-none"
          />
        </div>
      );
    }

    if (igEmbed && (isCenter || !reel.posterUrl)) {
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#0b1b14]">
          <iframe
            key={`${igEmbed}-${isCenter ? "c" : "s"}`}
            src={igEmbed}
            title={reel.title}
            scrolling="no"
            allow="autoplay; encrypted-media"
            className="absolute -top-[58px] -left-[8%] h-[calc(100%+190px)] w-[116%] border-0 overflow-hidden pointer-events-none"
          />
        </div>
      );
    }

    if (isCenter && directVideo && cleanUrl) {
      return (
        <video
          key={cleanUrl}
          src={cleanUrl}
          poster={reel.posterUrl || undefined}
          autoPlay
          muted
          loop
          playsInline
          className="h-full w-full object-cover"
        />
      );
    }

    if (reel.posterUrl) {
      return (
        <img
          src={reel.posterUrl}
          alt={reel.title}
          className="h-full w-full object-cover"
        />
      );
    }

    if (ytId) {
      return (
        <img
          src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
          alt={reel.title}
          className="h-full w-full object-cover scale-[1.35]"
        />
      );
    }

    if (directVideo && cleanUrl) {
      const thumbSrc = cleanUrl.includes("#") ? cleanUrl : `${cleanUrl}#t=0.5`;
      return (
        <video
          key={`thumb-${cleanUrl}`}
          src={thumbSrc}
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover opacity-95"
        />
      );
    }

    return (
      <div className="h-full w-full bg-gradient-to-b from-[#17362A] via-[#122B21] to-[#081116] flex flex-col items-center justify-center p-4 text-center gap-2">
        <Film className="h-9 w-9 text-[#F5C724]/50" />
        <span className="text-[11px] font-medium text-[#B5C7BF]">
          {cleanUrl ? "Tap to Watch Reel" : "Upload video or paste reel link in Admin"}
        </span>
      </div>
    );
  };

  return (
    <section
      id="reels"
      className="relative py-20 sm:py-28 bg-gradient-to-b from-[#122B21] via-[#0b1b14] to-[#122B21] overflow-x-clip border-t border-[#F5C724]/15"
    >
      <div>
        <div className="mx-auto max-w-7xl w-full px-4 sm:px-8 space-y-12">
          <div className="space-y-2.5 max-w-2xl">
            <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white">
              {data?.heading || "Life in Motion at Porunai"}
            </h2>
            {data?.subheading && (
              <p className="text-sm sm:text-base text-[#B5C7BF]">{data.subheading}</p>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-4 py-8">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="w-56 sm:w-64 aspect-[9/16] rounded-3xl bg-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : reels.length === 0 ? (
            <div className="rounded-3xl border border-[#F5C724]/20 bg-[#081116]/75 p-12 text-center text-sm text-[#B5C7BF]">
              No reels are currently published. Upload videos or paste reel links in Super Admin Home Page Settings.
            </div>
          ) : (
            <motion.div
              onWheel={handleHorizontalWheel}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_e, info) => {
                if (info.offset.x < -50) goNext();
                else if (info.offset.x > 50) goPrev();
              }}
              className="relative h-[440px] sm:h-[510px] flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
            >
              {reels.map((reel, index) => {
                const offset = index - safeActive;
                const absOffset = Math.abs(offset);
                const isCenter = offset === 0;
                if (absOffset > 3) return null;

                const rotate = offset * 7;
                const translateX = offset * 215;
                const translateY = absOffset * 18;
                const scale = 1 - absOffset * 0.04;
                const zIndex = 30 - absOffset * 5;

                return (
                  <motion.div
                    key={reel.id}
                    animate={{
                      x: translateX,
                      y: translateY,
                      rotate,
                      scale,
                      opacity: absOffset > 2 ? 0.35 : 1,
                    }}
                    transition={{ type: "spring", stiffness: 280, damping: 28 }}
                    style={{ zIndex }}
                    onClick={() => {
                      if (isCenter) {
                        setMuted(false);
                        setLightboxReel(reel);
                        showToast(`Playing ${reel.title}`, "info");
                      } else {
                        setActiveIndex(index);
                      }
                    }}
                    className={`absolute w-[220px] sm:w-[255px] aspect-[9/16] rounded-3xl overflow-hidden bg-[#0e221a] shadow-2xl cursor-pointer transition-colors ${
                      isCenter
                        ? "border-2 border-[#F5C724] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
                        : "border border-white/20 opacity-85 hover:opacity-100"
                    }`}
                  >
                    {renderCardMedia(reel, isCenter)}

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081116]/90 via-transparent to-black/25" />

                    <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between">
                      <span className="rounded-full bg-[#081116]/85 border border-[#F5C724]/40 px-2.5 py-1 text-[10px] font-bold text-[#F5C724]">
                        {reel.serviceTag}
                      </span>
                      {isCenter && (
                        <span className="h-7 w-7 rounded-full bg-[#F5C724] text-[#081116] inline-flex items-center justify-center shadow">
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </span>
                      )}
                    </div>

                    <div className="pointer-events-none absolute bottom-4 left-4 right-4 space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                        {reel.title}
                      </h3>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </div>
      </div>

      {/* Vertical Lightbox Player */}
      <AnimatePresence>
        {lightboxReel && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxReel.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxReel(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative w-full max-w-sm aspect-[9/16] rounded-3xl overflow-hidden border-2 border-[#F5C724]/60 bg-[#081116] shadow-2xl flex flex-col justify-center"
            >
              {(() => {
                const cleanUrl = lightboxReel.videoUrl?.trim();
                const ytId = getYouTubeId(cleanUrl);
                const igEmbed = getInstagramEmbedUrl(cleanUrl);
                if (ytId) {
                  return (
                    <iframe
                      src={`https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&playsinline=1`}
                      title={lightboxReel.title}
                      scrolling="no"
                      allow="autoplay; encrypted-media"
                      allowFullScreen
                      className="h-full w-full border-0 overflow-hidden"
                    />
                  );
                }
                if (igEmbed) {
                  return (
                    <div className="relative h-full w-full overflow-hidden bg-[#0b1b14]">
                      <iframe
                        src={igEmbed}
                        title={lightboxReel.title}
                        scrolling="no"
                        allow="autoplay; encrypted-media"
                        allowFullScreen
                        className="absolute -top-[56px] -left-[6%] h-[calc(100%+185px)] w-[112%] border-0 overflow-hidden"
                      />
                    </div>
                  );
                }
                if (isDirectVideoUrl(cleanUrl) && cleanUrl) {
                  return (
                    <video
                      src={cleanUrl}
                      poster={lightboxReel.posterUrl || undefined}
                      autoPlay
                      muted={muted}
                      loop
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  );
                }
                if (lightboxReel.posterUrl) {
                  return (
                    <img
                      src={lightboxReel.posterUrl}
                      alt={lightboxReel.title}
                      className="h-full w-full object-cover"
                    />
                  );
                }
                return (
                  <div className="h-full w-full bg-[#122B21] flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <Film className="h-12 w-12 text-[#F5C724]" />
                    <p className="text-xs text-[#B5C7BF]">
                      Upload a video or paste a reel link in Super Admin.
                    </p>
                  </div>
                );
              })()}

              <div className="absolute inset-0 bg-gradient-to-t from-[#081116]/90 via-transparent to-black/40 pointer-events-none" />

              <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                {isDirectVideoUrl(lightboxReel.videoUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMuted((m) => !m);
                      showToast(muted ? "Sound unmuted" : "Sound muted", "info");
                    }}
                    aria-label={muted ? "Unmute" : "Mute"}
                    className="h-9 w-9 rounded-full bg-black/60 border border-white/20 text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxReel(null)}
                  aria-label="Close player"
                  className="h-9 w-9 rounded-full bg-black/60 border border-white/20 text-white inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="absolute bottom-5 left-5 right-5 space-y-3 z-10">
                <span className="inline-block rounded-full bg-[#F5C724]/20 border border-[#F5C724]/50 px-3 py-1 text-[11px] font-bold text-[#F5C724]">
                  {lightboxReel.serviceTag}
                </span>
                <h3 className="text-xl font-bold text-white">{lightboxReel.title}</h3>
                <div className="flex gap-2">
                  <Link
                    href={lightboxReel.ctaHref}
                    onClick={() => setLightboxReel(null)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-3 text-xs font-bold text-[#081116] transition"
                  >
                    <span>Explore {lightboxReel.serviceTag}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  {lightboxReel.videoUrl && (
                    <a
                      href={lightboxReel.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#F5C724]/50 bg-[#081116]/85 px-4 py-3 text-xs font-bold text-[#F5C724]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open</span>
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
