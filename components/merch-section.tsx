"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Sparkles,
  ExternalLink,
  Ruler,
  ArrowRight,
  Shirt,
  UserCheck,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { usePlayer } from "@/lib/player-context";
import { useRetroAudio } from "@/components/retro-audio";
import { PixelAvatar } from "@/components/arcade/PixelAvatar";
import {
  CashRegisterSprite,
  CashierNpcSprite,
  FoldedShirtStack,
  PixelCoinIcon,
  PottedPlantSmall,
  PottedPlantTall,
  ShopBackpackerSprite,
  WoodenHanger,
} from "./merch/MerchSprites";
import {
  MERCH_ASSETS,
  MERCH_FORM_URL,
  OFFER_DEADLINE_ISO,
  calculateBagTotal,
  type OrderColorChoice,
  type TeeBagItem,
} from "./merch/merch-data";
import {
  MerchModals,
  type ActiveModalType,
  type PosterModalItem,
} from "./merch/MerchModals";

const BASE_W = 1280;
const WORLD_H = 720;

type HotspotId = "poster" | "red" | "table" | "blue" | "cashier";

interface HotspotDef {
  id: HotspotId;
  x: number; // relative to centered 1280 stage
  y: number;
  radius: number;
  prompt: string;
}

const HOTSPOTS: HotspotDef[] = [
  { id: "poster", x: 196, y: 556, radius: 92, prompt: "VIEW POSTER" },
  { id: "red", x: 356, y: 576, radius: 130, prompt: "RED TEE" },
  { id: "table", x: 640, y: 586, radius: 118, prompt: "DEALS & SIZE" },
  { id: "blue", x: 920, y: 576, radius: 120, prompt: "BLUE TEE" },
  { id: "cashier", x: 1018, y: 576, radius: 102, prompt: "CHECKOUT" },
];

const SHOP_COINS = [
  { id: "merch-coin-1", x: 112, y: 576, label: "+15" },
  { id: "merch-coin-2", x: 640, y: 656, label: "+10" },
  { id: "merch-coin-3", x: 992, y: 636, label: "+10" },
] as const;

const FLAG_COLORS = ["#ef4444", "#facc15", "#14b8a6", "#38bdf8", "#fb923c"];

function formatCountdown(msLeft: number): string {
  if (msLeft <= 0) return "CHECK FORM";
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

interface DustPuff {
  id: number;
  x: number;
  y: number;
  born: number;
}

/** Packed dense boutique clothes rack with front + rear double rails full of shirts */
function StockedClothesRack({
  color,
  onClick,
  onKeyDown,
  ariaLabel,
}: {
  color: "red" | "blue";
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
      className="absolute top-[332px] w-[356px] h-[268px] z-[12] cursor-pointer group"
      style={{ left: isLeft ? 164 : 760 }}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
    >
      {/* ---- REAR WIDE DOUBLE RACK (Packed tightly with 10 tees!) ---- */}
      <div
        className="absolute top-0 w-[332px] h-[176px] pointer-events-none"
        style={{ left: isLeft ? 22 : 2 }}
      >
        {/* Rear chrome rail & legs */}
        <div className="absolute inset-x-0 top-[8px] h-[8px] bg-gradient-to-b from-[#e2e8f0] via-[#94a3b8] to-[#475569] border-2 border-[#1e293b] rounded-full" />
        <div className="absolute left-[6px] top-[10px] bottom-0 w-[6px] bg-[#64748b] border border-[#1e293b]" />
        <div className="absolute right-[6px] top-[10px] bottom-0 w-[6px] bg-[#64748b] border border-[#1e293b]" />
        {/* Dense dark fabric block behind hangers so zero air gaps peek through */}
        <div
          className="absolute left-[18px] right-[18px] top-[24px] h-[106px] rounded-sm border border-[#1e293b]/60"
          style={{
            background: `repeating-linear-gradient(90deg, ${deepBg} 0px, ${deepBg} 12px, ${midBg} 12px, ${midBg} 28px)`,
          }}
        />
        {/* 10 densely shingled real shirts hanging across the rear bar */}
        <div className="absolute inset-x-[4px] top-[10px] flex items-start justify-between">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={`${color}-rear-${idx}`}
              className="relative w-[84px] shrink-0 -mr-[54px]"
              style={{ zIndex: idx }}
            >
              <div className="w-5 h-2 mx-auto bg-[#9a5b25] border border-[#2c1f16] rounded-t-sm -mb-1.5" />
              <img
                src={idx % 2 === 0 ? backSrc : frontSrc}
                alt=""
                className="w-[84px] h-[84px] object-contain"
                style={{
                  filter: `brightness(${0.76 + (idx % 3) * 0.08})`,
                }}
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>

      {/* ---- FRONT CHROME ROLLING RACK (Packed tightly with 9 middle shirts + 2 hero tees!) ---- */}
      <div
        className="absolute top-[52px] w-[328px] h-[206px]"
        style={{ left: isLeft ? 4 : 24 }}
      >
        {/* Chrome vertical legs */}
        <div className="absolute left-[8px] top-0 bottom-[10px] w-[8px] bg-gradient-to-r from-[#f1f5f9] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a]" />
        <div className="absolute right-[8px] top-0 bottom-[10px] w-[8px] bg-gradient-to-r from-[#f1f5f9] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a]" />
        {/* Caster feet & wheels */}
        <div className="absolute left-0 bottom-[8px] w-[42px] h-[6px] bg-[#94a3b8] border-2 border-[#0f172a] -rotate-12" />
        <div className="absolute right-0 bottom-[8px] w-[42px] h-[6px] bg-[#94a3b8] border-2 border-[#0f172a] rotate-12" />
        <span className="absolute left-[2px] bottom-0 w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute left-[32px] bottom-[3px] w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute right-[2px] bottom-0 w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        <span className="absolute right-[32px] bottom-[3px] w-3.5 h-3.5 rounded-full bg-[#334155] border-2 border-[#0f172a]" />
        {/* Lower chrome shelf bar */}
        <div className="absolute inset-x-[10px] bottom-[22px] h-[6px] bg-[#cbd5e1] border border-[#1e293b]" />
        {/* Top horizontal chrome bar */}
        <div className="absolute inset-x-[4px] top-0 h-[10px] bg-gradient-to-b from-[#f8fafc] via-[#94a3b8] to-[#475569] border-2 border-[#0f172a] rounded-full" />

        {/* Subtle floor shadow beneath rack */}
        <div className="absolute inset-x-4 bottom-[-4px] h-[12px] rounded-full bg-[#1e293b]/15 pointer-events-none" />

        {/* Packed dense depth stack between the front & back hero shirts */}
        <div
          className="absolute left-[24px] right-[24px] top-[14px] h-[124px] rounded-sm pointer-events-none opacity-95"
          style={{
            background: `repeating-linear-gradient(90deg, ${deepBg} 0px, ${deepBg} 9px, ${midBg} 9px, ${midBg} 21px)`,
            borderLeft: "2px solid rgba(15,23,42,0.4)",
            borderRight: "2px solid rgba(15,23,42,0.4)",
          }}
        />
        <div className="absolute inset-x-[24px] top-[2px] flex items-start pointer-events-none">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={`${color}-mid-${idx}`}
              className="relative w-[108px] shrink-0 -mr-[82px]"
              style={{ zIndex: idx + 1 }}
            >
              <div className="w-4 h-2 mx-auto bg-[#8c5220] border border-[#2c1f16] -mb-2" />
              <img
                src={idx % 2 === 0 ? frontSrc : backSrc}
                alt=""
                className="w-[108px] h-[104px] object-contain"
                style={{
                  filter: `brightness(${0.74 + (idx % 2) * 0.14})`,
                }}
                draggable={false}
              />
            </div>
          ))}
        </div>

        {/* Left Hero Hanging Tee: FRONT */}
        <div className="absolute left-[-6px] top-[-6px] w-[156px] z-20 transition-transform duration-200 group-hover:scale-[1.04]">
          <WoodenHanger />
          <img
            src={frontSrc}
            alt={`D3 Fest ${color} Tee Front`}
            className="w-[156px] h-[150px] object-contain drop-shadow-[0_6px_6px_rgba(15,23,42,0.34)]"
            draggable={false}
          />
        </div>

        {/* Right Hero Hanging Tee: BACK */}
        <div className="absolute right-[-6px] top-[-6px] w-[156px] z-20 transition-transform duration-200 group-hover:scale-[1.04]">
          <WoodenHanger />
          <img
            src={backSrc}
            alt={`D3 Fest ${color} Tee Back`}
            className="w-[156px] h-[150px] object-contain drop-shadow-[0_6px_6px_rgba(15,23,42,0.34)]"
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
  const [viewSize, setViewSize] = useState({ w: 1280, h: 650 });

  // Measure viewport to dynamically expand the room width edge-to-edge (ZERO empty sidebars!)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      setViewSize({ w: el.clientWidth || 1280, h: el.clientHeight || 650 });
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

  const isCompactPan = viewSize.w < 780;
  const stageScale = isCompactPan
    ? Math.max(Math.min(viewSize.w / BASE_W, viewSize.h / WORLD_H), Math.min(viewSize.h / WORLD_H, 0.8))
    : viewSize.h / WORLD_H;

  // Dynamic virtual world width fills 100% of any wide or ultrawide screen with zero empty margins!
  const worldW = isCompactPan
    ? BASE_W
    : Math.max(BASE_W, Math.ceil(viewSize.w / Math.max(0.1, stageScale)));
  const stageShiftX = Math.max(0, (worldW - BASE_W) / 2);

  // Player state (stored in centered-1280 coordinates so resizing never misplaces P1)
  const [playerPos, setPlayerPos] = useState({ x: 500, y: 618 });
  const [facing, setFacing] = useState<"left" | "right">("right");
  const [isMoving, setIsMoving] = useState(false);
  const [stepFrame, setStepFrame] = useState(0);
  const [dustPuffs, setDustPuffs] = useState<DustPuff[]>([]);
  const [coinPopups, setCoinPopups] = useState<
    { id: number; x: number; y: number; text: string }[]
  >([]);
  const [useClassicBackpacker, setUseClassicBackpacker] = useState(true);

  const playerPosRef = useRef({ x: 500, y: 618 });
  const targetPosRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchDirRef = useRef({ dx: 0, dy: 0 });
  const dustIdRef = useRef(1);
  const popupIdRef = useRef(1);
  const stepAccumRef = useRef(0);
  const lastDustRef = useRef(0);
  const stageShiftRef = useRef(stageShiftX);
  useEffect(() => {
    stageShiftRef.current = stageShiftX;
  }, [stageShiftX]);

  // Shop state
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [selectedColor, setSelectedColor] = useState<OrderColorChoice>("red");
  const [posterItem, setPosterItem] = useState<PosterModalItem>("group");
  const [bag, setBag] = useState<TeeBagItem[]>([]);
  const [nearHotspot, setNearHotspot] = useState<HotspotDef | null>(null);
  const [countdownText, setCountdownText] = useState("...");
  const [cashierFlash, setCashierFlash] = useState<string | null>(null);
  const [bulbPhase, setBulbPhase] = useState(0);

  const activeModalRef = useRef<ActiveModalType>(null);
  useEffect(() => {
    activeModalRef.current = activeModal;
  }, [activeModal]);

  const bagSummary = useMemo(() => calculateBagTotal(bag), [bag]);

  // Load saved shop bag from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("d3_merch_bag_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as TeeBagItem[];
        if (Array.isArray(parsed)) setBag(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("d3_merch_bag_v1", JSON.stringify(bag));
    } catch {
      // ignore
    }
  }, [bag]);

  // Marquee chase bulb animation
  useEffect(() => {
    if (playerState.reducedMotion) return;
    const t = window.setInterval(() => setBulbPhase((p) => (p + 1) % 2), 450);
    return () => window.clearInterval(t);
  }, [playerState.reducedMotion]);

  // Countdown to New Year Offer end (1 Jan 2027, 11:59 PM IST)
  useEffect(() => {
    const targetMs = new Date(OFFER_DEADLINE_ISO).getTime();
    const tick = () => setCountdownText(formatCountdown(targetMs - Date.now()));
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);

  const triggerInteraction = useCallback(
    (id: HotspotId) => {
      playSfx("blip");
      if (id === "red") {
        setSelectedColor("red");
        setActiveModal("inspector");
      } else if (id === "blue") {
        setSelectedColor("blue");
        setActiveModal("inspector");
      } else if (id === "table") {
        setActiveModal("deals");
      } else if (id === "poster") {
        setPosterItem("group");
        setActiveModal("poster");
      } else if (id === "cashier") {
        setActiveModal("bag");
      }
    },
    [playSfx]
  );

  // Keyboard handlers (WASD / Arrows / silent E, Enter, Space)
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
          triggerInteraction(nearHotspot.id);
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

  // Smooth 2D game loop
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
      const speed = 305;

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
          if (dist < 6) {
            targetPosRef.current = null;
          } else {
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

        // Allow exploring extended left wing on wide monitors while keeping cashier desk solid
        const minX = 76 - stageShiftRef.current;
        const maxX = 1020;
        nextX = Math.max(minX, Math.min(maxX, nextX));
        nextY = Math.max(542, Math.min(672, nextY));

        playerPosRef.current = { x: nextX, y: nextY };
        setPlayerPos({ x: nextX, y: nextY });

        if (nx < -0.1) setFacing("left");
        else if (nx > 0.1) setFacing("right");

        stepAccumRef.current += dt;
        if (stepAccumRef.current >= 0.14) {
          stepAccumRef.current = 0;
          setStepFrame((f) => (f === 0 ? 1 : 0));
        }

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

        for (const c of SHOP_COINS) {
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
      for (const hs of HOTSPOTS) {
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
    const clickWorldX = ((e.clientX - rect.left) / rect.width) * worldW;
    const clickWorldY = ((e.clientY - rect.top) / rect.height) * WORLD_H;
    const stageX = clickWorldX - stageShiftX;
    const minX = 76 - stageShiftX;
    targetPosRef.current = {
      x: Math.max(minX, Math.min(1020, stageX)),
      y: Math.max(542, Math.min(672, clickWorldY)),
    };
  };

  const walkToStation = (hsId: HotspotId) => {
    const hs = HOTSPOTS.find((h) => h.id === hsId);
    if (!hs) return;
    targetPosRef.current = { x: hs.x, y: Math.min(672, hs.y + 22) };
  };

  const handleAddToBag = (item: Omit<TeeBagItem, "uid">) => {
    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setBag((prev) => [...prev, { ...item, uid }]);
    setCashierFlash(
      `Added ${
        item.color === "both" ? "Both Tees" : `${item.color.toUpperCase()} Tee`
      } (${item.size}) to your bag!`
    );
    window.setTimeout(() => setCashierFlash(null), 3200);
  };

  const handleRemoveFromBag = (uid: string) => {
    setBag((prev) => prev.filter((it) => it.uid !== uid));
  };

  // Panning on compact/mobile viewports; flush full-bleed on desktop!
  const scaledW = worldW * stageScale;
  const scaledH = WORLD_H * stageScale;
  let offsetX = 0;
  if (scaledW > viewSize.w + 1) {
    const desired = viewSize.w / 2 - (playerPos.x + stageShiftX) * stageScale;
    offsetX = Math.max(viewSize.w - scaledW, Math.min(0, desired));
  }
  const offsetY = Math.max(0, (viewSize.h - scaledH) / 2);

  // Cashier speech bubble (NO "[E]" or "Press E" text!)
  const speechText = useMemo(() => {
    if (cashierFlash) return cashierFlash;
    if (nearHotspot?.id === "cashier") {
      return bagSummary.totalTees > 0
        ? `${bagSummary.totalTees} tee${
            bagSummary.totalTees > 1 ? "s" : ""
          } ready (₹${bagSummary.subtotal}). Tap me to checkout!`
        : "Tap me for your bag & checkout info!";
    }
    if (nearHotspot?.id === "red")
      return "240 GSM Red Tee! Tap to flip & preview your name!";
    if (nearHotspot?.id === "blue")
      return "240 GSM Blue Tee! Tap to flip & preview your name!";
    if (nearHotspot?.id === "table")
      return "Grab both tees for ₹769! Tap for Size Chart.";
    if (bagSummary.totalTees > 0)
      return `Got ${bagSummary.totalTees} tee${
        bagSummary.totalTees > 1 ? "s" : ""
      } in your bag! Visit me to checkout!`;
    return "Welcome! Grab our New Year Drop 240 GSM tees!";
  }, [cashierFlash, nearHotspot, bagSummary]);

  const setTouchDir = (dx: number, dy: number) => {
    if (dx !== 0 || dy !== 0) targetPosRef.current = null;
    touchDirRef.current = { dx, dy };
  };

  // Full-bleed wall/bunting geometry spanning 0..worldW
  const wallInset = Math.min(130, worldW * 0.085);
  const leftBuntEnd = stageShiftX + 462;
  const rightBuntStart = stageShiftX + 818;
  const tileCols = Math.ceil(worldW / 100);

  return (
    <section
      id="merch"
      className="fixed inset-0 pt-14 sm:pt-16 pb-[56px] overflow-hidden select-none flex flex-col bg-[#bfe2f2]"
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
          50% { transform: translate(-50%, -5px); }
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
      <div ref={viewportRef} className="relative flex-1 w-full overflow-hidden">
        <div
          className="absolute origin-top-left"
          style={{
            width: worldW,
            height: WORLD_H,
            transform: `translate(${offsetX}px, ${offsetY}px) scale(${stageScale})`,
          }}
        >
          {/* ================= 1. FULL-BLEED 2D ROOM ARCHITECTURE ================= */}
          <svg
            viewBox={`0 0 ${worldW} ${WORLD_H}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {/* Upper Sky-Blue Wall */}
            <rect x="0" y="0" width={worldW} height="128" fill="#bce0f2" />

            {/* Recessed Cream Ceiling Grid stretching full width */}
            <polygon
              points={`0,118 ${worldW},118 ${worldW - wallInset},184 ${wallInset},184`}
              fill="#f3e8d2"
              stroke="#334155"
              strokeWidth="2.5"
            />
            {Array.from({ length: tileCols }).map((_, i) => {
              const topX = (worldW * (i + 1)) / (tileCols + 1);
              const botX =
                wallInset + ((worldW - 2 * wallInset) * (i + 1)) / (tileCols + 1);
              return (
                <line
                  key={`cl-${i}`}
                  x1={topX}
                  y1="118"
                  x2={botX}
                  y2="184"
                  stroke="#ccb99a"
                  strokeWidth="2"
                />
              );
            })}
            <line
              x1={wallInset * 0.42}
              y1="146"
              x2={worldW - wallInset * 0.42}
              y2="146"
              stroke="#ccb99a"
              strokeWidth="2"
            />
            <line
              x1={wallInset * 0.72}
              y1="166"
              x2={worldW - wallInset * 0.72}
              y2="166"
              stroke="#ccb99a"
              strokeWidth="2"
            />

            {/* Left & Right Angled Perspective Walls */}
            <polygon
              points={`0,118 ${wallInset},184 ${wallInset},490 0,582`}
              fill="#97c4dd"
              stroke="#334155"
              strokeWidth="3"
            />
            <polygon
              points={`${worldW},118 ${worldW - wallInset},184 ${worldW - wallInset},490 ${worldW},582`}
              fill="#97c4dd"
              stroke="#334155"
              strokeWidth="3"
            />
            {/* Full-Span Back Wall */}
            <rect
              x={wallInset}
              y="184"
              width={worldW - 2 * wallInset}
              height="306"
              fill="#d3ecf7"
              stroke="#334155"
              strokeWidth="3"
            />

            {/* Wainscoting Baseboard */}
            <rect
              x={wallInset}
              y="468"
              width={worldW - 2 * wallInset}
              height="22"
              fill="#ebd9b7"
              stroke="#475569"
              strokeWidth="2"
            />
            <polygon
              points={`0,556 ${wallInset},468 ${wallInset},490 0,582`}
              fill="#dec9a0"
              stroke="#475569"
              strokeWidth="2"
            />
            <polygon
              points={`${worldW},556 ${worldW - wallInset},468 ${worldW - wallInset},490 ${worldW},582`}
              fill="#dec9a0"
              stroke="#475569"
              strokeWidth="2"
            />

            {/* Full-Bleed Checkered Ceramic Floor */}
            <polygon
              points={`0,582 ${wallInset},490 ${worldW - wallInset},490 ${worldW},582 ${worldW},${WORLD_H} 0,${WORLD_H}`}
              fill="#f8f0dc"
            />
            <g opacity="0.55">
              {Array.from({ length: 6 }).map((_, r) => {
                const y0 = 490 + r * 39;
                const y1 = 490 + (r + 1) * 39;
                const left0 = wallInset - r * (wallInset / 3);
                const right0 = worldW - wallInset + r * (wallInset / 3);
                const left1 = wallInset - (r + 1) * (wallInset / 3);
                const right1 = worldW - wallInset + (r + 1) * (wallInset / 3);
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
                      fill="#ebd9b4"
                    />
                  );
                });
              })}
            </g>
            {[529, 568, 607, 646, 685].map((fy) => (
              <line
                key={fy}
                x1="0"
                y1={fy}
                x2={worldW}
                y2={fy}
                stroke="#d4bf98"
                strokeWidth="2"
              />
            ))}
            {Array.from({ length: tileCols + 1 }).map((_, i) => {
              const tx = wallInset + ((worldW - 2 * wallInset) * i) / tileCols;
              const bx = -260 + ((worldW + 520) * i) / tileCols;
              return (
                <line
                  key={`fg-${i}`}
                  x1={tx}
                  y1="490"
                  x2={bx}
                  y2={WORLD_H}
                  stroke="#d4bf98"
                  strokeWidth="2"
                />
              );
            })}

            {/* Full-Span Pennant Bunting & Fairy Lights */}
            <path
              d={`M 0,154 Q ${leftBuntEnd * 0.48},218 ${leftBuntEnd},160`}
              fill="none"
              stroke="#334155"
              strokeWidth="2.5"
            />
            <path
              d={`M ${rightBuntStart},160 Q ${
                rightBuntStart + (worldW - rightBuntStart) * 0.52
              },218 ${worldW},154`}
              fill="none"
              stroke="#334155"
              strokeWidth="2.5"
            />
            <path
              d={`M 0,170 Q ${leftBuntEnd * 0.45},238 ${leftBuntEnd - 8},184`}
              fill="none"
              stroke="#475569"
              strokeWidth="1.8"
            />
            <path
              d={`M ${rightBuntStart + 8},184 Q ${
                rightBuntStart + (worldW - rightBuntStart) * 0.55
              },238 ${worldW},170`}
              fill="none"
              stroke="#475569"
              strokeWidth="1.8"
            />
            {Array.from({ length: 10 }).map((_, i) => {
              const t = (i + 0.5) / 10;
              const x = leftBuntEnd * t;
              const y =
                154 * (1 - t) * (1 - t) +
                2 * 218 * (1 - t) * t +
                160 * t * t;
              return (
                <polygon
                  key={`lb-${i}`}
                  points={`${x - 10},${y} ${x + 10},${y + 2} ${x},${y + 26}`}
                  fill={FLAG_COLORS[i % FLAG_COLORS.length]}
                  stroke="#1e293b"
                  strokeWidth="1.8"
                />
              );
            })}
            {Array.from({ length: 10 }).map((_, i) => {
              const t = (i + 0.5) / 10;
              const span = worldW - rightBuntStart;
              const x = rightBuntStart + span * t;
              const y =
                160 * (1 - t) * (1 - t) +
                2 * 218 * (1 - t) * t +
                154 * t * t;
              return (
                <polygon
                  key={`rb-${i}`}
                  points={`${x - 10},${y + 2} ${x + 10},${y} ${x},${y + 26}`}
                  fill={FLAG_COLORS[(i + 2) % FLAG_COLORS.length]}
                  stroke="#1e293b"
                  strokeWidth="1.8"
                />
              );
            })}
            {Array.from({ length: 11 }).map((_, i) => {
              const t = (i + 0.5) / 11;
              const lx = (leftBuntEnd - 8) * t;
              const ly =
                170 * (1 - t) * (1 - t) +
                2 * 238 * (1 - t) * t +
                184 * t * t +
                5;
              const rx = rightBuntStart + 8 + (worldW - rightBuntStart - 8) * t;
              const ry =
                184 * (1 - t) * (1 - t) +
                2 * 238 * (1 - t) * t +
                170 * t * t +
                5;
              const glow = (i + bulbPhase) % 2 === 0 ? "#fef08a" : "#ffffff";
              return (
                <g key={`bulb-${i}`}>
                  <circle cx={lx} cy={ly} r="8" fill="#fef08a" opacity="0.35" />
                  <circle
                    cx={lx}
                    cy={ly}
                    r="4.5"
                    fill={glow}
                    stroke="#b45309"
                    strokeWidth="1"
                  />
                  <circle cx={rx} cy={ry} r="8" fill="#fef08a" opacity="0.35" />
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

          {/* Clickable Full-Width Floor Plane for Point-and-Click Walking */}
          <div
            className="absolute inset-x-0 bottom-0 h-[238px] z-[2] cursor-pointer"
            onClick={handleFloorClick}
            title="Click anywhere on the floor to walk!"
          />

          {/* Edge potted plants on extra-wide screens so corners stay lush */}
          {stageShiftX > 65 && (
            <>
              <div className="absolute left-[18px] top-[458px] z-[26] pointer-events-none">
                <PottedPlantTall />
              </div>
              <div className="absolute right-[18px] top-[474px] z-[26] pointer-events-none">
                <PottedPlantSmall />
              </div>
            </>
          )}

          {/* ================= 2. CENTERED INTERACTIVE BOUTIQUE STAGE (1280×720) ================= */}
          <div
            className="absolute top-0 bottom-0"
            style={{ left: stageShiftX, width: BASE_W }}
          >
            {/* ---- TOP ARCADE MARQUEE SIGNBOARD ---- */}
            <div
              className="absolute left-1/2 -translate-x-1/2 top-[8px] w-[680px] h-[108px] z-[25] rounded-xl border-[4px] border-[#1e293b] p-[11px]"
              style={{
                background: "linear-gradient(180deg, #5d82a0 0%, #3d5d7a 100%)",
                boxShadow: "0 7px 0 rgba(15,23,42,0.32)",
              }}
            >
              <div className="absolute inset-x-3 top-[3px] flex justify-between pointer-events-none">
                {Array.from({ length: 26 }).map((_, i) => (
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
                {Array.from({ length: 26 }).map((_, i) => (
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
              <div className="w-full h-full rounded-md bg-[#fff9e6] border-[3px] border-[#1e293b] flex flex-col items-center justify-center px-4">
                <div className="flex items-center justify-center gap-3 leading-none">
                  <img
                    src={MERCH_ASSETS.logo}
                    alt="D3 Fest"
                    className="h-[52px] w-auto object-contain -my-2 drop-shadow-[0_2px_0_rgba(15,23,42,0.28)]"
                    draggable={false}
                  />
                  <span
                    className="font-sans font-black text-[30px] tracking-wider text-[#f59e0b]"
                    style={{
                      textShadow:
                        "-2px -2px 0 #0f172a, 2px -2px 0 #0f172a, -2px 2px 0 #0f172a, 2px 2px 0 #0f172a, 0 3px 0 #0f172a",
                    }}
                  >
                    OFFICIAL{" "}
                    <span className="text-[#ef4444]">MERCHANDISE</span>
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 font-sans font-black text-[12px] tracking-[0.16em] text-[#1e293b]">
                  <span className="text-[#d97706]">★</span>
                  <span>NEW YEAR DROP • SPECIAL SALE</span>
                  <span className="text-[#d97706]">★</span>
                </div>
              </div>
            </div>

            {/* ---- CENTER RIBBON BANNER (unobstructed!) ---- */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[126px] w-[364px] z-[20] pointer-events-none">
              <div className="bg-[#fff7e0] border-[3px] border-[#78512d] rounded-md py-1.5 px-4 text-center shadow-[0_4px_0_rgba(15,23,42,0.18)]">
                <span className="font-sans font-black text-[12.5px] text-[#0f172a] tracking-[0.12em]">
                  ★ NEW YEAR DROP • 240 GSM COTTON ★
                </span>
              </div>
            </div>

            {/* ---- 3. REAL UPLOADED POSTERS + LIVE LOOPING PROMO REEL (unobstructed!) ---- */}
            {/* Left Framed Poster: Group 44955.png */}
            <button
              type="button"
              onClick={() => {
                playSfx("blip");
                setPosterItem("group");
                setActiveModal("poster");
              }}
              className="absolute left-[138px] top-[200px] w-[114px] h-[142px] z-[11] rounded-md bg-[#0f172a] border-[4px] border-[#c49a52] p-0.5 shadow-[4px_6px_0_rgba(15,23,42,0.24)] hover:-translate-y-1.5 hover:scale-[1.03] transition-all cursor-pointer overflow-hidden"
              title="View Official Drop Poster"
            >
              <img
                src={MERCH_ASSETS.posterGroup}
                alt="D3 Fest Official Merch Drop Poster"
                className="w-full h-full object-cover rounded-[2px]"
                draggable={false}
              />
            </button>

            {/* Center-Left Framed Poster: Gemini_Generated_Image_4686fa43adc41074.png */}
            <button
              type="button"
              onClick={() => {
                playSfx("blip");
                setPosterItem("grid");
                setActiveModal("poster");
              }}
              className="absolute left-[508px] top-[174px] w-[120px] h-[150px] z-[11] rounded-md bg-[#0f172a] border-[4px] border-[#c49a52] p-0.5 shadow-[4px_6px_0_rgba(15,23,42,0.24)] hover:-translate-y-1.5 hover:scale-[1.03] transition-all cursor-pointer overflow-hidden"
              title="View Red & Blue Tee Poster"
            >
              <img
                src={MERCH_ASSETS.posterGrid}
                alt="D3 Fest Red and Blue Front and Back Poster"
                className="w-full h-full object-cover rounded-[2px]"
                draggable={false}
              />
            </button>

            {/* Center-Right Looping Video Showcase Frame */}
            <button
              type="button"
              onClick={() => {
                playSfx("blip");
                setPosterItem("reel");
                setActiveModal("poster");
              }}
              className="absolute left-[652px] top-[174px] w-[120px] h-[150px] z-[11] rounded-md bg-[#0f172a] border-[4px] border-[#1e293b] p-1 shadow-[4px_6px_0_rgba(15,23,42,0.28)] hover:-translate-y-1.5 hover:scale-[1.03] transition-all cursor-pointer overflow-hidden"
              title="Watch Promo Showcase"
            >
              <video
                src={MERCH_ASSETS.promoCoupleVideo}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover rounded-[2px]"
              />
              <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#ef4444] text-white font-sans font-black text-[8px] tracking-wider flex items-center gap-1 shadow">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LOOP
              </span>
            </button>

            {/* ---- 4. CORNER POTTED PLANTS ---- */}
            <div className="absolute left-[96px] top-[382px] z-[10] pointer-events-none">
              <PottedPlantTall />
            </div>
            <div className="absolute left-[2px] top-[468px] z-[26] pointer-events-none">
              <PottedPlantSmall />
            </div>

            {/* ---- 5. RED TEE SIGN CARD (Single-line crisp typography, NO ₹449 / NO % OFF) ---- */}
            <div className="absolute left-[264px] top-[176px] w-[228px] z-[22] rounded-xl bg-[#fffef8] border-[3.5px] border-[#0f172a] shadow-[5px_6px_0_rgba(15,23,42,0.26)] overflow-hidden">
              <div className="bg-gradient-to-r from-[#b91c1c] to-[#dc2626] text-white text-center py-1.5 px-2 font-sans font-black text-[12px] tracking-wider whitespace-nowrap border-b-[3px] border-[#0f172a]">
                RED TEE • 240 GSM
              </div>
              <div className="py-2.5 px-3 flex flex-col items-center gap-2">
                <div className="flex items-center justify-center gap-1.5 font-sans font-black text-[22px] leading-none">
                  <span className="text-[#dc2626] tracking-wide">SALE!</span>
                  <PixelCoinIcon className="w-5 h-5" />
                  <span className="text-[#0f172a]">₹409</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    setSelectedColor("red");
                    setActiveModal("inspector");
                  }}
                  className="w-[132px] py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white font-sans font-black text-[13px] tracking-wider border-[2.5px] border-[#0f172a] shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5 active:shadow-none transition-all"
                >
                  BUY NOW
                </button>
              </div>
            </div>

            {/* ---- 6. BLUE TEE SIGN CARD (Single-line crisp typography, NO ₹449 / NO % OFF) ---- */}
            <div className="absolute left-[788px] top-[176px] w-[228px] z-[22] rounded-xl bg-[#fffef8] border-[3.5px] border-[#0f172a] shadow-[5px_6px_0_rgba(15,23,42,0.26)] overflow-hidden">
              <div className="bg-gradient-to-r from-[#1d4ed8] to-[#2563eb] text-white text-center py-1.5 px-2 font-sans font-black text-[12px] tracking-wider whitespace-nowrap border-b-[3px] border-[#0f172a]">
                BLUE TEE • 240 GSM
              </div>
              <div className="py-2.5 px-3 flex flex-col items-center gap-2">
                <div className="flex items-center justify-center gap-1.5 font-sans font-black text-[22px] leading-none">
                  <span className="text-[#dc2626] tracking-wide">SALE!</span>
                  <PixelCoinIcon className="w-5 h-5" />
                  <span className="text-[#0f172a]">₹409</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    setSelectedColor("blue");
                    setActiveModal("inspector");
                  }}
                  className="w-[132px] py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white font-sans font-black text-[13px] tracking-wider border-[2.5px] border-[#0f172a] shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5 active:shadow-none transition-all"
                >
                  BUY NOW
                </button>
              </div>
            </div>

            {/* ---- 7. PACKED CLOTHES RACKS (LEFT RED + RIGHT BLUE) ---- */}
            <StockedClothesRack
              color="red"
              ariaLabel="Inspect Red Tee Rack"
              onClick={() => {
                playSfx("blip");
                setSelectedColor("red");
                setActiveModal("inspector");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") triggerInteraction("red");
              }}
            />
            <StockedClothesRack
              color="blue"
              ariaLabel="Inspect Blue Tee Rack"
              onClick={() => {
                playSfx("blip");
                setSelectedColor("blue");
                setActiveModal("inspector");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") triggerInteraction("blue");
              }}
            />

            {/* ---- 8. CENTER DISPLAY TABLE & UNOBSTRUCTED OFFER SIGN ---- */}
            <div
              onClick={() => {
                playSfx("blip");
                setActiveModal("deals");
              }}
              className="absolute left-[504px] top-[338px] w-[272px] h-[256px] z-[13] cursor-pointer group"
              role="button"
              tabIndex={0}
              aria-label="Inspect New Year Drop Deals and Size Chart"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") triggerInteraction("table");
              }}
            >
              {/* Clean Offer Sign right below center posters */}
              <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[206px] rounded-xl bg-[#fffdf5] border-[3px] border-[#78512d] px-3 py-2 text-center shadow-[4px_5px_0_rgba(15,23,42,0.22)] group-hover:-translate-y-0.5 transition-transform z-20">
                <div className="font-sans font-black text-[11px] tracking-wider text-[#9a3412] uppercase">
                  New Year Drop • Special
                </div>
                <div className="mt-0.5 flex items-center justify-center gap-1.5 font-sans font-black text-[19px] text-[#b91c1c] leading-none">
                  <PixelCoinIcon className="w-4 h-4" />
                  <span>₹409</span>
                  <span className="text-[11px] font-bold text-slate-600">
                    / tee
                  </span>
                </div>
                <div className="mt-1 pt-1 border-t border-[#e2cfab] font-sans font-bold text-[10.5px] leading-snug text-[#3b2312]">
                  <div>Both Tees: ₹769 • 240 GSM</div>
                  <div>Valid till 1 Jan 2027</div>
                </div>
              </div>

              {/* Stand legs */}
              <div className="absolute left-[118px] top-[98px] w-[6px] h-[24px] bg-[#78512d] border border-[#2c1f16]" />
              <div className="absolute right-[118px] top-[98px] w-[6px] h-[24px] bg-[#78512d] border border-[#2c1f16]" />

              {/* Thick folded tee stacks on table */}
              <div className="absolute inset-x-0 top-[112px] flex items-end justify-center gap-2 z-10 pointer-events-none">
                <FoldedShirtStack color="red" count={5} />
                <FoldedShirtStack color="red" count={6} />
                <FoldedShirtStack color="blue" count={6} />
                <FoldedShirtStack color="blue" count={5} />
              </div>

              {/* Wooden Table */}
              <div className="absolute inset-x-0 top-[170px] h-[84px] pointer-events-none">
                <div className="h-[18px] rounded-t-sm bg-gradient-to-b from-[#dfb47e] to-[#c29258] border-[3px] border-[#3b2312]" />
                <div className="h-[62px] mx-2 bg-gradient-to-b from-[#c89c66] to-[#a97b46] border-x-[3px] border-b-[3px] border-[#3b2312] flex items-center justify-center shadow-[0_6px_0_rgba(15,23,42,0.2)]">
                  <span className="px-3 py-1 rounded-md bg-[#0f172a] text-[#fde047] font-sans font-black text-[11px] tracking-wider border border-[#fde047]/60">
                    {countdownText}
                  </span>
                </div>
              </div>
            </div>

            {/* ---- 9. CHECKOUT COUNTER & MERCH CASHIER NPC ---- */}
            <div
              onClick={() => {
                playSfx("blip");
                setActiveModal("bag");
              }}
              className="absolute left-[1038px] top-[266px] w-[240px] h-[416px] z-[20] cursor-pointer group"
              role="button"
              tabIndex={0}
              aria-label="Open Merch Cashier and Shopping Bag"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ")
                  triggerInteraction("cashier");
              }}
            >
              {/* Speech Bubble */}
              <div className="absolute left-[-10px] top-0 w-[206px] rounded-2xl bg-[#fffef8] border-[3px] border-[#0f172a] px-3 py-2.5 shadow-[4px_5px_0_rgba(15,23,42,0.22)]">
                <p className="font-sans font-bold text-[12.5px] leading-snug text-[#0f172a] text-center">
                  {speechText}
                </p>
                <div className="mt-1 flex items-center justify-center gap-1 font-sans font-black text-[12px] text-[#b45309]">
                  <PixelCoinIcon className="w-3.5 h-3.5" />
                  <span>₹409</span>
                </div>
                <div className="absolute -bottom-[11px] right-[48px] w-4 h-4 bg-[#fffef8] border-r-[3px] border-b-[3px] border-[#0f172a] rotate-45" />
              </div>

              {/* Cashier NPC */}
              <div className="absolute right-[12px] top-[128px] group-hover:-translate-y-1 transition-transform">
                <CashierNpcSprite happy={bagSummary.totalTees > 0} />
              </div>

              {/* Cash Register */}
              <div className="absolute left-[42px] top-[178px] z-20 pointer-events-none">
                <CashRegisterSprite />
              </div>

              {/* Wooden Checkout Desk */}
              <div className="absolute inset-x-0 top-[228px] h-[182px] pointer-events-none">
                <div className="h-[22px] rounded-t-sm bg-gradient-to-b from-[#e4be8b] to-[#c99d64] border-[3px] border-[#3b2312]" />
                <div className="h-[150px] ml-[16px] bg-gradient-to-b from-[#cfa46e] to-[#ab7e48] border-x-[3px] border-b-[3px] border-[#3b2312] relative flex items-center justify-center shadow-[0_7px_0_rgba(15,23,42,0.22)]">
                  <div className="rounded-lg bg-[#fff9e6] border-[3px] border-[#3b2312] px-4 py-2.5 text-center shadow-[3px_3px_0_rgba(15,23,42,0.22)]">
                    <div className="font-sans font-black text-[14px] leading-tight text-[#0f172a] tracking-wider">
                      MERCH
                      <br />
                      CASHIER
                    </div>
                    {bagSummary.totalTees > 0 && (
                      <div className="mt-1 px-2 py-0.5 rounded bg-[#16a34a] text-white font-sans font-black text-[10px]">
                        BAG: {bagSummary.totalTees}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ---- 10. HIDDEN COLLECTIBLE COINS ---- */}
            {SHOP_COINS.map((coin) => {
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

            {/* ---- 11. MOVABLE 2D PLAYER CHARACTER (P1 ▼) ---- */}
            <div
              className="absolute pointer-events-none"
              style={{
                left: playerPos.x,
                top: playerPos.y,
                transform: "translate(-50%, -95%)",
                zIndex: Math.round(playerPos.y / 10),
              }}
            >
              <div className="flex flex-col items-center mb-0.5">
                <span
                  className="font-sans font-black text-[14px] leading-none text-[#0f172a]"
                  style={{
                    textShadow:
                      "-1.5px -1.5px 0 #fff, 1.5px -1.5px 0 #fff, -1.5px 1.5px 0 #fff, 1.5px 1.5px 0 #fff",
                  }}
                >
                  P1
                </span>
                <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#0f172a] -mt-0.5" />
              </div>

              <div className="w-[46px] h-[10px] rounded-full bg-[#1e293b]/25 mx-auto absolute bottom-[-3px] left-1/2 -translate-x-1/2" />

              {useClassicBackpacker ? (
                <ShopBackpackerSprite
                  facing={facing}
                  moving={isMoving}
                  stepFrame={stepFrame}
                />
              ) : (
                <PixelAvatar
                  avatarId={playerState.selectedAvatar}
                  state={isMoving ? "run" : "idle"}
                  size={76}
                  facing={facing}
                  reducedMotion={playerState.reducedMotion}
                />
              )}
            </div>

            {/* ---- 12. PROXIMITY INTERACTION PILL (NO "[E]" TEXT!) ---- */}
            {nearHotspot && !activeModal && (
              <button
                type="button"
                onClick={() => triggerInteraction(nearHotspot.id)}
                className="absolute z-[38] prompt-bounce px-3.5 py-1.5 rounded-full bg-[#0f172a] text-[#fde047] border-2 border-white shadow-[0_4px_0_rgba(0,0,0,0.35)] font-sans font-black text-[11px] tracking-wider whitespace-nowrap cursor-pointer"
                style={{
                  left: nearHotspot.x,
                  top:
                    nearHotspot.id === "table"
                      ? nearHotspot.y - 266
                      : nearHotspot.y - 122,
                }}
              >
                {nearHotspot.prompt}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Touch D-Pad */}
        <div className="md:hidden fixed left-3 bottom-[66px] z-30 grid grid-cols-3 gap-1 opacity-90">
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

        {/* Mobile contextual button */}
        {nearHotspot && !activeModal && (
          <button
            type="button"
            onClick={() => triggerInteraction(nearHotspot.id)}
            className="md:hidden fixed right-3 bottom-[70px] z-30 px-3.5 py-2.5 rounded-xl bg-[#16a34a] text-white border-2 border-[#0f172a] shadow-[3px_3px_0_#0f172a] font-sans font-black text-xs tracking-wider"
          >
            {nearHotspot.prompt}
          </button>
        )}
      </div>

      {/* ================= BOTTOM COMPACT SHOP BAR (NO REELS, NO "[E]") ================= */}
      <div className="fixed bottom-0 inset-x-0 z-40 h-[56px] bg-[#fffef5]/95 border-t-[3px] border-[#0f172a] px-3 sm:px-5 flex items-center justify-between gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <span className="font-sans font-extrabold text-xs tracking-wider text-slate-600 whitespace-nowrap">
            WASD / ARROWS / CLICK TO WALK
          </span>
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              setUseClassicBackpacker((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border-2 border-[#0f172a] shadow-[2px_2px_0_#0f172a] font-sans font-black text-[11px] text-[#0f172a] hover:bg-[#fef3c7] cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#2563eb]" />
            {useClassicBackpacker ? "MY AVATAR" : "P1 EXPLORER"}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0 mx-auto lg:mx-0">
          <button
            type="button"
            onClick={() => {
              walkToStation("red");
              setSelectedColor("red");
              setActiveModal("inspector");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white border-2 border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider cursor-pointer active:translate-y-0.5 active:shadow-none whitespace-nowrap"
          >
            <Shirt className="w-3.5 h-3.5" />
            RED
          </button>
          <button
            type="button"
            onClick={() => {
              walkToStation("blue");
              setSelectedColor("blue");
              setActiveModal("inspector");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white border-2 border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider cursor-pointer active:translate-y-0.5 active:shadow-none whitespace-nowrap"
          >
            <Shirt className="w-3.5 h-3.5" />
            BLUE
          </button>
          <button
            type="button"
            onClick={() => {
              walkToStation("table");
              setActiveModal("deals");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider cursor-pointer active:translate-y-0.5 active:shadow-none whitespace-nowrap"
          >
            <Ruler className="w-3.5 h-3.5" />
            DEALS &amp; SIZE
          </button>
          <button
            type="button"
            onClick={() => {
              walkToStation("cashier");
              setActiveModal("bag");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e293b] hover:bg-[#0f172a] text-[#fde047] border-2 border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider cursor-pointer active:translate-y-0.5 active:shadow-none whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            BAG ({bagSummary.totalTees})
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={MERCH_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playSfx("powerup")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white border-2 border-[#0f172a] shadow-[0_3px_0_#0f172a] font-sans font-black text-xs tracking-wider active:translate-y-0.5 active:shadow-none whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            BUY NOW
            <ExternalLink className="w-3 h-3 hidden sm:inline" />
          </a>
          <Link
            href="/sponsors"
            onClick={() => playSfx("blip")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-[#fde047] border-2 border-[#0f172a] font-sans font-black text-xs tracking-wider whitespace-nowrap"
          >
            <span>SPONSORS</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Interactive Modals */}
      <MerchModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        selectedColor={selectedColor}
        onChangeColor={setSelectedColor}
        bag={bag}
        onAddToBag={handleAddToBag}
        onRemoveFromBag={handleRemoveFromBag}
        onOpenModal={(m) => setActiveModal(m)}
        countdownText={countdownText}
        playSfx={playSfx}
        posterItem={posterItem}
      />
    </section>
  );
}
