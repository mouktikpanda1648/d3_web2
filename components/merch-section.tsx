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
  Film,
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
import { MerchModals, type ActiveModalType } from "./merch/MerchModals";

const WORLD_W = 1280;
const WORLD_H = 720;

const FLOOR_BOUNDS = {
  minX: 82,
  maxX: 1020,
  minY: 540,
  maxY: 668,
};

type HotspotId = "poster" | "red" | "table" | "blue" | "cashier";

interface HotspotDef {
  id: HotspotId;
  x: number;
  y: number;
  radius: number;
  prompt: string;
}

const HOTSPOTS: HotspotDef[] = [
  { id: "poster", x: 205, y: 552, radius: 92, prompt: "[E] LOOKBOOK" },
  { id: "red", x: 355, y: 575, radius: 130, prompt: "[E] RED TEE" },
  { id: "table", x: 640, y: 585, radius: 118, prompt: "[E] DEALS & SIZE" },
  { id: "blue", x: 910, y: 575, radius: 120, prompt: "[E] BLUE TEE" },
  { id: "cashier", x: 1008, y: 575, radius: 102, prompt: "[E] CHECKOUT" },
];

const SHOP_COINS = [
  { id: "merch-coin-1", x: 118, y: 575, label: "+15" },
  { id: "merch-coin-2", x: 642, y: 650, label: "+10" },
  { id: "merch-coin-3", x: 985, y: 632, label: "+10" },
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

export function MerchSection() {
  const { state: playerState, collectCoin, hasCollectedCoin } = usePlayer();
  const { playSfx } = useRetroAudio();

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewSize, setViewSize] = useState({ w: 1280, h: 650 });

  // Player state (rendered smoothly at 60fps via rAF)
  const [playerPos, setPlayerPos] = useState({ x: 500, y: 616 });
  const [facing, setFacing] = useState<"left" | "right">("right");
  const [isMoving, setIsMoving] = useState(false);
  const [stepFrame, setStepFrame] = useState(0);
  const [dustPuffs, setDustPuffs] = useState<DustPuff[]>([]);
  const [coinPopups, setCoinPopups] = useState<
    { id: number; x: number; y: number; text: string }[]
  >([]);
  const [useClassicBackpacker, setUseClassicBackpacker] = useState(true);

  const playerPosRef = useRef({ x: 500, y: 616 });
  const targetPosRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchDirRef = useRef({ dx: 0, dy: 0 });
  const dustIdRef = useRef(1);
  const popupIdRef = useRef(1);
  const stepAccumRef = useRef(0);
  const lastDustRef = useRef(0);

  // Shop state
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [selectedColor, setSelectedColor] = useState<OrderColorChoice>("red");
  const [lookbookTab, setLookbookTab] = useState<
    "couple" | "red" | "blue" | "video1" | "video2"
  >("couple");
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

  // Measure viewport to scale the 1280x720 boutique crisply on every screen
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
        setLookbookTab("couple");
        setActiveModal("lookbook");
      } else if (id === "cashier") {
        setActiveModal("bag");
      }
    },
    [playSfx]
  );

  // Keyboard handlers (WASD / Arrows / E / Enter / Space)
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
        ["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s"].includes(k)
      ) {
        e.preventDefault();
        targetPosRef.current = null; // manual input overrides click-to-walk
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

  // Game loop for smooth 2D character walking, dust puffs & coin pickup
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
      const speed = 295;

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

        nextX = Math.max(FLOOR_BOUNDS.minX, Math.min(FLOOR_BOUNDS.maxX, nextX));
        nextY = Math.max(FLOOR_BOUNDS.minY, Math.min(FLOOR_BOUNDS.maxY, nextY));

        playerPosRef.current = { x: nextX, y: nextY };
        setPlayerPos({ x: nextX, y: nextY });

        if (nx < -0.1) setFacing("left");
        else if (nx > 0.1) setFacing("right");

        stepAccumRef.current += dt;
        if (stepAccumRef.current >= 0.14) {
          stepAccumRef.current = 0;
          setStepFrame((f) => (f === 0 ? 1 : 0));
        }

        if (now - lastDustRef.current > 190) {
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

        // Check hidden shop coin pickups
        for (const c of SHOP_COINS) {
          if (hasCoinRef.current(c.id)) continue;
          if (Math.hypot(nextX - c.x, nextY - c.y) < 48) {
            const added = collectCoinRef.current(c.id, c.id === "merch-coin-1" ? 15 : 10);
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

      // Update nearest interactive hotspot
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

      // Prune expired dust puffs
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
    const clickX = ((e.clientX - rect.left) / rect.width) * WORLD_W;
    const clickY = ((e.clientY - rect.top) / rect.height) * WORLD_H;
    const clampedX = Math.max(FLOOR_BOUNDS.minX, Math.min(FLOOR_BOUNDS.maxX, clickX));
    const clampedY = Math.max(FLOOR_BOUNDS.minY, Math.min(FLOOR_BOUNDS.maxY, clickY));
    targetPosRef.current = { x: clampedX, y: clampedY };
  };

  const walkToStation = (hsId: HotspotId) => {
    const hs = HOTSPOTS.find((h) => h.id === hsId);
    if (!hs) return;
    targetPosRef.current = { x: hs.x, y: Math.min(FLOOR_BOUNDS.maxY, hs.y + 22) };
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

  // Compute responsive stage scale & camera pan (on phones, smoothly tracks P1!)
  const fitScale = Math.min(viewSize.w / WORLD_W, viewSize.h / WORLD_H);
  const isCompactPan = viewSize.w < 780;
  const stageScale = isCompactPan
    ? Math.max(fitScale, Math.min(viewSize.h / WORLD_H, 0.78))
    : fitScale;
  const scaledW = WORLD_W * stageScale;
  const scaledH = WORLD_H * stageScale;

  let offsetX = (viewSize.w - scaledW) / 2;
  if (scaledW > viewSize.w) {
    const desired = viewSize.w / 2 - playerPos.x * stageScale;
    offsetX = Math.max(viewSize.w - scaledW, Math.min(0, desired));
  }
  const offsetY = Math.max(0, (viewSize.h - scaledH) / 2);

  // Dynamic cashier speech bubble text
  const speechText = useMemo(() => {
    if (cashierFlash) return cashierFlash;
    if (nearHotspot?.id === "cashier") {
      return bagSummary.totalTees > 0
        ? `Ready! ${bagSummary.totalTees} tee${
            bagSummary.totalTees > 1 ? "s" : ""
          } (₹${bagSummary.subtotal}). Click to checkout!`
        : "Press E or click me for combo deals & checkout!";
    }
    if (nearHotspot?.id === "red")
      return "240 GSM Red Tee! Press E to flip & preview your name!";
    if (nearHotspot?.id === "blue")
      return "240 GSM Blue Tee! Press E to flip & preview your name!";
    if (nearHotspot?.id === "table")
      return "Grab BOTH tees for ₹769! Press E for Size Chart.";
    if (bagSummary.totalTees > 0)
      return `Got ${bagSummary.totalTees} tee${
        bagSummary.totalTees > 1 ? "s" : ""
      } in your bag! Visit me to checkout!`;
    return "Welcome! Get your New Year Drop festival tees on sale!";
  }, [cashierFlash, nearHotspot, bagSummary]);

  const setTouchDir = (dx: number, dy: number) => {
    if (dx !== 0 || dy !== 0) targetPosRef.current = null;
    touchDirRef.current = { dx, dy };
  };

  return (
    <section
      id="merch"
      className="fixed inset-0 pt-14 sm:pt-16 pb-[54px] sm:pb-[50px] overflow-hidden select-none flex flex-col"
      style={{
        background:
          "linear-gradient(180deg, #b8ddf0 0%, #cce8f6 62%, #efe4cc 62%, #f7eed9 100%)",
      }}
    >
      {/* Inline subtle animations */}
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
        .coin-spin {
          animation: merchCoinSpin 1.3s ease-in-out infinite;
        }
        .coin-pop {
          animation: merchFloatUp 1.15s ease-out forwards;
        }
        .prompt-bounce {
          animation: promptBounce 0.95s ease-in-out infinite;
        }
        .dust-puff {
          animation: dustFade 0.45s ease-out forwards;
        }
      `}</style>

      {/* Main 2D Boutique Game Viewport */}
      <div
        ref={viewportRef}
        className="relative flex-1 w-full overflow-hidden"
      >
        <div
          className="absolute origin-top-left"
          style={{
            width: WORLD_W,
            height: WORLD_H,
            transform: `translate(${offsetX}px, ${offsetY}px) scale(${stageScale})`,
            imageRendering: "auto",
          }}
        >
          {/* ================= 1. ARCHITECTURAL 2D SHOP ROOM ================= */}
          <svg
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {/* Upper Sky-Blue Back Wall */}
            <rect x="0" y="0" width={WORLD_W} height="136" fill="#bfe2f2" />

            {/* Recessed Cream Ceiling Grid */}
            <polygon points="0,126 1280,126 1126,188 154,188" fill="#f2e6d0" stroke="#475569" strokeWidth="2.5" />
            {/* Ceiling perspective grid lines */}
            {[220, 390, 560, 720, 890, 1060].map((tx, i) => (
              <line
                key={tx}
                x1={tx}
                y1="126"
                x2={154 + (i + 0.5) * 162}
                y2="188"
                stroke="#cbb99e"
                strokeWidth="2"
              />
            ))}
            <line x1="62" y1="150" x2="1218" y2="150" stroke="#cbb99e" strokeWidth="2" />
            <line x1="112" y1="170" x2="1168" y2="170" stroke="#cbb99e" strokeWidth="2" />

            {/* Left Perspective Wall */}
            <polygon points="0,126 154,188 154,488 0,584" fill="#9bc7df" stroke="#334155" strokeWidth="3" />
            {/* Right Perspective Wall */}
            <polygon points="1280,126 1126,188 1126,488 1280,584" fill="#9bc7df" stroke="#334155" strokeWidth="3" />
            {/* Center Back Wall */}
            <rect x="154" y="188" width="972" height="300" fill="#d3ecf7" stroke="#334155" strokeWidth="3" />

            {/* Subtle wainscoting baseboard */}
            <rect x="154" y="468" width="972" height="20" fill="#ebd9b7" stroke="#475569" strokeWidth="2" />
            <polygon points="0,558 154,468 154,488 0,584" fill="#e0cca6" stroke="#475569" strokeWidth="2" />
            <polygon points="1280,558 1126,468 1126,488 1280,584" fill="#e0cca6" stroke="#475569" strokeWidth="2" />

            {/* Warm Tiled Ceramic Floor (perspective grid!) */}
            <polygon points="0,584 154,488 1126,488 1280,584 1280,720 0,720" fill="#f7eed9" />
            {/* Alternate checkered subtle cream tiles */}
            <g opacity="0.5">
              {Array.from({ length: 6 }).map((_, r) => {
                const y0 = 488 + r * 38;
                const y1 = 488 + (r + 1) * 38;
                const left0 = 154 - r * 34;
                const right0 = 1126 + r * 34;
                const left1 = 154 - (r + 1) * 34;
                const right1 = 1126 + (r + 1) * 34;
                return Array.from({ length: 12 }).map((__, c) => {
                  if ((r + c) % 2 !== 0) return null;
                  const x0a = left0 + ((right0 - left0) * c) / 12;
                  const x0b = left0 + ((right0 - left0) * (c + 1)) / 12;
                  const x1a = left1 + ((right1 - left1) * c) / 12;
                  const x1b = left1 + ((right1 - left1) * (c + 1)) / 12;
                  return (
                    <polygon
                      key={`${r}-${c}`}
                      points={`${x0a},${y0} ${x0b},${y0} ${x1b},${y1} ${x1a},${y1}`}
                      fill="#eadab9"
                    />
                  );
                });
              })}
            </g>
            {/* Floor grout horizontal lines */}
            {[526, 564, 602, 640, 678].map((fy) => (
              <line key={fy} x1="0" y1={fy} x2={WORLD_W} y2={fy} stroke="#d5c29f" strokeWidth="2" />
            ))}
            {/* Floor grout perspective lines */}
            {Array.from({ length: 13 }).map((_, i) => {
              const tx = 154 + (972 * i) / 12;
              const bx = -220 + (1720 * i) / 12;
              return (
                <line
                  key={i}
                  x1={tx}
                  y1="488"
                  x2={bx}
                  y2="720"
                  stroke="#d5c29f"
                  strokeWidth="2"
                />
              );
            })}

            {/* Pennant Bunting & Fairy String Lights */}
            <path d="M 0,162 Q 210,224 468,188" fill="none" stroke="#334155" strokeWidth="2.5" />
            <path d="M 812,188 Q 1070,224 1280,162" fill="none" stroke="#334155" strokeWidth="2.5" />
            <path d="M 0,178 Q 200,248 456,214" fill="none" stroke="#475569" strokeWidth="1.8" />
            <path d="M 824,214 Q 1080,248 1280,178" fill="none" stroke="#475569" strokeWidth="1.8" />
            {/* Left bunting triangles */}
            {Array.from({ length: 9 }).map((_, i) => {
              const t = (i + 0.5) / 9;
              const x = 468 * t;
              const y = 162 * (1 - t) * (1 - t) + 2 * 224 * (1 - t) * t + 188 * t * t;
              return (
                <polygon
                  key={`lb-${i}`}
                  points={`${x - 10},${y} ${x + 10},${y + 2} ${x},${y + 26}`}
                  fill={FLAG_COLORS[i % FLAG_COLORS.length]}
                  stroke="#2b3a4a"
                  strokeWidth="1.8"
                />
              );
            })}
            {/* Right bunting triangles */}
            {Array.from({ length: 9 }).map((_, i) => {
              const t = (i + 0.5) / 9;
              const x = 812 + 468 * t;
              const y = 188 * (1 - t) * (1 - t) + 2 * 224 * (1 - t) * t + 162 * t * t;
              return (
                <polygon
                  key={`rb-${i}`}
                  points={`${x - 10},${y + 2} ${x + 10},${y} ${x},${y + 26}`}
                  fill={FLAG_COLORS[(i + 2) % FLAG_COLORS.length]}
                  stroke="#2b3a4a"
                  strokeWidth="1.8"
                />
              );
            })}
            {/* Glowing fairy bulbs */}
            {Array.from({ length: 10 }).map((_, i) => {
              const t = (i + 0.5) / 10;
              const lx = 456 * t;
              const ly = 178 * (1 - t) * (1 - t) + 2 * 248 * (1 - t) * t + 214 * t * t + 5;
              const rx = 824 + 456 * t;
              const ry = 214 * (1 - t) * (1 - t) + 2 * 248 * (1 - t) * t + 178 * t * t + 5;
              const glow = (i + bulbPhase) % 2 === 0 ? "#fef08a" : "#ffffff";
              return (
                <g key={`bulb-${i}`}>
                  <circle cx={lx} cy={ly} r="8" fill="#fef08a" opacity="0.35" />
                  <circle cx={lx} cy={ly} r="4.5" fill={glow} stroke="#b45309" strokeWidth="1" />
                  <circle cx={rx} cy={ry} r="8" fill="#fef08a" opacity="0.35" />
                  <circle cx={rx} cy={ry} r="4.5" fill={glow} stroke="#b45309" strokeWidth="1" />
                </g>
              );
            })}
            {/* Music notes accent near blue model poster */}
            <text x="748" y="256" fill="#d92b2b" fontSize="18" fontWeight="bold">♪</text>
            <text x="760" y="274" fill="#ea580c" fontSize="15" fontWeight="bold">♫</text>
          </svg>

          {/* Clickable Floor Plane for Point-and-Click Walking */}
          <div
            className="absolute inset-x-0 bottom-0 h-[235px] z-[2] cursor-pointer"
            onClick={handleFloorClick}
            title="Click anywhere on the floor to walk!"
          />

          {/* ================= 2. TOP ARCADE MARQUEE SIGNBOARD ================= */}
          <div
            className="absolute left-1/2 -translate-x-1/2 top-[12px] w-[652px] h-[128px] z-[25] rounded-md border-4 border-[#2b3a4a] p-[11px]"
            style={{
              background: "linear-gradient(180deg, #5d82a0 0%, #446582 100%)",
              boxShadow: "0 6px 0 rgba(30,41,59,0.28)",
            }}
          >
            {/* Chase bulbs along top & bottom */}
            <div className="absolute inset-x-3 top-[3px] flex justify-between pointer-events-none">
              {Array.from({ length: 24 }).map((_, i) => (
                <span
                  key={`bt-${i}`}
                  className="w-2.5 h-2.5 rounded-full border border-[#2b3a4a]"
                  style={{
                    backgroundColor: (i + bulbPhase) % 2 === 0 ? "#fff9c4" : "#93c5fd",
                    boxShadow:
                      (i + bulbPhase) % 2 === 0 ? "0 0 6px #fde047" : "none",
                  }}
                />
              ))}
            </div>
            <div className="absolute inset-x-3 bottom-[3px] flex justify-between pointer-events-none">
              {Array.from({ length: 24 }).map((_, i) => (
                <span
                  key={`bb-${i}`}
                  className="w-2.5 h-2.5 rounded-full border border-[#2b3a4a]"
                  style={{
                    backgroundColor: (i + bulbPhase + 1) % 2 === 0 ? "#fff9c4" : "#93c5fd",
                    boxShadow:
                      (i + bulbPhase + 1) % 2 === 0 ? "0 0 6px #fde047" : "none",
                  }}
                />
              ))}
            </div>
            {/* Inner Cream Marquee */}
            <div className="w-full h-full bg-[#fff8e2] border-[3px] border-[#2b3a4a] flex flex-col items-center justify-center px-3">
              <div className="flex items-center justify-center gap-3 leading-none">
                <img
                  src={MERCH_ASSETS.logo}
                  alt="D3 Fest"
                  className="h-[58px] w-auto object-contain -my-2 drop-shadow-[0_2px_0_rgba(30,41,59,0.25)]"
                  draggable={false}
                />
                <span
                  className="font-silkscreen font-bold text-[34px] tracking-tight text-[#f59e0b]"
                  style={{
                    textShadow:
                      "-2px -2px 0 #1e293b, 2px -2px 0 #1e293b, -2px 2px 0 #1e293b, 2px 2px 0 #1e293b, 0 3px 0 #1e293b",
                  }}
                >
                  OFFICIAL{" "}
                  <span className="text-[#ef4444]">MERCH</span>
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 font-silkscreen font-bold text-[13px] tracking-wider text-[#1e293b]">
                <span className="text-[#f59e0b]">★</span>
                <span>NEW YEAR DROP • SPECIAL SALE</span>
                <span className="text-[#f59e0b]">★</span>
              </div>
            </div>
          </div>

          {/* Center Curved Ribbon Banner */}
          <div className="absolute left-1/2 -translate-x-1/2 top-[170px] w-[356px] z-[18] pointer-events-none">
            <div className="relative bg-[#fff6dc] border-[3px] border-[#6b4f35] py-2 px-4 text-center shadow-[0_4px_0_rgba(30,41,59,0.16)] -rotate-[0.6deg]">
              <span className="font-silkscreen font-bold text-[13px] text-[#2b3a4a] tracking-wide">
                ★ NEW YEAR DROP • SPECIAL SALE ★
              </span>
            </div>
          </div>

          {/* ================= 3. FRAMED WALL POSTERS (CLEAN — NO ₹449 / NO % OFF) ================= */}
          {/* Left Couple Poster */}
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              setLookbookTab("couple");
              setActiveModal("lookbook");
            }}
            className="absolute left-[168px] top-[234px] w-[96px] h-[132px] z-[8] bg-[#fff9eb] border-[3px] border-[#c4a87e] p-1.5 flex flex-col items-center justify-between shadow-[3px_3px_0_rgba(30,41,59,0.18)] hover:-translate-y-1 transition-transform cursor-pointer group"
            title="Open Lookbook & Promo Reels"
          >
            <img
              src={MERCH_ASSETS.logo}
              alt="D3"
              className="w-16 h-auto object-contain -mt-0.5"
              draggable={false}
            />
            <img
              src={MERCH_ASSETS.coupleModels}
              alt="Couple Merch Poster"
              className="w-full h-[68px] object-contain"
              draggable={false}
            />
            <div className="text-center leading-none">
              <div className="font-pixel text-[5.5px] text-[#1e293b]">
                NEW YEAR DROP
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-0.5 font-pixel text-[6px] text-[#c92a2a]">
                <PixelCoinIcon className="w-2.5 h-2.5" />
                409
              </div>
            </div>
          </button>

          {/* Center-Left Model Poster (RED) */}
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              setLookbookTab("red");
              setActiveModal("lookbook");
            }}
            className="absolute left-[540px] top-[232px] w-[96px] h-[146px] z-[8] bg-[#fff9eb] border-[3px] border-[#c4a87e] p-1.5 flex flex-col items-center justify-between shadow-[3px_3px_0_rgba(30,41,59,0.18)] hover:-translate-y-1 transition-transform cursor-pointer overflow-hidden"
            title="View Red Tee Lookbook"
          >
            <img
              src={MERCH_ASSETS.logo}
              alt="D3"
              className="w-[74px] h-auto object-contain"
              draggable={false}
            />
            <img
              src={MERCH_ASSETS.modelRed}
              alt="Model wearing Red Tee"
              className="w-full h-[106px] object-contain object-bottom"
              draggable={false}
            />
          </button>

          {/* Center-Right Model Poster (BLUE) */}
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              setLookbookTab("blue");
              setActiveModal("lookbook");
            }}
            className="absolute left-[648px] top-[232px] w-[96px] h-[146px] z-[8] bg-[#fff9eb] border-[3px] border-[#c4a87e] p-1.5 flex flex-col items-center justify-end shadow-[3px_3px_0_rgba(30,41,59,0.18)] hover:-translate-y-1 transition-transform cursor-pointer overflow-hidden"
            title="View Blue Tee Lookbook"
          >
            <img
              src={MERCH_ASSETS.modelBlue}
              alt="Model wearing Blue Tee"
              className="w-full h-[132px] object-contain object-bottom"
              draggable={false}
            />
          </button>

          {/* ================= 4. LEFT POTTED PLANTS ================= */}
          <div className="absolute left-[128px] top-[378px] z-[10] pointer-events-none">
            <PottedPlantTall />
          </div>
          <div className="absolute left-[4px] top-[468px] z-[26] pointer-events-none">
            <PottedPlantSmall />
          </div>

          {/* ================= 5. LEFT RACK SIGN CARD (RED TEE — NO ₹449 / NO % OFF) ================= */}
          <div className="absolute left-[274px] top-[194px] w-[224px] z-[22] bg-[#fffef8] border-[3px] border-[#b91c1c] rounded-md shadow-[4px_4px_0_rgba(30,41,59,0.22)] overflow-hidden">
            <div className="bg-[#b91c1c] text-white text-center py-1.5 px-2 font-silkscreen font-bold text-[11px] tracking-wide">
              D³ FEST RED TEE • 240 GSM
            </div>
            <div className="py-2 px-3 flex flex-col items-center gap-1.5">
              <div className="flex items-center justify-center gap-1.5 font-silkscreen font-bold text-[20px] leading-none">
                <span className="text-[#b91c1c]">SALE!</span>
                <PixelCoinIcon className="w-5 h-5" />
                <span className="text-[#1e293b]">409</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSfx("blip");
                  setSelectedColor("red");
                  setActiveModal("inspector");
                }}
                className="w-[106px] py-1 bg-[#22c55e] hover:bg-[#16a34a] text-white font-pixel text-[11px] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] cursor-pointer active:translate-y-0.5"
              >
                BUY
              </button>
            </div>
          </div>

          {/* ================= 6. RIGHT RACK SIGN CARD (BLUE TEE — NO ₹449 / NO % OFF) ================= */}
          <div className="absolute left-[782px] top-[194px] w-[224px] z-[22] bg-[#fffef8] border-[3px] border-[#1d4ed8] rounded-md shadow-[4px_4px_0_rgba(30,41,59,0.22)] overflow-hidden">
            <div className="bg-[#1d4ed8] text-white text-center py-1.5 px-2 font-silkscreen font-bold text-[11px] tracking-wide">
              D³ FEST BLUE TEE • 240 GSM
            </div>
            <div className="py-2 px-3 flex flex-col items-center gap-1.5">
              <div className="flex items-center justify-center gap-1.5 font-silkscreen font-bold text-[20px] leading-none">
                <span className="text-[#b91c1c]">SALE!</span>
                <PixelCoinIcon className="w-5 h-5" />
                <span className="text-[#1e293b]">409</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSfx("blip");
                  setSelectedColor("blue");
                  setActiveModal("inspector");
                }}
                className="w-[106px] py-1 bg-[#22c55e] hover:bg-[#16a34a] text-white font-pixel text-[11px] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] cursor-pointer active:translate-y-0.5"
              >
                BUY
              </button>
            </div>
          </div>

          {/* ================= 7. LEFT CLOTHES RACK — RED TEE ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setSelectedColor("red");
              setActiveModal("inspector");
            }}
            className="absolute left-[184px] top-[342px] w-[328px] h-[252px] z-[12] cursor-pointer group"
            role="button"
            tabIndex={0}
            aria-label="Inspect Red Tee Rack"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") triggerInteraction("red");
            }}
          >
            {/* Rear depth rack */}
            <div className="absolute left-[146px] top-0 w-[178px] h-[160px] pointer-events-none">
              <div className="absolute inset-x-0 top-[8px] h-[7px] bg-[#94a3b8] border-2 border-[#334155] rounded-full" />
              <div className="absolute left-[4px] top-[8px] bottom-0 w-[6px] bg-[#94a3b8] border border-[#334155]" />
              <div className="absolute right-[4px] top-[8px] bottom-0 w-[6px] bg-[#94a3b8] border border-[#334155]" />
              <div className="flex items-start justify-center -space-x-[58px] pt-[12px] opacity-95">
                {[0, 1, 2, 3].map((idx) => (
                  <img
                    key={`rr-${idx}`}
                    src={MERCH_ASSETS.redBack}
                    alt=""
                    className="w-[96px] h-[94px] object-contain brightness-95"
                    draggable={false}
                  />
                ))}
              </div>
            </div>

            {/* Front chrome rolling rack frame */}
            <div className="absolute left-[6px] top-[46px] w-[304px] h-[196px]">
              {/* Left & right vertical chrome legs */}
              <div className="absolute left-[6px] top-0 bottom-[10px] w-[7px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
              <div className="absolute right-[6px] top-0 bottom-[10px] w-[7px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
              {/* Lower angled caster bars + wheels */}
              <div className="absolute left-0 bottom-[8px] w-[38px] h-[6px] bg-[#94a3b8] border border-[#1e293b] -rotate-12" />
              <div className="absolute right-0 bottom-[8px] w-[38px] h-[6px] bg-[#94a3b8] border border-[#1e293b] rotate-12" />
              <span className="absolute left-[2px] bottom-0 w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              <span className="absolute left-[30px] bottom-[3px] w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              <span className="absolute right-[2px] bottom-0 w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              <span className="absolute right-[30px] bottom-[3px] w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              {/* Horizontal top chrome bar */}
              <div className="absolute inset-x-[4px] top-0 h-[9px] bg-gradient-to-b from-[#f1f5f9] via-[#94a3b8] to-[#64748b] border-2 border-[#1e293b] rounded-full" />

              {/* Layered hanging red shirts in middle for realistic depth */}
              <div className="absolute left-[64px] top-[2px] flex -space-x-[96px] pointer-events-none">
                {[0, 1, 2, 3].map((idx) => (
                  <img
                    key={`rm-${idx}`}
                    src={MERCH_ASSETS.redFront}
                    alt=""
                    className="w-[122px] h-[116px] object-contain"
                    style={{ filter: `brightness(${0.86 - idx * 0.04})` }}
                    draggable={false}
                  />
                ))}
              </div>
              {/* Front featured shirt (Left: FRONT) */}
              <div className="absolute left-[-4px] top-[-6px] w-[148px] transition-transform duration-200 group-hover:scale-[1.04]">
                <WoodenHanger />
                <img
                  src={MERCH_ASSETS.redFront}
                  alt="D3 Fest Red Tee Front"
                  className="w-[148px] h-[142px] object-contain drop-shadow-[0_4px_4px_rgba(30,41,59,0.28)]"
                  draggable={false}
                />
              </div>
              {/* Right featured shirt (Right: BACK) */}
              <div className="absolute right-[-6px] top-[-6px] w-[148px] transition-transform duration-200 group-hover:scale-[1.04]">
                <WoodenHanger />
                <img
                  src={MERCH_ASSETS.redBack}
                  alt="D3 Fest Red Tee Back"
                  className="w-[148px] h-[142px] object-contain drop-shadow-[0_4px_4px_rgba(30,41,59,0.28)]"
                  draggable={false}
                />
              </div>
            </div>
          </div>

          {/* ================= 8. RIGHT CLOTHES RACK — BLUE TEE ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setSelectedColor("blue");
              setActiveModal("inspector");
            }}
            className="absolute left-[766px] top-[342px] w-[328px] h-[252px] z-[12] cursor-pointer group"
            role="button"
            tabIndex={0}
            aria-label="Inspect Blue Tee Rack"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") triggerInteraction("blue");
            }}
          >
            {/* Rear depth rack */}
            <div className="absolute left-[2px] top-0 w-[178px] h-[160px] pointer-events-none">
              <div className="absolute inset-x-0 top-[8px] h-[7px] bg-[#94a3b8] border-2 border-[#334155] rounded-full" />
              <div className="absolute left-[4px] top-[8px] bottom-0 w-[6px] bg-[#94a3b8] border border-[#334155]" />
              <div className="absolute right-[4px] top-[8px] bottom-0 w-[6px] bg-[#94a3b8] border border-[#334155]" />
              <div className="flex items-start justify-center -space-x-[58px] pt-[12px] opacity-95">
                {[0, 1, 2, 3].map((idx) => (
                  <img
                    key={`br-${idx}`}
                    src={MERCH_ASSETS.blueBack}
                    alt=""
                    className="w-[96px] h-[94px] object-contain brightness-95"
                    draggable={false}
                  />
                ))}
              </div>
            </div>

            {/* Front chrome rolling rack frame */}
            <div className="absolute left-[18px] top-[46px] w-[304px] h-[196px]">
              <div className="absolute left-[6px] top-0 bottom-[10px] w-[7px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
              <div className="absolute right-[6px] top-0 bottom-[10px] w-[7px] bg-gradient-to-r from-[#cbd5e1] to-[#64748b] border border-[#1e293b]" />
              <div className="absolute left-0 bottom-[8px] w-[38px] h-[6px] bg-[#94a3b8] border border-[#1e293b] -rotate-12" />
              <div className="absolute right-0 bottom-[8px] w-[38px] h-[6px] bg-[#94a3b8] border border-[#1e293b] rotate-12" />
              <span className="absolute left-[2px] bottom-0 w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              <span className="absolute left-[30px] bottom-[3px] w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              <span className="absolute right-[2px] bottom-0 w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              <span className="absolute right-[30px] bottom-[3px] w-3 h-3 rounded-full bg-[#334155] border-2 border-[#1e293b]" />
              <div className="absolute inset-x-[4px] top-0 h-[9px] bg-gradient-to-b from-[#f1f5f9] via-[#94a3b8] to-[#64748b] border-2 border-[#1e293b] rounded-full" />

              {/* Layered hanging blue shirts */}
              <div className="absolute left-[64px] top-[2px] flex -space-x-[96px] pointer-events-none">
                {[0, 1, 2, 3].map((idx) => (
                  <img
                    key={`bm-${idx}`}
                    src={MERCH_ASSETS.blueFront}
                    alt=""
                    className="w-[122px] h-[116px] object-contain"
                    style={{ filter: `brightness(${0.86 - idx * 0.04})` }}
                    draggable={false}
                  />
                ))}
              </div>
              {/* Front featured shirt (Left: FRONT) */}
              <div className="absolute left-[-4px] top-[-6px] w-[148px] transition-transform duration-200 group-hover:scale-[1.04]">
                <WoodenHanger />
                <img
                  src={MERCH_ASSETS.blueFront}
                  alt="D3 Fest Blue Tee Front"
                  className="w-[148px] h-[142px] object-contain drop-shadow-[0_4px_4px_rgba(30,41,59,0.28)]"
                  draggable={false}
                />
              </div>
              {/* Right featured shirt (Right: BACK) */}
              <div className="absolute right-[-6px] top-[-6px] w-[148px] transition-transform duration-200 group-hover:scale-[1.04]">
                <WoodenHanger />
                <img
                  src={MERCH_ASSETS.blueBack}
                  alt="D3 Fest Blue Tee Back"
                  className="w-[148px] h-[142px] object-contain drop-shadow-[0_4px_4px_rgba(30,41,59,0.28)]"
                  draggable={false}
                />
              </div>
            </div>
          </div>

          {/* ================= 9. CENTER DISPLAY TABLE & OFFER SIGN (NO ₹449 / NO % OFF) ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setActiveModal("deals");
            }}
            className="absolute left-[506px] top-[342px] w-[268px] h-[250px] z-[13] cursor-pointer group"
            role="button"
            tabIndex={0}
            aria-label="Inspect New Year Drop Deals and Size Chart"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") triggerInteraction("table");
            }}
          >
            {/* Tabletop Offer Sign */}
            <div className="absolute left-1/2 -translate-x-1/2 -top-[28px] w-[184px] bg-[#fffaf0] border-[3px] border-[#8c643b] rounded-[2px] p-2 text-center shadow-[3px_3px_0_rgba(30,41,59,0.2)] group-hover:-translate-y-0.5 transition-transform z-20">
              <div className="font-silkscreen font-bold text-[11px] text-[#7c2d12] leading-tight">
                NEW YEAR DROP
                <br />• SPECIAL SALE!
              </div>
              <div className="mt-1 flex items-center justify-center gap-1 font-silkscreen font-bold text-[17px] text-[#c92a2a]">
                <PixelCoinIcon className="w-4 h-4" />
                <span>409</span>
              </div>
              <div className="mt-1 pt-1 border-t border-[#d6c29f] font-vt323 text-[13.5px] leading-tight text-[#3b2312] text-left px-1">
                <div>• VALID TILL 1 JAN 2027</div>
                <div>• 240 GSM FABRIC</div>
                <div>• BOTH TEES: ₹769</div>
              </div>
            </div>

            {/* Stand legs holding sign */}
            <div className="absolute left-[118px] top-[102px] w-[6px] h-[28px] bg-[#8c643b] border border-[#2c1f16]" />
            <div className="absolute right-[118px] top-[102px] w-[6px] h-[28px] bg-[#8c643b] border border-[#2c1f16]" />

            {/* Folded shirt stacks on top of table */}
            <div className="absolute inset-x-0 top-[120px] flex items-end justify-center gap-2 z-10 pointer-events-none">
              <FoldedShirtStack color="red" count={4} />
              <FoldedShirtStack color="red" count={5} />
              <FoldedShirtStack color="blue" count={5} />
              <FoldedShirtStack color="blue" count={4} />
            </div>

            {/* Wooden Display Table */}
            <div className="absolute inset-x-0 top-[168px] h-[80px] pointer-events-none">
              {/* Top slab */}
              <div className="h-[18px] bg-gradient-to-b from-[#d8ae78] to-[#c2945c] border-[3px] border-[#3b2312]" />
              {/* Front wooden apron */}
              <div className="h-[58px] mx-2 bg-gradient-to-b from-[#c89c66] to-[#aa7d4a] border-x-[3px] border-b-[3px] border-[#3b2312] flex items-center justify-center">
                <span className="font-pixel text-[6.5px] text-[#3b2312]/70 tracking-widest">
                  ★ {countdownText} ★
                </span>
              </div>
            </div>
          </div>

          {/* ================= 10. CHECKOUT COUNTER & MERCH CASHIER NPC ================= */}
          <div
            onClick={() => {
              playSfx("blip");
              setActiveModal("bag");
            }}
            className="absolute left-[1038px] top-[270px] w-[240px] h-[412px] z-[20] cursor-pointer group"
            role="button"
            tabIndex={0}
            aria-label="Open Merch Cashier and Shopping Bag"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") triggerInteraction("cashier");
            }}
          >
            {/* Dynamic Speech Bubble */}
            <div className="absolute left-[-6px] top-0 w-[198px] bg-[#fffef8] border-[3px] border-[#2b3a4a] rounded-xl px-2.5 py-2 shadow-[3px_3px_0_rgba(30,41,59,0.2)]">
              <p className="font-vt323 text-[17px] leading-[1.08] text-[#1e293b] text-center">
                {speechText}
              </p>
              <div className="mt-0.5 flex items-center justify-center gap-1 font-pixel text-[8px] text-[#b45309]">
                <PixelCoinIcon className="w-3.5 h-3.5" />
                <span>409</span>
                <span>✨</span>
              </div>
              {/* Speech bubble tail */}
              <div className="absolute -bottom-[11px] right-[48px] w-4 h-4 bg-[#fffef8] border-r-[3px] border-b-[3px] border-[#2b3a4a] rotate-45" />
            </div>

            {/* Cashier NPC */}
            <div className="absolute right-[12px] top-[128px] group-hover:-translate-y-1 transition-transform">
              <CashierNpcSprite happy={bagSummary.totalTees > 0} />
            </div>

            {/* Cash Register */}
            <div className="absolute left-[44px] top-[176px] z-20 pointer-events-none">
              <CashRegisterSprite />
            </div>

            {/* Wooden Checkout Counter Desk */}
            <div className="absolute inset-x-0 top-[224px] h-[180px] pointer-events-none">
              {/* Counter top lip */}
              <div className="h-[22px] bg-gradient-to-b from-[#e0bc8a] to-[#c99e67] border-[3px] border-[#3b2312]" />
              {/* Front wooden panel */}
              <div className="h-[146px] ml-[18px] bg-gradient-to-b from-[#cfa46e] to-[#b0834d] border-x-[3px] border-b-[3px] border-[#3b2312] relative flex items-center justify-center shadow-[0_6px_0_rgba(30,41,59,0.2)]">
                {/* Cream "MERCH CASHIER" Sign Plaque */}
                <div className="bg-[#fff8e2] border-[3px] border-[#3b2312] px-4 py-2.5 text-center shadow-[2px_2px_0_rgba(30,41,59,0.22)]">
                  <div className="font-silkscreen font-bold text-[15px] leading-tight text-[#1e293b]">
                    MERCH
                    <br />
                    CASHIER
                  </div>
                  {bagSummary.totalTees > 0 && (
                    <div className="mt-1 px-1.5 py-0.5 bg-[#22c55e] text-white font-pixel text-[6.5px]">
                      BAG: {bagSummary.totalTees}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ================= 11. HIDDEN COLLECTIBLE COINS ================= */}
          {SHOP_COINS.map((coin) => {
            if (hasCollectedCoin(coin.id)) return null;
            return (
              <div
                key={coin.id}
                className="absolute z-[24] pointer-events-none coin-spin"
                style={{
                  left: coin.x - 12,
                  top: coin.y - 26,
                }}
              >
                <PixelCoinIcon className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(202,138,4,0.5)]" />
              </div>
            );
          })}

          {/* Coin Pickup Floating Text Popups */}
          {coinPopups.map((p) => (
            <div
              key={p.id}
              className="absolute z-[40] pointer-events-none coin-pop font-pixel text-[9px] text-[#b45309] bg-[#fef08a] border border-[#7c4700] px-1.5 py-0.5 whitespace-nowrap"
              style={{ left: p.x - 32, top: p.y }}
            >
              {p.text}
            </div>
          ))}

          {/* Running Dust Puffs */}
          {dustPuffs.map((d) => (
            <span
              key={d.id}
              className="absolute w-3.5 h-3.5 rounded-full bg-white/80 border border-[#cbb99e] pointer-events-none dust-puff z-[15]"
              style={{ left: d.x, top: d.y }}
            />
          ))}

          {/* ================= 12. MOVABLE 2D PLAYER CHARACTER (P1 ▼) ================= */}
          <div
            className="absolute pointer-events-none"
            style={{
              left: playerPos.x,
              top: playerPos.y,
              transform: "translate(-50%, -95%)",
              zIndex: Math.round(playerPos.y / 10),
            }}
          >
            {/* Floating P1 ▼ label */}
            <div className="flex flex-col items-center mb-0.5">
              <span
                className="font-silkscreen font-bold text-[15px] leading-none text-[#1e293b]"
                style={{
                  textShadow:
                    "-1.5px -1.5px 0 #fff, 1.5px -1.5px 0 #fff, -1.5px 1.5px 0 #fff, 1.5px 1.5px 0 #fff",
                }}
              >
                P1
              </span>
              <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#1e293b] -mt-0.5" />
            </div>

            {/* Ground shadow */}
            <div className="w-[46px] h-[10px] rounded-full bg-[#2b3a4a]/25 mx-auto absolute bottom-[-3px] left-1/2 -translate-x-1/2" />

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

          {/* ================= 13. PROXIMITY INTERACTION PROMPT ================= */}
          {nearHotspot && !activeModal && (
            <button
              type="button"
              onClick={() => triggerInteraction(nearHotspot.id)}
              className="absolute z-[38] prompt-bounce px-3 py-1 bg-[#1e293b] text-[#fde047] border-2 border-[#f8fafc] shadow-[3px_3px_0_rgba(0,0,0,0.45)] font-pixel text-[9px] whitespace-nowrap cursor-pointer"
              style={{
                left: nearHotspot.x,
                top: nearHotspot.y - 118,
              }}
            >
              {nearHotspot.prompt}
            </button>
          )}
        </div>

        {/* Touch D-Pad (Visible on mobile/touch viewports for smooth 2D walking) */}
        <div className="md:hidden fixed left-3 bottom-[64px] z-30 grid grid-cols-3 gap-1 opacity-85">
          <span />
          <button
            type="button"
            onPointerDown={() => setTouchDir(0, -1)}
            onPointerUp={() => setTouchDir(0, 0)}
            onPointerLeave={() => setTouchDir(0, 0)}
            className="w-9 h-9 bg-[#1e293b]/90 text-[#fde047] border-2 border-[#f8fafc] flex items-center justify-center rounded active:bg-[#2563eb]"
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
            className="w-9 h-9 bg-[#1e293b]/90 text-[#fde047] border-2 border-[#f8fafc] flex items-center justify-center rounded active:bg-[#2563eb]"
            aria-label="Walk left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchDir(0, 1)}
            onPointerUp={() => setTouchDir(0, 0)}
            onPointerLeave={() => setTouchDir(0, 0)}
            className="w-9 h-9 bg-[#1e293b]/90 text-[#fde047] border-2 border-[#f8fafc] flex items-center justify-center rounded active:bg-[#2563eb]"
            aria-label="Walk down"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchDir(1, 0)}
            onPointerUp={() => setTouchDir(0, 0)}
            onPointerLeave={() => setTouchDir(0, 0)}
            className="w-9 h-9 bg-[#1e293b]/90 text-[#fde047] border-2 border-[#f8fafc] flex items-center justify-center rounded active:bg-[#2563eb]"
            aria-label="Walk right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile quick interact button when near a station */}
        {nearHotspot && !activeModal && (
          <button
            type="button"
            onClick={() => triggerInteraction(nearHotspot.id)}
            className="md:hidden fixed right-3 bottom-[68px] z-30 px-3 py-2.5 bg-[#22c55e] text-white border-2 border-[#1e293b] shadow-[3px_3px_0_#1e293b] font-pixel text-[8px] rounded"
          >
            {nearHotspot.prompt.replace("[E] ", "OPEN ")}
          </button>
        )}
      </div>

      {/* ================= BOTTOM COMPACT SHOP CONTROLS & QUICK BAR ================= */}
      <div className="fixed bottom-0 inset-x-0 z-40 h-[54px] sm:h-[50px] bg-[#fefce8]/95 border-t-[3px] border-[#2b3a4a] px-2 sm:px-4 flex items-center justify-between gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Left: Controls Hint + Skin Toggle */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <span className="font-vt323 text-base text-[#334155] whitespace-nowrap">
            WASD / ARROWS / CLICK TO WALK • E TO INSPECT
          </span>
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              setUseClassicBackpacker((v) => !v);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 bg-white border-2 border-[#2b3a4a] font-pixel text-[6.5px] text-[#1e293b] hover:bg-[#fef3c7] cursor-pointer whitespace-nowrap"
            title="Switch between Boutique Explorer and your Arcadeverse avatar"
          >
            <UserCheck className="w-3 h-3 text-[#2563eb]" />
            {useClassicBackpacker ? "MY AVATAR" : "P1 EXPLORER"}
          </button>
        </div>

        {/* Center: Quick Station Buttons */}
        <div className="flex items-center gap-1.5 shrink-0 mx-auto lg:mx-0">
          <button
            type="button"
            onClick={() => {
              walkToStation("red");
              setSelectedColor("red");
              setActiveModal("inspector");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#b91c1c] hover:bg-[#991b1b] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] font-pixel text-[7px] cursor-pointer whitespace-nowrap"
          >
            <Shirt className="w-3 h-3" />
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] font-pixel text-[7px] cursor-pointer whitespace-nowrap"
          >
            <Shirt className="w-3 h-3" />
            BLUE
          </button>
          <button
            type="button"
            onClick={() => {
              walkToStation("table");
              setActiveModal("deals");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#facc15] hover:bg-[#fde047] text-[#1e293b] border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] font-pixel text-[7px] cursor-pointer whitespace-nowrap"
          >
            <Ruler className="w-3 h-3" />
            DEALS
          </button>
          <button
            type="button"
            onClick={() => {
              walkToStation("poster");
              setLookbookTab("video1");
              setActiveModal("lookbook");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0f766e] hover:bg-[#115e59] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] font-pixel text-[7px] cursor-pointer whitespace-nowrap"
          >
            <Film className="w-3 h-3" />
            REELS
          </button>
          <button
            type="button"
            onClick={() => {
              walkToStation("cashier");
              setActiveModal("bag");
              playSfx("blip");
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#334155] hover:bg-[#1e293b] text-[#fde047] border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] font-pixel text-[7px] cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3 h-3" />
            BAG ({bagSummary.totalTees})
          </button>
        </div>

        {/* Right: Direct Buy & Next World */}
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={MERCH_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playSfx("powerup")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#22c55e] hover:bg-[#16a34a] text-white border-2 border-[#14532d] shadow-[2px_2px_0_#14532d] font-pixel text-[7px] whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            BUY ↗
            <ExternalLink className="w-2.5 h-2.5 hidden sm:inline" />
          </a>
          <Link
            href="/sponsors"
            onClick={() => playSfx("blip")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#ffe600] border-2 border-[#0f172a] font-pixel text-[7px] whitespace-nowrap"
          >
            <span>SPONSORS</span>
            <ArrowRight className="w-3 h-3" />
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
        initialLookbookTab={lookbookTab}
      />
    </section>
  );
}
