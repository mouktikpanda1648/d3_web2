"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  RotateCw,
  ShoppingBag,
  ExternalLink,
  Copy,
  Check,
  Ruler,
  MapPin,
  Sparkles,
  Trash2,
  Clock,
  Shirt,
  Tag,
  ReceiptText,
} from "lucide-react";
import {
  MERCH_ASSETS,
  MERCH_FORM_URL,
  MERCH_PRICES,
  OVERSIZED_SIZE_CHART,
  calculateBagTotal,
  calculateOrderPrice,
  type OrderColorChoice,
  type TeeBagItem,
  type TeeColor,
  type TeeSize,
} from "./merch-data";
import { PixelCoinIcon } from "./MerchSprites";

export type ActiveModalType =
  | null
  | "inspector"
  | "deals"
  | "poster"
  | "bag";

export type PosterModalItem = "group" | "grid" | "reel";

function ShirtPreviewCard({
  color,
  side,
  withName,
  customName,
}: {
  color: TeeColor;
  side: "front" | "back";
  withName: boolean;
  customName: string;
}) {
  const src =
    color === "red"
      ? side === "front"
        ? MERCH_ASSETS.redFront
        : MERCH_ASSETS.redBack
      : side === "front"
      ? MERCH_ASSETS.blueFront
      : MERCH_ASSETS.blueBack;

  const patchColor = color === "red" ? "#981920" : "#183d8a";
  const displayName = customName.trim().toUpperCase() || "YOUR NAME";

  return (
    <div className="relative w-full max-w-[330px] aspect-square mx-auto flex items-center justify-center select-none">
      {/* Arcade studio spotlight frame */}
      <div
        className="absolute inset-0 rounded-2xl border-[3px] border-[#1e293b] shadow-[6px_6px_0_rgba(30,41,59,0.22)] overflow-hidden"
        style={{
          background:
            color === "red"
              ? "radial-gradient(circle at 50% 42%, #fffdf7 0%, #ffe4e6 100%)"
              : "radial-gradient(circle at 50% 42%, #fffdf7 0%, #dbeafe 100%)",
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(#0f172a 1.5px, transparent 1.5px)",
            backgroundSize: "14px 14px",
          }}
        />
      </div>

      <div className="relative w-[86%] h-[86%] flex items-center justify-center">
        <img
          src={src}
          alt={`D3 Fest ${color.toUpperCase()} Tee ${side}`}
          className="w-full h-full object-contain drop-shadow-[0_12px_18px_rgba(15,23,42,0.28)]"
          draggable={false}
        />
        {side === "back" && (
          <div
            className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none"
            style={{
              top: "79.5%",
              width: "49%",
              height: "11.5%",
              backgroundColor: patchColor,
              backgroundImage:
                "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(255,255,255,0.04) 55%, rgba(0,0,0,0.12) 100%)",
              borderRadius: "4px",
            }}
          >
            {withName ? (
              <span
                className="font-sans font-black text-white uppercase tracking-wider text-center leading-none truncate px-1"
                style={{
                  fontSize:
                    displayName.length > 10
                      ? "clamp(10px, 2.5vw, 14px)"
                      : displayName.length > 7
                      ? "clamp(11px, 3vw, 16px)"
                      : "clamp(13px, 3.4vw, 19px)",
                  textShadow:
                    "-1.5px -1.5px 0 #111, 1.5px -1.5px 0 #111, -1.5px 1.5px 0 #111, 1.5px 1.5px 0 #111, 0 2.5px 0 #111",
                }}
              >
                {displayName}
              </span>
            ) : (
              <span className="sr-only">Blank back without custom name</span>
            )}
          </div>
        )}
      </div>

      {/* Crisp corner pills */}
      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0f172a] text-[#fde047] font-sans font-black text-[11px] tracking-widest border-2 border-white shadow-[2px_2px_0_rgba(15,23,42,0.35)]">
        {side.toUpperCase()} VIEW
      </span>
      <span
        className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-white font-sans font-black text-[11px] tracking-wider border-2 border-[#0f172a] shadow-[2px_2px_0_rgba(15,23,42,0.35)]"
        style={{ backgroundColor: color === "red" ? "#dc2626" : "#2563eb" }}
      >
        240 GSM
      </span>
    </div>
  );
}

interface MerchModalsProps {
  activeModal: ActiveModalType;
  onClose: () => void;
  selectedColor: OrderColorChoice;
  onChangeColor: (color: OrderColorChoice) => void;
  bag: TeeBagItem[];
  onAddToBag: (item: Omit<TeeBagItem, "uid">) => void;
  onRemoveFromBag: (uid: string) => void;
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
  bag,
  onAddToBag,
  onRemoveFromBag,
  onOpenModal,
  countdownText,
  isOfferActive,
  playSfx,
  posterItem,
}: MerchModalsProps) {
  const [viewSide, setViewSide] = useState<"front" | "back">("back");
  const [previewTee, setPreviewTee] = useState<TeeColor>(
    selectedColor === "blue" ? "blue" : "red"
  );
  const [size, setSize] = useState<TeeSize>("L");
  const [withName, setWithName] = useState(false);
  const [customName, setCustomName] = useState("");
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [copied, setCopied] = useState(false);
  const [addedFlash, setAddedFlash] = useState(false);

  useEffect(() => {
    if (selectedColor === "red") setPreviewTee("red");
    else if (selectedColor === "blue") setPreviewTee("blue");
  }, [selectedColor]);

  useEffect(() => {
    if (!activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  const priceInfo = calculateOrderPrice(selectedColor, withName, size);
  const currentSizeSpec = OVERSIZED_SIZE_CHART.find((s) => s.size === size)!;
  const bagSummary = calculateBagTotal(bag);

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      playSfx("coin");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const singleOrderSummary = `D3 Fest '26 Merch Order\nColour: ${
    selectedColor === "both" ? "Both (Red + Blue)" : selectedColor.toUpperCase()
  }\nSize: ${size} - ${currentSizeSpec.chest}\nName Print: ${
    withName ? `Yes (${customName.trim().toUpperCase() || "TBD"})` : "No"
  }\nTotal: Rs. ${priceInfo.total}`;

  const bagOrderSummary =
    bag.length > 0
      ? `D3 Fest '26 Merch Bag (${bagSummary.totalTees} tee${
          bagSummary.totalTees > 1 ? "s" : ""
        })\n` +
        bag
          .map(
            (it, idx) =>
              `${idx + 1}. ${
                it.color === "both"
                  ? "BOTH (Red+Blue)"
                  : it.color.toUpperCase()
              } | Size ${it.size} | ${
                it.withName ? `Name: ${it.customName || "TBD"}` : "No Name"
              }`
          )
          .join("\n") +
        `\nEstimated Total: Rs. ${bagSummary.subtotal}`
      : "";

  const headerGradient =
    activeModal === "inspector"
      ? selectedColor === "red"
        ? "linear-gradient(90deg, #b91c1c 0%, #ef4444 100%)"
        : selectedColor === "blue"
        ? "linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)"
        : "linear-gradient(90deg, #b91c1c 0%, #7c3aed 50%, #1d4ed8 100%)"
      : activeModal === "deals"
      ? "linear-gradient(90deg, #d97706 0%, #f59e0b 100%)"
      : activeModal === "poster"
      ? "linear-gradient(90deg, #0f766e 0%, #14b8a6 100%)"
      : "linear-gradient(90deg, #1e293b 0%, #334155 100%)";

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
        {/* Header Bar with subtle diagonal arcade stripes */}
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
              {activeModal === "inspector" && (
                <Shirt className="w-4 h-4 text-[#fde047]" />
              )}
              {activeModal === "deals" && (
                <Tag className="w-4 h-4 text-[#fde047]" />
              )}
              {activeModal === "poster" && (
                <Sparkles className="w-4 h-4 text-[#fde047]" />
              )}
              {activeModal === "bag" && (
                <ReceiptText className="w-4 h-4 text-[#fde047]" />
              )}
            </span>
            <h2 className="font-sans font-black text-sm sm:text-base tracking-wider text-white truncate drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
              {activeModal === "inspector" && "CUSTOMIZE YOUR 240 GSM TEE"}
              {activeModal === "deals" && "MERCH PRICING & SIZE CHART"}
              {activeModal === "poster" &&
                (posterItem === "reel"
                  ? "D³ FEST PROMO SHOWCASE"
                  : "D³ FEST OFFICIAL POSTER")}
              {activeModal === "bag" &&
                `MERCH CHECKOUT BAG (${bagSummary.totalTees})`}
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
          {/* ================= FITTING ROOM / INSPECTOR ================= */}
          {activeModal === "inspector" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              {/* Left: Live Real Shirt Preview */}
              <div className="flex flex-col items-center gap-3">
                <ShirtPreviewCard
                  color={selectedColor === "both" ? previewTee : selectedColor}
                  side={viewSide}
                  withName={withName}
                  customName={customName}
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("blip");
                      setViewSide((s) => (s === "front" ? "back" : "front"));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#fef08a] hover:bg-[#fde047] border-2 border-[#0f172a] shadow-[3px_3px_0_#0f172a] font-sans font-black text-xs text-[#0f172a] cursor-pointer transition-transform active:translate-y-0.5"
                  >
                    <RotateCw className="w-3.5 h-3.5 stroke-[2.5]" />
                    FLIP TO {viewSide === "front" ? "BACK" : "FRONT"}
                  </button>
                  {selectedColor === "both" && (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setPreviewTee((c) => (c === "red" ? "blue" : "red"));
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white border-2 border-[#0f172a] shadow-[3px_3px_0_#0f172a] font-sans font-black text-xs cursor-pointer transition-transform active:translate-y-0.5"
                      style={{
                        backgroundColor:
                          previewTee === "red" ? "#2563eb" : "#dc2626",
                      }}
                    >
                      PREVIEW {previewTee === "red" ? "BLUE" : "RED"}
                    </button>
                  )}
                </div>
                <p className="font-sans text-xs font-semibold text-slate-600 text-center">
                  {withName && viewSide === "front"
                    ? "Flip to BACK view to see your custom printed name!"
                    : "Oversized fit • Heavyweight 240 GSM cotton fabric"}
                </p>
              </div>

              {/* Right: Configurator */}
              <div className="space-y-3.5">
                {/* Colour Choice */}
                <div>
                  <label className="block font-sans font-black text-xs tracking-wider text-slate-700 mb-1.5">
                    1. SELECT COLOUR
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "red", label: "RED TEE", bg: "#dc2626" },
                        { id: "blue", label: "BLUE TEE", bg: "#2563eb" },
                        { id: "both", label: "BOTH", bg: "#7c3aed" },
                      ] as const
                    ).map((opt) => {
                      const active = selectedColor === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSfx("blip");
                            onChangeColor(opt.id);
                          }}
                          className={`py-2.5 px-2 rounded-lg border-2 font-sans font-black text-xs tracking-wide cursor-pointer transition-all ${
                            active
                              ? "text-white border-[#0f172a] shadow-[3px_3px_0_#0f172a] -translate-y-0.5"
                              : "bg-white text-slate-700 border-slate-300 hover:border-[#0f172a]"
                          }`}
                          style={active ? { backgroundColor: opt.bg } : undefined}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Name Print */}
                <div className="p-3 rounded-xl bg-white border-2 border-[#0f172a] shadow-[3px_3px_0_rgba(15,23,42,0.12)]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-sans font-black text-xs tracking-wider text-slate-700">
                      2. CUSTOM NAME ON BACK
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#fef3c7] border border-[#f59e0b] font-sans font-extrabold text-[11px] text-[#b45309]">
                      +₹{MERCH_PRICES.namePrintFee}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setWithName(false);
                      }}
                      className={`py-2 rounded-lg border-2 font-sans font-black text-xs cursor-pointer transition-all ${
                        !withName
                          ? "bg-[#0f172a] text-[#fde047] border-[#0f172a]"
                          : "bg-slate-50 text-slate-600 border-slate-300 hover:border-slate-500"
                      }`}
                    >
                      NO NAME
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setWithName(true);
                        setViewSide("back");
                      }}
                      className={`py-2 rounded-lg border-2 font-sans font-black text-xs cursor-pointer transition-all ${
                        withName
                          ? "bg-[#16a34a] text-white border-[#0f172a]"
                          : "bg-slate-50 text-slate-600 border-slate-300 hover:border-slate-500"
                      }`}
                    >
                      ADD NAME (+₹20)
                    </button>
                  </div>
                  {withName && (
                    <input
                      type="text"
                      maxLength={14}
                      value={customName}
                      onChange={(e) => {
                        setCustomName(e.target.value);
                        setViewSide("back");
                      }}
                      placeholder="Type your name (max 14 chars)"
                      className="w-full px-3 py-2 rounded-lg bg-[#fffdf5] border-2 border-[#0f172a] font-sans font-black text-sm text-[#0f172a] placeholder:text-slate-400 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                    />
                  )}
                </div>

                {/* Size Selector */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-sans font-black text-xs tracking-wider text-slate-700">
                      3. OVERSIZED SIZE
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setShowSizeChart((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 font-sans font-bold text-xs text-[#2563eb] hover:underline cursor-pointer"
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      {showSizeChart ? "Hide Chart" : "Size Chart"}
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {OVERSIZED_SIZE_CHART.map((spec) => {
                      const active = size === spec.size;
                      return (
                        <button
                          key={spec.size}
                          type="button"
                          onClick={() => {
                            playSfx("blip");
                            setSize(spec.size);
                          }}
                          className={`py-2 rounded-lg border-2 text-center cursor-pointer transition-all ${
                            active
                              ? "bg-[#facc15] text-[#0f172a] border-[#0f172a] shadow-[3px_3px_0_#0f172a] -translate-y-0.5"
                              : "bg-white text-slate-700 border-slate-300 hover:border-[#0f172a]"
                          }`}
                        >
                          <div className="font-sans font-black text-xs leading-none">
                            {spec.size}
                          </div>
                          <div className="font-sans font-bold text-[11px] text-slate-600 mt-1 leading-none">
                            {spec.chest}&quot;
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="font-sans text-xs font-semibold text-slate-700 mt-1.5">
                    Size <strong>{size}</strong>: Chest {currentSizeSpec.chest}&quot; • Length{" "}
                    {currentSizeSpec.length}&quot; • Sleeve {currentSizeSpec.sleeve}&quot;
                    {size === "XXL" && (
                      <span className="text-[#dc2626] font-extrabold">
                        {" "}
                        (+₹{MERCH_PRICES.xxlExtraFee} extra)
                      </span>
                    )}
                  </p>

                  {showSizeChart && (
                    <div className="mt-2 rounded-lg overflow-hidden border-2 border-[#0f172a] bg-white">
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
                              className={`border-t border-slate-200 font-bold ${
                                row.size === size ? "bg-[#fef9c3]" : ""
                              }`}
                            >
                              <td className="py-1.5 px-2">{row.size}</td>
                              <td className="py-1.5 px-2">{row.chest}&quot;</td>
                              <td className="py-1.5 px-2">{row.length}&quot;</td>
                              <td className="py-1.5 px-2">{row.sleeve}&quot;</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Live Price Card (No original price / no discount %) */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#fef9c3] via-[#fffbeb] to-[#fef9c3] border-[3px] border-[#0f172a] shadow-[4px_4px_0_rgba(15,23,42,0.18)] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-sans font-extrabold text-[11px] tracking-wider text-slate-600 uppercase">
                      {isOfferActive ? "New Year Offer Price" : "Official Price"}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <PixelCoinIcon className="w-6 h-6" />
                      <span className="font-sans font-black text-2xl text-[#b91c1c] leading-none">
                        ₹{priceInfo.total}
                      </span>
                    </div>
                    {priceInfo.xxlExtra > 0 && (
                      <div className="font-sans text-[11px] font-bold text-slate-600 mt-0.5">
                        Includes +₹{priceInfo.xxlExtra} for XXL
                      </div>
                    )}
                  </div>
                  {isOfferActive && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-[#0f172a] text-right">
                      <div className="font-sans font-bold text-[10px] text-slate-300 uppercase">
                        Offer Valid Till
                      </div>
                      <div className="font-sans font-black text-xs text-[#fde047]">
                        1 Jan 2027
                      </div>
                      <div className="font-sans text-[10px] text-white">
                        11:59 PM IST
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onAddToBag({
                        color: selectedColor,
                        size,
                        withName,
                        customName: withName
                          ? customName.trim().toUpperCase()
                          : "",
                      });
                      playSfx("coin");
                      setAddedFlash(true);
                      window.setTimeout(() => setAddedFlash(false), 1200);
                    }}
                    className="py-3 px-4 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-[3px] border-[#0f172a] shadow-[0_4px_0_#0f172a] font-sans font-black text-xs tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-1 active:shadow-none transition-all"
                  >
                    <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
                    {addedFlash ? "ADDED TO BAG!" : "ADD TO BAG"}
                  </button>
                  <a
                    href={MERCH_FORM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playSfx("powerup")}
                    className="py-3 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white border-[3px] border-[#0f172a] shadow-[0_4px_0_#0f172a] font-sans font-black text-xs tracking-wider inline-flex items-center justify-center gap-1.5 active:translate-y-1 active:shadow-none transition-all"
                  >
                    BUY ON FORM
                    <ExternalLink className="w-4 h-4 stroke-[2.5]" />
                  </a>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs font-sans font-bold">
                  <button
                    type="button"
                    onClick={() => handleCopyText(singleOrderSummary)}
                    className="inline-flex items-center gap-1 text-[#2563eb] hover:underline cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied order details!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy choice for Google Form
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("blip");
                      onOpenModal("bag");
                    }}
                    className="text-slate-700 hover:text-[#0f172a] hover:underline cursor-pointer"
                  >
                    Open Bag ({bagSummary.totalTees}) →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= DEALS, SIZE CHART & PICKUP ================= */}
          {activeModal === "deals" && (
            <div className="space-y-4">
              {/* Countdown Strip (automatically hidden after 1 Jan 2027) */}
              {isOfferActive && (
                <div className="p-3.5 rounded-xl bg-[#fef3c7] border-[3px] border-[#d97706] flex flex-wrap items-center justify-between gap-2 shadow-[4px_4px_0_rgba(217,119,6,0.2)]">
                  <div className="flex items-center gap-2 font-sans font-black text-xs sm:text-sm text-[#92400e]">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>New Year Offer valid till 1 Jan 2027, 11:59 PM IST</span>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-[#0f172a] text-[#fde047] font-sans font-black text-xs tracking-wider">
                    {countdownText}
                  </span>
                </div>
              )}

              {/* Exact Price Table (NO original price / NO discount %) */}
              <div>
                <h3 className="font-sans font-black text-sm tracking-wide text-[#0f172a] mb-2.5 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#d97706]" />
                  240 GSM Oversized Tee Pricing
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      label: "Any Colour • No Name",
                      price: MERCH_PRICES.singleNoName,
                      badge: "RED OR BLUE",
                      color: "#dc2626",
                      bg: "#fef2f2",
                    },
                    {
                      label: "Any Colour • With Name",
                      price: MERCH_PRICES.singleWithName,
                      badge: "+₹20 NAME PRINT",
                      color: "#d97706",
                      bg: "#fffbeb",
                    },
                    {
                      label: "Both Colours • No Name",
                      price: MERCH_PRICES.bothNoName,
                      badge: "RED + BLUE COMBO",
                      color: "#2563eb",
                      bg: "#eff6ff",
                    },
                    {
                      label: "Both Colours • With Name",
                      price: MERCH_PRICES.bothWithName,
                      badge: "COMBO + NAME",
                      color: "#7c3aed",
                      bg: "#f5f3ff",
                    },
                  ].map((tier) => (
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
                      <div className="flex items-center gap-1 shrink-0 bg-white px-2.5 py-1.5 rounded-lg border-2 border-[#0f172a]">
                        <PixelCoinIcon className="w-4 h-4" />
                        <span className="font-sans font-black text-base text-[#0f172a]">
                          ₹{tier.price}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="font-sans text-xs font-bold text-[#b45309] mt-2">
                  * Size XXL (46): Extra ₹{MERCH_PRICES.xxlExtraFee} will be charged as noted in the order form.
                </p>
              </div>

              {/* Size Chart */}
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

              {/* Campus Pickup Notice */}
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

              <div className="flex flex-wrap gap-2.5 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    onChangeColor("both");
                    onOpenModal("inspector");
                  }}
                  className="py-2.5 px-4 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider cursor-pointer"
                >
                  CUSTOMIZE TEE
                </button>
                <a
                  href={MERCH_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playSfx("powerup")}
                  className="py-2.5 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider inline-flex items-center gap-1.5"
                >
                  ORDER ON GOOGLE FORM
                  <ExternalLink className="w-3.5 h-3.5" />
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
                <button
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    onChangeColor("red");
                    onOpenModal("inspector");
                  }}
                  className="py-2 px-3.5 rounded-lg bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] shadow-[3px_3px_0_#0f172a] font-sans font-black text-xs cursor-pointer"
                >
                  CUSTOMIZE &amp; BUY →
                </button>
              </div>
            </div>
          )}

          {/* ================= CASHIER / SHOP BAG ================= */}
          {activeModal === "bag" && (
            <div className="space-y-4">
              {bag.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-[#fef3c7] border-[3px] border-[#0f172a] flex items-center justify-center shadow-[4px_4px_0_rgba(15,23,42,0.18)]">
                    <ShoppingBag className="w-8 h-8 text-[#d97706]" />
                  </div>
                  <div className="font-sans font-black text-lg text-[#0f172a]">
                    Your Bag Is Empty
                  </div>
                  <p className="font-sans text-sm text-slate-600 max-w-md mx-auto">
                    Pick a Red or Blue 240 GSM oversized tee to preview your custom
                    name on the back and add it here for an instant price summary.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        onChangeColor("red");
                        onOpenModal("inspector");
                      }}
                      className="py-2.5 px-4 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs cursor-pointer"
                    >
                      BROWSE RED TEE
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        onChangeColor("blue");
                        onOpenModal("inspector");
                      }}
                      className="py-2.5 px-4 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs cursor-pointer"
                    >
                      BROWSE BLUE TEE
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Receipt-styled bag items */}
                  <div className="rounded-xl bg-white border-[3px] border-[#0f172a] divide-y-2 divide-dashed divide-slate-300 shadow-[4px_4px_0_rgba(15,23,42,0.15)] overflow-hidden">
                    {bag.map((item) => {
                      const info = calculateOrderPrice(
                        item.color,
                        item.withName,
                        item.size
                      );
                      return (
                        <div
                          key={item.uid}
                          className="p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={
                                item.color === "blue"
                                  ? MERCH_ASSETS.blueFront
                                  : MERCH_ASSETS.redFront
                              }
                              alt={item.color}
                              className="w-12 h-12 rounded-lg object-contain bg-[#f8f1df] border-2 border-slate-300 p-1 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-sans font-black text-sm text-[#0f172a] truncate">
                                {item.color === "both"
                                  ? "Both Tees (Red + Blue)"
                                  : `D³ ${item.color.toUpperCase()} Tee`}
                              </div>
                              <div className="font-sans text-xs font-semibold text-slate-600">
                                Size {item.size} •{" "}
                                {item.withName
                                  ? `Name: "${item.customName || "TBD"}"`
                                  : "No Name Print"}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-sans font-black text-sm text-[#b91c1c]">
                              ₹{info.total}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                playSfx("blip");
                                onRemoveFromBag(item.uid);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#dc2626] hover:bg-red-50 cursor-pointer"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {bagSummary.comboNote && (
                    <div className="p-2.5 rounded-xl bg-[#dcfce7] border-2 border-[#16a34a] font-sans font-bold text-xs text-[#14532d] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      {bagSummary.comboNote}
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-[#fef9c3] border-[3px] border-[#0f172a] flex items-center justify-between gap-2">
                    <div>
                      <div className="font-sans font-black text-xs text-slate-700 uppercase">
                        Estimated Total ({bagSummary.totalTees} tee
                        {bagSummary.totalTees > 1 ? "s" : ""})
                      </div>
                      <div className="font-sans text-xs text-slate-600">
                        Complete your order in the official Google Form
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <PixelCoinIcon className="w-5 h-5" />
                      <span className="font-sans font-black text-2xl text-[#b91c1c]">
                        ₹{bagSummary.subtotal}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyText(bagOrderSummary)}
                      className="py-3 px-4 rounded-xl bg-white hover:bg-slate-50 text-[#0f172a] border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-[#16a34a]" /> COPIED SUMMARY
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" /> COPY ORDER SUMMARY
                        </>
                      )}
                    </button>
                    <a
                      href={MERCH_FORM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playSfx("powerup")}
                      className="py-3 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      CHECKOUT ON FORM
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </>
              )}

              <div className="p-3 rounded-xl bg-[#eff6ff] border-2 border-[#2563eb] font-sans text-xs font-semibold text-[#1e3a8a] flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" />
                <span>
                  External buyers must collect in person at{" "}
                  <strong>IIIT Bhubaneswar</strong> during{" "}
                  <strong>5–7 Feb 2027</strong> (no home shipping).
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
