"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getGsap } from "@/lib/gsap";
import {
  CafeCategory,
  CafeItem,
  CafeMenuBookCms,
  CafeMotionPreset,
  formatPaiseInr,
} from "@/types/cafeCms";

interface MenuPageEntry {
  pageIndex: number;
  category: CafeCategory;
  isContinued: boolean;
  items: CafeItem[];
}

interface CafeMenuBookSectionProps {
  data: CafeMenuBookCms;
  categories: CafeCategory[];
  items: CafeItem[];
  motionPreset: CafeMotionPreset;
  viewMode: "book" | "list";
  onViewModeChange: (mode: "book" | "list") => void;
  selectedItemId: string;
  onSelectItemId: (id: string) => void;
  onBackToFavourite?: () => void;
  backToFavouriteLabel?: string;
}

/**
 * Estimates row weight so longer descriptions split cleanly without clipping or nested scrollbars.
 */
function itemBudgetWeight(item: CafeItem): number {
  const descLen = (item.description_en || "").length;
  const variantCount = (item.variants || []).length;
  let weight = 1;
  if (descLen > 85) weight += 0.5;
  if (variantCount > 2) weight += 0.4;
  return weight;
}

export default function CafeMenuBookSection({
  data,
  categories,
  items,
  motionPreset,
  viewMode,
  onViewModeChange,
  selectedItemId,
  onSelectItemId,
  onBackToFavourite,
  backToFavouriteLabel = "Back to Favourites",
}: CafeMenuBookSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLDivElement>(null);

  const [selectedVariantByItem, setSelectedVariantByItem] = useState<Record<string, string>>({});
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [layoutMode, setLayoutMode] = useState<{ isMobile: boolean; canPin: boolean }>({
    isMobile: false,
    canPin: false,
  });

  const isMotionOn = motionPreset !== "off" && data.pageTurnEnabled !== false;
  const isSubtle = motionPreset === "subtle";

  // Group visible items by category
  const itemsByCategory = useMemo(() => {
    const map = new Map<string, CafeItem[]>();
    for (const c of categories) map.set(c.id, []);
    for (const it of items) {
      const list = map.get(it.category_id);
      if (list) list.push(it);
    }
    return map;
  }, [categories, items]);

  const activeCategories = useMemo(
    () => categories.filter((c) => (itemsByCategory.get(c.id)?.length || 0) > 0),
    [categories, itemsByCategory]
  );

  // Build dynamic pages keeping category heading with its first item
  const pages = useMemo<MenuPageEntry[]>(() => {
    const budgetPerPage = layoutMode.isMobile ? 2.6 : 4.0;
    const result: MenuPageEntry[] = [];
    for (const cat of activeCategories) {
      const catItems = itemsByCategory.get(cat.id) || [];
      let currentChunk: CafeItem[] = [];
      let currentWeight = 0.7; // category heading weight
      let isContinued = false;

      for (const it of catItems) {
        const w = itemBudgetWeight(it);
        if (currentChunk.length > 0 && currentWeight + w > budgetPerPage) {
          result.push({
            pageIndex: result.length,
            category: cat,
            isContinued,
            items: currentChunk,
          });
          isContinued = true;
          currentChunk = [it];
          currentWeight = 0.6 + w;
        } else {
          currentChunk.push(it);
          currentWeight += w;
        }
      }

      if (currentChunk.length > 0) {
        result.push({
          pageIndex: result.length,
          category: cat,
          isContinued,
          items: currentChunk,
        });
      }
    }
    return result;
  }, [activeCategories, itemsByCategory, layoutMode.isMobile]);

  // Measure viewport + fonts once and on resize/orientation
  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateMetrics = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setLayoutMode({
        isMobile: w < 768,
        canPin: !rm && w >= 768 && h >= 660,
      });
    };
    const timer = window.setTimeout(updateMetrics, 0);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(updateMetrics);
    }
    window.addEventListener("resize", updateMetrics);
    window.addEventListener("orientationchange", updateMetrics);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", updateMetrics);
      window.removeEventListener("orientationchange", updateMetrics);
    };
  }, []);

  const effectivePageIndex = Math.min(activePageIndex, Math.max(0, pages.length - 1));
  const currentPage = pages[effectivePageIndex] || null;

  const selectedItem = useMemo(() => {
    const exact = items.find((it) => it.id === selectedItemId);
    if (exact) return exact;
    return currentPage?.items[0] || items[0] || null;
  }, [items, selectedItemId, currentPage]);

  // Sync page flip leaf animation when activePageIndex changes
  const prevPageRef = useRef(effectivePageIndex);
  useEffect(() => {
    if (prevPageRef.current === effectivePageIndex) return;
    const dir = effectivePageIndex > prevPageRef.current ? "next" : "prev";
    prevPageRef.current = effectivePageIndex;
    if (!isMotionOn || !leafRef.current || layoutMode.isMobile) return;
    const { gsap } = getGsap();
    gsap.killTweensOf(leafRef.current);
    gsap.fromTo(
      leafRef.current,
      {
        autoAlpha: 0.92,
        rotateY: dir === "next" ? 0 : -165,
        transformOrigin: "left center",
      },
      {
        autoAlpha: 0,
        rotateY: dir === "next" ? -165 : 0,
        duration: isSubtle ? 0.24 : 0.34,
        ease: "power2.inOut",
      }
    );
  }, [effectivePageIndex, isMotionOn, isSubtle, layoutMode.isMobile]);

  // Desktop sticky scroll stage (pure CSS sticky + ScrollTrigger progress — zero DOM reparenting)
  const travelDistance = Math.max(0, (pages.length - 1) * 240);
  const useStickyBookStage =
    viewMode === "book" && isMotionOn && layoutMode.canPin && pages.length > 1;

  useEffect(() => {
    if (!useStickyBookStage || !trackRef.current) {
      return;
    }

    const { ScrollTrigger } = getGsap();
    const triggerEl = trackRef.current;

    const st = ScrollTrigger.create({
      trigger: triggerEl,
      start: "top 92px",
      end: `+=${travelDistance}`,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const nextIdx = Math.min(
          pages.length - 1,
          Math.max(0, Math.floor(self.progress * pages.length * 0.9999))
        );
        setActivePageIndex((prev) => (prev === nextIdx ? prev : nextIdx));
      },
    });

    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      window.clearTimeout(refreshId);
      st.kill();
    };
  }, [useStickyBookStage, pages.length, travelDistance]);

  const scrollToPageStop = useCallback(
    (pageIdx: number) => {
      const clamped = Math.max(0, Math.min(pages.length - 1, pageIdx));
      setActivePageIndex(clamped);
      const firstItem = pages[clamped]?.items[0];
      if (firstItem) onSelectItemId(firstItem.id);

      if (layoutMode.canPin && isMotionOn && pages.length > 1 && trackRef.current) {
        const rect = trackRef.current.getBoundingClientRect();
        const trackTop = window.scrollY + rect.top - 88;
        const progress = pages.length <= 1 ? 0 : clamped / (pages.length - 1);
        const targetY = trackTop + progress * travelDistance;
        const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: targetY, behavior: rm ? "auto" : "smooth" });
      }
    },
    [pages, onSelectItemId, layoutMode.canPin, isMotionOn, travelDistance]
  );

  // If external selection (Hero Explore Menu or Favourite link) picks an item, jump to its page
  useEffect(() => {
    if (!selectedItemId || pages.length === 0) return;
    const ownerPage = pages.find((p) => p.items.some((it) => it.id === selectedItemId));
    if (ownerPage && ownerPage.pageIndex !== activePageIndex) {
      const timer = window.setTimeout(() => {
        setActivePageIndex(ownerPage.pageIndex);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [selectedItemId, pages, activePageIndex]);

  const renderItemPrice = (item: CafeItem) => {
    const variants = item.variants || [];
    if (variants.length === 0) {
      return formatPaiseInr(null, false, data.unpricedLabel, data.freeLabel);
    }
    const chosenId = selectedVariantByItem[item.id] || variants[0]?.id;
    const v = variants.find((x) => x.id === chosenId) || variants[0];
    return formatPaiseInr(v?.price_paise, v?.is_free, data.unpricedLabel, data.freeLabel);
  };

  return (
    <section
      id="menu-book"
      ref={sectionRef}
      tabIndex={-1}
      className="bg-[#0B1B14] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-white/10 focus:outline-none"
    >
      <div className="mx-auto max-w-[1200px] space-y-6">
        {/* Section Header + View Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2
              id="menu-book-heading"
              tabIndex={-1}
              className="font-editorial text-3xl sm:text-4xl font-semibold text-white focus:outline-none"
            >
              {data.heading}
            </h2>
            {data.subheading && (
              <p className="text-base leading-relaxed text-white/80">{data.subheading}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onBackToFavourite && (
              <button
                type="button"
                onClick={onBackToFavourite}
                className="rounded-full border border-[#F5C724]/55 bg-[#122B21] px-4 py-2 min-h-[44px] text-xs font-semibold text-[#F5C724] hover:bg-[#17362A] cursor-pointer"
              >
                {backToFavouriteLabel}
              </button>
            )}

            <div className="inline-flex rounded-full border border-white/15 bg-[#122B21] p-1">
              <button
                type="button"
                onClick={() => onViewModeChange("book")}
                aria-pressed={viewMode === "book"}
                className={`rounded-full px-4 py-2 min-h-[40px] text-xs font-semibold transition cursor-pointer ${
                  viewMode === "book" ? "bg-[#F5C724] text-[#122B21]" : "text-white/85 hover:text-white"
                }`}
              >
                {data.bookViewLabel || "Book View"}
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange("list")}
                aria-pressed={viewMode === "list"}
                className={`rounded-full px-4 py-2 min-h-[40px] text-xs font-semibold transition cursor-pointer ${
                  viewMode === "list" ? "bg-[#F5C724] text-[#122B21]" : "text-white/85 hover:text-white"
                }`}
              >
                {data.listViewLabel || "List View"}
              </button>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {activeCategories.length === 0 || items.length === 0 ? (
          <div className="rounded-2xl border border-white/15 bg-[#122B21]/85 p-8 sm:p-12 text-center">
            <p className="text-base text-white/85">
              {data.emptyState || "Menu items are being updated. Please check back shortly."}
            </p>
          </div>
        ) : viewMode === "list" ? (
          /* ======================== FULL ACCESSIBLE LIST VIEW ======================== */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeCategories.map((cat) => {
              const catItems = itemsByCategory.get(cat.id) || [];
              return (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-[#122B21]/15 bg-[#F8F3E6] text-[#122B21] p-6 space-y-4 shadow-lg"
                >
                  <div className="border-b border-[#122B21]/15 pb-3">
                    <h3 className="font-editorial text-2xl font-semibold text-[#122B21]">
                      {cat.name_en}
                    </h3>
                    {cat.subtitle_en && (
                      <p className="text-sm text-[#122B21]/75">{cat.subtitle_en}</p>
                    )}
                  </div>

                  <ul className="divide-y divide-[#122B21]/10">
                    {catItems.map((item) => (
                      <li key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="grid grid-cols-[minmax(0,1fr)_max-content] gap-x-4 items-baseline">
                          <span className="min-w-0 text-base font-semibold text-[#122B21] break-words">
                            {item.title_en}
                          </span>
                          <span className="tabular-nums whitespace-nowrap text-base font-bold text-[#122B21]">
                            {renderItemPrice(item)}
                          </span>
                        </div>
                        {item.description_en && (
                          <p className="text-sm leading-relaxed text-[#122B21]/80">
                            {item.description_en}
                          </p>
                        )}
                        {(item.variants || []).length > 1 && (
                          <div className="flex flex-wrap gap-2 pt-1 text-xs text-[#122B21]/75">
                            {item.variants.map((v) => (
                              <span key={v.id} className="rounded-md bg-[#122B21]/8 px-2 py-0.5 tabular-nums">
                                {v.label_en}: {formatPaiseInr(v.price_paise, v.is_free, data.unpricedLabel, data.freeLabel)}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : (
          /* ======================== COMPACT OPEN MENU BOOK ======================== */
          <div
            ref={trackRef}
            className="relative"
            style={useStickyBookStage ? { paddingBottom: `${travelDistance}px` } : undefined}
          >
            <div ref={stageRef} className={`space-y-4 ${useStickyBookStage ? "md:sticky md:top-[92px]" : ""}`}>
              {/* Category Jumps & Page Counter */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Menu categories">
                  {activeCategories.map((cat) => {
                    const catFirstPage = pages.find((p) => p.category.id === cat.id);
                    const isCatActive = currentPage?.category.id === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={isCatActive}
                        onClick={() => catFirstPage && scrollToPageStop(catFirstPage.pageIndex)}
                        className={`rounded-full px-4 py-2 min-h-[42px] text-xs font-semibold transition cursor-pointer ${
                          isCatActive
                            ? "bg-[#F5C724] text-[#122B21]"
                            : "border border-white/20 bg-[#122B21] text-white/85 hover:border-[#F5C724]"
                        }`}
                      >
                        {cat.name_en}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-white/75 tabular-nums">
                    Page {effectivePageIndex + 1} of {pages.length}
                  </span>
                  {pages.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1">
                      {pages.map((p) => (
                        <button
                          key={p.pageIndex}
                          type="button"
                          onClick={() => scrollToPageStop(p.pageIndex)}
                          aria-label={`Go to page ${p.pageIndex + 1}`}
                          aria-current={p.pageIndex === effectivePageIndex ? "page" : undefined}
                          className={`min-w-[36px] min-h-[36px] rounded-full px-2.5 text-xs font-semibold tabular-nums transition cursor-pointer ${
                            p.pageIndex === effectivePageIndex
                              ? "bg-[#F5C724] text-[#122B21]"
                              : "border border-white/20 text-white/80 hover:border-[#F5C724]"
                          }`}
                        >
                          {p.pageIndex + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Desktop / Tablet Centered Spread (natural single-page flow on phones) */}
              {layoutMode.isMobile ? (
                <div className="space-y-5">
                  {pages.map((pg) => (
                    <div
                      key={pg.pageIndex}
                      className="rounded-2xl border border-[#122B21]/15 bg-[#F8F3E6] text-[#122B21] p-5 space-y-4 shadow-xl"
                    >
                      <div className="border-b border-[#122B21]/15 pb-2.5 flex items-baseline justify-between gap-2">
                        <h3 className="font-editorial text-2xl font-semibold text-[#122B21]">
                          {pg.category.name_en}
                        </h3>
                        <span className="text-xs text-[#122B21]/65 tabular-nums">
                          Page {pg.pageIndex + 1} of {pages.length}
                        </span>
                      </div>

                      <div className="space-y-3.5">
                        {pg.items.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl border border-[#122B21]/12 bg-white/60 p-3.5 space-y-2"
                          >
                            <div className="flex items-start gap-3">
                              {item.image_url && (
                                <img
                                  src={item.image_url}
                                  alt={item.alt_text_en || item.title_en}
                                  className="h-16 w-16 shrink-0 rounded-lg object-contain bg-[#122B21]/5 p-1"
                                />
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="grid grid-cols-[minmax(0,1fr)_max-content] gap-x-3 items-baseline">
                                  <span className="min-w-0 text-base font-semibold text-[#122B21] break-words">
                                    {item.title_en}
                                  </span>
                                  <span className="tabular-nums whitespace-nowrap text-base font-bold text-[#122B21]">
                                    {renderItemPrice(item)}
                                  </span>
                                </div>
                                {item.description_en && (
                                  <p className="text-sm leading-relaxed text-[#122B21]/80">
                                    {item.description_en}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mx-auto w-full max-w-[900px]">
                  <div
                    className="relative rounded-2xl border border-[#F5C724]/30 bg-[#122B21] p-2.5 sm:p-3 shadow-2xl"
                    style={{ perspective: "1400px" }}
                  >
                    <div className="relative grid grid-cols-12 rounded-xl bg-[#F8F3E6] text-[#122B21] overflow-hidden min-h-[440px]">
                      {/* Decorative page leaf for scroll flip */}
                      <div
                        ref={leafRef}
                        aria-hidden="true"
                        className="pointer-events-none opacity-0 absolute inset-y-0 right-0 w-1/2 bg-[#F1E8D3] border-l border-[#122B21]/15 shadow-2xl z-20"
                        style={{ backfaceVisibility: "hidden" }}
                      />

                      {/* Narrow center seam */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#122B21]/15 z-10"
                      />

                      {/* Left Page: Category + Item Rows */}
                      <div className="col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-4 border-r border-[#122B21]/10">
                        <div className="space-y-4">
                          {currentPage && (
                            <div className="border-b border-[#122B21]/15 pb-3">
                              <h3 className="font-editorial text-2xl font-semibold text-[#122B21]">
                                {currentPage.category.name_en}
                                {currentPage.isContinued ? " (Continued)" : ""}
                              </h3>
                              {currentPage.category.subtitle_en && (
                                <p className="text-sm text-[#122B21]/75">
                                  {currentPage.category.subtitle_en}
                                </p>
                              )}
                            </div>
                          )}

                          <ul className="space-y-2.5">
                            {(currentPage?.items || []).map((item) => {
                              const isSelected = selectedItem?.id === item.id;
                              return (
                                <li key={item.id}>
                                  <button
                                    type="button"
                                    onClick={() => onSelectItemId(item.id)}
                                    aria-pressed={isSelected}
                                    className={`w-full text-left rounded-xl px-3.5 py-2.5 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#122B21] ${
                                      isSelected
                                        ? "bg-[#122B21] text-white"
                                        : "hover:bg-[#122B21]/8 text-[#122B21]"
                                    }`}
                                  >
                                    <div className="grid grid-cols-[minmax(0,1fr)_max-content] gap-x-3 items-baseline">
                                      <span className="min-w-0 text-base font-semibold break-words">
                                        {item.title_en}
                                      </span>
                                      <span
                                        className={`tabular-nums whitespace-nowrap text-base font-bold ${
                                          isSelected ? "text-[#F5C724]" : "text-[#122B21]"
                                        }`}
                                      >
                                        {renderItemPrice(item)}
                                      </span>
                                    </div>
                                    {item.description_en && (
                                      <p
                                        className={`mt-1 text-sm leading-snug ${
                                          isSelected ? "text-white/80" : "text-[#122B21]/75"
                                        }`}
                                      >
                                        {item.description_en}
                                      </p>
                                    )}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>

                        {data.footerNote && (
                          <p className="text-xs text-[#122B21]/65 border-t border-[#122B21]/10 pt-3">
                            {data.footerNote}
                          </p>
                        )}
                      </div>

                      {/* Right Page: Selected Item Photo + Details */}
                      <div className="col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-4 bg-[#FAF6EC]">
                        {selectedItem ? (
                          <>
                            <div className="space-y-4">
                              {selectedItem.image_url && (
                                <div className="flex items-center justify-center rounded-xl bg-[#122B21]/5 p-4 h-48">
                                  <img
                                    src={selectedItem.image_url}
                                    alt={selectedItem.alt_text_en || selectedItem.title_en}
                                    className="max-h-full max-w-full object-contain drop-shadow-[0_12px_20px_rgba(18,43,33,0.22)]"
                                  />
                                </div>
                              )}

                              <div className="space-y-2">
                                <div className="grid grid-cols-[minmax(0,1fr)_max-content] gap-x-3 items-baseline">
                                  <h4 className="min-w-0 font-editorial text-2xl font-semibold text-[#122B21] break-words">
                                    {selectedItem.title_en}
                                  </h4>
                                  <span className="tabular-nums whitespace-nowrap text-lg font-bold text-[#122B21]">
                                    {renderItemPrice(selectedItem)}
                                  </span>
                                </div>

                                {selectedItem.description_en && (
                                  <p className="text-base leading-relaxed text-[#122B21]/85">
                                    {selectedItem.description_en}
                                  </p>
                                )}
                              </div>

                              {/* Variant choices */}
                              {(selectedItem.variants || []).length > 1 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {selectedItem.variants.map((v) => {
                                    const activeVar =
                                      (selectedVariantByItem[selectedItem.id] ||
                                        selectedItem.variants[0]?.id) === v.id;
                                    return (
                                      <button
                                        key={v.id}
                                        type="button"
                                        onClick={() =>
                                          setSelectedVariantByItem((prev) => ({
                                            ...prev,
                                            [selectedItem.id]: v.id,
                                          }))
                                        }
                                        className={`rounded-full px-3.5 py-1.5 min-h-[38px] text-xs font-semibold tabular-nums transition cursor-pointer ${
                                          activeVar
                                            ? "bg-[#122B21] text-[#F5C724]"
                                            : "border border-[#122B21]/25 text-[#122B21] hover:border-[#122B21]"
                                        }`}
                                      >
                                        {v.label_en} ·{" "}
                                        {formatPaiseInr(
                                          v.price_paise,
                                          v.is_free,
                                          data.unpricedLabel,
                                          data.freeLabel
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* Plain-text dietary & allergen info */}
                            <div className="space-y-1.5 border-t border-[#122B21]/10 pt-3 text-xs text-[#122B21]/75">
                              {!selectedItem.is_available && (
                                <div className="font-semibold text-amber-800">
                                  Currently unavailable at counter
                                </div>
                              )}
                              {(selectedItem.dietary_tags || []).length > 0 && (
                                <div>Dietary: {selectedItem.dietary_tags.join(", ")}</div>
                              )}
                              {(selectedItem.allergens || []).length > 0 && (
                                <div>Allergens: {selectedItem.allergens.join(", ")}</div>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center justify-center h-full text-sm text-[#122B21]/70">
                            Select an item to view details.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
