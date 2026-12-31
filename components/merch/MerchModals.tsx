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
  Film,
  Image as ImageIcon,
  Clock,
  Shirt,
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
  | "lookbook"
  | "bag";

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

  // Matched fabric color to cleanly cover the printed "YOUR NAME" placeholder when previewing custom / blank back
  const patchColor = color === "red" ? "#981920" : "#183d8a";
  const displayName = customName.trim().toUpperCase() || "YOUR NAME";

  return (
    <div className="relative w-full max-w-[300px] sm:max-w-[330px] aspect-square mx-auto flex items-center justify-center select-none">
      {/* Subtle cream studio radial backing */}
      <div
        className="absolute inset-2 rounded-xl border-2 border-[#334155]/20"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, #fffdf5 0%, #f3ead3 100%)",
        }}
      />
      <div className="relative w-[86%] h-[86%] flex items-center justify-center">
        <img
          src={src}
          alt={`D3 Fest ${color.toUpperCase()} Tee ${side}`}
          className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(30,41,59,0.22)]"
          draggable={false}
        />
        {/* Live custom name overlay (back view only) */}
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
                className="font-silkscreen font-bold text-white uppercase tracking-wide text-center leading-none truncate px-1"
                style={{
                  fontSize:
                    displayName.length > 10
                      ? "clamp(9px, 2.3vw, 13px)"
                      : displayName.length > 7
                      ? "clamp(10px, 2.8vw, 15px)"
                      : "clamp(12px, 3.2vw, 18px)",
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
      {/* Corner label pill */}
      <span className="absolute top-4 left-4 px-2 py-0.5 bg-[#1e293b] text-[#fde047] font-pixel text-[8px] border border-[#f8fafc] shadow-[2px_2px_0_rgba(0,0,0,0.3)]">
        {side.toUpperCase()}
      </span>
      <span
        className="absolute top-4 right-4 px-2 py-0.5 text-white font-pixel text-[8px] border border-[#1e293b] shadow-[2px_2px_0_rgba(0,0,0,0.3)]"
        style={{ backgroundColor: color === "red" ? "#c92a2a" : "#1d4ed8" }}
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
  playSfx: (t: "blip" | "coin" | "powerup" | "start" | "jump" | "laser" | "gameover") => void;
  initialLookbookTab?: "couple" | "red" | "blue" | "video1" | "video2";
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
  playSfx,
  initialLookbookTab = "couple",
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
  const [lookbookTab, setLookbookTab] = useState<
    "couple" | "red" | "blue" | "video1" | "video2"
  >(initialLookbookTab);

  useEffect(() => {
    if (selectedColor === "red") setPreviewTee("red");
    else if (selectedColor === "blue") setPreviewTee("blue");
  }, [selectedColor]);

  useEffect(() => {
    if (activeModal === "lookbook") {
      setLookbookTab(initialLookbookTab);
    }
  }, [activeModal, initialLookbookTab]);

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
                it.withName
                  ? `Name: ${it.customName || "TBD"}`
                  : "No Name"
              }`
          )
          .join("\n") +
        `\nEstimated Total: Rs. ${bagSummary.subtotal}`
      : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-[2px] pt-16 pb-4 px-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-3xl max-h-[84dvh] flex flex-col bg-[#fff9ea] border-4 border-[#2b3a4a] shadow-[8px_8px_0_#1e293b] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          className="shrink-0 flex items-center justify-between gap-3 px-4 py-2.5 border-b-4 border-[#2b3a4a]"
          style={{
            background:
              activeModal === "inspector"
                ? selectedColor === "red"
                  ? "#c92a2a"
                  : selectedColor === "blue"
                  ? "#1d4ed8"
                  : "linear-gradient(90deg, #c92a2a 0%, #1d4ed8 100%)"
                : activeModal === "deals"
                ? "#d97706"
                : activeModal === "lookbook"
                ? "#0f766e"
                : "#334155",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {activeModal === "inspector" && (
              <Shirt className="w-4 h-4 text-[#fde047] shrink-0" />
            )}
            {activeModal === "deals" && (
              <Sparkles className="w-4 h-4 text-[#fde047] shrink-0" />
            )}
            {activeModal === "lookbook" && (
              <ImageIcon className="w-4 h-4 text-[#fde047] shrink-0" />
            )}
            {activeModal === "bag" && (
              <ShoppingBag className="w-4 h-4 text-[#fde047] shrink-0" />
            )}
            <h2 className="font-pixel text-[10px] sm:text-xs text-white truncate drop-shadow-[1.5px_1.5px_0_rgba(0,0,0,0.45)]">
              {activeModal === "inspector" && "FITTING ROOM // 240 GSM TEE"}
              {activeModal === "deals" && "NEW YEAR DROP // DEALS & INFO"}
              {activeModal === "lookbook" && "D³ LOOKBOOK & PROMO REELS"}
              {activeModal === "bag" && `MERCH CASHIER // BAG (${bagSummary.totalTees})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              onClose();
            }}
            className="w-7 h-7 flex items-center justify-center bg-[#ef4444] hover:bg-[#dc2626] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 text-[#1e293b]">
          {/* ================= FITTING ROOM / INSPECTOR ================= */}
          {activeModal === "inspector" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-start">
              {/* Left: Live Real Shirt Preview */}
              <div className="flex flex-col items-center gap-2.5">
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#fef3c7] hover:bg-[#fde68a] border-2 border-[#2b3a4a] shadow-[2px_2px_0_#2b3a4a] font-pixel text-[8px] text-[#1e293b] cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    FLIP TO {viewSide === "front" ? "BACK" : "FRONT"}
                  </button>
                  {selectedColor === "both" && (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setPreviewTee((c) => (c === "red" ? "blue" : "red"));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-white border-2 border-[#2b3a4a] shadow-[2px_2px_0_#2b3a4a] font-pixel text-[8px] cursor-pointer"
                      style={{
                        backgroundColor:
                          previewTee === "red" ? "#1d4ed8" : "#c92a2a",
                      }}
                    >
                      VIEW {previewTee === "red" ? "BLUE" : "RED"} TEE
                    </button>
                  )}
                </div>
                <p className="font-vt323 text-base text-slate-600 text-center leading-tight">
                  {withName && viewSide === "front"
                    ? "Flip to BACK to preview your custom printed name!"
                    : "Oversized fit • Heavyweight 240 GSM cotton fabric"}
                </p>
              </div>

              {/* Right: Configurator */}
              <div className="space-y-3">
                {/* Colour Choice */}
                <div>
                  <label className="block font-pixel text-[8px] text-[#334155] mb-1.5">
                    1. COLOUR CHOICE
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "red", label: "RED", bg: "#c92a2a" },
                        { id: "blue", label: "BLUE", bg: "#1d4ed8" },
                        { id: "both", label: "BOTH", bg: "#0f766e" },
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
                          className={`py-2 px-1.5 border-2 font-pixel text-[8.5px] cursor-pointer transition-transform ${
                            active
                              ? "text-white border-[#1e293b] shadow-[3px_3px_0_#1e293b] -translate-y-0.5"
                              : "bg-white text-[#334155] border-[#94a3b8] hover:border-[#2b3a4a]"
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
                <div className="p-2.5 bg-white border-2 border-[#2b3a4a]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-pixel text-[8px] text-[#334155]">
                      2. NAME PRINT ON BACK
                    </span>
                    <span className="font-vt323 text-base text-[#b45309] font-bold">
                      +₹{MERCH_PRICES.namePrintFee}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setWithName(false);
                      }}
                      className={`py-1.5 border-2 font-pixel text-[8px] cursor-pointer ${
                        !withName
                          ? "bg-[#1e293b] text-[#fde047] border-[#1e293b]"
                          : "bg-slate-50 text-slate-600 border-slate-300"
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
                      className={`py-1.5 border-2 font-pixel text-[8px] cursor-pointer ${
                        withName
                          ? "bg-[#16a34a] text-white border-[#1e293b]"
                          : "bg-slate-50 text-slate-600 border-slate-300"
                      }`}
                    >
                      YES (+₹20)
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
                      placeholder="TYPE YOUR NAME (MAX 14)"
                      className="w-full px-2.5 py-1.5 bg-[#fffdf5] border-2 border-[#2b3a4a] font-pixel text-[9px] text-[#1e293b] placeholder:text-slate-400 uppercase focus:outline-none focus:border-[#2563eb]"
                    />
                  )}
                </div>

                {/* Size Selector */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-pixel text-[8px] text-[#334155]">
                      3. OVERSIZED SIZE
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setShowSizeChart((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 font-pixel text-[7px] text-[#1d4ed8] underline cursor-pointer"
                    >
                      <Ruler className="w-3 h-3" />
                      {showSizeChart ? "HIDE CHART" : "SIZE CHART"}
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
                          className={`py-1.5 border-2 text-center cursor-pointer transition-transform ${
                            active
                              ? "bg-[#facc15] text-[#1e293b] border-[#1e293b] shadow-[2px_2px_0_#1e293b] -translate-y-0.5"
                              : "bg-white text-[#334155] border-[#94a3b8] hover:border-[#2b3a4a]"
                          }`}
                        >
                          <div className="font-pixel text-[8.5px]">
                            {spec.size}
                          </div>
                          <div className="font-vt323 text-sm leading-none mt-0.5">
                            {spec.chest}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="font-vt323 text-base text-slate-700 mt-1">
                    Selected: <strong>{size}</strong> — Chest {currentSizeSpec.chest}&quot; • Length{" "}
                    {currentSizeSpec.length}&quot; • Sleeve {currentSizeSpec.sleeve}&quot;
                    {size === "XXL" && (
                      <span className="text-[#c92a2a] font-bold">
                        {" "}
                        (+₹{MERCH_PRICES.xxlExtraFee} extra)
                      </span>
                    )}
                  </p>

                  {showSizeChart && (
                    <div className="mt-2 overflow-x-auto border-2 border-[#2b3a4a] bg-white">
                      <table className="w-full text-center font-vt323 text-base border-collapse">
                        <thead>
                          <tr className="bg-[#1e293b] text-[#fde047] font-pixel text-[7px]">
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
                              className={`border-t border-slate-200 ${
                                row.size === size ? "bg-[#fef9c3] font-bold" : ""
                              }`}
                            >
                              <td className="py-1 px-2">{row.size}</td>
                              <td className="py-1 px-2">{row.chest}</td>
                              <td className="py-1 px-2">{row.length}</td>
                              <td className="py-1 px-2">{row.sleeve}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Live Price Box (No original price / no discount %) */}
                <div className="p-3 bg-[#fffdf5] border-3 border-[#2b3a4a] shadow-[3px_3px_0_rgba(30,41,59,0.2)] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-[7px] text-slate-500">
                      NEW YEAR OFFER PRICE
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <PixelCoinIcon className="w-5 h-5" />
                      <span className="font-pixel text-base sm:text-lg text-[#c92a2a]">
                        ₹{priceInfo.total}
                      </span>
                    </div>
                    {priceInfo.xxlExtra > 0 && (
                      <div className="font-vt323 text-sm text-slate-600 leading-none mt-0.5">
                        Includes +₹{priceInfo.xxlExtra} for XXL
                      </div>
                    )}
                  </div>
                  <div className="text-right font-vt323 text-sm text-slate-600 leading-tight">
                    <div>Valid till</div>
                    <div className="font-bold text-[#1e293b]">1 Jan 2027</div>
                    <div>11:59 PM IST</div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                    className="py-2.5 px-3 bg-[#facc15] hover:bg-[#fde047] text-[#1e293b] border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {addedFlash ? "ADDED!" : "ADD TO BAG"}
                  </button>
                  <a
                    href={MERCH_FORM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playSfx("powerup")}
                    className="py-2.5 px-3 bg-[#22c55e] hover:bg-[#16a34a] text-white border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8.5px] inline-flex items-center justify-center gap-1.5 text-center active:translate-y-0.5"
                  >
                    BUY NOW
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleCopyText(singleOrderSummary)}
                    className="inline-flex items-center gap-1 font-vt323 text-base text-[#1d4ed8] hover:underline cursor-pointer"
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
                    className="font-vt323 text-base text-[#334155] hover:underline cursor-pointer"
                  >
                    View Bag ({bagSummary.totalTees}) →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= DEALS, SIZE CHART & PICKUP ================= */}
          {activeModal === "deals" && (
            <div className="space-y-4">
              {/* Countdown Strip */}
              <div className="p-3 bg-[#fef3c7] border-2 border-[#b45309] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-pixel text-[8.5px] sm:text-[9.5px] text-[#92400e]">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>NEW YEAR OFFER ENDS 1 JAN 2027, 11:59 PM IST</span>
                </div>
                <span className="px-2.5 py-1 bg-[#1e293b] text-[#fde047] font-pixel text-[8px] border border-[#1e293b]">
                  {countdownText}
                </span>
              </div>

              {/* Exact Price Table (NO original price / NO discount %) */}
              <div>
                <h3 className="font-pixel text-[9px] text-[#1e293b] mb-2">
                  ★ OFFICIAL 240 GSM OVERSIZED TEE PRICING
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { label: "ANY COLOUR • NO NAME", price: MERCH_PRICES.singleNoName, badge: "RED OR BLUE", color: "#c92a2a" },
                    { label: "ANY COLOUR • WITH NAME", price: MERCH_PRICES.singleWithName, badge: "+₹20 NAME PRINT", color: "#b45309" },
                    { label: "BOTH COLOURS • NO NAME", price: MERCH_PRICES.bothNoName, badge: "RED + BLUE COMBO", color: "#1d4ed8" },
                    { label: "BOTH COLOURS • WITH NAME", price: MERCH_PRICES.bothWithName, badge: "COMBO + NAME", color: "#0f766e" },
                  ].map((tier) => (
                    <div
                      key={tier.label}
                      className="p-3 bg-white border-2 border-[#2b3a4a] shadow-[3px_3px_0_rgba(30,41,59,0.2)] flex items-center justify-between gap-2"
                    >
                      <div>
                        <span
                          className="inline-block px-1.5 py-0.5 text-white font-pixel text-[6.5px] mb-1"
                          style={{ backgroundColor: tier.color }}
                        >
                          {tier.badge}
                        </span>
                        <div className="font-vt323 text-lg font-bold leading-tight text-[#1e293b]">
                          {tier.label}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <PixelCoinIcon className="w-4 h-4" />
                        <span className="font-pixel text-sm text-[#1e293b]">
                          ₹{tier.price}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="font-vt323 text-base text-[#b45309] mt-1.5">
                  * Size XXL (46): Extra ₹{MERCH_PRICES.xxlExtraFee} will be charged as noted in the order form.
                </p>
              </div>

              {/* Size Chart */}
              <div>
                <h3 className="font-pixel text-[9px] text-[#1e293b] mb-2 flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-[#1d4ed8]" />
                  OVERSIZED T-SHIRT SIZE CHART (INCHES)
                </h3>
                <div className="overflow-x-auto border-2 border-[#2b3a4a] bg-white">
                  <table className="w-full text-center font-vt323 text-lg border-collapse">
                    <thead>
                      <tr className="bg-[#1e293b] text-[#fde047] font-pixel text-[8px]">
                        <th className="py-2 px-3">SIZE</th>
                        <th className="py-2 px-3">CHEST</th>
                        <th className="py-2 px-3">LENGTH</th>
                        <th className="py-2 px-3">SLEEVE</th>
                        <th className="py-2 px-3">NOTE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {OVERSIZED_SIZE_CHART.map((row) => (
                        <tr key={row.size} className="border-t border-slate-200">
                          <td className="py-1.5 px-3 font-bold">{row.size}</td>
                          <td className="py-1.5 px-3">{row.chest}</td>
                          <td className="py-1.5 px-3">{row.length}</td>
                          <td className="py-1.5 px-3">{row.sleeve}</td>
                          <td className="py-1.5 px-3 text-sm text-[#b45309]">
                            {row.extraFee > 0 ? `+₹${row.extraFee} extra` : "Standard"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Campus Pickup Notice */}
              <div className="p-3 bg-[#eff6ff] border-2 border-[#1d4ed8] flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-[#1d4ed8] shrink-0 mt-0.5" />
                <div className="font-vt323 text-lg leading-snug text-[#1e3a8a]">
                  <strong className="font-pixel text-[8px] block mb-1 text-[#1d4ed8]">
                    CAMPUS PICKUP NOTICE (EXTERNAL BUYERS)
                  </strong>
                  Merch is <strong>not shipped to home addresses</strong>. If you are
                  outside IIIT Bhubaneswar, you (or a representative){" "}
                  <strong>must collect your order in person</strong> from the IIIT
                  Bhubaneswar campus during the Fest dates:{" "}
                  <strong>5, 6, 7 February 2027</strong>.
                </div>
              </div>

              <div className="flex flex-wrap gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    onChangeColor("both");
                    onOpenModal("inspector");
                  }}
                  className="py-2.5 px-4 bg-[#facc15] hover:bg-[#fde047] text-[#1e293b] border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8.5px] cursor-pointer"
                >
                  CUSTOMIZE TEE
                </button>
                <a
                  href={MERCH_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playSfx("powerup")}
                  className="py-2.5 px-4 bg-[#22c55e] hover:bg-[#16a34a] text-white border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8.5px] inline-flex items-center gap-1.5"
                >
                  ORDER ON GOOGLE FORM
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {/* ================= LOOKBOOK & PROMO VIDEOS ================= */}
          {activeModal === "lookbook" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "couple", label: "COUPLE", icon: ImageIcon },
                    { id: "red", label: "RED FIT", icon: ImageIcon },
                    { id: "blue", label: "BLUE FIT", icon: ImageIcon },
                    { id: "video1", label: "PROMO REEL 1", icon: Film },
                    { id: "video2", label: "COUPLE REEL", icon: Film },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = lookbookTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        setLookbookTab(t.id);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 border-2 font-pixel text-[7.5px] cursor-pointer ${
                        active
                          ? "bg-[#0f766e] text-white border-[#1e293b] shadow-[2px_2px_0_#1e293b]"
                          : "bg-white text-[#334155] border-[#94a3b8]"
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="bg-[#f3ead3] border-3 border-[#2b3a4a] p-3 flex flex-col items-center justify-center min-h-[300px]">
                {lookbookTab === "couple" && (
                  <img
                    src={MERCH_ASSETS.coupleModels}
                    alt="D3 Fest Red and Blue Tees worn together"
                    className="max-h-[360px] w-auto object-contain"
                  />
                )}
                {lookbookTab === "red" && (
                  <img
                    src={MERCH_ASSETS.modelRed}
                    alt="D3 Fest Red Tee on model"
                    className="max-h-[360px] w-auto object-contain"
                  />
                )}
                {lookbookTab === "blue" && (
                  <img
                    src={MERCH_ASSETS.modelBlue}
                    alt="D3 Fest Blue Tee on model"
                    className="max-h-[360px] w-auto object-contain"
                  />
                )}
                {lookbookTab === "video1" && (
                  <video
                    src={MERCH_ASSETS.promoSingleVideo}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-[380px] w-auto rounded border-2 border-[#1e293b] bg-black"
                  />
                )}
                {lookbookTab === "video2" && (
                  <video
                    src={MERCH_ASSETS.promoCoupleVideo}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-[380px] w-auto rounded border-2 border-[#1e293b] bg-black"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-vt323 text-lg text-slate-700">
                  240 GSM oversized cotton • Custom name print available on the back (+₹20)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    onChangeColor(lookbookTab === "blue" ? "blue" : "red");
                    onOpenModal("inspector");
                  }}
                  className="py-2 px-3 bg-[#facc15] hover:bg-[#fde047] text-[#1e293b] border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] font-pixel text-[8px] cursor-pointer"
                >
                  TRY CUSTOM NAME →
                </button>
              </div>
            </div>
          )}

          {/* ================= CASHIER / SHOP BAG ================= */}
          {activeModal === "bag" && (
            <div className="space-y-4">
              {bag.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <div className="font-pixel text-xs text-[#334155]">
                    YOUR BAG IS EMPTY!
                  </div>
                  <p className="font-vt323 text-xl text-slate-600 max-w-md mx-auto">
                    Walk over to the Red or Blue racks to try on tees, preview your
                    custom name on the back, and add them to your bag!
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("blip");
                        onChangeColor("red");
                        onOpenModal("inspector");
                      }}
                      className="py-2 px-3.5 bg-[#c92a2a] text-white border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8px] cursor-pointer"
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
                      className="py-2 px-3.5 bg-[#1d4ed8] text-white border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8px] cursor-pointer"
                    >
                      BROWSE BLUE TEE
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {bag.map((item) => {
                      const info = calculateOrderPrice(
                        item.color,
                        item.withName,
                        item.size
                      );
                      return (
                        <div
                          key={item.uid}
                          className="p-2.5 bg-white border-2 border-[#2b3a4a] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={
                                item.color === "blue"
                                  ? MERCH_ASSETS.blueFront
                                  : MERCH_ASSETS.redFront
                              }
                              alt={item.color}
                              className="w-12 h-12 object-contain bg-[#f3ead3] border border-slate-300 p-0.5 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-pixel text-[8px] text-[#1e293b] truncate">
                                {item.color === "both"
                                  ? "BOTH (RED + BLUE)"
                                  : `D³ ${item.color.toUpperCase()} TEE`}
                              </div>
                              <div className="font-vt323 text-base text-slate-600 leading-tight">
                                Size {item.size} •{" "}
                                {item.withName
                                  ? `Name: "${item.customName || "TBD"}"`
                                  : "No Name Print"}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-pixel text-[9px] text-[#c92a2a]">
                              ₹{info.total}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                playSfx("blip");
                                onRemoveFromBag(item.uid);
                              }}
                              className="p-1.5 text-slate-500 hover:text-[#dc2626] cursor-pointer"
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
                    <div className="p-2 bg-[#dcfce7] border-2 border-[#15803d] font-vt323 text-lg text-[#14532d] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      {bagSummary.comboNote}
                    </div>
                  )}

                  <div className="p-3 bg-[#fffdf5] border-3 border-[#2b3a4a] flex items-center justify-between gap-2">
                    <div>
                      <div className="font-pixel text-[7.5px] text-slate-500">
                        ESTIMATED TOTAL ({bagSummary.totalTees} TEE
                        {bagSummary.totalTees > 1 ? "S" : ""})
                      </div>
                      <div className="font-vt323 text-sm text-slate-600">
                        Finalize &amp; pay in the official Google Form
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <PixelCoinIcon className="w-5 h-5" />
                      <span className="font-pixel text-lg text-[#c92a2a]">
                        ₹{bagSummary.subtotal}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyText(bagOrderSummary)}
                      className="py-2.5 px-3 bg-[#fef3c7] hover:bg-[#fde68a] text-[#1e293b] border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> COPIED SUMMARY
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> COPY ORDER SUMMARY
                        </>
                      )}
                    </button>
                    <a
                      href={MERCH_FORM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playSfx("powerup")}
                      className="py-2.5 px-3 bg-[#22c55e] hover:bg-[#16a34a] text-white border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8.5px] inline-flex items-center justify-center gap-1.5"
                    >
                      CHECKOUT ON FORM
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </>
              )}

              {/* Campus Pickup Quick Reminder */}
              <div className="p-2.5 bg-[#eff6ff] border-2 border-[#1d4ed8] font-vt323 text-base text-[#1e3a8a] flex items-start gap-2">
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
