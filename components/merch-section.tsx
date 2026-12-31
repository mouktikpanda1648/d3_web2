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
  rightPlantX: number;
  maxWalkX: number;
  minWalkX: number;
  npcSpots: { x: number; y: number; facing: "left" | "right" }[];
}

function computeLayout(worldW: number): LayoutMetrics {
  const wallInset = Math.min(118, Math.max(76, worldW * 0.068));
  const innerLeft = wallInset + 16;
  const innerRight = worldW - wallInset - 16;
  const innerW = innerRight - innerLeft;

  const rackW = 352;
  const tableCenterX = Math.round(innerLeft + innerW * 0.465);

  const cashierW = 248;
  const cashierX = Math.round(worldW - cashierW - Math.max(12, wallInset * 0.14));

  const leftPosterX = Math.round(innerLeft + Math.max(4, innerW * 0.008));
  const leftPosterRight = leftPosterX + 126;
  const redSpaceLeft = leftPosterRight + 14;
  const redSpaceRight = tableCenterX - 150;
  const redRackX = Math.round(
    Math.max(
      redSpaceLeft,
      redSpaceLeft + (redSpaceRight - redSpaceLeft - rackW) * 0.48
    )
  );
  const redCardX = Math.round(redRackX + (rackW - 236) / 2);

  const blueSpaceLeft = tableCenterX + 152;
  const blueSpaceRight = cashierX - 18;
  const blueRackX = Math.round(
    Math.min(
      blueSpaceRight - rackW,
      blueSpaceLeft + (blueSpaceRight - blueSpaceLeft - rackW) * 0.5
    )
  );
  const blueCardX = Math.round(blueRackX + (rackW - 236) / 2);

  // 5 spacious NPC spots so every non-selected avatar has a natural hangout spot!
  const npcSpots: { x: number; y: number; facing: "left" | "right" }[] = [
    { x: Math.round(leftPosterX + 46), y: 582, facing: "right" },
    { x: Math.round(Math.max(leftPosterX + 135, redRackX - 10)), y: 656, facing: "right" },
    { x: Math.round(tableCenterX - 142), y: 598, facing: "right" },
    { x: Math.round(tableCenterX + 148), y: 602, facing: "left" },
    { x: Math.round(Math.min(cashierX - 42, blueRackX + rackW + 30)), y: 658, facing: "right" },
  ];

  return {
    worldW,
    wallInset,
    leftPosterX,
    leftPlantX: Math.round(Math.max(8, wallInset - 30)),
    leftFrontPlantX: Math.round(Math.max(6, wallInset * 0.12)),
    redRackX,
    redRackW: rackW,
    redCardX,
    tableCenterX,
    blueRackX,
    blueRackW: rackW,
    blueCardX,
    cashierX,
    rightPlantX: Math.round(worldW - 68),
    minWalkX: Math.round(wallInset * 0.45 + 32),
    maxWalkX: Math.round(cashierX - 24),
    npcSpots,
  };
}

/** Authentic hanging wall frame with top nail, angled wire cords, and wall shadow */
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
      style={{ left, top: top - 20, width }}
    >
      {/* Brass wall nail + angled hanging wire cord */}
      <div className="relative w-full h-[20px] pointer-events-none">
        <span className="absolute left-1/2 -translate-x-1/2 top-0 w-2.5 h-2.5 rounded-full bg-[#92400e] border-2 border-[#451a03] shadow-[0_1px_2px_rgba(0,0,0,0.45)] z-10" />
        <svg
          viewBox={`0 0 ${width} 20`}
          className="absolute inset-0 w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <line
            x1={width / 2}
            y1="5"
            x2="14"
            y2="20"
            stroke="#475569"
            strokeWidth="2"
          />
          <line
            x1={width / 2}
            y1="5"
            x2={width - 14}
            y2="20"
            stroke="#475569"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Hanging framed poster/screen casting subtle drop shadow on wall */}
      <button
        type="button"
        onClick={onClick}
        title={title}
        style={{ width, height, borderColor }}
        className="relative rounded-md bg-[#0f172a] border-[4px] p-0.5 shadow-[0_9px_14px_rgba(15,23,42,0.34),0_2px_0_rgba(15,23,42,0.5)] transition-transform duration-200 origin-top group-hover:rotate-[1.2deg] group-hover:scale-[1.03] cursor-pointer overflow-hidden"
      >
        {/* Top eyelet studs */}
        <span className="absolute top-0.5 left-3 w-1.5 h-1.5 rounded-full bg-[#fde047] z-10 pointer-events-none" />
        <span className="absolute top-0.5 right-3 w-1.5 h-1.5 rounded-full bg-[#fde047] z-10 pointer-events-none" />
        {children}
      </button>
    </div>
  );
}

/** Packed dense boutique clothes rack with accurately hooked hangers & hanging tees */
function StockedClothesRack({
  color,
  left,
  width,
  onClick,
  onKeyDown,
  ariaLabel,
}: {
  color: "red" | "blue";
  left: number;
  width: number;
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
  const isLeft = color === "red";

  return (
    <div
      onClick={onClick}
      onKeyDown={onKeyDown}
      className="absolute top-[332px] h-[270px] z-[12] cursor-pointer group"
      style={{ left, width }}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
    >
      {/* Floor contact shadow */}
      <div
        className="absolute inset-x-3 bottom-[-2px] h-[22px] rounded-full blur-[6px] pointer-events-none"
        style={{ background: "rgba(38, 28, 16, 0.24)" }}
      />
      <div
        className="absolute inset-x-10 bottom-[4px] h-[14px] rounded-full blur-[8px] pointer-events-none opacity-20"
        style={{ background: color === "red" ? "#dc2626" : "#2563eb" }}
      />

      {/* ---- REAR DOUBLE RAIL (Packed strictly inside frame, hooked over rail!) ---- */}
      <div
        className="absolute top-0 w-[332px] h-[176px] pointer-events-none"
        style={{ left: isLeft ? 16 : 4 }}
      >
        <div className="absolute left-[6px] top-[10px] bottom-0 w-[6px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
        <div className="absolute right-[6px] top-[10px] bottom-0 w-[6px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
        {/* Rear horizontal chrome rail */}
        <div className="absolute inset-x-0 top-[8px] h-[8px] bg-gradient-to-b from-[#f1f5f9] via-[#94a3b8] to-[#475569] border-2 border-[#1e293b] rounded-full shadow-sm z-[2]" />

        <div className="absolute left-[10px] right-[10px] top-[4px] h-[132px] overflow-hidden z-[3]">
          <div
            className="absolute inset-x-[4px] top-[24px] h-[98px] rounded-sm border border-[#1e293b]/45"
            style={{
              background: `repeating-linear-gradient(90deg, ${deepBg} 0px, ${deepBg} 12px, ${midBg} 12px, ${midBg} 28px)`,
            }}
          />
          <div className="relative flex items-start justify-between px-0.5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={`${color}-rear-${idx}`}
                className="relative w-[78px] shrink-0 -mr-[52px] flex flex-col items-center"
                style={{ zIndex: idx }}
              >
                {/* Small chrome hook wrapping directly over rear rail */}
                <div className="w-[4px] h-[11px] bg-[#cbd5e1] border border-[#1e293b] rounded-t-full z-10" />
                <div className="w-[26px] h-[5px] bg-[#9a5b25] border border-[#2c1f16] rounded-t-sm -mt-[2px] -mb-[5px] z-10" />
                <img
                  src={idx % 2 === 0 ? backSrc : frontSrc}
                  alt=""
                  className="w-[78px] h-[78px] object-contain"
                  style={{
                    filter: `brightness(${0.75 + (idx % 3) * 0.08})`,
                  }}
                  draggable={false}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ---- FRONT CHROME ROLLING RACK (Hanger hooks wrap RIGHT OVER the bar!) ---- */}
      <div
        className="absolute top-[52px] w-[328px] h-[206px]"
        style={{ left: isLeft ? 4 : 20 }}
      >
        <div className="absolute left-[8px] top-0 bottom-[10px] w-[8px] bg-gradient-to-r from-[#f8fafc] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a]" />
        <div className="absolute right-[8px] top-0 bottom-[10px] w-[8px] bg-gradient-to-r from-[#f8fafc] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a]" />
        <div className="absolute left-0 bottom-[8px] w-[42px] h-[6px] bg-[#94a3b8] border-2 border-[#0f172a] -rotate-12" />
        <div className="absolute right-0 bottom-[8px] w-[42px] h-[6px] bg-[#94a3b8] border-2 border-[#0f172a] rotate-12" />
        <span className="absolute left-[2px] bottom-0 w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute left-[32px] bottom-[3px] w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute right-[2px] bottom-0 w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute right-[32px] bottom-[3px] w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <div className="absolute inset-x-[10px] bottom-[22px] h-[6px] bg-gradient-to-b from-[#e2e8f0] to-[#94a3b8] border border-[#1e293b]" />

        {/* Front Top Horizontal Chrome Rail (z-[5] so hanger hooks loop right OVER it!) */}
        <div className="absolute inset-x-[4px] top-0 h-[10px] bg-gradient-to-b from-[#ffffff] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a] rounded-full shadow-sm z-[5]" />

        {/* Dense middle row hanging cleanly inside frame */}
        <div className="absolute left-[16px] right-[16px] top-[-2px] h-[146px] overflow-hidden pointer-events-none z-[6]">
          <div
            className="absolute inset-x-0 top-[26px] h-[108px] rounded-sm opacity-95"
            style={{
              background: `repeating-linear-gradient(90deg, ${deepBg} 0px, ${deepBg} 9px, ${midBg} 9px, ${midBg} 21px)`,
            }}
          />
          <div className="relative flex items-start">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={`${color}-mid-${idx}`}
                className="relative w-[92px] shrink-0 -mr-[68px] flex flex-col items-center"
                style={{ zIndex: idx + 1 }}
              >
                <div className="w-[4px] h-[12px] bg-[#cbd5e1] border border-[#1e293b] rounded-t-full z-10" />
                <div className="w-[26px] h-[5px] bg-[#8c5220] border border-[#2c1f16] -mt-[2px] -mb-[7px] z-10" />
                <img
                  src={idx % 2 === 0 ? frontSrc : backSrc}
                  alt=""
                  className="w-[92px] h-[94px] object-contain"
                  style={{
                    filter: `brightness(${0.74 + (idx % 2) * 0.14})`,
                  }}
                  draggable={false}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Left Hero Hanging Tee: hook sits RIGHT OVER chrome rail (top: -3px), wooden shoulders tuck INSIDE collar! */}
        <div className="absolute left-[12px] top-[-3px] w-[148px] z-20 transition-transform duration-200 origin-top group-hover:scale-[1.035] flex flex-col items-center">
          <WoodenHanger />
          <img
            src={frontSrc}
            alt={`D3 Fest ${color} Tee Front`}
            className="w-[148px] h-[144px] object-contain -mt-[14px] relative z-10 drop-shadow-[0_8px_8px_rgba(15,23,42,0.34)]"
            draggable={false}
          />
        </div>

        {/* Right Hero Hanging Tee: hook sits RIGHT OVER chrome rail */}
        <div className="absolute right-[12px] top-[-3px] w-[148px] z-20 transition-transform duration-200 origin-top group-hover:scale-[1.035] flex flex-col items-center">
          <WoodenHanger />
          <img
            src={backSrc}
            alt={`D3 Fest ${color} Tee Back`}
            className="w-[148px] h-[144px] object-contain -mt-[14px] relative z-10 drop-shadow-[0_8px_8px_rgba(15,23,42,0.34)]"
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
  const [viewSize, setViewSize] = useState({ w: 1440, h: 700 });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      setViewSize({ w: el.clientWidth || 1440, h: el.clientHeight || 700 });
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

  const isCompactPan =
    viewSize.w < 1080 || viewSize.w / Math.max(1, viewSize.h) < 1.38;
  const stageScale = isCompactPan
    ? Math.max(0.54, Math.min(viewSize.h / WORLD_H, viewSize.w < 540 ? 0.72 : 0.88))
    : viewSize.h / WORLD_H;

  const worldW = isCompactPan
    ? MIN_WORLD_W
    : Math.max(MIN_WORLD_W, Math.ceil(viewSize.w / Math.max(0.1, stageScale)));

  const L = useMemo(() => computeLayout(worldW), [worldW]);

  // ALL other avatars except the currently selected avatar appear as NPCs!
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
      { id: "poster", kind: "poster", x: L.leftPosterX + 62, y: 515, radius: 72, label: "POSTER" },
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
      { id: "merch-coin-2", x: L.tableCenterX, y: 662, label: "+10" },
      { id: "merch-coin-3", x: L.cashierX - 38, y: 642, label: "+10" },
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

  const initialSpawnX = Math.round(L.tableCenterX - 72);
  const [playerPos, setPlayerPos] = useState({ x: initialSpawnX, y: 646 });
  const [facing, setFacing] = useState<"left" | "right">("right");
  const [isMoving, setIsMoving] = useState(false);
  const [dustPuffs, setDustPuffs] = useState<DustPuff[]>([]);
  const [coinPopups, setCoinPopups] = useState<
    { id: number; x: number; y: number; text: string }[]
  >([]);

  const playerPosRef = useRef({ x: initialSpawnX, y: 646 });
  const hasSpawnedRef = useRef(false);
  useEffect(() => {
    if (!hasSpawnedRef.current) {
      hasSpawnedRef.current = true;
      const sx = Math.round(L.tableCenterX - 72);
      playerPosRef.current = { x: sx, y: 646 };
      setPlayerPos({ x: sx, y: 646 });
    }
  }, [L.tableCenterX]);

  const targetPosRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchDirRef = useRef({ dx: 0, dy: 0 });
  const swipeOriginRef = useRef<{ x: number; y: number } | null>(null);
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

  // When player walks into range of a different NPC, pick a random message automatically!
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
        keysRef.current[k] = true;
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

      let vx = 0;
      let vy = 0;
      const speed = 320;

      if (!activeModalRef.current) {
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
      }

      const mag = Math.hypot(vx, vy);
      const movingNow = mag > 0.01;

      if (movingNow) {
        const nx = vx / mag;
        const ny = vy / mag;
        let nextX = playerPosRef.current.x + nx * speed * dt;
        let nextY = playerPosRef.current.y + ny * speed * 0.68 * dt;

        const lim = layoutRef.current;
        nextX = Math.max(lim.minWalkX, Math.min(lim.maxWalkX, nextX));
        nextY = Math.max(542, Math.min(672, nextY));

        playerPosRef.current = { x: nextX, y: nextY };
        setPlayerPos({ x: nextX, y: nextY });

        if (nx < -0.1) setFacing("left");
        else if (nx > 0.1) setFacing("right");

        if (now - lastDustRef.current > 180) {
          lastDustRef.current = now;
          const id = dustIdRef.current++;
          setDustPuffs((prev) => [
            ...prev.slice(-4),
            {
              id,
              x: nextX - (nx > 0 ? 24 : -24),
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
    targetPosRef.current = {
      x: Math.max(L.minWalkX, Math.min(L.maxWalkX, clickX)),
      y: Math.max(542, Math.min(672, clickY)),
    };
  };

  const scaledW = worldW * stageScale;
  const scaledH = WORLD_H * stageScale;
  let offsetX = 0;
  if (scaledW > viewSize.w + 1) {
    const desired = viewSize.w / 2 - playerPos.x * stageScale;
    offsetX = Math.max(viewSize.w - scaledW, Math.min(0, desired));
  }
  const offsetY = Math.max(0, (viewSize.h - scaledH) / 2);

  const activePrices = isOfferActive ? SALE_PRICES : NORMAL_PRICES;

  const speechText = useMemo(() => {
    if (cashierFlash) return cashierFlash;
    if (nearHotspot?.kind === "cashier")
      return "Tap me for full pricing, size chart & campus pickup info!";
    if (nearHotspot?.kind === "red")
      return "Red tee looks clean! Press E or tap the rack to inspect it.";
    if (nearHotspot?.kind === "blue")
      return "That Blue hits different! Check out the back artwork!";
    if (nearHotspot?.kind === "table")
      return isOfferActive
        ? `Grab both colours together for ₹${SALE_PRICES.bothNoName}!`
        : `Grab both colours together for ₹${NORMAL_PRICES.bothNoName}!`;
    return "Welcome in! Walk up to any rack or click BUY NOW to order.";
  }, [cashierFlash, nearHotspot, isOfferActive]);

  const setTouchDir = (dx: number, dy: number) => {
    if (dx !== 0 || dy !== 0) targetPosRef.current = null;
    touchDirRef.current = { dx, dy };
  };

  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeModal || e.touches.length !== 1) return;
    swipeOriginRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeModal || !swipeOriginRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - swipeOriginRef.current.x;
    const dy = e.touches[0].clientY - swipeOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 12) {
      targetPosRef.current = null;
      touchDirRef.current = {
        dx: Math.abs(dx) > 10 ? Math.sign(dx) * Math.min(1, Math.abs(dx) / 48) : 0,
        dy: Math.abs(dy) > 14 ? Math.sign(dy) * Math.min(1, Math.abs(dy) / 56) : 0,
      };
    }
  };

  const handleStageTouchEnd = () => {
    swipeOriginRef.current = null;
    touchDirRef.current = { dx: 0, dy: 0 };
  };

  const leftBuntEnd = L.tableCenterX - 186;
  const rightBuntStart = L.tableCenterX + 186;
  const tileCols = Math.ceil(worldW / 100);
  const lightPositions = [
    L.redRackX + L.redRackW / 2,
    L.tableCenterX,
    L.blueRackX + L.blueRackW / 2,
    L.cashierX + 90,
  ];

  return (
    <section
      id="merch"
      className="fixed inset-0 pt-14 sm:pt-16 pb-0 overflow-hidden select-none flex flex-col bg-[#b4daf0]"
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
        .coin-spin { animation: merchCoinSpin 1.3s ease-in-out infinite; }
        .coin-pop { animation: merchFloatUp 1.15s ease-out forwards; }
        .prompt-bounce { animation: promptBounce 0.95s ease-in-out infinite; }
        .dust-puff { animation: dustFade 0.45s ease-out forwards; }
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
                <stop offset="55%" stopColor="#d8eff9" />
                <stop offset="100%" stopColor="#c4e2f0" />
              </linearGradient>
              <linearGradient id="leftWallGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7eb0cc" />
                <stop offset="72%" stopColor="#9ecae2" />
                <stop offset="100%" stopColor="#8bbbd6" />
              </linearGradient>
              <linearGradient id="rightWallGrad" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#7eb0cc" />
                <stop offset="72%" stopColor="#9ecae2" />
                <stop offset="100%" stopColor="#8bbbd6" />
              </linearGradient>
              <linearGradient id="ceilGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f8f1e2" />
                <stop offset="100%" stopColor="#e6d6bc" />
              </linearGradient>
              <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#efe0c2" />
                <stop offset="35%" stopColor="#f9f2e1" />
                <stop offset="100%" stopColor="#f2e4c8" />
              </linearGradient>
              <linearGradient id="aoTopWall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(22,42,64,0.22)" />
                <stop offset="100%" stopColor="rgba(22,42,64,0)" />
              </linearGradient>
              <linearGradient id="aoFloorEdge" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(68,46,20,0.2)" />
                <stop offset="100%" stopColor="rgba(68,46,20,0)" />
              </linearGradient>
              <linearGradient id="lightCone" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,248,200,0.28)" />
                <stop offset="65%" stopColor="rgba(255,248,200,0.08)" />
                <stop offset="100%" stopColor="rgba(255,248,200,0)" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width={worldW} height="126" fill="#b4daf0" />

            <polygon
              points={`0,122 ${worldW},122 ${worldW - L.wallInset},186 ${L.wallInset},186`}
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
                  y1="122"
                  x2={botX}
                  y2="186"
                  stroke="#cbb796"
                  strokeWidth="1.8"
                />
              );
            })}
            <line
              x1={L.wallInset * 0.42}
              y1="148"
              x2={worldW - L.wallInset * 0.42}
              y2="148"
              stroke="#cbb796"
              strokeWidth="1.8"
            />
            <line
              x1={L.wallInset * 0.72}
              y1="168"
              x2={worldW - L.wallInset * 0.72}
              y2="168"
              stroke="#cbb796"
              strokeWidth="1.8"
            />

            {lightPositions.map((lx, idx) => (
              <g key={`pot-${idx}`}>
                <ellipse cx={lx} cy="158" rx="18" ry="6" fill="#334155" />
                <ellipse cx={lx} cy="158" rx="13" ry="4" fill="#fffbeb" />
                <polygon
                  points={`${lx - 14},160 ${lx + 14},160 ${lx + 155},540 ${lx - 155},540`}
                  fill="url(#lightCone)"
                />
              </g>
            ))}

            <polygon
              points={`0,122 ${L.wallInset},186 ${L.wallInset},492 0,584`}
              fill="url(#leftWallGrad)"
              stroke="#2b3a4a"
              strokeWidth="3"
            />
            <polygon
              points={`${worldW},122 ${worldW - L.wallInset},186 ${worldW - L.wallInset},492 ${worldW},584`}
              fill="url(#rightWallGrad)"
              stroke="#2b3a4a"
              strokeWidth="3"
            />
            <line
              x1="0"
              y1="440"
              x2={L.wallInset}
              y2="392"
              stroke="#476c84"
              strokeWidth="2"
              opacity="0.55"
            />
            <line
              x1={worldW}
              y1="440"
              x2={worldW - L.wallInset}
              y2="392"
              stroke="#476c84"
              strokeWidth="2"
              opacity="0.55"
            />

            <rect
              x={L.wallInset}
              y="186"
              width={worldW - 2 * L.wallInset}
              height="306"
              fill="url(#backWallGrad)"
              stroke="#2b3a4a"
              strokeWidth="3"
            />
            <rect
              x={L.wallInset}
              y="388"
              width={worldW - 2 * L.wallInset}
              height="8"
              fill="#e4f2f8"
              opacity="0.7"
            />
            <rect
              x={L.wallInset}
              y="186"
              width={worldW - 2 * L.wallInset}
              height="28"
              fill="url(#aoTopWall)"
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
            <g opacity="0.52">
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
                cy="606"
                rx="135"
                ry="34"
                fill="rgba(255,252,235,0.22)"
              />
            ))}

            {/* Pennant Bunting & Fairy Lights */}
            <path
              d={`M 0,152 Q ${leftBuntEnd * 0.48},218 ${leftBuntEnd},160`}
              fill="none"
              stroke="#334155"
              strokeWidth="2.4"
            />
            <path
              d={`M ${rightBuntStart},160 Q ${
                rightBuntStart + (worldW - rightBuntStart) * 0.52
              },218 ${worldW},152`}
              fill="none"
              stroke="#334155"
              strokeWidth="2.4"
            />
            <path
              d={`M 0,168 Q ${leftBuntEnd * 0.45},238 ${leftBuntEnd - 8},182`}
              fill="none"
              stroke="#475569"
              strokeWidth="1.8"
            />
            <path
              d={`M ${rightBuntStart + 8},182 Q ${
                rightBuntStart + (worldW - rightBuntStart) * 0.55
              },238 ${worldW},168`}
              fill="none"
              stroke="#475569"
              strokeWidth="1.8"
            />
            {Array.from({ length: 11 }).map((_, i) => {
              const t = (i + 0.5) / 11;
              const x = leftBuntEnd * t;
              const y =
                152 * (1 - t) * (1 - t) +
                2 * 218 * (1 - t) * t +
                160 * t * t;
              return (
                <polygon
                  key={`lb-${i}`}
                  points={`${x - 10},${y} ${x + 10},${y + 2} ${x},${y + 26}`}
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
                160 * (1 - t) * (1 - t) +
                2 * 218 * (1 - t) * t +
                152 * t * t;
              return (
                <polygon
                  key={`rb-${i}`}
                  points={`${x - 10},${y + 2} ${x + 10},${y} ${x},${y + 26}`}
                  fill={FLAG_COLORS[(i + 2) % FLAG_COLORS.length]}
                  stroke="#1e293b"
                  strokeWidth="1.6"
                />
              );
            })}
            {Array.from({ length: 12 }).map((_, i) => {
              const t = (i + 0.5) / 12;
              const lx = (leftBuntEnd - 8) * t;
              const ly =
                168 * (1 - t) * (1 - t) +
                2 * 238 * (1 - t) * t +
                182 * t * t +
                5;
              const rx = rightBuntStart + 8 + (worldW - rightBuntStart - 8) * t;
              const ry =
                182 * (1 - t) * (1 - t) +
                2 * 238 * (1 - t) * t +
                168 * t * t +
                5;
              const glow = (i + bulbPhase) % 2 === 0 ? "#fef08a" : "#ffffff";
              return (
                <g key={`bulb-${i}`}>
                  <circle cx={lx} cy={ly} r="9" fill="#fef08a" opacity="0.32" />
                  <circle
                    cx={lx}
                    cy={ly}
                    r="4.5"
                    fill={glow}
                    stroke="#b45309"
                    strokeWidth="1"
                  />
                  <circle cx={rx} cy={ry} r="9" fill="#fef08a" opacity="0.32" />
                  <circle
                    cx={rx}
                    cy={ry}
                    r="4.5"
                    fill={glow}
                    stroke="#b45309"
                    strokeWidth="1"
                  />
                </g>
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
            className="absolute -translate-x-1/2 top-[6px] w-[740px] h-[116px] z-[25] rounded-xl border-[4px] border-[#1e293b] p-[12px]"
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
            <div className="w-full h-full rounded-md bg-[#fff9e6] border-[3px] border-[#1e293b] flex flex-col items-center justify-center px-5 py-1.5 overflow-visible">
              <div className="flex items-center justify-center gap-3 leading-none overflow-visible">
                <div className="flex items-center gap-1.5 shrink-0 overflow-visible">
                  <img
                    src={MERCH_ASSETS.logoD3}
                    alt="D3"
                    className="h-[46px] w-auto max-w-none object-contain drop-shadow-[0_2px_0_rgba(15,23,42,0.28)]"
                    draggable={false}
                  />
                  <img
                    src={MERCH_ASSETS.logoFest}
                    alt="FEST"
                    className="h-[44px] w-auto max-w-none object-contain drop-shadow-[0_2px_0_rgba(15,23,42,0.28)]"
                    draggable={false}
                  />
                </div>
                <span
                  className="font-sans font-black text-[28px] tracking-wider text-[#f59e0b] whitespace-nowrap"
                  style={{
                    textShadow:
                      "-2px -2px 0 #0f172a, 2px -2px 0 #0f172a, -2px 2px 0 #0f172a, 2px 2px 0 #0f172a, 0 3px 0 #0f172a",
                  }}
                >
                  OFFICIAL{" "}
                  <span className="text-[#ef4444]">MERCHANDISE</span>
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 font-sans font-black text-[11.5px] tracking-[0.16em] text-[#1e293b]">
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

          {/* ================= 3. REAL WALL-HANGING POSTERS & LOOPING VIDEO ================= */}
          <WallHangingFrame
            left={L.leftPosterX}
            top={214}
            width={124}
            height={152}
            title="View Official Poster"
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
            left={L.tableCenterX - 134}
            top={186}
            width={124}
            height={150}
            title="View Red & Blue Tee Poster"
            onClick={() => {
              playSfx("blip");
              setPosterItem("grid");
              setActiveModal("poster");
            }}
          >
            <img
              src={MERCH_ASSETS.posterGrid}
              alt="D3 Fest Red and Blue Front and Back Poster"
              className="w-full h-full object-cover rounded-[2px]"
              draggable={false}
            />
          </WallHangingFrame>

          <WallHangingFrame
            left={L.tableCenterX + 10}
            top={186}
            width={124}
            height={150}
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
              autoPlay
              loop
              muted
              playsInline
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
                {/* Ground shadow */}
                <div className="w-[46px] h-[10px] rounded-full bg-[#1e293b]/25 mx-auto absolute bottom-[-3px] left-1/2 -translate-x-1/2 blur-[1px]" />

                {/* Random dialogue bubble */}
                {isSpeaking && (
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-[82px] w-[204px] rounded-2xl bg-[#fffef8] border-[3px] border-[#0f172a] px-3 py-2 shadow-[4px_5px_0_rgba(15,23,42,0.22)] z-40">
                    <p className="font-sans font-bold text-[12px] leading-snug text-[#0f172a] text-center">
                      {bubbleMsg}
                    </p>
                    <div className="mt-1 text-center font-sans font-extrabold text-[9.5px] text-[#0d9488] tracking-wider">
                      {npc.name}
                    </div>
                    <div className="absolute -bottom-[9px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-[#fffef8] border-r-[3px] border-b-[3px] border-[#0f172a] rotate-45" />
                  </div>
                )}

                <div className="group-hover:-translate-y-0.5 transition-transform">
                  <PixelAvatar
                    avatarId={npc.avatarId}
                    state="idle"
                    size={72}
                    facing={npc.facing}
                    reducedMotion={playerState.reducedMotion}
                  />
                </div>
              </div>
            );
          })}

          {/* ================= 6. RED & BLUE SIGN CARDS (DIRECT BUY -> GOOGLE FORM) ================= */}
          <div
            className="absolute top-[178px] w-[236px] z-[22] rounded-xl bg-[#fffef8] border-[3.5px] border-[#0f172a] shadow-[5px_7px_0_rgba(15,23,42,0.24)] overflow-hidden"
            style={{ left: L.redCardX }}
          >
            <div className="bg-gradient-to-r from-[#b91c1c] to-[#dc2626] text-white text-center py-1.5 px-2 font-sans font-black text-[12px] tracking-wider whitespace-nowrap border-b-[3px] border-[#0f172a]">
              RED EDITION • 240 GSM
            </div>
            <div className="py-2.5 px-3 flex flex-col items-center gap-2">
              <div className="flex items-center justify-center gap-1.5 font-sans font-black text-[21px] leading-none">
                {isOfferActive && (
                  <span className="text-[#dc2626] tracking-wide text-[16px]">
                    SALE!
                  </span>
                )}
                <PixelCoinIcon className="w-5 h-5" />
                <span className="text-[#0f172a]">
                  ₹{activePrices.singleNoName}
                </span>
                {isOfferActive && (
                  <span className="text-[14px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <a
                href={MERCH_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSfx("powerup")}
                className="w-[136px] py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white text-center font-sans font-black text-[13px] tracking-wider border-[2.5px] border-[#0f172a] shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all"
              >
                BUY NOW
              </a>
            </div>
          </div>

          <div
            className="absolute top-[178px] w-[236px] z-[22] rounded-xl bg-[#fffef8] border-[3.5px] border-[#0f172a] shadow-[5px_7px_0_rgba(15,23,42,0.24)] overflow-hidden"
            style={{ left: L.blueCardX }}
          >
            <div className="bg-gradient-to-r from-[#1d4ed8] to-[#2563eb] text-white text-center py-1.5 px-2 font-sans font-black text-[12px] tracking-wider whitespace-nowrap border-b-[3px] border-[#0f172a]">
              BLUE EDITION • 240 GSM
            </div>
            <div className="py-2.5 px-3 flex flex-col items-center gap-2">
              <div className="flex items-center justify-center gap-1.5 font-sans font-black text-[21px] leading-none">
                {isOfferActive && (
                  <span className="text-[#dc2626] tracking-wide text-[16px]">
                    SALE!
                  </span>
                )}
                <PixelCoinIcon className="w-5 h-5" />
                <span className="text-[#0f172a]">
                  ₹{activePrices.singleNoName}
                </span>
                {isOfferActive && (
                  <span className="text-[14px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <a
                href={MERCH_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSfx("powerup")}
                className="w-[136px] py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white text-center font-sans font-black text-[13px] tracking-wider border-[2.5px] border-[#0f172a] shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all"
              >
                BUY NOW
              </a>
            </div>
          </div>

          {/* ================= 7. PACKED CLOTHES RACKS ================= */}
          <StockedClothesRack
            color="red"
            left={L.redRackX}
            width={L.redRackW}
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

          {/* ================= 8. CENTER WOODEN DISPLAY TABLE ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setActiveModal("pricing");
            }}
            className="absolute top-[338px] w-[288px] h-[256px] z-[13] cursor-pointer group -translate-x-1/2"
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

            <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[212px] rounded-xl bg-[#fffdf5] border-[3px] border-[#78512d] px-3 py-2 text-center shadow-[4px_5px_0_rgba(15,23,42,0.22)] group-hover:-translate-y-0.5 transition-transform z-20">
              <div className="font-sans font-black text-[11px] tracking-wider text-[#9a3412] uppercase">
                Pricing • Size Chart
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-1.5 font-sans font-black text-[18px] text-[#b91c1c] leading-none">
                <PixelCoinIcon className="w-4 h-4" />
                <span>₹{activePrices.singleNoName}</span>
                {isOfferActive && (
                  <span className="text-[12px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <div className="mt-1 pt-1 border-t border-[#e2cfab] font-sans font-bold text-[10.5px] leading-snug text-[#3b2312]">
                <div>
                  Both: ₹{activePrices.bothNoName}
                  {isOfferActive && (
                    <span className="ml-1 text-slate-400 line-through">
                      ₹{NORMAL_PRICES.bothNoName}
                    </span>
                  )}{" "}
                  • Name +₹20
                </div>
                {isOfferActive && <div>Ends 1 Jan 2027</div>}
              </div>
            </div>

            <div className="absolute left-[126px] top-[98px] w-[6px] h-[24px] bg-[#78512d] border border-[#2c1f16]" />
            <div className="absolute right-[126px] top-[98px] w-[6px] h-[24px] bg-[#78512d] border border-[#2c1f16]" />

            <div className="absolute inset-x-0 top-[108px] flex items-end justify-center gap-2 z-10 pointer-events-none">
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
                  <span className="relative px-3.5 py-1 rounded-md bg-[#0f172a] text-[#fde047] font-sans font-black text-[11px] tracking-wider border border-[#fde047]/65 shadow">
                    {countdownText}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ================= 9. CHECKOUT COUNTER & MERCH CASHIER ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setActiveModal("pricing");
            }}
            className="absolute top-[266px] w-[248px] h-[416px] z-[20] cursor-pointer group"
            style={{ left: L.cashierX }}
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

            <div className="absolute left-[-26px] top-0 w-[212px] rounded-2xl bg-[#fffef8] border-[3px] border-[#0f172a] px-3 py-2.5 shadow-[4px_6px_0_rgba(15,23,42,0.22)]">
              <p className="font-sans font-bold text-[12.5px] leading-snug text-[#0f172a] text-center">
                {speechText}
              </p>
              <div className="mt-1 flex items-center justify-center gap-1.5 font-sans font-black text-[12px] text-[#b45309]">
                <PixelCoinIcon className="w-3.5 h-3.5" />
                <span>₹{activePrices.singleNoName}</span>
                {isOfferActive && (
                  <span className="text-[11px] font-bold text-slate-400 line-through">
                    ₹{NORMAL_PRICES.singleNoName}
                  </span>
                )}
              </div>
              <div className="absolute -bottom-[11px] right-[48px] w-4 h-4 bg-[#fffef8] border-r-[3px] border-b-[3px] border-[#0f172a] rotate-45" />
            </div>

            <div className="absolute right-[14px] top-[128px] group-hover:-translate-y-1 transition-transform">
              <CashierNpcSprite happy={nearHotspot?.kind === "cashier"} />
            </div>

            <div className="absolute left-[40px] top-[178px] z-20 pointer-events-none">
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
                className="h-[150px] ml-[16px] border-x-[3px] border-b-[3px] border-[#3b2312] relative flex items-center justify-center shadow-[0_8px_16px_rgba(15,23,42,0.24)]"
                style={{
                  background:
                    "repeating-linear-gradient(90deg, rgba(90,52,20,0.06) 0px, rgba(90,52,20,0.06) 2px, transparent 2px, transparent 22px), linear-gradient(180deg, #c6965d 0%, #a5753f 100%)",
                }}
              >
                <div className="absolute inset-3 border-2 border-[#754f27]/45 rounded-sm" />
                <div className="relative rounded-lg bg-[#fff9e6] border-[3px] border-[#3b2312] px-4 py-2.5 text-center shadow-[3px_3px_0_rgba(15,23,42,0.22)]">
                  <div className="font-sans font-black text-[14px] leading-tight text-[#0f172a] tracking-wider">
                    MERCH
                    <br />
                    CASHIER
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= 10. HIDDEN COLLECTIBLE COINS ================= */}
          {shopCoins.map((coin) => {
            if (hasCollectedCoin(coin.id)) return null;
            return (
              <div
                key={coin.id}
                className="absolute z-[24] pointer-events-none coin-spin"
                style={{ left: coin.x - 12, top: coin.y - 26 }}
              >
                <PixelCoinIcon className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(202,138,4,0.5)]" />
              </div>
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

          {/* ================= 11. PLAYER'S OWN AVATAR + [E] PROMPT AT BOTTOM NEAR LEGS ================= */}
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
                className="font-sans font-black text-[13px] leading-none text-[#0f172a]"
                style={{
                  textShadow:
                    "-1.5px -1.5px 0 #fff, 1.5px -1.5px 0 #fff, -1.5px 1.5px 0 #fff, 1.5px 1.5px 0 #fff",
                }}
              >
                YOU
              </span>
              <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#0f172a] -mt-0.5" />
            </div>

            <div className="w-[50px] h-[11px] rounded-full bg-[#1e293b]/28 mx-auto absolute bottom-[-3px] left-1/2 -translate-x-1/2 blur-[1px]" />

            <PixelAvatar
              avatarId={playerState.selectedAvatar}
              state={isMoving ? "run" : "idle"}
              size={80}
              facing={facing}
              reducedMotion={playerState.reducedMotion}
            />
          </div>

          {/* [E] + Function Badge anchored cleanly right under the player's legs! */}
          {nearHotspot && !activeModal && (
            <button
              type="button"
              onClick={() => triggerInteraction(nearHotspot)}
              className="absolute z-[95] prompt-bounce inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0f172a] text-white border-2 border-white shadow-[0_4px_0_rgba(0,0,0,0.4)] font-sans font-black text-[11px] tracking-wider whitespace-nowrap cursor-pointer"
              style={{
                left: playerPos.x,
                top: Math.min(WORLD_H - 36, playerPos.y + 8),
              }}
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#fde047] text-[#0f172a] font-black text-[11px] leading-none">
                E
              </span>
              <span>{nearHotspot.label}</span>
            </button>
          )}
        </div>

        {/* Mobile Touch D-Pad (swipe left/right also works!) */}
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

        {/* Mobile [E] Action Button when near a shelf/NPC */}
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
