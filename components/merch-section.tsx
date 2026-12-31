"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { usePlayer } from "@/lib/player-context";
import { useRetroAudio } from "@/components/retro-audio";
import { PixelAvatar } from "@/components/arcade/PixelAvatar";
import { AVATARS, type AvatarId } from "@/lib/arcade-data";
import {
  CashRegisterSprite,
  CashierNpcSprite,
  FoldedShirtStack,
  PixelCoinIcon,
  PottedPlantSmall,
  PottedPlantTall,
  WoodenHanger,
} from "./merch/MerchSprites";
import {
  MERCH_ASSETS,
  MERCH_FORM_URL,
  NORMAL_PRICES,
  NPC_DIALOGUES,
  OFFER_DEADLINE_ISO,
  SALE_PRICES,
  type TeeColor,
} from "./merch/merch-data";
import {
  MerchModals,
  type ActiveModalType,
  type PosterModalItem,
} from "./merch/MerchModals";

const MIN_WORLD_W = 1360;
const WORLD_H = 720;

type HotspotKind =
  | "npc"
  | "poster"
  | "red"
  | "table"
  | "blue"
  | "cashier";

interface HotspotDef {
  id: string;
  kind: HotspotKind;
  x: number;
  y: number;
  radius: number;
  label: string;
}

const FLAG_COLORS = ["#ef4444", "#facc15", "#14b8a6", "#38bdf8", "#fb923c"];

function formatCountdown(msLeft: number): string {
  if (msLeft <= 0) return "";
  const totalSec = Math.floor(msLeft / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}d ${h}h ${m}m LEFT`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
    s
  ).padStart(2, "0")}`;
}

function pickRandomIndex(len: number, exclude?: number): number {
  if (len <= 1) return 0;
  let next = Math.floor(Math.random() * len);
  if (exclude !== undefined && next === exclude) {
    next = (next + 1 + Math.floor(Math.random() * (len - 1))) % len;
  }
  return next;
}

interface DustPuff {
  id: number;
  x: number;
  y: number;
  born: number;
}

interface LayoutMetrics {
  worldW: number;
  wallInset: number;
  leftPosterX: number;
  leftPlantX: number;
  leftFrontPlantX: number;
  redRackX: number;
  redRackW: number;
  redCardX: number;
  tableCenterX: number;
  blueRackX: number;
  blueRackW: number;
  blueCardX: number;
  cashierX: number;
  cashierW: number;
  rightPlantX: number;
  maxWalkX: number;
  minWalkX: number;
  npcSpots: { x: number; y: number; facing: "left" | "right" }[];
}

function computeLayout(worldW: number): LayoutMetrics {
  const wallInset = Math.min(84, Math.max(54, worldW * 0.048));
  const rackW = 294;
  const cashierW = 216;
  const posterW = 106;

  // Spread cleanly from left wall to right wall with guaranteed ZERO overlaps!
  const leftPosterX = Math.round(wallInset + 16);
  const cashierX = Math.round(worldW - cashierW - Math.max(18, wallInset * 0.25));

  const spanLeft = leftPosterX + posterW + 18;
  const spanRight = cashierX - 24;
  const usable = spanRight - spanLeft;

  const tableW = 236;
  const tableCenterX = Math.round(spanLeft + usable * 0.5);

  const redZoneRight = tableCenterX - tableW / 2 - 22;
  const redRackX = Math.round(
    spanLeft + Math.max(0, (redZoneRight - spanLeft - rackW) * 0.5)
  );
  const redCardX = Math.round(redRackX + (rackW - 214) / 2);

  const blueZoneLeft = tableCenterX + tableW / 2 + 22;
  const blueRackX = Math.round(
    blueZoneLeft + Math.max(0, (spanRight - blueZoneLeft - rackW) * 0.5)
  );
  const blueCardX = Math.round(blueRackX + (rackW - 214) / 2);

  // 5 well-spaced NPC spots keeping the center table countdown & cashier completely unobstructed
  const npcSpots: { x: number; y: number; facing: "left" | "right" }[] = [
    { x: Math.round(leftPosterX + 38), y: 582, facing: "right" },
    { x: Math.round(redRackX + 46), y: 662, facing: "right" },
    { x: Math.round(tableCenterX - tableW / 2 - 24), y: 616, facing: "right" },
    { x: Math.round(tableCenterX + tableW / 2 + 26), y: 616, facing: "left" },
    { x: Math.round(Math.min(cashierX - 48, blueRackX + rackW - 28)), y: 662, facing: "right" },
  ];

  return {
    worldW,
    wallInset,
    leftPosterX,
    leftPlantX: Math.round(Math.max(4, wallInset - 30)),
    leftFrontPlantX: Math.round(Math.max(4, wallInset * 0.08)),
    redRackX,
    redRackW: rackW,
    redCardX,
    tableCenterX,
    blueRackX,
    blueRackW: rackW,
    blueCardX,
    cashierX,
    cashierW,
    rightPlantX: Math.round(worldW - 60),
    minWalkX: Math.round(wallInset * 0.4 + 34),
    maxWalkX: Math.round(cashierX - 24),
    npcSpots,
  };
}

/** Authentic hanging wall frame with top brass nail, angled wires, and gentle pendulum hover */
function WallHangingFrame({
  left,
  top,
  width,
  height,
  borderColor = "#c49a52",
  title,
  onClick,
  children,
}: {
  left: number;
  top: number;
  width: number;
  height: number;
  borderColor?: string;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="absolute z-[11] flex flex-col items-center group"
      style={{ left, top: top - 18, width }}
    >
      <div className="relative w-full h-[18px] pointer-events-none">
        <span className="absolute left-1/2 -translate-x-1/2 top-0 w-2.5 h-2.5 rounded-full bg-[#92400e] border-2 border-[#451a03] shadow-[0_1px_2px_rgba(0,0,0,0.45)] z-10" />
        <svg
          viewBox={`0 0 ${width} 18`}
          className="absolute inset-0 w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <line x1={width / 2} y1="4" x2="12" y2="18" stroke="#475569" strokeWidth="2" />
          <line
            x1={width / 2}
            y1="4"
            x2={width - 12}
            y2="18"
            stroke="#475569"
            strokeWidth="2"
          />
        </svg>
      </div>

      <button
        type="button"
        onClick={onClick}
        title={title}
        style={{ width, height, borderColor }}
        className="relative rounded-md bg-[#0f172a] border-[4px] p-0.5 shadow-[0_10px_16px_rgba(15,23,42,0.34),0_2px_0_rgba(15,23,42,0.5)] transition-all duration-300 origin-top group-hover:rotate-[2deg] group-hover:scale-[1.06] group-hover:shadow-[0_16px_24px_rgba(15,23,42,0.4),0_0_0_2px_#fde047] cursor-pointer overflow-hidden"
      >
        <span className="absolute top-0.5 left-2.5 w-1.5 h-1.5 rounded-full bg-[#fde047] z-10 pointer-events-none" />
        <span className="absolute top-0.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#fde047] z-10 pointer-events-none" />
        {children}
      </button>
    </div>
  );
}

/** Packed rolling clothes rack with naturally swaying, properly hooked tees */
function StockedClothesRack({
  color,
  left,
  width,
  reducedMotion,
  onClick,
  onKeyDown,
  ariaLabel,
}: {
  color: "red" | "blue";
  left: number;
  width: number;
  reducedMotion: boolean;
  onClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  ariaLabel: string;
}) {
  const frontSrc =
    color === "red" ? MERCH_ASSETS.redFront : MERCH_ASSETS.blueFront;
  const backSrc =
    color === "red" ? MERCH_ASSETS.redBack : MERCH_ASSETS.blueBack;
  const deepBg = color === "red" ? "#7f1d1d" : "#1e3a8a";
  const midBg = color === "red" ? "#991b1b" : "#1d4ed8";

  const heroW = 128;
  const heroH = 124;

  return (
    <div
      onClick={onClick}
      onKeyDown={onKeyDown}
      className="absolute top-[338px] h-[264px] z-[12] cursor-pointer group"
      style={{ left, width }}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
    >
      {/* Realistic soft floor shadow + colored bounce light */}
      <div
        className="absolute inset-x-2 bottom-[-2px] h-[22px] rounded-full blur-[6px] pointer-events-none"
        style={{ background: "rgba(38, 28, 16, 0.28)" }}
      />
      <div
        className="absolute inset-x-8 bottom-[4px] h-[14px] rounded-full blur-[9px] pointer-events-none opacity-22"
        style={{ background: color === "red" ? "#dc2626" : "#2563eb" }}
      />

      {/* ---- REAR DOUBLE RAIL ---- */}
      <div className="absolute top-0 left-[6px] right-[6px] h-[168px] pointer-events-none">
        <div className="absolute left-[4px] top-[10px] bottom-0 w-[6px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
        <div className="absolute right-[4px] top-[10px] bottom-0 w-[6px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
        <div className="absolute inset-x-0 top-[8px] h-[8px] bg-gradient-to-b from-[#f1f5f9] via-[#94a3b8] to-[#475569] border-2 border-[#1e293b] rounded-full shadow-sm z-[2]" />

        <div className="absolute left-[10px] right-[10px] top-[4px] h-[126px] overflow-hidden z-[3]">
          <div
            className="absolute inset-x-[4px] top-[24px] h-[94px] rounded-sm border border-[#1e293b]/45"
            style={{
              background: `repeating-linear-gradient(90deg, ${deepBg} 0px, ${deepBg} 11px, ${midBg} 11px, ${midBg} 25px)`,
            }}
          />
          <div className="relative flex items-start justify-between px-0.5">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={`${color}-rear-${idx}`}
                className="relative w-[72px] shrink-0 -mr-[46px] flex flex-col items-center"
                style={{ zIndex: idx }}
              >
                <div className="w-[3.5px] h-[10px] bg-[#cbd5e1] border border-[#1e293b] rounded-t-full z-10" />
                <div className="w-[24px] h-[4.5px] bg-[#9a5b25] border border-[#2c1f16] rounded-t-sm -mt-[1.5px] -mb-[5px] z-10" />
                <img
                  src={idx % 2 === 0 ? backSrc : frontSrc}
                  alt=""
                  className="w-[72px] h-[72px] object-contain"
                  style={{ filter: `brightness(${0.75 + (idx % 3) * 0.08})` }}
                  draggable={false}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ---- FRONT CHROME ROLLING RACK ---- */}
      <div className="absolute top-[50px] left-0 right-0 h-[204px]">
        <div className="absolute left-[6px] top-0 bottom-[10px] w-[8px] bg-gradient-to-r from-[#f8fafc] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a]" />
        <div className="absolute right-[6px] top-0 bottom-[10px] w-[8px] bg-gradient-to-r from-[#f8fafc] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a]" />
        <div className="absolute left-0 bottom-[8px] w-[38px] h-[6px] bg-[#94a3b8] border-2 border-[#0f172a] -rotate-12" />
        <div className="absolute right-0 bottom-[8px] w-[38px] h-[6px] bg-[#94a3b8] border-2 border-[#0f172a] rotate-12" />
        <span className="absolute left-[1px] bottom-0 w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute left-[28px] bottom-[3px] w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute right-[1px] bottom-0 w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute right-[28px] bottom-[3px] w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <div className="absolute inset-x-[10px] bottom-[22px] h-[6px] bg-gradient-to-b from-[#e2e8f0] to-[#94a3b8] border border-[#1e293b]" />

        {/* Front top horizontal rail */}
        <div className="absolute inset-x-[4px] top-0 h-[10px] bg-gradient-to-b from-[#ffffff] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a] rounded-full shadow-sm z-[5]" />

        {/* Dense hanging depth stack */}
        <div className="absolute left-[14px] right-[14px] top-[-2px] h-[140px] overflow-hidden pointer-events-none z-[6]">
          <div
            className="absolute inset-x-0 top-[24px] h-[104px] rounded-sm opacity-95"
            style={{
              background: `repeating-linear-gradient(90deg, ${deepBg} 0px, ${deepBg} 9px, ${midBg} 9px, ${midBg} 20px)`,
            }}
          />
          <div className="relative flex items-start">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={`${color}-mid-${idx}`}
                className="relative w-[84px] shrink-0 -mr-[60px] flex flex-col items-center"
                style={{ zIndex: idx + 1 }}
              >
                <div className="w-[3.5px] h-[11px] bg-[#cbd5e1] border border-[#1e293b] rounded-t-full z-10" />
                <div className="w-[24px] h-[4.5px] bg-[#8c5220] border border-[#2c1f16] -mt-[1.5px] -mb-[6px] z-10" />
                <img
                  src={idx % 2 === 0 ? frontSrc : backSrc}
                  alt=""
                  className="w-[84px] h-[86px] object-contain"
                  style={{ filter: `brightness(${0.74 + (idx % 2) * 0.14})` }}
                  draggable={false}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Left Hero Hanging Tee: natural sway from hook on rail! */}
        <div
          className={`absolute left-[12px] top-[-2px] z-20 flex flex-col items-center origin-top transition-transform duration-300 group-hover:scale-[1.05] ${
            reducedMotion ? "" : "tee-sway-a"
          }`}
          style={{ width: heroW }}
        >
          <WoodenHanger />
          <img
            src={frontSrc}
            alt={`D3 Fest ${color} Tee Front`}
            className="object-contain -mt-[14px] relative z-10 drop-shadow-[0_10px_10px_rgba(15,23,42,0.36)]"
            style={{ width: heroW, height: heroH }}
            draggable={false}
          />
        </div>

        {/* Right Hero Hanging Tee: staggered natural sway! */}
        <div
          className={`absolute right-[12px] top-[-2px] z-20 flex flex-col items-center origin-top transition-transform duration-300 group-hover:scale-[1.05] ${
            reducedMotion ? "" : "tee-sway-b"
          }`}
          style={{ width: heroW }}
        >
          <WoodenHanger />
          <img
            src={backSrc}
            alt={`D3 Fest ${color} Tee Back`}
            className="object-contain -mt-[14px] relative z-10 drop-shadow-[0_10px_10px_rgba(15,23,42,0.36)]"
            style={{ width: heroW, height: heroH }}
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
}

export function MerchSection() {
  const { state: playerState, collectCoin, hasCollectedCoin } = usePlayer();
  const { playSfx } = useRetroAudio();

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewSize, setViewSize] = useState({ w: 1440, h: 836 });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      setViewSize({ w: el.clientWidth || 1440, h: el.clientHeight || 836 });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  // Desktop: guarantee entire room fits left-to-right with zero clipping AND expands seamlessly on ultrawide!
  // Mobile/Portrait Tablet: smooth comfortable zoom with fast momentum swipe pan!
  const isCompactPan = viewSize.w < 960;
  const stageScale = isCompactPan
    ? Math.max(0.58, Math.min(viewSize.h / WORLD_H, viewSize.w < 540 ? 0.72 : 0.85))
    : Math.min(viewSize.h / WORLD_H, viewSize.w / MIN_WORLD_W);

  const worldW = isCompactPan
    ? MIN_WORLD_W
    : Math.max(MIN_WORLD_W, Math.ceil(viewSize.w / Math.max(0.1, stageScale)));

  const L = useMemo(() => computeLayout(worldW), [worldW]);

  const npcList = useMemo(() => {
    const others = AVATARS.filter((a) => a.id !== playerState.selectedAvatar);
    return others.map((avatar, idx) => ({
      id: `npc-${avatar.id}`,
      avatarId: avatar.id as AvatarId,
      name: avatar.name.split(" ")[0],
      ...L.npcSpots[idx % L.npcSpots.length],
    }));
  }, [playerState.selectedAvatar, L.npcSpots]);

  const hotspots = useMemo<HotspotDef[]>(
    () => [
      ...npcList.map((n) => ({
        id: n.id,
        kind: "npc" as const,
        x: n.x,
        y: n.y,
        radius: 82,
        label: "TALK",
      })),
      { id: "poster", kind: "poster", x: L.leftPosterX + 54, y: 515, radius: 72, label: "POSTER" },
      { id: "red", kind: "red", x: L.redRackX + L.redRackW / 2, y: 576, radius: 132, label: "RED TEE" },
      { id: "table", kind: "table", x: L.tableCenterX, y: 586, radius: 112, label: "PRICING" },
      { id: "blue", kind: "blue", x: L.blueRackX + L.blueRackW / 2, y: 576, radius: 132, label: "BLUE TEE" },
      { id: "cashier", kind: "cashier", x: L.cashierX - 28, y: 578, radius: 108, label: "CASHIER" },
    ],
    [L, npcList]
  );

  const shopCoins = useMemo(
    () => [
      { id: "merch-coin-1", x: L.leftPosterX + 34, y: 650, label: "+15" },
      { id: "merch-coin-2", x: L.tableCenterX, y: 682, label: "+10" },
      { id: "merch-coin-3", x: L.cashierX - 36, y: 650, label: "+10" },
    ],
    [L]
  );

  const layoutRef = useRef(L);
  const hotspotsRef = useRef(hotspots);
  const coinsRef = useRef(shopCoins);
  useEffect(() => {
    layoutRef.current = L;
    hotspotsRef.current = hotspots;
    coinsRef.current = shopCoins;
  }, [L, hotspots, shopCoins]);

  // Spawn cleanly in the open front-left aisle (zero overlap with countdown pill!)
  const initialSpawnX = Math.round(L.tableCenterX - 180);
  const [playerPos, setPlayerPos] = useState({ x: initialSpawnX, y: 668 });
  const [facing, setFacing] = useState<"left" | "right">("right");
  const [isMoving, setIsMoving] = useState(false);
  const [dustPuffs, setDustPuffs] = useState<DustPuff[]>([]);
  const [coinPopups, setCoinPopups] = useState<
    { id: number; x: number; y: number; text: string }[]
  >([]);
  const [hasInteractedPan, setHasInteractedPan] = useState(false);

  const playerPosRef = useRef({ x: initialSpawnX, y: 668 });
  const hasSpawnedRef = useRef(false);
  useEffect(() => {
    if (!hasSpawnedRef.current) {
      hasSpawnedRef.current = true;
      const sx = Math.round(L.tableCenterX - 180);
      playerPosRef.current = { x: sx, y: 668 };
      setPlayerPos({ x: sx, y: 668 });
    }
  }, [L.tableCenterX]);

  const targetPosRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchDirRef = useRef({ dx: 0, dy: 0 });
  // Smooth velocity-based swipe tracking for fast mobile exploration
  const swipeStateRef = useRef<{
    lastX: number;
    lastY: number;
    lastTs: number;
    velX: number;
    velY: number;
    dragging: boolean;
  } | null>(null);
  const swipeMomentumRef = useRef({ vx: 0, vy: 0 });

  const dustIdRef = useRef(1);
  const popupIdRef = useRef(1);
  const lastDustRef = useRef(0);

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [selectedColor, setSelectedColor] = useState<TeeColor>("red");
  const [posterItem, setPosterItem] = useState<PosterModalItem>("group");
  const [nearHotspot, setNearHotspot] = useState<HotspotDef | null>(null);
  const [countdownText, setCountdownText] = useState("");
  const [isOfferActive, setIsOfferActive] = useState(true);
  const [activeNpcSpeech, setActiveNpcSpeech] = useState<{
    npcId: string;
    msgIdx: number;
  } | null>(null);
  const [cashierFlash, setCashierFlash] = useState<string | null>(null);
  const [bulbPhase, setBulbPhase] = useState(0);

  const activeModalRef = useRef<ActiveModalType>(null);
  const lastNearIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeModalRef.current = activeModal;
  }, [activeModal]);

  useEffect(() => {
    if (playerState.reducedMotion) return;
    const t = window.setInterval(() => setBulbPhase((p) => (p + 1) % 2), 450);
    return () => window.clearInterval(t);
  }, [playerState.reducedMotion]);

  useEffect(() => {
    const targetMs = new Date(OFFER_DEADLINE_ISO).getTime();
    const tick = () => {
      const remaining = targetMs - Date.now();
      setIsOfferActive(remaining > 0);
      setCountdownText(remaining > 0 ? formatCountdown(remaining) : "");
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);

  const talkToNpc = useCallback(
    (npcId: string) => {
      playSfx("blip");
      setActiveNpcSpeech((prev) => ({
        npcId,
        msgIdx: pickRandomIndex(
          NPC_DIALOGUES.length,
          prev?.npcId === npcId ? prev.msgIdx : undefined
        ),
      }));
    },
    [playSfx]
  );

  useEffect(() => {
    const curId = nearHotspot?.id ?? null;
    if (curId !== lastNearIdRef.current) {
      lastNearIdRef.current = curId;
      if (nearHotspot?.kind === "npc") {
        setActiveNpcSpeech((prev) => ({
          npcId: nearHotspot.id,
          msgIdx: pickRandomIndex(NPC_DIALOGUES.length, prev?.msgIdx),
        }));
      } else {
        setActiveNpcSpeech(null);
      }
    }
  }, [nearHotspot]);

  const triggerInteraction = useCallback(
    (hs: HotspotDef) => {
      if (hs.kind === "npc") {
        talkToNpc(hs.id);
        return;
      }
      playSfx("blip");
      if (hs.kind === "red") {
        setSelectedColor("red");
        setActiveModal("info");
      } else if (hs.kind === "blue") {
        setSelectedColor("blue");
        setActiveModal("info");
      } else if (hs.kind === "table" || hs.kind === "cashier") {
        setActiveModal("pricing");
      } else if (hs.kind === "poster") {
        setPosterItem("group");
        setActiveModal("poster");
      }
    },
    [playSfx, talkToNpc]
  );

  const handleCollectCoin = useCallback(
    (c: { id: string; x: number; y: number; label: string }) => {
      if (hasCollectedCoin(c.id)) return;
      const added = collectCoin(c.id, c.id === "merch-coin-1" ? 15 : 10);
      if (added) {
        const pid = popupIdRef.current++;
        setCoinPopups((prev) => [
          ...prev,
          { id: pid, x: c.x, y: c.y - 36, text: `${c.label} COINS!` },
        ]);
        setCashierFlash("Nice find! Shiny coin collected!");
        window.setTimeout(() => setCashierFlash(null), 2600);
        window.setTimeout(
          () => setCoinPopups((prev) => prev.filter((p) => p.id !== pid)),
          1200
        );
      }
    },
    [collectCoin, hasCollectedCoin]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (activeModalRef.current) return;

      const k = e.key.toLowerCase();
      if (
        [
          "arrowleft",
          "arrowright",
          "arrowup",
          "arrowdown",
          "a",
          "d",
          "w",
          "s",
        ].includes(k)
      ) {
        e.preventDefault();
        targetPosRef.current = null;
        swipeMomentumRef.current = { vx: 0, vy: 0 };
        keysRef.current[k] = true;
        setHasInteractedPan(true);
      } else if (k === "e" || k === "enter" || k === " ") {
        if (nearHotspot) {
          e.preventDefault();
          triggerInteraction(nearHotspot);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
      touchDirRef.current = { dx: 0, dy: 0 };
      swipeMomentumRef.current = { vx: 0, vy: 0 };
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [nearHotspot, triggerInteraction]);

  const collectCoinRef = useRef(collectCoin);
  const hasCoinRef = useRef(hasCollectedCoin);
  useEffect(() => {
    collectCoinRef.current = collectCoin;
    hasCoinRef.current = hasCollectedCoin;
  }, [collectCoin, hasCollectedCoin]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      let stepX = 0;
      let stepY = 0;
      const speed = 340;

      if (!activeModalRef.current) {
        let vx = 0;
        let vy = 0;
        const k = keysRef.current;
        if (k["arrowleft"] || k["a"]) vx -= 1;
        if (k["arrowright"] || k["d"]) vx += 1;
        if (k["arrowup"] || k["w"]) vy -= 1;
        if (k["arrowdown"] || k["s"]) vy += 1;

        vx += touchDirRef.current.dx;
        vy += touchDirRef.current.dy;

        if (vx === 0 && vy === 0 && targetPosRef.current) {
          const dx = targetPosRef.current.x - playerPosRef.current.x;
          const dy = targetPosRef.current.y - playerPosRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 6) targetPosRef.current = null;
          else {
            vx = dx / dist;
            vy = dy / dist;
          }
        }

        const mag = Math.hypot(vx, vy);
        if (mag > 0.01) {
          stepX = (vx / mag) * speed * dt;
          stepY = (vy / mag) * speed * 0.7 * dt;
        } else if (
          Math.abs(swipeMomentumRef.current.vx) > 8 ||
          Math.abs(swipeMomentumRef.current.vy) > 8
        ) {
          // Smooth fast momentum glide after lifting finger on mobile!
          stepX = swipeMomentumRef.current.vx * dt;
          stepY = swipeMomentumRef.current.vy * dt * 0.7;
          const damping = Math.pow(0.04, dt); // smooth silky deceleration
          swipeMomentumRef.current.vx *= damping;
          swipeMomentumRef.current.vy *= damping;
        }
      }

      const movingNow = Math.hypot(stepX, stepY) > 0.15;

      if (movingNow) {
        const lim = layoutRef.current;
        const nextX = Math.max(
          lim.minWalkX,
          Math.min(lim.maxWalkX, playerPosRef.current.x + stepX)
        );
        const nextY = Math.max(
          542,
          Math.min(674, playerPosRef.current.y + stepY)
        );

        playerPosRef.current = { x: nextX, y: nextY };
        setPlayerPos({ x: nextX, y: nextY });

        if (stepX < -0.25) setFacing("left");
        else if (stepX > 0.25) setFacing("right");

        if (now - lastDustRef.current > 180) {
          lastDustRef.current = now;
          const id = dustIdRef.current++;
          setDustPuffs((prev) => [
            ...prev.slice(-4),
            {
              id,
              x: nextX - (stepX > 0 ? 24 : -24),
              y: nextY - 2,
              born: now,
            },
          ]);
        }

        for (const c of coinsRef.current) {
          if (hasCoinRef.current(c.id)) continue;
          if (Math.hypot(nextX - c.x, nextY - c.y) < 48) {
            const added = collectCoinRef.current(
              c.id,
              c.id === "merch-coin-1" ? 15 : 10
            );
            if (added) {
              const pid = popupIdRef.current++;
              setCoinPopups((prev) => [
                ...prev,
                { id: pid, x: c.x, y: c.y - 36, text: `${c.label} COINS!` },
              ]);
              setCashierFlash("Nice find! Shiny coin collected!");
              window.setTimeout(() => setCashierFlash(null), 2600);
              window.setTimeout(
                () => setCoinPopups((prev) => prev.filter((p) => p.id !== pid)),
                1200
              );
            }
          }
        }
      }

      setIsMoving(movingNow);

      let best: HotspotDef | null = null;
      let bestDist = Infinity;
      for (const hs of hotspotsRef.current) {
        const d = Math.hypot(
          playerPosRef.current.x - hs.x,
          playerPosRef.current.y - hs.y
        );
        if (d <= hs.radius && d < bestDist) {
          best = hs;
          bestDist = d;
        }
      }
      setNearHotspot((prev) => (prev?.id === best?.id ? prev : best));

      setDustPuffs((prev) =>
        prev.length === 0 ? prev : prev.filter((p) => now - p.born < 450)
      );

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeModal) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * worldW;
    const clickY = ((e.clientY - rect.top) / rect.height) * WORLD_H;
    swipeMomentumRef.current = { vx: 0, vy: 0 };
    targetPosRef.current = {
      x: Math.max(L.minWalkX, Math.min(L.maxWalkX, clickX)),
      y: Math.max(542, Math.min(674, clickY)),
    };
    setHasInteractedPan(true);
  };

  // Smooth direct-tracking swipe with momentum glide!
  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeModal || e.touches.length !== 1) return;
    swipeMomentumRef.current = { vx: 0, vy: 0 };
    swipeStateRef.current = {
      lastX: e.touches[0].clientX,
      lastY: e.touches[0].clientY,
      lastTs: performance.now(),
      velX: 0,
      velY: 0,
      dragging: false,
    };
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const sw = swipeStateRef.current;
    if (activeModal || !sw || e.touches.length !== 1) return;
    const now = performance.now();
    const cx = e.touches[0].clientX;
    const cy = e.touches[0].clientY;
    const dx = cx - sw.lastX;
    const dy = cy - sw.lastY;
    const dt = Math.max(0.008, (now - sw.lastTs) / 1000);

    if (!sw.dragging && Math.hypot(dx, dy) > 4) {
      sw.dragging = true;
      targetPosRef.current = null;
      setHasInteractedPan(true);
    }

    if (sw.dragging) {
      // Responsive direct 1.35x swipe speed scaled to world coords
      const worldDx = (dx / Math.max(0.35, stageScale)) * 1.15;
      const worldDy = (dy / Math.max(0.35, stageScale)) * 0.65;
      const nextX = Math.max(
        L.minWalkX,
        Math.min(L.maxWalkX, playerPosRef.current.x + worldDx)
      );
      const nextY = Math.max(
        542,
        Math.min(674, playerPosRef.current.y + worldDy)
      );
      playerPosRef.current = { x: nextX, y: nextY };
      setPlayerPos({ x: nextX, y: nextY });
      if (Math.abs(worldDx) > 0.5) setFacing(worldDx > 0 ? "right" : "left");

      // Exponential smoothing on instantaneous velocity for butter-smooth release glide
      const instVx = worldDx / dt;
      const instVy = worldDy / dt;
      sw.velX = sw.velX * 0.55 + instVx * 0.45;
      sw.velY = sw.velY * 0.55 + instVy * 0.45;
    }

    sw.lastX = cx;
    sw.lastY = cy;
    sw.lastTs = now;
  };

  const handleStageTouchEnd = () => {
    const sw = swipeStateRef.current;
    if (sw?.dragging) {
      // Clamp release speed for fast yet controlled glide
      swipeMomentumRef.current = {
        vx: Math.max(-780, Math.min(780, sw.velX)),
        vy: Math.max(-420, Math.min(420, sw.velY)),
      };
    }
    swipeStateRef.current = null;
  };

  const scaledW = worldW * stageScale;
  const scaledH = WORLD_H * stageScale;
  let offsetX = (viewSize.w - scaledW) / 2;
  if (scaledW > viewSize.w + 1) {
    const desired = viewSize.w / 2 - playerPos.x * stageScale;
    offsetX = Math.max(viewSize.w - scaledW, Math.min(0, desired));
  }
  const offsetY = Math.max(0, (viewSize.h - scaledH) / 2);

  const activePrices = isOfferActive ? SALE_PRICES : NORMAL_PRICES;

  const speechText = useMemo(() => {
    if (cashierFlash) return cashierFlash;
    if (nearHotspot?.kind === "cashier")
      return "Tap for pricing, size chart & pickup info!";
    if (nearHotspot?.kind === "red")
      return "Red tee looks clean! Tap the rack to inspect it.";
    if (nearHotspot?.kind === "blue")
      return "That Blue hits different! Check out the back art.";
    if (nearHotspot?.kind === "table")
      return isOfferActive
        ? `Both colours together: ₹${SALE_PRICES.bothNoName}!`
        : `Both colours together: ₹${NORMAL_PRICES.bothNoName}!`;
    return "Welcome in! Tap any rack or BUY NOW to order.";
  }, [cashierFlash, nearHotspot, isOfferActive]);

  const setTouchDir = (dx: number, dy: number) => {
    if (dx !== 0 || dy !== 0) {
      targetPosRef.current = null;
      swipeMomentumRef.current = { vx: 0, vy: 0 };
      setHasInteractedPan(true);
    }
    touchDirRef.current = { dx, dy };
  };

  const leftBuntEnd = L.tableCenterX - 160;
  const rightBuntStart = L.tableCenterX + 160;
  const tileCols = Math.ceil(worldW / 100);
  const lightPositions = [
    L.redRackX + L.redRackW / 2,
    L.tableCenterX,
    L.blueRackX + L.blueRackW / 2,
    L.cashierX + L.cashierW / 2,
  ];

  return (
    <section
      id="merch"
      className="fixed inset-0 pt-14 sm:pt-16 pb-0 overflow-hidden select-none flex flex-col"
      style={{
        background:
          "linear-gradient(180deg, #b4daf0 0%, #b4daf0 58%, #f0e1c4 58%, #f5ead2 100%)",
      }}
    >
      <style jsx>{`
        @keyframes merchCoinSpin {
          0%, 100% { transform: translateY(0px) scaleX(1); }
          50% { transform: translateY(-6px) scaleX(0.45); }
        }
        @keyframes merchFloatUp {
          0% { transform: translateY(0px); opacity: 1; }
          100% { transform: translateY(-34px); opacity: 0; }
        }
        @keyframes promptBounce {
          0%, 100% { transform: translate(-50%, 0px); }
          50% { transform: translate(-50%, -3px); }
        }
        @keyframes dustFade {
          0% { transform: scale(0.7); opacity: 0.9; }
          100% { transform: scale(1.7); opacity: 0; }
        }
        @keyframes teeSwayA {
          0%, 100% { transform: rotate(-1.1deg); }
          50% { transform: rotate(1.1deg); }
        }
        @keyframes teeSwayB {
          0%, 100% { transform: rotate(1deg); }
          50% { transform: rotate(-1.2deg); }
        }
        @keyframes btnGleam {
          0% { transform: translateX(-140%) skewX(-18deg); }
          100% { transform: translateX(220%) skewX(-18deg); }
        }
        .coin-spin { animation: merchCoinSpin 1.3s ease-in-out infinite; }
        .coin-pop { animation: merchFloatUp 1.15s ease-out forwards; }
        .prompt-bounce { animation: promptBounce 0.95s ease-in-out infinite; }
        .dust-puff { animation: dustFade 0.45s ease-out forwards; }
        .tee-sway-a { animation: teeSwayA 3.8s ease-in-out infinite; }
        .tee-sway-b { animation: teeSwayB 4.4s ease-in-out infinite; }
        .gleam-btn:hover .gleam-bar { animation: btnGleam 0.65s ease-out; }
      `}</style>

      {/* FULL-SCREEN 2D BOUTIQUE GAME VIEWPORT */}
      <div
        ref={viewportRef}
        onTouchStart={handleStageTouchStart}
        onTouchMove={handleStageTouchMove}
        onTouchEnd={handleStageTouchEnd}
        onTouchCancel={handleStageTouchEnd}
        className="relative flex-1 w-full overflow-hidden touch-none"
      >
        <div
          className="absolute origin-top-left"
          style={{
            width: worldW,
            height: WORLD_H,
            transform: `translate(${offsetX}px, ${offsetY}px) scale(${stageScale})`,
          }}
        >
          {/* ================= 1. REALISTIC FULL-BLEED ROOM ARCHITECTURE ================= */}
          <svg
            viewBox={`0 0 ${worldW} ${WORLD_H}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="backWallGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#bfe4f5" />
                <stop offset="52%" stopColor="#ddf1fa" />
                <stop offset="100%" stopColor="#c1e0ef" />
              </linearGradient>
              <linearGradient id="leftWallGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#72a7c6" />
                <stop offset="72%" stopColor="#9ecae2" />
                <stop offset="100%" stopColor="#86b7d4" />
              </linearGradient>
              <linearGradient id="rightWallGrad" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#72a7c6" />
                <stop offset="72%" stopColor="#9ecae2" />
                <stop offset="100%" stopColor="#86b7d4" />
              </linearGradient>
              <linearGradient id="ceilGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f9f3e6" />
                <stop offset="100%" stopColor="#e3d2b6" />
              </linearGradient>
              <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ecdbb9" />
                <stop offset="35%" stopColor="#faf3e3" />
                <stop offset="100%" stopColor="#efe0c2" />
              </linearGradient>
              <linearGradient id="aoTopWall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(20,40,62,0.24)" />
                <stop offset="100%" stopColor="rgba(20,40,62,0)" />
              </linearGradient>
              <linearGradient id="aoFloorEdge" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(68,46,20,0.22)" />
                <stop offset="100%" stopColor="rgba(68,46,20,0)" />
              </linearGradient>
              <linearGradient id="lightCone" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,248,200,0.32)" />
                <stop offset="65%" stopColor="rgba(255,248,200,0.08)" />
                <stop offset="100%" stopColor="rgba(255,248,200,0)" />
              </linearGradient>
              <linearGradient id="cornerAoL" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(18,38,58,0.18)" />
                <stop offset="100%" stopColor="rgba(18,38,58,0)" />
              </linearGradient>
              <linearGradient id="cornerAoR" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="rgba(18,38,58,0.18)" />
                <stop offset="100%" stopColor="rgba(18,38,58,0)" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width={worldW} height="120" fill="#b4daf0" />

            <polygon
              points={`0,116 ${worldW},116 ${worldW - L.wallInset},176 ${L.wallInset},176`}
              fill="url(#ceilGrad)"
              stroke="#2b3a4a"
              strokeWidth="2.5"
            />
            {Array.from({ length: tileCols }).map((_, i) => {
              const topX = (worldW * (i + 1)) / (tileCols + 1);
              const botX =
                L.wallInset +
                ((worldW - 2 * L.wallInset) * (i + 1)) / (tileCols + 1);
              return (
                <line
                  key={`cl-${i}`}
                  x1={topX}
                  y1="116"
                  x2={botX}
                  y2="176"
                  stroke="#ccb796"
                  strokeWidth="1.8"
                />
              );
            })}
            <line
              x1={L.wallInset * 0.42}
              y1="142"
              x2={worldW - L.wallInset * 0.42}
              y2="142"
              stroke="#ccb796"
              strokeWidth="1.8"
            />
            <line
              x1={L.wallInset * 0.72}
              y1="160"
              x2={worldW - L.wallInset * 0.72}
              y2="160"
              stroke="#ccb796"
              strokeWidth="1.8"
            />

            {lightPositions.map((lx, idx) => (
              <g key={`pot-${idx}`}>
                <ellipse cx={lx} cy="152" rx="18" ry="6" fill="#334155" />
                <ellipse cx={lx} cy="152" rx="13" ry="4" fill="#fffbeb" />
                <polygon
                  points={`${lx - 14},154 ${lx + 14},154 ${lx + 150},540 ${lx - 150},540`}
                  fill="url(#lightCone)"
                />
              </g>
            ))}

            <polygon
              points={`0,116 ${L.wallInset},176 ${L.wallInset},492 0,584`}
              fill="url(#leftWallGrad)"
              stroke="#2b3a4a"
              strokeWidth="3"
            />
            <polygon
              points={`${worldW},116 ${worldW - L.wallInset},176 ${worldW - L.wallInset},492 ${worldW},584`}
              fill="url(#rightWallGrad)"
              stroke="#2b3a4a"
              strokeWidth="3"
            />

            <rect
              x={L.wallInset}
              y="176"
              width={worldW - 2 * L.wallInset}
              height="316"
              fill="url(#backWallGrad)"
              stroke="#2b3a4a"
              strokeWidth="3"
            />
            <rect
              x={L.wallInset}
              y="386"
              width={worldW - 2 * L.wallInset}
              height="8"
              fill="#e4f2f8"
              opacity="0.7"
            />
            {/* Ambient occlusion along ceiling & both vertical corners */}
            <rect
              x={L.wallInset}
              y="176"
              width={worldW - 2 * L.wallInset}
              height="30"
              fill="url(#aoTopWall)"
            />
            <rect x={L.wallInset} y="176" width="38" height="316" fill="url(#cornerAoL)" />
            <rect
              x={worldW - L.wallInset - 38}
              y="176"
              width="38"
              height="316"
              fill="url(#cornerAoR)"
            />

            <rect
              x={L.wallInset}
              y="464"
              width={worldW - 2 * L.wallInset}
              height="28"
              fill="#ebd9b7"
              stroke="#4b3a28"
              strokeWidth="2"
            />
            <line
              x1={L.wallInset}
              y1="471"
              x2={worldW - L.wallInset}
              y2="471"
              stroke="#fff8e8"
              strokeWidth="2"
            />
            <polygon
              points={`0,554 ${L.wallInset},464 ${L.wallInset},492 0,584`}
              fill="#dcc59a"
              stroke="#4b3a28"
              strokeWidth="2"
            />
            <polygon
              points={`${worldW},554 ${worldW - L.wallInset},464 ${worldW - L.wallInset},492 ${worldW},584`}
              fill="#dcc59a"
              stroke="#4b3a28"
              strokeWidth="2"
            />

            <polygon
              points={`0,584 ${L.wallInset},492 ${worldW - L.wallInset},492 ${worldW},584 ${worldW},${WORLD_H} 0,${WORLD_H}`}
              fill="url(#floorGrad)"
            />
            <g opacity="0.5">
              {Array.from({ length: 6 }).map((_, r) => {
                const y0 = 492 + r * 38;
                const y1 = 492 + (r + 1) * 38;
                const left0 = L.wallInset - r * (L.wallInset / 3);
                const right0 = worldW - L.wallInset + r * (L.wallInset / 3);
                const left1 = L.wallInset - (r + 1) * (L.wallInset / 3);
                const right1 = worldW - L.wallInset + (r + 1) * (L.wallInset / 3);
                return Array.from({ length: tileCols }).map((__, c) => {
                  if ((r + c) % 2 !== 0) return null;
                  const x0a = left0 + ((right0 - left0) * c) / tileCols;
                  const x0b = left0 + ((right0 - left0) * (c + 1)) / tileCols;
                  const x1a = left1 + ((right1 - left1) * c) / tileCols;
                  const x1b = left1 + ((right1 - left1) * (c + 1)) / tileCols;
                  return (
                    <polygon
                      key={`${r}-${c}`}
                      points={`${x0a},${y0} ${x0b},${y0} ${x1b},${y1} ${x1a},${y1}`}
                      fill="#e7d2ab"
                    />
                  );
                });
              })}
            </g>
            {[530, 568, 606, 644, 682].map((fy) => (
              <line
                key={fy}
                x1="0"
                y1={fy}
                x2={worldW}
                y2={fy}
                stroke="#d0ba92"
                strokeWidth="1.8"
              />
            ))}
            {Array.from({ length: tileCols + 1 }).map((_, i) => {
              const tx = L.wallInset + ((worldW - 2 * L.wallInset) * i) / tileCols;
              const bx = -280 + ((worldW + 560) * i) / tileCols;
              return (
                <line
                  key={`fg-${i}`}
                  x1={tx}
                  y1="492"
                  x2={bx}
                  y2={WORLD_H}
                  stroke="#d0ba92"
                  strokeWidth="1.8"
                />
              );
            })}
            <rect x="0" y="492" width={worldW} height="22" fill="url(#aoFloorEdge)" />

            {lightPositions.map((lx, idx) => (
              <ellipse
                key={`sheen-${idx}`}
                cx={lx}
                cy="610"
                rx="130"
                ry="32"
                fill="rgba(255,252,235,0.24)"
              />
            ))}

            {/* Pennant Bunting & Fairy Lights */}
            <path
              d={`M 0,144 Q ${leftBuntEnd * 0.48},202 ${leftBuntEnd},150`}
              fill="none"
              stroke="#334155"
              strokeWidth="2.4"
            />
            <path
              d={`M ${rightBuntStart},150 Q ${
                rightBuntStart + (worldW - rightBuntStart) * 0.52
              },202 ${worldW},144`}
              fill="none"
              stroke="#334155"
              strokeWidth="2.4"
            />
            {Array.from({ length: 11 }).map((_, i) => {
              const t = (i + 0.5) / 11;
              const x = leftBuntEnd * t;
              const y =
                144 * (1 - t) * (1 - t) +
                2 * 202 * (1 - t) * t +
                150 * t * t;
              return (
                <polygon
                  key={`lb-${i}`}
                  points={`${x - 10},${y} ${x + 10},${y + 2} ${x},${y + 24}`}
                  fill={FLAG_COLORS[i % FLAG_COLORS.length]}
                  stroke="#1e293b"
                  strokeWidth="1.6"
                />
              );
            })}
            {Array.from({ length: 11 }).map((_, i) => {
              const t = (i + 0.5) / 11;
              const span = worldW - rightBuntStart;
              const x = rightBuntStart + span * t;
              const y =
                150 * (1 - t) * (1 - t) +
                2 * 202 * (1 - t) * t +
                144 * t * t;
              return (
                <polygon
                  key={`rb-${i}`}
                  points={`${x - 10},${y + 2} ${x + 10},${y} ${x},${y + 24}`}
                  fill={FLAG_COLORS[(i + 2) % FLAG_COLORS.length]}
                  stroke="#1e293b"
                  strokeWidth="1.6"
                />
              );
            })}
          </svg>

          {/* Clickable Full-Width Floor Plane */}
          <div
            className="absolute inset-x-0 bottom-0 h-[238px] z-[2] cursor-pointer"
            onClick={handleFloorClick}
            title="Click anywhere on the floor to walk!"
          />

          {/* ================= 2. UNCLIPPED TOP ARCADE MARQUEE ================= */}
          <div
            className="absolute -translate-x-1/2 top-[6px] w-[720px] h-[112px] z-[25] rounded-xl border-[4px] border-[#1e293b] p-[11px]"
            style={{
              left: worldW / 2,
              background: "linear-gradient(180deg, #5d82a0 0%, #3d5d7a 100%)",
              boxShadow:
                "0 8px 0 rgba(15,23,42,0.28), 0 14px 26px rgba(15,23,42,0.2)",
            }}
          >
            <div className="absolute inset-x-3 top-[3px] flex justify-between pointer-events-none">
              {Array.from({ length: 28 }).map((_, i) => (
                <span
                  key={`bt-${i}`}
                  className="w-2.5 h-2.5 rounded-full border border-[#1e293b]"
                  style={{
                    backgroundColor:
                      (i + bulbPhase) % 2 === 0 ? "#fef08a" : "#93c5fd",
                    boxShadow:
                      (i + bulbPhase) % 2 === 0 ? "0 0 6px #fde047" : "none",
                  }}
                />
              ))}
            </div>
            <div className="absolute inset-x-3 bottom-[3px] flex justify-between pointer-events-none">
              {Array.from({ length: 28 }).map((_, i) => (
                <span
                  key={`bb-${i}`}
                  className="w-2.5 h-2.5 rounded-full border border-[#1e293b]"
                  style={{
                    backgroundColor:
                      (i + bulbPhase + 1) % 2 === 0 ? "#fef08a" : "#93c5fd",
                    boxShadow:
                      (i + bulbPhase + 1) % 2 === 0
                        ? "0 0 6px #fde047"
                        : "none",
                  }}
                />
              ))}
            </div>
            <div className="w-full h-full rounded-md bg-[#fff9e6] border-[3px] border-[#1e293b] flex flex-col items-center justify-center px-4 py-1 overflow-visible">
              <div className="flex items-center justify-center gap-2.5 leading-none overflow-visible">
                <div className="flex items-center gap-1.5 shrink-0 overflow-visible">
                  <img
                    src={MERCH_ASSETS.logoD3}
                    alt="D3"
                    className="h-[44px] w-auto max-w-none object-contain drop-shadow-[0_2px_0_rgba(15,23,42,0.28)]"
                    draggable={false}
                  />
                  <img
                    src={MERCH_ASSETS.logoFest}
                    alt="FEST"
                    className="h-[42px] w-auto max-w-none object-contain drop-shadow-[0_2px_0_rgba(15,23,42,0.28)]"
                    draggable={false}
                  />
                </div>
                <span
                  className="font-sans font-black text-[27px] tracking-wider text-[#f59e0b] whitespace-nowrap"
                  style={{
                    textShadow:
                      "-2px -2px 0 #0f172a, 2px -2px 0 #0f172a, -2px 2px 0 #0f172a, 2px 2px 0 #0f172a, 0 3px 0 #0f172a",
                  }}
                >
                  OFFICIAL{" "}
                  <span className="text-[#ef4444]">MERCHANDISE</span>
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2 font-sans font-black text-[11px] tracking-[0.16em] text-[#1e293b]">
                <span className="text-[#d97706]">★</span>
                <span>
                  {isOfferActive
                    ? "LIMITED EDITION • SPECIAL SALE"
                    : "LIMITED EDITION • CUSTOM NAME TEES"}
                </span>
                <span className="text-[#d97706]">★</span>
              </div>
            </div>
          </div>

          {/* ================= 3. WALL-HANGING POSTERS & VIDEO (ZERO OVERLAP!) ================= */}
          <WallHangingFrame
            left={L.leftPosterX}
            top={214}
            width={106}
            height={132}
            title="View New Year Drop Lookbook"
            onClick={() => {
              playSfx("blip");
              setPosterItem("group");
              setActiveModal("poster");
            }}
          >
            <img
              src={MERCH_ASSETS.posterGroup}
              alt="D3 Fest Official Merch Poster"
              className="w-full h-full object-cover rounded-[2px]"
              draggable={false}
            />
          </WallHangingFrame>

          <WallHangingFrame
            left={L.tableCenterX - 114}
            top={178}
            width={106}
            height={132}
            title="View Front & Back Design Guide"
            onClick={() => {
              playSfx("blip");
              setPosterItem("grid");
              setActiveModal("poster");
            }}
          >
            <img
              src={MERCH_ASSETS.posterGrid}
              alt="D3 Fest Front and Back Design Guide"
              className="w-full h-full object-cover rounded-[2px]"
              draggable={false}
            />
          </WallHangingFrame>

          <WallHangingFrame
            left={L.tableCenterX + 8}
            top={178}
            width={106}
            height={132}
            borderColor="#334155"
            title="Watch Promo Showcase"
            onClick={() => {
              playSfx("blip");
              setPosterItem("reel");
              setActiveModal("poster");
            }}
          >
            <video
              src={MERCH_ASSETS.promoCoupleVideo}
              poster={MERCH_ASSETS.posterGroup}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              className="w-full h-full object-cover rounded-[2px]"
            />
          </WallHangingFrame>

          {/* ================= 4. CORNER POTTED PLANTS ================= */}
          <div
            className="absolute top-[390px] z-[10] pointer-events-none"
            style={{ left: L.leftPlantX }}
          >
            <div className="absolute bottom-0 left-2 right-2 h-3 rounded-full bg-[#261a0e]/28 blur-[3px]" />
            <PottedPlantTall />
          </div>
          <div
            className="absolute top-[476px] z-[26] pointer-events-none"
            style={{ left: L.leftFrontPlantX }}
          >
            <div className="absolute bottom-0 left-2 right-2 h-3 rounded-full bg-[#261a0e]/28 blur-[3px]" />
            <PottedPlantSmall />
          </div>
          <div
            className="absolute top-[468px] z-[18] pointer-events-none"
            style={{ left: L.rightPlantX }}
          >
            <div className="absolute bottom-0 left-2 right-2 h-3 rounded-full bg-[#261a0e]/25 blur-[3px]" />
            <PottedPlantSmall />
          </div>

          {/* ================= 5. MULTIPLE NPCs (ALL OTHER AVATARS!) ================= */}
          {npcList.map((npc) => {
            const isSpeaking = activeNpcSpeech?.npcId === npc.id;
            const bubbleMsg = isSpeaking
              ? NPC_DIALOGUES[activeNpcSpeech.msgIdx]
              : "";
            return (
              <div
                key={npc.id}
                onClick={() => talkToNpc(npc.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") talkToNpc(npc.id);
                }}
                style={{
                  left: npc.x,
                  top: npc.y,
                  transform: "translate(-50%, -95%)",
                  zIndex: Math.round(npc.y / 10),
                }}
                className="absolute cursor-pointer group"
                role="button"
                tabIndex={0}
                aria-label={`Talk to ${npc.name}`}
              >
                <div className="w-[46px] h-[10px] rounded-full bg-[#1e293b]/25 mx-auto absolute bottom-[-3px] left-1/2 -translate-x-1/2 blur-[1px]" />

                {isSpeaking && (
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-[84px] w-[196px] rounded-2xl bg-[#fffef8] border-[3px] border-[#0f172a] px-3 py-2 shadow-[4px_5px_0_rgba(15,23,42,0.22)] z-50">
                    <p className="font-sans font-bold text-[11.5px] leading-snug text-[#0f172a] text-center">
                      {bubbleMsg}
                    </p>
                    <div className="mt-1 text-center font-sans font-extrabold text-[9px] text-[#0d9488] tracking-wider">
                      {npc.name}
                    </div>
                    <div className="absolute -bottom-[9px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-[#fffef8] border-r-[3px] border-b-[3px] border-[#0f172a] rotate-45" />
                  </div>
                )}

                <div className="group-hover:-translate-y-1 transition-transform duration-200">
                  <PixelAvatar
                    avatarId={npc.avatarId}
                    state="idle"
                    size={70}
                    facing={npc.facing}
                    reducedMotion={playerState.reducedMotion}
                  />
                </div>
              </div>
            );
          })}

          {/* ================= 6. RED & BLUE SIGN CARDS (ZERO OVERLAP WITH POSTERS!) ================= */}
          <div
            className="absolute top-[170px] w-[214px] z-[22] rounded-xl bg-[#fffef8] border-[3.5px] border-[#0f172a] shadow-[5px_7px_0_rgba(15,23,42,0.24)] overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-[6px_11px_0_rgba(220,38,38,0.28)]"
            style={{ left: L.redCardX }}
          >
            <div className="bg-gradient-to-r from-[#b91c1c] to-[#dc2626] text-white text-center py-1.5 px-2 font-sans font-black text-[11.5px] tracking-wider whitespace-nowrap border-b-[3px] border-[#0f172a]">
              RED EDITION • 240 GSM
            </div>
            <div className="py-2 px-2.5 flex flex-col items-center gap-1.5">
              <div className="flex items-center justify-center gap-1.5 font-sans font-black text-[19px] leading-none">
                {isOfferActive && (
                  <span className="text-[#dc2626] tracking-wide text-[14px] animate-pulse">
                    SALE!
                  </span>
                )}
                <PixelCoinIcon className="w-4 h-4" />
                <span className="text-[#0f172a]">
                  ₹{activePrices.singleNoName}
                </span>
                {isOfferActive && (
                  <span className="text-[13px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <a
                href={MERCH_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSfx("powerup")}
                className="gleam-btn relative overflow-hidden w-[124px] py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white text-center font-sans font-black text-[12px] tracking-wider border-[2.5px] border-[#0f172a] shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all"
              >
                <span className="gleam-bar pointer-events-none absolute inset-y-0 left-0 w-9 bg-white/40 -translate-x-full" />
                <span className="relative">BUY NOW</span>
              </a>
            </div>
          </div>

          <div
            className="absolute top-[170px] w-[214px] z-[22] rounded-xl bg-[#fffef8] border-[3.5px] border-[#0f172a] shadow-[5px_7px_0_rgba(15,23,42,0.24)] overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-[6px_11px_0_rgba(37,99,235,0.28)]"
            style={{ left: L.blueCardX }}
          >
            <div className="bg-gradient-to-r from-[#1d4ed8] to-[#2563eb] text-white text-center py-1.5 px-2 font-sans font-black text-[11.5px] tracking-wider whitespace-nowrap border-b-[3px] border-[#0f172a]">
              BLUE EDITION • 240 GSM
            </div>
            <div className="py-2 px-2.5 flex flex-col items-center gap-1.5">
              <div className="flex items-center justify-center gap-1.5 font-sans font-black text-[19px] leading-none">
                {isOfferActive && (
                  <span className="text-[#dc2626] tracking-wide text-[14px] animate-pulse">
                    SALE!
                  </span>
                )}
                <PixelCoinIcon className="w-4 h-4" />
                <span className="text-[#0f172a]">
                  ₹{activePrices.singleNoName}
                </span>
                {isOfferActive && (
                  <span className="text-[13px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <a
                href={MERCH_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSfx("powerup")}
                className="gleam-btn relative overflow-hidden w-[124px] py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white text-center font-sans font-black text-[12px] tracking-wider border-[2.5px] border-[#0f172a] shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all"
              >
                <span className="gleam-bar pointer-events-none absolute inset-y-0 left-0 w-9 bg-white/40 -translate-x-full" />
                <span className="relative">BUY NOW</span>
              </a>
            </div>
          </div>

          {/* ================= 7. PACKED NATURALLY SWAYING CLOTHES RACKS ================= */}
          <StockedClothesRack
            color="red"
            left={L.redRackX}
            width={L.redRackW}
            reducedMotion={playerState.reducedMotion}
            ariaLabel="Inspect Red Tee Details"
            onClick={() => {
              playSfx("blip");
              setSelectedColor("red");
              setActiveModal("info");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                playSfx("blip");
                setSelectedColor("red");
                setActiveModal("info");
              }
            }}
          />
          <StockedClothesRack
            color="blue"
            left={L.blueRackX}
            width={L.blueRackW}
            reducedMotion={playerState.reducedMotion}
            ariaLabel="Inspect Blue Tee Details"
            onClick={() => {
              playSfx("blip");
              setSelectedColor("blue");
              setActiveModal("info");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                playSfx("blip");
                setSelectedColor("blue");
                setActiveModal("info");
              }
            }}
          />

          {/* ================= 8. CENTER WOODEN DISPLAY TABLE (ZERO OVERLAP!) ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setActiveModal("pricing");
            }}
            className="absolute top-[338px] w-[236px] h-[256px] z-[13] cursor-pointer group -translate-x-1/2"
            style={{ left: L.tableCenterX }}
            role="button"
            tabIndex={0}
            aria-label="Inspect Pricing, Size Chart and Pickup Info"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                playSfx("blip");
                setActiveModal("pricing");
              }
            }}
          >
            <div
              className="absolute inset-x-[-6px] bottom-[-4px] h-[20px] rounded-full blur-[6px] pointer-events-none"
              style={{ background: "rgba(38, 22, 10, 0.34)" }}
            />

            <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[196px] rounded-xl bg-[#fffdf5] border-[3px] border-[#78512d] px-2.5 py-2 text-center shadow-[4px_5px_0_rgba(15,23,42,0.22)] group-hover:-translate-y-1 group-hover:shadow-[5px_8px_0_rgba(217,119,6,0.28)] transition-all z-20">
              <div className="font-sans font-black text-[10px] tracking-wider text-[#9a3412] uppercase">
                Pricing • Size Chart
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-1.5 font-sans font-black text-[17px] text-[#b91c1c] leading-none">
                <PixelCoinIcon className="w-4 h-4" />
                <span>₹{activePrices.singleNoName}</span>
                {isOfferActive && (
                  <span className="text-[11px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <div className="mt-1 pt-1 border-t border-[#e2cfab] font-sans font-bold text-[10px] leading-snug text-[#3b2312]">
                <div>
                  Both: ₹{activePrices.bothNoName}
                  {isOfferActive && (
                    <span className="ml-1 text-slate-400 line-through">
                      ₹{NORMAL_PRICES.bothNoName}
                    </span>
                  )}
                </div>
                {isOfferActive && <div>Ends 1 Jan 2027</div>}
              </div>
            </div>

            <div className="absolute left-[106px] top-[92px] w-[5px] h-[28px] bg-[#78512d] border border-[#2c1f16]" />
            <div className="absolute right-[106px] top-[92px] w-[5px] h-[28px] bg-[#78512d] border border-[#2c1f16]" />

            <div className="absolute inset-x-0 top-[108px] flex items-end justify-center gap-1.5 z-10 pointer-events-none scale-[0.88] origin-bottom">
              <FoldedShirtStack color="red" count={5} />
              <FoldedShirtStack color="red" count={6} />
              <FoldedShirtStack color="blue" count={6} />
              <FoldedShirtStack color="blue" count={5} />
            </div>

            <div className="absolute inset-x-0 top-[170px] h-[84px] pointer-events-none">
              <div
                className="h-[19px] rounded-t-sm border-[3px] border-[#3b2312]"
                style={{
                  background:
                    "linear-gradient(180deg, #e7bf87 0%, #d4a468 55%, #b8874e 100%)",
                  boxShadow: "inset 0 2px 0 rgba(255,245,220,0.45)",
                }}
              />
              <div
                className="h-[62px] mx-2 border-x-[3px] border-b-[3px] border-[#3b2312] relative flex items-center justify-center shadow-[0_6px_12px_rgba(15,23,42,0.22)]"
                style={{
                  background:
                    "repeating-linear-gradient(90deg, rgba(90,52,20,0.06) 0px, rgba(90,52,20,0.06) 2px, transparent 2px, transparent 18px), linear-gradient(180deg, #bd8e57 0%, #a57540 100%)",
                }}
              >
                <div className="absolute inset-2 border-2 border-[#754f27]/40 rounded-[2px]" />
                {isOfferActive && countdownText && (
                  <span className="relative px-3 py-1 rounded-md bg-[#0f172a] text-[#fde047] font-sans font-black text-[10.5px] tracking-wider border border-[#fde047]/65 shadow whitespace-nowrap">
                    {countdownText}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ================= 9. CHECKOUT COUNTER & MERCH CASHIER (100% VISIBLE!) ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setActiveModal("pricing");
            }}
            className="absolute top-[266px] h-[416px] z-[20] cursor-pointer group"
            style={{ left: L.cashierX, width: L.cashierW }}
            role="button"
            tabIndex={0}
            aria-label="Merch Cashier Info and Pricing"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                playSfx("blip");
                setActiveModal("pricing");
              }
            }}
          >
            <div
              className="absolute inset-x-0 bottom-[2px] h-[22px] rounded-full blur-[6px] pointer-events-none"
              style={{ background: "rgba(38, 22, 10, 0.36)" }}
            />

            <div className="absolute right-[4px] top-0 w-[196px] rounded-2xl bg-[#fffef8] border-[3px] border-[#0f172a] px-2.5 py-2 shadow-[4px_6px_0_rgba(15,23,42,0.22)] group-hover:-translate-y-0.5 transition-transform">
              <p className="font-sans font-bold text-[11.5px] leading-snug text-[#0f172a] text-center">
                {speechText}
              </p>
              <div className="mt-1 flex items-center justify-center gap-1.5 font-sans font-black text-[11.5px] text-[#b45309]">
                <PixelCoinIcon className="w-3.5 h-3.5" />
                <span>₹{activePrices.singleNoName}</span>
                {isOfferActive && (
                  <span className="text-[10.5px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <div className="absolute -bottom-[10px] right-[48px] w-3.5 h-3.5 bg-[#fffef8] border-r-[3px] border-b-[3px] border-[#0f172a] rotate-45" />
            </div>

            <div className="absolute right-[10px] top-[128px] group-hover:-translate-y-1 transition-transform">
              <CashierNpcSprite happy={nearHotspot?.kind === "cashier"} />
            </div>

            <div className="absolute left-[22px] top-[178px] z-20 pointer-events-none scale-95 origin-bottom-left">
              <CashRegisterSprite />
            </div>

            <div className="absolute inset-x-0 top-[228px] h-[182px] pointer-events-none">
              <div
                className="h-[22px] rounded-t-sm border-[3px] border-[#3b2312]"
                style={{
                  background:
                    "linear-gradient(180deg, #eac692 0%, #d4a66a 60%, #b9894f 100%)",
                  boxShadow: "inset 0 2px 0 rgba(255,245,220,0.5)",
                }}
              />
              <div
                className="h-[150px] ml-[12px] border-x-[3px] border-b-[3px] border-[#3b2312] relative flex items-center justify-center shadow-[0_8px_16px_rgba(15,23,42,0.24)]"
                style={{
                  background:
                    "repeating-linear-gradient(90deg, rgba(90,52,20,0.06) 0px, rgba(90,52,20,0.06) 2px, transparent 2px, transparent 22px), linear-gradient(180deg, #c6965d 0%, #a5753f 100%)",
                }}
              >
                <div className="absolute inset-3 border-2 border-[#754f27]/45 rounded-sm" />
                <div className="relative rounded-lg bg-[#fff9e6] border-[3px] border-[#3b2312] px-3.5 py-2 text-center shadow-[3px_3px_0_rgba(15,23,42,0.22)]">
                  <div className="font-sans font-black text-[13px] leading-tight text-[#0f172a] tracking-wider">
                    MERCH
                    <br />
                    CASHIER
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= 10. CLICKABLE / FOCUSABLE COLLECTIBLE COINS ================= */}
          {shopCoins.map((coin) => {
            if (hasCollectedCoin(coin.id)) return null;
            return (
              <button
                key={coin.id}
                type="button"
                onClick={() => handleCollectCoin(coin)}
                className="absolute z-[24] coin-spin cursor-pointer p-1 -m-1 focus:outline-none focus:ring-2 focus:ring-[#2563eb] rounded-full"
                style={{ left: coin.x - 12, top: coin.y - 26 }}
                aria-label={`Collect hidden coin (${coin.label} coins)`}
                title="Collect coin!"
              >
                <PixelCoinIcon className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(202,138,4,0.55)]" />
              </button>
            );
          })}

          {coinPopups.map((p) => (
            <div
              key={p.id}
              className="absolute z-[40] pointer-events-none coin-pop rounded font-sans font-black text-[11px] text-[#7c4700] bg-[#fef08a] border-2 border-[#7c4700] px-2 py-0.5 whitespace-nowrap"
              style={{ left: p.x - 36, top: p.y }}
            >
              {p.text}
            </div>
          ))}

          {/* Dust Puffs */}
          {dustPuffs.map((d) => (
            <span
              key={d.id}
              className="absolute w-3.5 h-3.5 rounded-full bg-white/85 border border-[#cbb99e] pointer-events-none dust-puff z-[15]"
              style={{ left: d.x, top: d.y }}
            />
          ))}

          {/* ================= 11. PLAYER'S OWN AVATAR + DESKTOP [E] PROMPT ================= */}
          <div
            className="absolute pointer-events-none"
            style={{
              left: playerPos.x,
              top: playerPos.y,
              transform: "translate(-50%, -95%)",
              zIndex: Math.round(playerPos.y / 10) + 1,
            }}
          >
            <div className="flex flex-col items-center mb-0.5">
              <span
                className="font-sans font-black text-[12px] leading-none text-[#0f172a]"
                style={{
                  textShadow:
                    "-1.5px -1.5px 0 #fff, 1.5px -1.5px 0 #fff, -1.5px 1.5px 0 #fff, 1.5px 1.5px 0 #fff",
                }}
              >
                YOU
              </span>
              <span className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent border-t-[#0f172a] -mt-0.5" />
            </div>

            <div className="w-[50px] h-[11px] rounded-full bg-[#1e293b]/28 mx-auto absolute bottom-[-3px] left-1/2 -translate-x-1/2 blur-[1px]" />

            <PixelAvatar
              avatarId={playerState.selectedAvatar}
              state={isMoving ? "run" : "idle"}
              size={78}
              facing={facing}
              reducedMotion={playerState.reducedMotion}
            />
          </div>

          {/* Desktop-only [E] prompt below legs (avoids duplicate on mobile!) */}
          {nearHotspot && !activeModal && (
            <button
              type="button"
              onClick={() => triggerInteraction(nearHotspot)}
              className="hidden md:inline-flex absolute z-[95] prompt-bounce items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0f172a] text-white border-2 border-white shadow-[0_4px_0_rgba(0,0,0,0.4)] font-sans font-black text-[11px] tracking-wider whitespace-nowrap cursor-pointer"
              style={{
                left: playerPos.x,
                top: Math.min(WORLD_H - 34, playerPos.y + 6),
              }}
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#fde047] text-[#0f172a] font-black text-[11px] leading-none">
                E
              </span>
              <span>{nearHotspot.label}</span>
            </button>
          )}
        </div>

        {/* Subtle Swipe Hint on Mobile / Tablet (fades out once user swipes or walks) */}
        {isCompactPan && !hasInteractedPan && !activeModal && (
          <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-20 z-30 px-3 py-1 rounded-full bg-[#0f172a]/80 text-[#fde047] border border-white/60 font-sans font-black text-[10px] tracking-widest whitespace-nowrap animate-pulse">
            ← SWIPE TO EXPLORE →
          </div>
        )}

        {/* Mobile Touch D-Pad */}
        <div className="md:hidden fixed left-3 bottom-4 z-30 grid grid-cols-3 gap-1 opacity-90">
          <span />
          <button
            type="button"
            onPointerDown={() => setTouchDir(0, -1)}
            onPointerUp={() => setTouchDir(0, 0)}
            onPointerLeave={() => setTouchDir(0, 0)}
            className="w-9 h-9 rounded-lg bg-[#0f172a]/90 text-[#fde047] border-2 border-white flex items-center justify-center active:bg-[#2563eb]"
            aria-label="Walk up"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <span />
          <button
            type="button"
            onPointerDown={() => setTouchDir(-1, 0)}
            onPointerUp={() => setTouchDir(0, 0)}
            onPointerLeave={() => setTouchDir(0, 0)}
            className="w-9 h-9 rounded-lg bg-[#0f172a]/90 text-[#fde047] border-2 border-white flex items-center justify-center active:bg-[#2563eb]"
            aria-label="Walk left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchDir(0, 1)}
            onPointerUp={() => setTouchDir(0, 0)}
            onPointerLeave={() => setTouchDir(0, 0)}
            className="w-9 h-9 rounded-lg bg-[#0f172a]/90 text-[#fde047] border-2 border-white flex items-center justify-center active:bg-[#2563eb]"
            aria-label="Walk down"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchDir(1, 0)}
            onPointerUp={() => setTouchDir(0, 0)}
            onPointerLeave={() => setTouchDir(0, 0)}
            className="w-9 h-9 rounded-lg bg-[#0f172a]/90 text-[#fde047] border-2 border-white flex items-center justify-center active:bg-[#2563eb]"
            aria-label="Walk right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Single Mobile [E] Action Button (no duplicate!) */}
        {nearHotspot && !activeModal && (
          <button
            type="button"
            onClick={() => triggerInteraction(nearHotspot)}
            className="md:hidden fixed right-3 bottom-4 z-30 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0f172a] text-white border-2 border-white shadow-[3px_3px_0_rgba(0,0,0,0.4)] font-sans font-black text-xs tracking-wider"
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#fde047] text-[#0f172a] font-black text-[11px]">
              E
            </span>
            <span>{nearHotspot.label}</span>
          </button>
        )}
      </div>

      {/* Interactive Modals */}
      <MerchModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        selectedColor={selectedColor}
        onChangeColor={setSelectedColor}
        onOpenModal={(m) => setActiveModal(m)}
        countdownText={countdownText}
        isOfferActive={isOfferActive}
        playSfx={playSfx}
        posterItem={posterItem}
      />
    </section>
  );
}
