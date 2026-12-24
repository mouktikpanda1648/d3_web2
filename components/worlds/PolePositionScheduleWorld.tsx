"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { FEST_CONFIG, type EventItem } from "@/lib/d3fest.config";
import { usePlayer } from "@/lib/player-context";
import { useRetroAudio } from "@/components/retro-audio";
import {
  Flag,
  MapPin,
  Trophy,
  Clock,
  ArrowRight,
  Zap,
  Sparkles,
  Bookmark,
} from "lucide-react";

// ============================================================================
// DAY-WISE CHECKPOINT DATA (MULTI-DAY EVENTS LISTED ONLY ON START DATE)
// ============================================================================
interface CheckpointEventMeta {
  id: string;
  hypeTag?: string;
  durationBadge?: string;
  note?: string;
}

interface CheckpointDef {
  id: string;
  u: number; // 0..1 track progress
  kind: "partial" | "main" | "finish";
  shortLabel: string;
  banner: string;
  title: string;
  dateLabel: string;
  subtitle: string;
  accent: string;
  secondary: string;
  events: CheckpointEventMeta[];
}

const CHECKPOINTS: CheckpointDef[] = [
  {
    id: "day-0",
    u: 0.0,
    kind: "partial",
    shortLabel: "DAY 0",
    banner: "WARM-UP LAP // PARTIAL CHECKPOINT",
    title: "DAY 0 — IGNITION SEQUENCE",
    dateLabel: "4 FEB 2027",
    subtitle: "Engines roaring, lights out soon. Welcome to the D³ Grid!",
    accent: "#38e8ff",
    secondary: "#ffe135",
    events: [
      {
        id: "welcoming-ceremony",
        hypeTag: "OPENING CEREMONY",
        note: "Lights out & kickoff!",
      },
    ],
  },
  {
    id: "day-1",
    u: 0.25,
    kind: "main",
    shortLabel: "DAY 1",
    banner: "CHECKPOINT 1 // +15s NITRO BOOST!",
    title: "DAY 1 — NO SLEEP, FULL THROTTLE",
    dateLabel: "5 FEB 2027",
    subtitle: "24-hour code chaos, cyber warfare & mud-flying rovers!",
    accent: "#ffe135",
    secondary: "#ff55a3",
    events: [
      {
        id: "craft-n-code",
        hypeTag: "FLAGSHIP HACKATHON",
        durationBadge: "RUNS 5–6 FEB",
      },
      {
        id: "ctf-arena",
        hypeTag: "CYBER WARFARE",
        durationBadge: "RUNS 5–7 FEB",
      },
      {
        id: "robo-rash",
        hypeTag: "ALL-TERRAIN RUSH",
      },
    ],
  },
  {
    id: "day-2",
    u: 0.5,
    kind: "main",
    shortLabel: "DAY 2",
    banner: "CHECKPOINT 2 // TURBO OVERDRIVE!",
    title: "DAY 2 — METAL, DRONES & MAYHEM",
    dateLabel: "6 FEB 2027",
    subtitle: "Bots smashing, drones screaming, soldering irons glowing!",
    accent: "#39ff14",
    secondary: "#ffe135",
    events: [
      {
        id: "bot-bowl",
        hypeTag: "ROBOSOCCER CLASH",
      },
      {
        id: "flytron",
        hypeTag: "FPV SKY DUELS",
      },
      {
        id: "buildathon",
        hypeTag: "HARDWARE SPRINT",
        durationBadge: "RUNS 6–7 FEB",
      },
    ],
  },
  {
    id: "day-3",
    u: 0.75,
    kind: "main",
    shortLabel: "DAY 3",
    banner: "CHECKPOINT 3 // FINAL BOSS LAP!",
    title: "DAY 3 — ALGOS, PIXELS & ALPHA",
    dateLabel: "7 FEB 2027",
    subtitle: "One last sprint before the trophies drop and legends are crowned!",
    accent: "#ff55a3",
    secondary: "#00f0ff",
    events: [
      {
        id: "code-kombat",
        hypeTag: "1V1 KO DUELS",
      },
      {
        id: "ui-ux-showdown",
        hypeTag: "DESIGN SPRINT",
      },
      {
        id: "quantfest",
        hypeTag: "ALGO TRADING",
      },
      {
        id: "closing-ceremony",
        hypeTag: "GRAND FINALE",
      },
    ],
  },
  {
    id: "tba",
    u: 1.0,
    kind: "finish",
    shortLabel: "TBA",
    banner: "FINISH! // CHECKERED FLAG VAULT",
    title: "BONUS STAGE — TBA SECRET DROP",
    dateLabel: "DATE TBA",
    subtitle: "You crossed the finish line! Exact drop times incoming soon!",
    accent: "#ff8c00",
    secondary: "#ffe135",
    events: [
      { id: "techxpo", hypeTag: "LIVE EXPO" },
      { id: "ground-zero", hypeTag: "RESCUE BOTS" },
      { id: "experience-center", hypeTag: "HANDS-ON ZONE" },
      { id: "workshop-exe", hypeTag: "MASTERCLASS" },
      { id: "dev-dialogue", hypeTag: "TECH TALKS" },
      { id: "mechlab-io", hypeTag: "TARS LAB" },
      { id: "bits-of-past", hypeTag: "RETRO JAM" },
    ],
  },
];

// ============================================================================
// CRAZY ROADSIDE BILLBOARD DEFINITIONS
// ============================================================================
interface BillboardSpec {
  zNorm: number; // 0..1.05
  side: -1 | 1;
  variant:
    | "d3logo"
    | "techsoc"
    | "tars"
    | "cnc"
    | "botbowl"
    | "flytron"
    | "ctf"
    | "kombat"
    | "quant"
    | "uiux"
    | "roborash"
    | "buildathon"
    | "motto"
    | "iiit";
  title?: string;
  sub?: string;
  bg?: string;
  fg?: string;
  border?: string;
  icon?: string;
}

const BILLBOARDS: BillboardSpec[] = [
  { zNorm: 0.04, side: -1, variant: "d3logo" },
  { zNorm: 0.07, side: 1, variant: "motto", title: "DREAM. DARE.", sub: "DEVELOP.", bg: "#111827", fg: "#ffe135", border: "#38e8ff", icon: "⚡" },
  { zNorm: 0.13, side: -1, variant: "iiit", title: "IIIT BBSR", sub: "4-7 FEB 2027", bg: "#124ce8", fg: "#ffffff", border: "#ffe135", icon: "🏁" },
  { zNorm: 0.18, side: 1, variant: "techsoc" },
  { zNorm: 0.22, side: -1, variant: "cnc", title: "CRAFT N CODE", sub: "24H • NO SLEEP!", bg: "#d92b1e", fg: "#ffe135", border: "#ffffff", icon: "</>" },
  { zNorm: 0.30, side: 1, variant: "ctf", title: "CTF ARENA", sub: "HACK THE FLAG", bg: "#0f172a", fg: "#39ff14", border: "#39ff14", icon: "⚑" },
  { zNorm: 0.36, side: -1, variant: "roborash", title: "ROBO RASH", sub: "EAT MY DIRT!", bg: "#f04e14", fg: "#ffffff", border: "#ffe135", icon: "⚙" },
  { zNorm: 0.42, side: 1, variant: "tars" },
  { zNorm: 0.47, side: -1, variant: "botbowl", title: "BOT BOWL", sub: "FULL TORQUE!", bg: "#117e12", fg: "#ffe135", border: "#ffffff", icon: "⚽" },
  { zNorm: 0.55, side: 1, variant: "flytron", title: "FLYTRON", sub: "SEND IT SKY HIGH", bg: "#0284c7", fg: "#ffffff", border: "#38e8ff", icon: "✈" },
  { zNorm: 0.62, side: -1, variant: "buildathon", title: "BUILDATHON", sub: "WIRE • PRAY • WIN", bg: "#7c3aed", fg: "#ffe135", border: "#ffffff", icon: "⚡" },
  { zNorm: 0.69, side: 1, variant: "d3logo" },
  { zNorm: 0.72, side: -1, variant: "kombat", title: "CODE KOMBAT", sub: "1V1 KO ARENA", bg: "#be123c", fg: "#ffffff", border: "#ffe135", icon: "⚔" },
  { zNorm: 0.80, side: 1, variant: "uiux", title: "UI/UX SHOWDOWN", sub: "PIXELS GO BRRR", bg: "#ec4899", fg: "#ffffff", border: "#00f0ff", icon: "◈" },
  { zNorm: 0.86, side: -1, variant: "quant", title: "QUANTFEST", sub: "ALPHA ONLY $$", bg: "#064e3b", fg: "#39ff14", border: "#ffe135", icon: "📈" },
  { zNorm: 0.92, side: 1, variant: "motto", title: "ZERO BRAKES", sub: "ONLY VIBES", bg: "#0f172a", fg: "#ff55a3", border: "#ffe135", icon: "🔥" },
  { zNorm: 0.96, side: -1, variant: "iiit", title: "SECRET TBA", sub: "VAULT AHEAD!", bg: "#7c3518", fg: "#ffe135", border: "#ffffff", icon: "★" },
];

// ============================================================================
// HELPER: ROAD CURVE (SMOOTH POLE POSITION S-CURVES)
// ============================================================================
function getRoadCurveAt(u: number): number {
  return (
    Math.sin(u * Math.PI * 4) * 1.15 +
    Math.sin(u * Math.PI * 2 + 0.6) * 0.65
  );
}

// ============================================================================
// HELPER: DRAW PIXELATED F1 CAR (EXACT POLE POSITION PALETTE)
// ============================================================================
function drawPlayerF1Car(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  steer: number,
  bob: number,
  wheelPhase: number
) {
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);

  // Subtle lean when curving
  ctx.rotate(steer * 0.045);

  // Contact shadow
  ctx.fillStyle = "rgba(0,0,0,0.48)";
  ctx.beginPath();
  ctx.ellipse(0, 6, 86, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  const tread = Math.sin(wheelPhase) > 0 ? 0 : 4;

  // Front wheels (slightly narrower)
  ctx.fillStyle = "#14161a";
  ctx.fillRect(-62 + steer * 5, -34, 20, 22);
  ctx.fillRect(42 + steer * 5, -34, 20, 22);
  ctx.fillStyle = "#2d323a";
  ctx.fillRect(-58 + steer * 5, -31 + tread, 12, 4);
  ctx.fillRect(46 + steer * 5, -31 + tread, 12, 4);

  // Front wing peeks
  ctx.fillStyle = "#f04e14";
  ctx.fillRect(-54, -18, 108, 7);

  // Wide matte-black rear tires
  ctx.fillStyle = "#14161a";
  ctx.fillRect(-76, -32, 30, 38);
  ctx.fillRect(46, -32, 30, 38);
  // Animated tire treads
  ctx.fillStyle = "#2d323a";
  for (let ty = -28; ty < 4; ty += 9) {
    ctx.fillRect(-72, ty + tread, 10, 4);
    ctx.fillRect(-56, ty + (4 - tread), 7, 4);
    ctx.fillRect(50, ty + tread, 10, 4);
    ctx.fillRect(66, ty + (4 - tread), 7, 4);
  }
  // Inner rim hubs (#3a3c42)
  ctx.fillStyle = "#3a3c42";
  ctx.fillRect(-46, -20, 5, 16);
  ctx.fillRect(41, -20, 5, 16);

  // Main chassis / sidepods (#f04e14)
  ctx.fillStyle = "#f04e14";
  ctx.fillRect(-42, -32, 84, 30);
  // Upper shaded engine cover
  ctx.fillStyle = "#ff6b35";
  ctx.fillRect(-26, -48, 52, 20);
  ctx.fillStyle = "#d92b1e";
  ctx.fillRect(-10, -52, 20, 24);

  // Rear diffuser (#124ce8) & purple engine bay (#8832c4)
  ctx.fillStyle = "#124ce8";
  ctx.fillRect(-38, -20, 76, 22);
  ctx.fillStyle = "#8832c4";
  ctx.fillRect(-28, -16, 16, 14);
  ctx.fillRect(12, -16, 16, 14);

  // Gearbox (#7ba8c8 / #305880)
  ctx.fillStyle = "#7ba8c8";
  ctx.fillRect(-14, -22, 28, 22);
  ctx.fillStyle = "#305880";
  ctx.fillRect(-9, -17, 18, 12);

  // Wide orange-red rear wing + endplates
  ctx.fillStyle = "#f04e14";
  ctx.fillRect(-66, -60, 132, 12);
  ctx.fillStyle = "#ff7d47";
  ctx.fillRect(-64, -60, 128, 4);
  // Endplates
  ctx.fillStyle = "#d92b1e";
  ctx.fillRect(-70, -64, 8, 26);
  ctx.fillRect(62, -64, 8, 26);
  // Subtle "D³" wing stamp
  ctx.fillStyle = "#ffe135";
  ctx.font = "bold 9px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("D3 FEST", 0, -53);

  // Bright cyan cockpit collar (#2bb8f0)
  ctx.fillStyle = "#2bb8f0";
  ctx.fillRect(-22, -70, 44, 10);

  // Royal blue helmet (#1852e8) + yellow visor (#ffd200)
  ctx.fillStyle = "#1852e8";
  ctx.fillRect(-15, -86, 30, 18);
  ctx.fillStyle = "#ffd200";
  ctx.fillRect(-11, -81, 22, 7);
  // Helmet shine
  ctx.fillStyle = "#60a5fa";
  ctx.fillRect(-12, -84, 7, 3);

  // Exhaust glow when moving fast
  if (bob !== 0) {
    const fl = Math.random() > 0.5 ? 1 : 0.65;
    ctx.fillStyle = "#ffe135";
    ctx.fillRect(-6, -2, 12, 5 * fl);
    ctx.fillStyle = "#38e8ff";
    ctx.fillRect(-3, 0, 6, 4 * fl);
  }

  ctx.restore();
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export function PolePositionScheduleWorld() {
  const { state, toggleSavedEvent } = usePlayer();
  const { playSfx } = useRetroAudio();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logosRef = useRef<{
    d3?: HTMLImageElement;
    techsoc?: HTMLImageElement;
    tars?: HTMLImageElement;
  }>({});

  const scrollPctRef = useRef(0);
  const smoothPctRef = useRef(0);
  const speedRef = useRef(0);
  const lastCheckpointRef = useRef(0);
  const confettiRef = useRef<
    { x: number; y: number; vx: number; vy: number; color: string; size: number }[]
  >([]);

  const [activeCheckpointIdx, setActiveCheckpointIdx] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  // Map event id -> EventItem
  const eventMap = useMemo(() => {
    const m = new Map<string, EventItem>();
    for (const ev of FEST_CONFIG.events) {
      m.set(ev.id, ev);
    }
    return m;
  }, []);

  // Load real logos for roadside signboards
  useEffect(() => {
    const loadImg = (src: string, key: "d3" | "techsoc" | "tars") => {
      const img = new window.Image();
      img.src = src;
      img.onload = () => {
        logosRef.current[key] = img;
      };
    };
    loadImg("/assets/d3fest-logo.png", "d3");
    loadImg("/assets/techsoc.jpg", "techsoc");
    loadImg("/assets/tars.jpg", "tars");
  }, []);

  const triggerBanner = useCallback(
    (text: string) => {
      setBannerText(text);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => {
        setBannerText(null);
      }, 1700);
    },
    []
  );

  const spawnFinishConfetti = useCallback(() => {
    const colors = ["#ffe135", "#38e8ff", "#ff55a3", "#39ff14", "#f04e14", "#ffffff"];
    const arr = [];
    for (let i = 0; i < 90; i++) {
      arr.push({
        x: Math.random(),
        y: -0.05 - Math.random() * 0.2,
        vx: (Math.random() - 0.5) * 0.28,
        vy: 0.25 + Math.random() * 0.45,
        color: colors[i % colors.length],
        size: 5 + Math.random() * 6,
      });
    }
    confettiRef.current = arr;
  }, []);

  // Scroll listener drives the F1 car down the circuit
  useEffect(() => {
    let lastScroll = window.scrollY;
    let lastTs = performance.now();

    const onScroll = () => {
      const now = performance.now();
      const dt = Math.max(0.016, (now - lastTs) / 1000);
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const y = window.scrollY;
      const pct = Math.min(1, Math.max(0, y / maxScroll));
      const vel = Math.abs(y - lastScroll) / dt;
      speedRef.current = Math.min(299, Math.round(vel * 0.22));
      lastScroll = y;
      lastTs = now;
      scrollPctRef.current = pct;
      setScrollPct(pct);

      // Determine active checkpoint
      let cpIdx = 0;
      if (pct >= 0.87) cpIdx = 4;
      else if (pct >= 0.62) cpIdx = 3;
      else if (pct >= 0.37) cpIdx = 2;
      else if (pct >= 0.13) cpIdx = 1;
      else cpIdx = 0;

      if (cpIdx !== lastCheckpointRef.current) {
        lastCheckpointRef.current = cpIdx;
        setActiveCheckpointIdx(cpIdx);
        const cp = CHECKPOINTS[cpIdx];
        if (cpIdx > 0) {
          playSfx(cpIdx === 4 ? "powerup" : "coin");
          triggerBanner(cp.banner);
          if (cpIdx === 4) spawnFinishConfetti();
        }
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, [playSfx, triggerBanner, spawnFinishConfetti]);

  const jumpToCheckpoint = useCallback((idx: number) => {
    const cp = CHECKPOINTS[idx];
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    window.scrollTo({
      top: cp.u * maxScroll,
      behavior: "smooth",
    });
  }, []);

  // Main 60fps Pseudo-3D Pole Position Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let lastNow = performance.now();
    let wheelPhase = 0;
    let cloudOffset = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const drawBillboard = (
      spec: BillboardSpec,
      sx: number,
      sy: number,
      scale: number
    ) => {
      const bw = 156 * scale;
      const bh = 86 * scale;
      if (bw < 10) return;

      const postW = Math.max(2, 6 * scale);
      const postH = 42 * scale;
      const boardY = sy - postH - bh;
      const boardX = sx - bw / 2;

      // Metal posts (#9aa2ab)
      ctx.fillStyle = "#9aa2ab";
      ctx.fillRect(boardX + bw * 0.16, sy - postH, postW, postH);
      ctx.fillRect(boardX + bw * 0.84 - postW, sy - postH, postW, postH);

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(boardX + 4 * scale, boardY + 4 * scale, bw, bh);

      if (spec.variant === "d3logo") {
        ctx.fillStyle = "#0b1033";
        ctx.fillRect(boardX, boardY, bw, bh);
        ctx.strokeStyle = "#ffe135";
        ctx.lineWidth = Math.max(1.5, 4 * scale);
        ctx.strokeRect(boardX, boardY, bw, bh);
        const img = logosRef.current.d3;
        if (img) {
          ctx.drawImage(
            img,
            boardX + 6 * scale,
            boardY + 6 * scale,
            bw - 12 * scale,
            bh - 12 * scale
          );
        } else {
          ctx.fillStyle = "#ffe135";
          ctx.font = `bold ${Math.max(8, 18 * scale)}px 'Press Start 2P', monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("D3 FEST", sx, boardY + bh / 2);
        }
        return;
      }

      if (spec.variant === "techsoc" || spec.variant === "tars") {
        const isTech = spec.variant === "techsoc";
        ctx.fillStyle = "#060814";
        ctx.fillRect(boardX, boardY, bw, bh);
        ctx.strokeStyle = isTech ? "#00e5ff" : "#ff55a3";
        ctx.lineWidth = Math.max(1.5, 4 * scale);
        ctx.strokeRect(boardX, boardY, bw, bh);
        const img = isTech ? logosRef.current.techsoc : logosRef.current.tars;
        if (img) {
          const s = Math.min(bw * 0.48, bh - 12 * scale);
          ctx.drawImage(
            img,
            boardX + 8 * scale,
            boardY + (bh - s) / 2,
            s,
            s
          );
        }
        ctx.fillStyle = isTech ? "#00e5ff" : "#ff55a3";
        ctx.font = `bold ${Math.max(6, 13 * scale)}px 'Press Start 2P', monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          isTech ? "TECHSOC" : "TARS",
          boardX + bw * 0.68,
          boardY + bh * 0.42
        );
        ctx.fillStyle = "#ffffff";
        ctx.font = `${Math.max(5, 8 * scale)}px 'Press Start 2P', monospace`;
        ctx.fillText("IIIT BBSR", boardX + bw * 0.68, boardY + bh * 0.66);
        return;
      }

      // Styled crazy arcade signboard
      ctx.fillStyle = spec.bg || "#111827";
      ctx.fillRect(boardX, boardY, bw, bh);
      ctx.strokeStyle = spec.border || "#ffffff";
      ctx.lineWidth = Math.max(1.5, 4 * scale);
      ctx.strokeRect(boardX, boardY, bw, bh);

      // Corner rivet stripes
      ctx.fillStyle = spec.border || "#ffe135";
      ctx.fillRect(boardX, boardY, bw, Math.max(2, 6 * scale));

      if (spec.icon && bh > 24) {
        ctx.fillStyle = spec.fg || "#ffe135";
        ctx.font = `${Math.max(7, 17 * scale)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(spec.icon, sx, boardY + bh * 0.28);
      }

      if (spec.title && bh > 20) {
        ctx.fillStyle = spec.fg || "#ffe135";
        ctx.font = `bold ${Math.max(5, 11.5 * scale)}px 'Press Start 2P', monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(spec.title, sx, boardY + bh * 0.56);
      }
      if (spec.sub && bh > 28) {
        ctx.fillStyle = "#ffffff";
        ctx.font = `${Math.max(4.5, 8.5 * scale)}px 'Press Start 2P', monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(spec.sub, sx, boardY + bh * 0.8);
      }
    };

    const drawGantry = (
      cp: CheckpointDef,
      roadCenterX: number,
      roadY: number,
      roadHalfW: number,
      scale: number,
      passed: boolean
    ) => {
      const pylonW = Math.max(4, 16 * scale);
      const pylonH = (cp.kind === "partial" ? 72 : 128) * scale;
      const leftX = roadCenterX - roadHalfW - pylonW * 1.4;
      const rightX = roadCenterX + roadHalfW + pylonW * 0.4;

      // Road strip
      const stripH = Math.max(3, 14 * scale);
      if (cp.kind === "finish") {
        // Checkered finish strip
        const squares = 12;
        const sqW = (roadHalfW * 2) / squares;
        for (let i = 0; i < squares; i++) {
          ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#111111";
          ctx.fillRect(roadCenterX - roadHalfW + i * sqW, roadY - stripH / 2, sqW, stripH / 2);
          ctx.fillStyle = i % 2 === 1 ? "#ffffff" : "#111111";
          ctx.fillRect(roadCenterX - roadHalfW + i * sqW, roadY, sqW, stripH / 2);
        }
      } else {
        ctx.fillStyle = passed ? "#38e8ff" : cp.kind === "partial" ? "#f5f5f5" : "#ffe135";
        ctx.fillRect(roadCenterX - roadHalfW, roadY - stripH / 2, roadHalfW * 2, stripH);
      }

      // Twin pylons
      ctx.fillStyle = "#2f3e46";
      ctx.fillRect(leftX, roadY - pylonH, pylonW, pylonH);
      ctx.fillRect(rightX, roadY - pylonH, pylonW, pylonH);

      // Glowing beacon tops
      const beaconColor = passed
        ? "#39ff14"
        : cp.kind === "partial"
          ? "#38e8ff"
          : cp.accent;
      ctx.fillStyle = beaconColor;
      ctx.fillRect(leftX - 2 * scale, roadY - pylonH - 12 * scale, pylonW + 4 * scale, 12 * scale);
      ctx.fillRect(rightX - 2 * scale, roadY - pylonH - 12 * scale, pylonW + 4 * scale, 12 * scale);

      // Full arch for main & finish checkpoints
      if (cp.kind !== "partial") {
        const barH = Math.max(10, 34 * scale);
        const barY = roadY - pylonH - barH * 0.4;
        const barW = rightX + pylonW - leftX;

        if (cp.kind === "finish") {
          const cols = 14;
          const cw = barW / cols;
          for (let i = 0; i < cols; i++) {
            ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#000000";
            ctx.fillRect(leftX + i * cw, barY, cw, barH / 2);
            ctx.fillStyle = i % 2 === 1 ? "#ffffff" : "#000000";
            ctx.fillRect(leftX + i * cw, barY + barH / 2, cw, barH / 2);
          }
          ctx.fillStyle = "#ffe135";
          ctx.fillRect(leftX + barW * 0.2, barY + 2 * scale, barW * 0.6, barH - 4 * scale);
          ctx.fillStyle = "#111111";
          ctx.font = `bold ${Math.max(6, 13 * scale)}px 'Press Start 2P', monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("FINISH • TBA", roadCenterX, barY + barH / 2);
        } else {
          ctx.fillStyle = "#0b1033";
          ctx.fillRect(leftX, barY, barW, barH);
          ctx.strokeStyle = beaconColor;
          ctx.lineWidth = Math.max(1.5, 4 * scale);
          ctx.strokeRect(leftX, barY, barW, barH);
          ctx.fillStyle = beaconColor;
          ctx.font = `bold ${Math.max(6, 12 * scale)}px 'Press Start 2P', monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`${cp.shortLabel} • ${cp.dateLabel}`, roadCenterX, barY + barH / 2);
        }
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const horizonY = Math.round(H * 0.43);

      // Smoothly interpolate car position along track
      const diff = scrollPctRef.current - smoothPctRef.current;
      smoothPctRef.current += diff * Math.min(1, dt * 8);
      const u = smoothPctRef.current;

      // Decay speedometer smoothly
      if (Math.abs(diff) < 0.001) {
        speedRef.current *= Math.pow(0.04, dt);
        if (speedRef.current < 1) speedRef.current = 0;
      }
      setSpeedKmh(Math.round(speedRef.current));
      wheelPhase += Math.abs(diff) * 90 + (speedRef.current > 2 ? dt * 20 : 0);
      cloudOffset += dt * 10;

      // 1. Sky (#0895ea)
      ctx.fillStyle = "#0895ea";
      ctx.fillRect(0, 0, W, horizonY);

      // 2. Drifting flat pixel clouds
      const drawCloud = (baseX: number, y: number, sc: number) => {
        const cx = ((baseX + cloudOffset) % (W + 240)) - 120;
        ctx.fillStyle = "#d4eeff";
        ctx.fillRect(cx + 8 * sc, y + 15 * sc, 48 * sc, 4 * sc);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx + 6 * sc, y + 11 * sc, 52 * sc, 5 * sc);
        ctx.fillRect(cx + 14 * sc, y + 6 * sc, 34 * sc, 5 * sc);
        ctx.fillRect(cx + 23 * sc, y + 2 * sc, 15 * sc, 4 * sc);
      };
      drawCloud(W * 0.14, horizonY * 0.28, Math.max(1.2, W / 650));
      drawCloud(W * 0.68, horizonY * 0.4, Math.max(1, W / 780));

      // 3. Jagged slate-blue mountains (#1a4b6e)
      const camCurve = getRoadCurveAt(u);
      ctx.fillStyle = "#1a4b6e";
      const step = 8;
      for (let x = 0; x < W; x += step) {
        const wx = x + camCurve * 65 + u * 260;
        const h =
          22 +
          Math.abs(Math.sin(wx * 0.008)) * 34 +
          Math.abs(Math.cos(wx * 0.021)) * 20;
        ctx.fillRect(x, horizonY - h, step, h);
      }

      // Reddish-brown ridges (#7c3518)
      ctx.fillStyle = "#7c3518";
      for (let x = 0; x < W; x += step) {
        const wx = x + camCurve * 90 + u * 340;
        const band = Math.sin(wx * 0.009);
        if (band > 0.35) {
          const h = (band - 0.35) * 44;
          ctx.fillRect(x, horizonY - h, step, h);
        }
      }

      // 4. Solid arcade green ground (#117e12) with subtle distance bands
      const roadHeight = H - horizonY;
      const strips = 64;
      const trackZ = u * 100; // 0..100

      for (let i = 0; i < strips; i++) {
        const t0 = i / strips;
        const t1 = (i + 1) / strips;
        // Perspective projection
        const p0 = t0 * t0;
        const p1 = t1 * t1;
        const y0 = horizonY + p0 * roadHeight;
        const y1 = horizonY + p1 * roadHeight;
        const sh = y1 - y0 + 1;

        const zSeg = 1 / Math.max(0.06, t0 * 0.94 + 0.06);
        const worldZ = trackZ + zSeg * 0.85;

        // Grass alternating bands (subtle arcade speed cue)
        const grassDark = Math.floor(worldZ * 1.1) % 2 === 0;
        ctx.fillStyle = grassDark ? "#117e12" : "#0e6b0f";
        ctx.fillRect(0, y0, W, sh);

        // Road center curve offset
        const curveShift = (1 - t0) * (1 - t0) * camCurve * Math.min(W * 0.22, 200);
        const roadHalfW = (0.045 + p0 * 0.44) * Math.min(W * 1.12, 1180);
        const cx = W / 2 + curveShift;

        // Alternating red/white curbs (#d92b1e / #f2f2f2)
        const curbW = Math.max(2, roadHalfW * 0.11);
        const isRedCurb = Math.floor(worldZ * 2.2) % 2 === 0;
        ctx.fillStyle = isRedCurb ? "#d92b1e" : "#f2f2f2";
        ctx.fillRect(cx - roadHalfW - curbW, y0, curbW, sh);
        ctx.fillRect(cx + roadHalfW, y0, curbW, sh);

        // Solid dark slate-gray asphalt (#2f3e46)
        ctx.fillStyle = "#2f3e46";
        ctx.fillRect(cx - roadHalfW, y0, roadHalfW * 2, sh);

        // Thin white outer lane lines (#f5f5f5)
        const lineW = Math.max(1, roadHalfW * 0.025);
        ctx.fillStyle = "#f5f5f5";
        ctx.fillRect(cx - roadHalfW + lineW, y0, lineW, sh);
        ctx.fillRect(cx + roadHalfW - lineW * 2, y0, lineW, sh);

        // Solid yellow shoulder stripes (#e8c820)
        ctx.fillStyle = "#e8c820";
        ctx.fillRect(cx - roadHalfW + lineW * 3.2, y0, lineW * 0.9, sh);
        ctx.fillRect(cx + roadHalfW - lineW * 4.1, y0, lineW * 0.9, sh);

        // Dashed white center line
        if (Math.floor(worldZ * 1.8) % 2 === 0) {
          const dashW = Math.max(2, roadHalfW * 0.045);
          ctx.fillStyle = "#f5f5f5";
          ctx.fillRect(cx - dashW / 2, y0, dashW, sh);
        }
      }

      // 5. Roadside Billboards & Checkpoints (sorted far -> near)
      const viewAhead = 0.24;
      const drawables: { rel: number; draw: () => void }[] = [];

      for (const spec of BILLBOARDS) {
        const rel = spec.zNorm - u;
        if (rel > -0.02 && rel < viewAhead) {
          const normDist = Math.max(0.02, rel / viewAhead);
          const t = 1 - normDist;
          const p = t * t;
          const sy = horizonY + p * roadHeight;
          const scale = 0.18 + p * 0.98;
          const curveShift = (1 - t) * (1 - t) * camCurve * Math.min(W * 0.22, 200);
          const roadHalfW = (0.045 + p * 0.44) * Math.min(W * 1.12, 1180);
          const sx =
            W / 2 +
            curveShift +
            spec.side * (roadHalfW + 105 * scale);
          drawables.push({
            rel,
            draw: () => drawBillboard(spec, sx, sy, scale),
          });
        }
      }

      for (const cp of CHECKPOINTS) {
        const rel = cp.u - u;
        if (rel > -0.015 && rel < viewAhead) {
          const normDist = Math.max(0.02, rel / viewAhead);
          const t = 1 - normDist;
          const p = t * t;
          const sy = horizonY + p * roadHeight;
          const scale = 0.2 + p * 1.05;
          const curveShift = (1 - t) * (1 - t) * camCurve * Math.min(W * 0.22, 200);
          const roadHalfW = (0.045 + p * 0.44) * Math.min(W * 1.12, 1180);
          const cx = W / 2 + curveShift;
          drawables.push({
            rel,
            draw: () => drawGantry(cp, cx, sy, roadHalfW, scale, u >= cp.u),
          });
        }
      }

      // Draw far-to-near
      drawables.sort((a, b) => b.rel - a.rel);
      for (const d of drawables) d.draw();

      // 6. Player F1 Car
      const carScale = Math.max(0.75, Math.min(1.25, W / 980));
      const carY = H - Math.max(70, Math.min(108, H * 0.12));
      const bob = speedRef.current > 4 ? Math.sin(now * 0.045) * 2.2 : 0;
      drawPlayerF1Car(ctx, W / 2, carY, carScale, camCurve * 0.55, bob, wheelPhase);

      // 7. Finish-line celebratory confetti
      if (confettiRef.current.length > 0) {
        for (const c of confettiRef.current) {
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          if (c.y > 1.1) {
            c.y = -0.05;
            c.x = Math.random();
          }
          ctx.fillStyle = c.color;
          ctx.fillRect(c.x * W, c.y * H, c.size, c.size * 0.65);
        }
      }

      raf = window.requestAnimationFrame(drawFrame);
    };

    raf = window.requestAnimationFrame(drawFrame);
    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const activeCP = CHECKPOINTS[activeCheckpointIdx];

  return (
    <div className="relative h-[620vh] w-full bg-[#0895ea] select-none">
      {/* FIXED FULL-VIEWPORT POLE POSITION ARCADE STAGE */}
      <div className="fixed inset-0 overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Subtle CRT Scanline Accent */}
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.45) 3px, rgba(0,0,0,0.45) 4px)",
          }}
        />

        {/* TOP POLE POSITION ARCADE HUD (below global navbar) */}
        <div className="pointer-events-none absolute top-[clamp(3.3rem,7.2dvh,4.5rem)] left-0 right-0 z-20 px-3 sm:px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-3 items-start gap-2 font-pixel text-[clamp(7px,1.5vw,13px)] drop-shadow-[2px_2px_0_rgba(0,0,0,0.9)]">
            <div className="text-left">
              <p className="text-[#ff8c88] leading-tight">CHECKPOINT</p>
              <p className="text-white leading-tight">
                {activeCheckpointIdx === 4 ? "FINISH!" : `${activeCheckpointIdx}/3`}
                <span className="text-[#38e8ff] ml-1.5 hidden sm:inline">
                  {activeCP.shortLabel}
                </span>
              </p>
            </div>

            <div className="text-center flex flex-col items-center">
              <p className="text-[#ffe135] leading-tight tracking-wider">
                D³ GRAND PRIX
              </p>
              <div className="mt-1 w-24 sm:w-44 h-2 bg-black/75 border border-white/80 relative overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#38e8ff] via-[#ffe135] to-[#ff55a3]"
                  style={{ width: `${Math.round(scrollPct * 100)}%` }}
                />
                {CHECKPOINTS.map((cp) => (
                  <span
                    key={cp.id}
                    className="absolute top-0 bottom-0 w-0.5 bg-white"
                    style={{ left: `${cp.u * 100}%` }}
                  />
                ))}
              </div>
            </div>

            <div className="text-right">
              <p className="text-[#5ef58d] leading-tight">SPEED</p>
              <p className="text-[#e0f8ff] leading-tight">
                {String(speedKmh).padStart(3, "0")} <span className="text-[0.75em]">KM/H</span>
              </p>
            </div>
          </div>
        </div>

        {/* CRAZY CHECKPOINT FLASH BANNER */}
        {bannerText && (
          <div className="pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 z-30 text-center whitespace-nowrap animate-bounce">
            <p className="font-pixel text-[clamp(10px,2.6vw,22px)] text-[#ffe135] drop-shadow-[3px_3px_0_#d92b1e,5px_5px_0_rgba(0,0,0,0.9)]">
              {bannerText}
            </p>
          </div>
        )}

        {/* CRAZY ACTIVE CHECKPOINT SCHEDULE SHOWCASE */}
        <div className="pointer-events-none absolute inset-x-0 top-[clamp(6.3rem,14dvh,8.4rem)] bottom-[clamp(6.8rem,18dvh,9.5rem)] z-20 px-2.5 sm:px-6 flex items-center justify-center">
          <div
            key={activeCP.id}
            className="pointer-events-auto w-full max-w-4xl bg-[#070b1e]/86 backdrop-blur-sm border-4 p-3 sm:p-5 shadow-[0_14px_40px_rgba(0,0,0,0.65),6px_6px_0_#000] max-h-full overflow-y-auto"
            style={{ borderColor: activeCP.accent }}
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b-2 border-white/20">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 font-pixel text-[clamp(6px,1.4vw,9px)] text-black font-bold"
                    style={{ backgroundColor: activeCP.accent }}
                  >
                    {activeCP.kind === "finish" ? (
                      <Flag className="w-3 h-3" />
                    ) : (
                      <Zap className="w-3 h-3" />
                    )}
                    {activeCP.dateLabel}
                  </span>
                  <span className="font-pixel text-[clamp(5.5px,1.3vw,8px)] text-[#ffe135] uppercase tracking-wider">
                    {activeCP.kind === "partial"
                      ? "PARTIAL CHECKPOINT"
                      : activeCP.kind === "finish"
                        ? "FINAL WINNING CHECKPOINT"
                        : `CHECKPOINT ${activeCheckpointIdx} / 3`}
                  </span>
                </div>
                <h1
                  className="font-pac text-[clamp(0.95rem,3vw,1.7rem)] leading-tight tracking-wide drop-shadow-[2px_2px_0_#000]"
                  style={{ color: activeCP.accent }}
                >
                  {activeCP.title}
                </h1>
                <p className="font-vt323 text-[clamp(0.95rem,2.4vw,1.3rem)] text-zinc-200 leading-tight mt-0.5">
                  {activeCP.subtitle}
                </p>
              </div>

              <Link
                href="/events"
                onClick={() => playSfx("blip")}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 bg-[#ffe135] hover:bg-[#fff066] text-black font-pixel text-[8px] sm:text-[9px] font-bold border-2 border-white shadow-[3px_3px_0_#000]"
              >
                <span>EVENTS ARENA</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Events Grid */}
            <div
              className={`grid gap-2 sm:gap-3 ${
                activeCP.events.length === 1
                  ? "grid-cols-1 max-w-xl mx-auto"
                  : activeCP.events.length <= 3
                    ? "grid-cols-1 sm:grid-cols-3"
                    : activeCP.events.length === 4
                      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
              }`}
            >
              {activeCP.events.map((meta) => {
                const ev = eventMap.get(meta.id);
                if (!ev) return null;
                const isSaved = state.savedEventIds.includes(ev.id);
                const isNonComp =
                  ev.category === "Workshops & Tech Talk" ||
                  ev.category === "Ceremonies" ||
                  ev.id === "experience-center";

                return (
                  <div
                    key={ev.id}
                    className={`bg-black/85 border-2 p-2.5 sm:p-3 flex flex-col justify-between transition-colors ${
                      isSaved
                        ? "border-[#39ff14]"
                        : "border-white/25 hover:border-[#ffe135]"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5 mb-1">
                        <span
                          className="px-1.5 py-0.5 font-pixel text-[6.5px] sm:text-[7px] text-black font-bold"
                          style={{ backgroundColor: activeCP.secondary }}
                        >
                          {meta.hypeTag || ev.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSavedEvent(ev.id)}
                          aria-label="Bookmark event"
                          className={`p-1 border cursor-pointer shrink-0 ${
                            isSaved
                              ? "border-[#39ff14] text-[#39ff14]"
                              : "border-white/30 text-zinc-400 hover:text-[#ffe135] hover:border-[#ffe135]"
                          }`}
                        >
                          <Bookmark className="w-3 h-3" />
                        </button>
                      </div>

                      <h2 className="font-pixel text-[9px] sm:text-[10.5px] text-white leading-snug mb-1">
                        {ev.title}
                      </h2>

                      {meta.durationBadge && (
                        <span className="inline-block mb-1 px-1.5 py-0.5 bg-[#d92b1e]/90 border border-white/60 font-pixel text-[6.5px] text-white">
                          {meta.durationBadge}
                        </span>
                      )}

                      <p className="font-vt323 text-base text-zinc-300 leading-tight line-clamp-2 mb-2">
                        {meta.note || ev.subtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-white/15 pt-1.5 font-vt323 text-sm sm:text-base text-zinc-200">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#38e8ff] shrink-0" />
                        {ev.venue}
                      </span>
                      <span className="text-white/30">|</span>
                      {isNonComp ? (
                        <span className="inline-flex items-center gap-1 text-[#ffe135]">
                          <Clock className="w-3 h-3 shrink-0" />
                          {ev.time || "TBA"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#ffe135]">
                          <Trophy className="w-3 h-3 shrink-0" />
                          {ev.prize || "TBA"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {activeCP.kind === "finish" && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-white/15">
                <span className="inline-flex items-center gap-1 font-pixel text-[8px] text-[#39ff14]">
                  <Sparkles className="w-3.5 h-3.5" /> ALL CHECKPOINTS CLEARED!
                </span>
                <Link
                  href="/about"
                  onClick={() => playSfx("powerup")}
                  className="px-3 py-1.5 bg-[#39ff14] hover:bg-[#86efac] text-black font-pixel text-[8px] font-bold border-2 border-white"
                >
                  NEXT: ABOUT D³ →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM QUICK-JUMP CHECKPOINT BAR */}
        <div className="absolute bottom-2.5 sm:bottom-4 inset-x-0 z-30 px-2 sm:px-4 flex flex-col items-center gap-1.5 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 sm:gap-2 bg-black/80 backdrop-blur-sm border-2 border-white/70 px-2 py-1.5 shadow-[0_6px_0_rgba(0,0,0,0.6)]">
            {CHECKPOINTS.map((cp, idx) => {
              const active = idx === activeCheckpointIdx;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    jumpToCheckpoint(idx);
                  }}
                  className={`px-2 sm:px-3 py-1 font-pixel text-[7px] sm:text-[9px] border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                    active
                      ? "bg-[#ffe135] text-black border-white scale-105"
                      : "bg-[#111827] text-zinc-200 border-white/30 hover:border-[#38e8ff]"
                  }`}
                >
                  {cp.shortLabel}
                </button>
              );
            })}
          </div>
          <span className="font-pixel text-[7px] sm:text-[8px] text-white/90 drop-shadow-[1px_1px_0_#000] bg-black/45 px-2.5 py-0.5 rounded-full">
            ↕ SCROLL TO DRIVE TO NEXT CHECKPOINT
          </span>
        </div>
      </div>
    </div>
  );
}
