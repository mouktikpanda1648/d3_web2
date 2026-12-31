"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  RotateCw,
  ExternalLink,
  Ruler,
  MapPin,
  Sparkles,
  Clock,
  Shirt,
  Tag,
} from "lucide-react";
import {
  MERCH_ASSETS,
  MERCH_FORM_URL,
  NAME_PRINT_EXTRA_FEE,
  NORMAL_PRICES,
  OVERSIZED_SIZE_CHART,
  SALE_PRICES,
  XXL_EXTRA_FEE,
  type TeeColor,
} from "./merch-data";
import { PixelCoinIcon } from "./MerchSprites";

export type ActiveModalType = null | "info" | "pricing" | "poster";
export type PosterModalItem = "group" | "grid" | "reel";

interface MerchModalsProps {
  activeModal: ActiveModalType;
  onClose: () => void;
  selectedColor: TeeColor;
  onChangeColor: (color: TeeColor) => void;
  onOpenModal: (m: ActiveModalType) => void;
  countdownText: string;
  isOfferActive: boolean;
  playSfx: (
    t: "blip" | "coin" | "powerup" | "start" | "jump" | "laser" | "gameover"
  ) => void;
  posterItem: PosterModalItem;
}

export function MerchModals({
  activeModal,
  onClose,
  selectedColor,
  onChangeColor,
  countdownText,
  isOfferActive,
  playSfx,
  posterItem,
}: MerchModalsProps) {
  const [viewSide, setViewSide] = useState<"front" | "back">("front");
  const [previewName, setPreviewName] = useState("");
  const [showSizeChart, setShowSizeChart] = useState(false);

  useEffect(() => {
    if (!activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  const activePrices = isOfferActive ? SALE_PRICES : NORMAL_PRICES;
  const imgSrc =
    selectedColor === "red"
      ? viewSide === "front"
        ? MERCH_ASSETS.redFront
        : MERCH_ASSETS.redBack
      : viewSide === "front"
      ? MERCH_ASSETS.blueFront
      : MERCH_ASSETS.blueBack;

  const headerGradient =
    activeModal === "info"
      ? selectedColor === "red"
        ? "linear-gradient(90deg, #b91c1c 0%, #ef4444 100%)"
        : "linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)"
      : activeModal === "pricing"
      ? "linear-gradient(90deg, #d97706 0%, #f59e0b 100%)"
      : "linear-gradient(90deg, #0f766e 0%, #14b8a6 100%)";

  const priceTiers = [
    {
      label: "Any Colour • No Name",
      badge: "RED OR BLUE",
      salePrice: SALE_PRICES.singleNoName,
      ogPrice: NORMAL_PRICES.singleNoName,
      color: "#dc2626",
      bg: "#fef2f2",
    },
    {
      label: "Any Colour • With Name",
      badge: `+₹${NAME_PRINT_EXTRA_FEE} NAME PRINT`,
      salePrice: SALE_PRICES.singleWithName,
      ogPrice: NORMAL_PRICES.singleWithName,
      color: "#d97706",
      bg: "#fffbeb",
    },
    {
      label: "Both Colours • No Name",
      badge: "RED + BLUE",
      salePrice: SALE_PRICES.bothNoName,
      ogPrice: NORMAL_PRICES.bothNoName,
      color: "#2563eb",
      bg: "#eff6ff",
    },
    {
      label: "Both Colours • With Name",
      badge: "BOTH + NAME",
      salePrice: SALE_PRICES.bothWithName,
      ogPrice: NORMAL_PRICES.bothWithName,
      color: "#7c3aed",
      bg: "#f5f3ff",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm pt-16 pb-4 px-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full ${
          activeModal === "poster" ? "max-w-lg" : "max-w-3xl"
        } max-h-[85dvh] flex flex-col rounded-xl bg-[#fffbf0] border-[4px] border-[#0f172a] shadow-[0_14px_0_rgba(15,23,42,0.55),0_26px_60px_rgba(0,0,0,0.45)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          className="relative shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b-[4px] border-[#0f172a] overflow-hidden"
          style={{ background: headerGradient }}
        >
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #fff 0px, #fff 6px, transparent 6px, transparent 14px)",
            }}
          />
          <div className="relative flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-white/20 border-2 border-white/70 flex items-center justify-center shrink-0">
              {activeModal === "info" && (
                <Shirt className="w-4 h-4 text-[#fde047]" />
              )}
              {activeModal === "pricing" && (
                <Tag className="w-4 h-4 text-[#fde047]" />
              )}
              {activeModal === "poster" && (
                <Sparkles className="w-4 h-4 text-[#fde047]" />
              )}
            </span>
            <h2 className="font-sans font-black text-sm sm:text-base tracking-wider text-white truncate drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
              {activeModal === "info" &&
                `D³ ${selectedColor.toUpperCase()} TEE • DETAILS`}
              {activeModal === "pricing" && "PRICING, SIZE CHART & PICKUP"}
              {activeModal === "poster" &&
                (posterItem === "reel"
                  ? "D³ FEST PROMO SHOWCASE"
                  : "D³ FEST OFFICIAL POSTER")}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              onClose();
            }}
            className="relative w-8 h-8 rounded-lg flex items-center justify-center bg-[#ef4444] hover:bg-[#dc2626] text-white border-2 border-[#0f172a] shadow-[2px_2px_0_#0f172a] cursor-pointer shrink-0 transition-transform active:translate-y-0.5"
            aria-label="Close modal"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 text-[#0f172a]">
          {/* ================= CLEAN TEE INFO MODAL (No cart / No form inputs!) ================= */}
          {activeModal === "info" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              {/* Left: Photo Showcase */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative w-full max-w-[330px] aspect-square flex items-center justify-center select-none">
                  <div
                    className="absolute inset-0 rounded-2xl border-[3px] border-[#1e293b] shadow-[6px_6px_0_rgba(30,41,59,0.2)] overflow-hidden"
                    style={{
                      background:
                        selectedColor === "red"
                          ? "radial-gradient(circle at 50% 42%, #fffdf7 0%, #ffe4e6 100%)"
                          : "radial-gradient(circle at 50% 42%, #fffdf7 0%, #dbeafe 100%)",
                    }}
                  />
                  <img
                    src={imgSrc}
                    alt={`D3 Fest ${selectedColor.toUpperCase()} Tee ${viewSide}`}
                    className="relative w-[86%] h-[86%] object-contain drop-shadow-[0_12px_18px_rgba(15,23,42,0.28)]"
                    draggable={false}
                  />
                  {/* Informational Custom Name Preview Overlay (Back View) */}
                  {viewSide === "back" && previewName.trim().length > 0 && (
                    <div
                      className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none"
                      style={{
                        top: "79.5%",
                        width: "49%",
                        height: "11.5%",
                        backgroundColor:
                          selectedColor === "red" ? "#981920" : "#183d8a",
                        backgroundImage:
                          "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(255,255,255,0.04) 55%, rgba(0,0,0,0.12) 100%)",
                        borderRadius: "4px",
                      }}
                    >
                      <span
                        className="font-sans font-black text-white uppercase tracking-wider text-center leading-none truncate px-1"
                        style={{
                          fontSize:
                            previewName.trim().length > 10
                              ? "clamp(10px, 2.5vw, 14px)"
                              : previewName.trim().length > 7
                              ? "clamp(11px, 3vw, 16px)"
                              : "clamp(13px, 3.4vw, 19px)",
                          textShadow:
                            "-1.5px -1.5px 0 #111, 1.5px -1.5px 0 #111, -1.5px 1.5px 0 #111, 1.5px 1.5px 0 #111, 0 2.5px 0 #111",
                        }}
                      >
                        {previewName.trim().toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0f172a] text-[#fde047] font-sans font-black text-[11px] tracking-widest border-2 border-white">
                    {viewSide.toUpperCase()}
                  </span>
                  <span
                    className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-white font-sans font-black text-[11px] tracking-wider border-2 border-[#0f172a]"
                    style={{
                      backgroundColor:
                        selectedColor === "red" ? "#dc2626" : "#2563eb",
                    }}
                  >
                    240 GSM
                  </span>
                </div>

                {/* Simple Photo Controls */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("blip");
                      setViewSide((s) => (s === "front" ? "back" : "front"));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#fef08a] hover:bg-[#fde047] border-2 border-[#0f172a] shadow-[3px_3px_0_#0f172a] font-sans font-black text-xs text-[#0f172a] cursor-pointer active:translate-y-0.5"
                  >
                    <RotateCw className="w-3.5 h-3.5 stroke-[2.5]" />
                    FLIP TO {viewSide === "front" ? "BACK" : "FRONT"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("blip");
                      onChangeColor(selectedColor === "red" ? "blue" : "red");
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white border-2 border-[#0f172a] shadow-[3px_3px_0_#0f172a] font-sans font-black text-xs cursor-pointer active:translate-y-0.5"
                    style={{
                      backgroundColor:
                        selectedColor === "red" ? "#2563eb" : "#dc2626",
                    }}
                  >
                    SEE {selectedColor === "red" ? "BLUE" : "RED"} TEE
                  </button>
                </div>

                {/* Informational Name Print Preview Input */}
                <div className="w-full max-w-[330px] p-2.5 rounded-xl bg-white border-2 border-[#0f172a]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="tee-name-preview"
                      className="font-sans font-black text-[10.5px] tracking-wider text-slate-700 uppercase"
                    >
                      Preview Your Name on Back
                    </label>
                    <span className="font-sans font-bold text-[10px] text-[#b45309]">
                      +₹{NAME_PRINT_EXTRA_FEE} optional
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      id="tee-name-preview"
                      type="text"
                      maxLength={14}
                      value={previewName}
                      onChange={(e) => {
                        setPreviewName(e.target.value);
                        if (e.target.value.trim()) setViewSide("back");
                      }}
                      placeholder="Type name to preview..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#fffdf5] border-2 border-slate-300 focus:border-[#2563eb] font-sans font-black text-xs text-[#0f172a] uppercase tracking-wider focus:outline-none"
                    />
                    {previewName && (
                      <button
                        type="button"
                        onClick={() => setPreviewName("")}
                        className="px-2 rounded-lg bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 font-sans font-bold text-[10px] text-slate-600 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Clean Key Info + Pricing + Direct Buy Link */}
              <div className="space-y-3.5">
                {/* Price Banner (Sale vs OG auto-switch) */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#fef9c3] via-[#fffbeb] to-[#fef9c3] border-[3px] border-[#0f172a] shadow-[4px_4px_0_rgba(15,23,42,0.18)] flex items-center justify-between gap-2">
                  <div>
                    {isOfferActive && (
                      <div className="inline-block px-2 py-0.5 mb-1 rounded bg-[#dc2626] text-white font-sans font-black text-[10px] tracking-wider">
                        SALE
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <PixelCoinIcon className="w-6 h-6" />
                      <span className="font-sans font-black text-2xl text-[#0f172a] leading-none">
                        ₹{activePrices.singleNoName}
                      </span>
                      {isOfferActive && (
                        <span className="font-sans font-bold text-base text-slate-500 line-through">
                          ₹{NORMAL_PRICES.singleNoName}
                        </span>
                      )}
                    </div>
                  </div>
                  {isOfferActive && countdownText && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-[#0f172a] text-right">
                      <div className="font-sans font-bold text-[10px] text-slate-300 uppercase">
                        Ends 1 Jan
                      </div>
                      <div className="font-sans font-black text-xs text-[#fde047]">
                        {countdownText}
                      </div>
                    </div>
                  )}
                </div>

                {/* Spec Summary */}
                <div className="p-3 rounded-xl bg-white border-2 border-[#0f172a] space-y-2 text-sm font-sans">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-slate-600">Fabric</span>
                    <span className="font-black text-[#0f172a]">
                      240 GSM Oversized Cotton
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-dashed border-slate-200 pt-1.5">
                    <span className="font-bold text-slate-600">
                      With Name Print
                    </span>
                    <span className="font-black text-[#0f172a]">
                      ₹{activePrices.singleWithName}
                      {isOfferActive && (
                        <span className="ml-1.5 text-xs font-bold text-slate-400 line-through">
                          ₹{NORMAL_PRICES.singleWithName}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-dashed border-slate-200 pt-1.5">
                    <span className="font-bold text-slate-600">
                      Both Colours (No Name)
                    </span>
                    <span className="font-black text-[#0f172a]">
                      ₹{activePrices.bothNoName}
                      {isOfferActive && (
                        <span className="ml-1.5 text-xs font-bold text-slate-400 line-through">
                          ₹{NORMAL_PRICES.bothNoName}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-dashed border-slate-200 pt-1.5">
                    <span className="font-bold text-slate-600">
                      Both Colours (With Name)
                    </span>
                    <span className="font-black text-[#0f172a]">
                      ₹{activePrices.bothWithName}
                      {isOfferActive && (
                        <span className="ml-1.5 text-xs font-bold text-slate-400 line-through">
                          ₹{NORMAL_PRICES.bothWithName}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="border-t border-dashed border-slate-200 pt-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-slate-600">
                        Available Sizes
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx("blip");
                          setShowSizeChart((v) => !v);
                        }}
                        className="inline-flex items-center gap-1 font-sans font-extrabold text-[11px] text-[#2563eb] hover:underline cursor-pointer"
                      >
                        <Ruler className="w-3 h-3" />
                        {showSizeChart ? "Hide Chart" : "Size Chart"}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {OVERSIZED_SIZE_CHART.map((spec) => (
                        <span
                          key={spec.size}
                          className="px-2 py-1 rounded-md bg-[#f8fafc] border border-slate-300 font-sans font-black text-[11px] text-[#0f172a]"
                        >
                          {spec.size} ({spec.chest}&quot;)
                          {spec.extraFee > 0 ? (
                            <span className="ml-1 text-[#b45309]">
                              +₹{spec.extraFee}
                            </span>
                          ) : null}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {showSizeChart && (
                  <div className="rounded-lg overflow-hidden border-2 border-[#0f172a] bg-white">
                    <table className="w-full text-center font-sans text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0f172a] text-[#fde047] font-black">
                          <th className="py-1.5 px-2">SIZE</th>
                          <th className="py-1.5 px-2">CHEST</th>
                          <th className="py-1.5 px-2">LENGTH</th>
                          <th className="py-1.5 px-2">SLEEVE</th>
                        </tr>
                      </thead>
                      <tbody>
                        {OVERSIZED_SIZE_CHART.map((row) => (
                          <tr
                            key={row.size}
                            className="border-t border-slate-200 font-bold"
                          >
                            <td className="py-1 px-2 font-black">{row.size}</td>
                            <td className="py-1 px-2">{row.chest}&quot;</td>
                            <td className="py-1 px-2">{row.length}&quot;</td>
                            <td className="py-1 px-2">{row.sleeve}&quot;</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Campus Pickup Notice */}
                <div className="p-2.5 rounded-xl bg-[#eff6ff] border-2 border-[#2563eb] font-sans text-xs font-semibold text-[#1e3a8a] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" />
                  <span>
                    External buyers must collect in person at{" "}
                    <strong>IIIT Bhubaneswar</strong> during{" "}
                    <strong>5–7 Feb 2027</strong> (no home shipping).
                  </span>
                </div>

                {/* Single Direct Buy Now Button */}
                <a
                  href={MERCH_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playSfx("powerup")}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white border-[3px] border-[#0f172a] shadow-[0_4px_0_#0f172a] font-sans font-black text-sm tracking-wider inline-flex items-center justify-center gap-2 active:translate-y-1 active:shadow-none transition-all"
                >
                  BUY NOW
                  <ExternalLink className="w-4 h-4 stroke-[2.5]" />
                </a>
              </div>
            </div>
          )}

          {/* ================= PRICING, SIZE CHART & PICKUP MODAL ================= */}
          {activeModal === "pricing" && (
            <div className="space-y-4">
              {isOfferActive && (
                <div className="p-3.5 rounded-xl bg-[#fef3c7] border-[3px] border-[#d97706] flex flex-wrap items-center justify-between gap-2 shadow-[4px_4px_0_rgba(217,119,6,0.2)]">
                  <div className="flex items-center gap-2 font-sans font-black text-xs sm:text-sm text-[#92400e]">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Sale valid till 1 Jan 2027, 11:59 PM IST</span>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-[#0f172a] text-[#fde047] font-sans font-black text-xs tracking-wider">
                    {countdownText}
                  </span>
                </div>
              )}

              <div>
                <h3 className="font-sans font-black text-sm tracking-wide text-[#0f172a] mb-2.5 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#d97706]" />
                  240 GSM Oversized Tee Pricing
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {priceTiers.map((tier) => (
                    <div
                      key={tier.label}
                      className="p-3.5 rounded-xl border-[3px] border-[#0f172a] shadow-[4px_4px_0_rgba(15,23,42,0.18)] flex items-center justify-between gap-2"
                      style={{ backgroundColor: tier.bg }}
                    >
                      <div>
                        <span
                          className="inline-block px-2 py-0.5 rounded text-white font-sans font-black text-[10px] tracking-wider mb-1"
                          style={{ backgroundColor: tier.color }}
                        >
                          {tier.badge}
                        </span>
                        <div className="font-sans font-extrabold text-sm text-[#0f172a]">
                          {tier.label}
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0 bg-white px-2.5 py-1.5 rounded-lg border-2 border-[#0f172a]">
                        <div className="flex items-center gap-1">
                          <PixelCoinIcon className="w-4 h-4" />
                          <span className="font-sans font-black text-base text-[#0f172a] leading-none">
                            ₹{isOfferActive ? tier.salePrice : tier.ogPrice}
                          </span>
                        </div>
                        {isOfferActive && (
                          <span className="font-sans font-bold text-[11px] text-slate-400 line-through leading-none mt-0.5">
                            ₹{tier.ogPrice}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="font-sans text-xs font-bold text-[#b45309] mt-2">
                  * Size XXL (46): Extra ₹{XXL_EXTRA_FEE} charged as noted in the form.
                </p>
              </div>

              <div>
                <h3 className="font-sans font-black text-sm tracking-wide text-[#0f172a] mb-2 flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-[#2563eb]" />
                  Oversized T-Shirt Size Chart (inches)
                </h3>
                <div className="rounded-xl overflow-hidden border-[3px] border-[#0f172a] bg-white shadow-[4px_4px_0_rgba(15,23,42,0.15)]">
                  <table className="w-full text-center font-sans text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#0f172a] text-[#fde047] font-black text-xs tracking-wider">
                        <th className="py-2.5 px-3">SIZE</th>
                        <th className="py-2.5 px-3">CHEST</th>
                        <th className="py-2.5 px-3">LENGTH</th>
                        <th className="py-2.5 px-3">SLEEVE</th>
                        <th className="py-2.5 px-3">EXTRA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {OVERSIZED_SIZE_CHART.map((row, idx) => (
                        <tr
                          key={row.size}
                          className={`border-t border-slate-200 font-bold ${
                            idx % 2 === 1 ? "bg-slate-50" : ""
                          }`}
                        >
                          <td className="py-2 px-3 font-black">{row.size}</td>
                          <td className="py-2 px-3">{row.chest}&quot;</td>
                          <td className="py-2 px-3">{row.length}&quot;</td>
                          <td className="py-2 px-3">{row.sleeve}&quot;</td>
                          <td className="py-2 px-3 text-xs font-extrabold text-[#b45309]">
                            {row.extraFee > 0 ? `+₹${row.extraFee}` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#eff6ff] border-[3px] border-[#2563eb] flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#1d4ed8] shrink-0 mt-0.5" />
                <div className="font-sans text-sm leading-relaxed text-[#1e3a8a]">
                  <strong className="font-black block text-xs tracking-wider text-[#1d4ed8] mb-0.5">
                    CAMPUS PICKUP NOTICE (EXTERNAL BUYERS)
                  </strong>
                  Merch is <strong>not shipped to home addresses</strong>. If you are
                  outside IIIT Bhubaneswar, you (or a representative){" "}
                  <strong>must collect your order in person</strong> from the IIIT
                  Bhubaneswar campus during the Fest dates:{" "}
                  <strong>5, 6, 7 February 2027</strong>.
                </div>
              </div>

              <div className="flex justify-end">
                <a
                  href={MERCH_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playSfx("powerup")}
                  className="py-3 px-5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider inline-flex items-center gap-1.5"
                >
                  BUY NOW
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          )}

          {/* ================= POSTER / LIVE PROMO LIGHTBOX ================= */}
          {activeModal === "poster" && (
            <div className="flex flex-col items-center gap-3.5">
              <div className="w-full rounded-xl overflow-hidden border-[3px] border-[#0f172a] bg-[#0f172a] flex items-center justify-center shadow-[4px_4px_0_rgba(15,23,42,0.25)]">
                {posterItem === "group" && (
                  <img
                    src={MERCH_ASSETS.posterGroup}
                    alt="D3 Fest Official Merch Drop Poster"
                    className="w-full max-h-[60dvh] object-contain"
                  />
                )}
                {posterItem === "grid" && (
                  <img
                    src={MERCH_ASSETS.posterGrid}
                    alt="D3 Fest Red and Blue Front and Back Poster"
                    className="w-full max-h-[60dvh] object-contain"
                  />
                )}
                {posterItem === "reel" && (
                  <video
                    src={MERCH_ASSETS.promoCoupleVideo}
                    autoPlay
                    loop
                    controls
                    playsInline
                    className="w-full max-h-[60dvh] object-contain bg-black"
                  />
                )}
              </div>
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <p className="font-sans text-xs font-bold text-slate-600">
                  Oversized cotton tees • Red &amp; Blue editions
                </p>
                <a
                  href={MERCH_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playSfx("powerup")}
                  className="py-2 px-4 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white border-2 border-[#0f172a] shadow-[3px_3px_0_#0f172a] font-sans font-black text-xs inline-flex items-center gap-1.5"
                >
                  BUY NOW
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
