"use client";

import React from "react";

export function PixelCoinIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect x="3" y="0" width="6" height="1" fill="#7c4700" />
      <rect x="2" y="1" width="8" height="1" fill="#7c4700" />
      <rect x="1" y="2" width="10" height="8" fill="#7c4700" />
      <rect x="2" y="10" width="8" height="1" fill="#7c4700" />
      <rect x="3" y="11" width="6" height="1" fill="#7c4700" />
      <rect x="3" y="1" width="6" height="10" fill="#facc15" />
      <rect x="2" y="2" width="8" height="8" fill="#facc15" />
      <rect x="3" y="2" width="2" height="2" fill="#fef9c3" />
      <rect x="5" y="3" width="2" height="6" fill="#ca8a04" />
      <rect x="4" y="4" width="1" height="4" fill="#d97706" />
      <rect x="7" y="4" width="1" height="4" fill="#d97706" />
    </svg>
  );
}

/** Cute 2D pixel-art red-cap explorer matching the boutique reference art */
export function ShopBackpackerSprite({
  facing,
  moving,
  stepFrame,
}: {
  facing: "left" | "right";
  moving: boolean;
  stepFrame: number; // 0 or 1
}) {
  const legA = moving ? (stepFrame === 0 ? -2 : 2) : 0;
  const legB = moving ? (stepFrame === 0 ? 2 : -2) : 0;
  const armSwing = moving ? (stepFrame === 0 ? 2 : -2) : 0;
  const bob = moving ? (stepFrame === 0 ? -2 : 0) : 0;

  return (
    <svg
      viewBox="0 0 28 38"
      width="68"
      height="92"
      shapeRendering="crispEdges"
      className="block drop-shadow-[0_2px_0_rgba(35,45,59,0.22)]"
      style={{
        transform: facing === "left" ? "scaleX(-1)" : "none",
      }}
      aria-label="Player 1 character"
    >
      <g transform={`translate(0, ${bob})`}>
        {/* Backpack (behind character) */}
        <rect x="3" y="17" width="6" height="10" fill="#232d3b" />
        <rect x="4" y="18" width="4" height="8" fill="#8b4d2b" />
        <rect x="4" y="19" width="3" height="3" fill="#a8623a" />
        <rect x="4" y="23" width="4" height="1" fill="#5c3119" />

        {/* Red Cap Outline & Crown */}
        <rect x="8" y="2" width="11" height="2" fill="#232d3b" />
        <rect x="6" y="4" width="15" height="2" fill="#232d3b" />
        <rect x="5" y="6" width="19" height="4" fill="#232d3b" />
        <rect x="8" y="3" width="11" height="2" fill="#d92b2b" />
        <rect x="7" y="5" width="13" height="3" fill="#e53935" />
        {/* White front panel & logo patch */}
        <rect x="13" y="4" width="5" height="3" fill="#f8fafc" />
        <rect x="15" y="5" width="2" height="1" fill="#d92b2b" />
        {/* Cap bill sticking right */}
        <rect x="16" y="8" width="8" height="2" fill="#b71c1c" />
        <rect x="17" y="7" width="6" height="1" fill="#ef4444" />

        {/* Hair / Sideburns */}
        <rect x="6" y="10" width="5" height="5" fill="#232d3b" />
        <rect x="7" y="10" width="3" height="4" fill="#4b2a19" />
        <rect x="10" y="10" width="2" height="2" fill="#4b2a19" />

        {/* Head / Face */}
        <rect x="9" y="10" width="10" height="7" fill="#232d3b" />
        <rect x="10" y="10" width="8" height="6" fill="#f6c79c" />
        {/* Cheek shade */}
        <rect x="10" y="14" width="2" height="1" fill="#e8aa7b" />
        {/* Ear */}
        <rect x="8" y="12" width="2" height="2" fill="#f0b685" />
        {/* Eyes */}
        <rect x="13" y="12" width="1" height="2" fill="#232d3b" />
        <rect x="16" y="12" width="1" height="2" fill="#232d3b" />
        {/* Mouth */}
        <rect x="14" y="15" width="2" height="1" fill="#a8623a" />

        {/* Torso: Blue Jacket + White Tee */}
        <rect x="8" y="17" width="11" height="9" fill="#232d3b" />
        <rect x="9" y="18" width="9" height="7" fill="#2563eb" />
        {/* White tee center */}
        <rect x="13" y="18" width="4" height="7" fill="#f8fafc" />
        {/* Jacket collar & zipper line */}
        <rect x="10" y="18" width="3" height="2" fill="#60a5fa" />
        <rect x="17" y="18" width="1" height="6" fill="#1d4ed8" />
        {/* Red backpack strap */}
        <rect x="9" y="18" width="2" height="5" fill="#dc2626" />

        {/* Back Arm */}
        <g transform={`translate(${-armSwing}, 0)`}>
          <rect x="17" y="19" width="3" height="6" fill="#232d3b" />
          <rect x="18" y="20" width="1" height="3" fill="#2563eb" />
          <rect x="18" y="23" width="2" height="2" fill="#f6c79c" />
        </g>

        {/* Front Arm */}
        <g transform={`translate(${armSwing}, 0)`}>
          <rect x="10" y="20" width="4" height="6" fill="#232d3b" />
          <rect x="11" y="20" width="2" height="3" fill="#3b82f6" />
          <rect x="11" y="23" width="2" height="2" fill="#f6c79c" />
        </g>

        {/* Shorts */}
        <rect x="8" y="25" width="11" height="5" fill="#232d3b" />
        <rect x="9" y="26" width="4" height="3" fill="#3b82f6" />
        <rect x="14" y="26" width="4" height="3" fill="#2563eb" />
        <rect x="12" y="28" width="3" height="2" fill="#1e3a8a" />

        {/* Back Leg & Sneaker */}
        <g transform={`translate(${legB}, 0)`}>
          <rect x="14" y="29" width="4" height="5" fill="#232d3b" />
          <rect x="15" y="29" width="2" height="4" fill="#f6c79c" />
          <rect x="14" y="33" width="6" height="4" fill="#232d3b" />
          <rect x="15" y="34" width="4" height="1" fill="#dc2626" />
          <rect x="15" y="35" width="4" height="1" fill="#f8fafc" />
        </g>

        {/* Front Leg & Sneaker */}
        <g transform={`translate(${legA}, 0)`}>
          <rect x="9" y="29" width="4" height="5" fill="#232d3b" />
          <rect x="10" y="29" width="2" height="4" fill="#f6c79c" />
          <rect x="8" y="33" width="6" height="4" fill="#232d3b" />
          <rect x="9" y="34" width="4" height="1" fill="#ef4444" />
          <rect x="9" y="35" width="4" height="1" fill="#f8fafc" />
        </g>
      </g>
    </svg>
  );
}

/** Friendly Merch Cashier NPC behind the right checkout desk */
export function CashierNpcSprite({ happy }: { happy?: boolean }) {
  return (
    <svg
      viewBox="0 0 32 38"
      width="88"
      height="104"
      shapeRendering="crispEdges"
      className="block"
      aria-label="Merch Cashier NPC"
    >
      {/* Hair back */}
      <rect x="8" y="7" width="16" height="10" fill="#232d3b" />
      <rect x="9" y="8" width="14" height="8" fill="#5c3621" />

      {/* White Visor Cap */}
      <rect x="7" y="3" width="18" height="5" fill="#232d3b" />
      <rect x="8" y="4" width="16" height="3" fill="#f8fafc" />
      {/* Visor Brim */}
      <rect x="4" y="7" width="14" height="3" fill="#232d3b" />
      <rect x="5" y="8" width="12" height="1" fill="#cbd5e1" />
      <rect x="9" y="5" width="12" height="1" fill="#2563eb" />

      {/* Face */}
      <rect x="9" y="10" width="14" height="10" fill="#232d3b" />
      <rect x="10" y="11" width="12" height="8" fill="#f6c79c" />
      {/* Side bangs */}
      <rect x="10" y="10" width="2" height="3" fill="#5c3621" />
      <rect x="20" y="10" width="2" height="4" fill="#5c3621" />
      {/* Ear */}
      <rect x="22" y="13" width="2" height="3" fill="#e8aa7b" />
      {/* Blush */}
      <rect x="10" y="15" width="2" height="1" fill="#f59e9e" />
      <rect x="19" y="15" width="2" height="1" fill="#f59e9e" />
      {/* Eyes */}
      <rect x="12" y="13" width="1.5" height="2" fill="#232d3b" />
      <rect x="17" y="13" width="1.5" height="2" fill="#232d3b" />
      {/* Happy smile */}
      <rect x="13" y="17" width="4" height="1" fill="#232d3b" />
      {happy && <rect x="14" y="16" width="2" height="1" fill="#f8fafc" />}

      {/* Neck & Collar */}
      <rect x="12" y="19" width="8" height="3" fill="#232d3b" />
      <rect x="13" y="20" width="6" height="2" fill="#f6c79c" />

      {/* White Shirt & Dark Apron */}
      <rect x="6" y="21" width="20" height="17" fill="#232d3b" />
      <rect x="7" y="22" width="18" height="15" fill="#f8fafc" />
      {/* Apron */}
      <rect x="10" y="22" width="12" height="15" fill="#334155" />
      <rect x="11" y="23" width="10" height="13" fill="#475569" />
      {/* Apron straps */}
      <rect x="10" y="22" width="2" height="5" fill="#1e293b" />
      <rect x="20" y="22" width="2" height="5" fill="#1e293b" />
      {/* Name badge */}
      <rect x="13" y="28" width="5" height="2" fill="#fde047" />
      {/* Left hand on counter */}
      <rect x="4" y="29" width="4" height="4" fill="#232d3b" />
      <rect x="5" y="30" width="3" height="2" fill="#f6c79c" />
      {/* Right hand resting */}
      <rect x="23" y="31" width="4" height="4" fill="#232d3b" />
      <rect x="24" y="32" width="2" height="2" fill="#f6c79c" />
    </svg>
  );
}

/** Retro pixel cash register for the checkout counter */
export function CashRegisterSprite() {
  return (
    <svg
      viewBox="0 0 28 24"
      width="82"
      height="70"
      shapeRendering="crispEdges"
      className="block"
      aria-hidden="true"
    >
      {/* Top display pole & screen */}
      <rect x="4" y="1" width="9" height="6" fill="#232d3b" />
      <rect x="5" y="2" width="7" height="4" fill="#475569" />
      <rect x="6" y="3" width="5" height="2" fill="#86efac" />
      <rect x="7" y="7" width="3" height="3" fill="#232d3b" />
      <rect x="8" y="7" width="1" height="3" fill="#64748b" />
      {/* Register body */}
      <rect x="2" y="10" width="22" height="10" fill="#232d3b" />
      <rect x="3" y="11" width="20" height="8" fill="#64748b" />
      <rect x="3" y="11" width="18" height="2" fill="#94a3b8" />
      {/* Keypad buttons */}
      <rect x="13" y="13" width="8" height="4" fill="#334155" />
      <rect x="14" y="14" width="1.5" height="1" fill="#fde047" />
      <rect x="16.5" y="14" width="1.5" height="1" fill="#f8fafc" />
      <rect x="19" y="14" width="1.5" height="1" fill="#4ade80" />
      <rect x="14" y="15.5" width="1.5" height="1" fill="#f8fafc" />
      <rect x="16.5" y="15.5" width="1.5" height="1" fill="#f8fafc" />
      <rect x="19" y="15.5" width="1.5" height="1" fill="#f87171" />
      {/* Cash drawer base */}
      <rect x="1" y="18" width="25" height="5" fill="#232d3b" />
      <rect x="2" y="19" width="23" height="3" fill="#475569" />
      <rect x="11" y="20" width="5" height="1" fill="#e2e8f0" />
    </svg>
  );
}

/** Wooden shirt hanger used above real shirt cutouts */
export function WoodenHanger() {
  return (
    <svg
      viewBox="0 0 56 20"
      className="w-12 h-4 block mx-auto -mb-3.5 relative z-10 pointer-events-none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Chrome hook */}
      <rect x="26" y="0" width="4" height="2" fill="#475569" />
      <rect x="29" y="2" width="2" height="3" fill="#475569" />
      <rect x="27" y="4" width="2" height="4" fill="#64748b" />
      {/* Wooden shoulders */}
      <polygon points="28,7 54,17 50,19 28,11 6,19 2,17" fill="#9a5b25" stroke="#3b2312" strokeWidth="1.5" />
    </svg>
  );
}

/** Folded T-shirt stack for the center wooden table */
export function FoldedShirtStack({
  color,
  count = 4,
}: {
  color: "red" | "blue";
  count?: number;
}) {
  const top = color === "red" ? "#c82333" : "#1d4ed8";
  const side = color === "red" ? "#8b1622" : "#163aa3";
  const rim = color === "red" ? "#e03c4a" : "#3b6be0";

  return (
    <div className="flex flex-col items-center select-none pointer-events-none">
      {/* Top folded shirt with tiny chest print */}
      <div
        className="w-14 h-5 relative border-2 border-[#2c1f16] rounded-[1px]"
        style={{
          background: `linear-gradient(180deg, ${rim} 0%, ${top} 100%)`,
          boxShadow: "inset 0 2px 0 rgba(255,255,255,0.18)",
        }}
      >
        {/* Mini collar & graphic */}
        <div className="absolute left-1/2 -translate-x-1/2 top-0.5 w-8 h-2.5 flex items-center justify-center gap-0.5">
          <span className="w-1.5 h-2 bg-[#3b82f6] border border-black/60" />
          <span className="w-1.5 h-2 bg-[#ef4444] border border-black/60" />
          <span className="w-1.5 h-2 bg-[#22c55e] border border-black/60" />
          <span className="w-1.5 h-2 bg-[#facc15] border border-black/60" />
        </div>
      </div>
      {/* Lower stacked layers */}
      {Array.from({ length: count - 1 }).map((_, idx) => (
        <div
          key={idx}
          className="w-14 h-2.5 border-x-2 border-b-2 border-[#2c1f16] relative"
          style={{
            backgroundColor: idx % 2 === 0 ? side : top,
          }}
        >
          <span
            className="absolute inset-x-1 top-0 h-[1px]"
            style={{ backgroundColor: "rgba(255,255,255,0.22)" }}
          />
        </div>
      ))}
    </div>
  );
}

/** Tall leafy potted plant for the left corner */
export function PottedPlantTall() {
  return (
    <svg
      viewBox="0 0 36 56"
      width="74"
      height="116"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Leaves */}
      <ellipse cx="18" cy="14" rx="5" ry="12" fill="#2e7d32" stroke="#1e293b" strokeWidth="2" />
      <ellipse cx="9" cy="19" rx="5" ry="10" transform="rotate(-32 9 19)" fill="#4caf50" stroke="#1e293b" strokeWidth="2" />
      <ellipse cx="27" cy="19" rx="5" ry="10" transform="rotate(32 27 19)" fill="#43a047" stroke="#1e293b" strokeWidth="2" />
      <ellipse cx="11" cy="27" rx="4" ry="8" transform="rotate(-48 11 27)" fill="#66bb6a" stroke="#1e293b" strokeWidth="2" />
      <ellipse cx="25" cy="27" rx="4" ry="8" transform="rotate(48 25 27)" fill="#388e3c" stroke="#1e293b" strokeWidth="2" />
      {/* Stems */}
      <rect x="17" y="20" width="2" height="17" fill="#1b5e20" />
      {/* Terracotta pot */}
      <rect x="9" y="37" width="18" height="4" fill="#c86b3c" stroke="#2c1f16" strokeWidth="2" />
      <polygon points="11,41 25,41 23,54 13,54" fill="#b45a2f" stroke="#2c1f16" strokeWidth="2" />
      <rect x="13" y="42" width="3" height="10" fill="#d47d4e" />
    </svg>
  );
}

/** Small spiky snake plant for the far-left foreground corner */
export function PottedPlantSmall() {
  return (
    <svg
      viewBox="0 0 32 48"
      width="62"
      height="92"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Spiky blades */}
      <polygon points="16,4 20,30 12,30" fill="#43a047" stroke="#1e293b" strokeWidth="1.8" />
      <polygon points="9,10 15,30 7,30" fill="#2e7d32" stroke="#1e293b" strokeWidth="1.8" />
      <polygon points="23,11 25,30 17,30" fill="#66bb6a" stroke="#1e293b" strokeWidth="1.8" />
      <polygon points="4,18 11,31 5,31" fill="#388e3c" stroke="#1e293b" strokeWidth="1.8" />
      <polygon points="28,17 27,31 21,31" fill="#2e7d32" stroke="#1e293b" strokeWidth="1.8" />
      {/* Pot */}
      <rect x="7" y="30" width="18" height="4" fill="#c86b3c" stroke="#2c1f16" strokeWidth="2" />
      <polygon points="9,34 23,34 21,46 11,46" fill="#a8502a" stroke="#2c1f16" strokeWidth="2" />
    </svg>
  );
}
