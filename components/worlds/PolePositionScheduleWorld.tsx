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
  u: number; // 0..1 track progress where the checkpoint sits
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
    u: 0.08,
    kind: "partial",
    shortLabel: "DAY 0",
    banner: "DAY 0 CHECKPOINT! // LAUNCH",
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
    u: 0.3,
    kind: "main",
    shortLabel: "DAY 1",
    banner: "CHECKPOINT 1! +15s",
    title: "DAY 1 — NO SLEEP, FULL THROTTLE",
    dateLabel: "5 FEB 2027",
    subtitle: "24-hour code chaos, cyber warfare & mud-flying rovers!",
    accent: "#ffe135",
    secondary: "#e03020",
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
    u: 0.54,
    kind: "main",
    shortLabel: "DAY 2",
    banner: "CHECKPOINT 2! +15s",
    title: "DAY 2 — METAL, DRONES & MAYHEM",
    dateLabel: "6 FEB 2027",
    subtitle: "Bots smashing, drones screaming, soldering irons glowing!",
    accent: "#5ef58d",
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
    u: 0.77,
    kind: "main",
    shortLabel: "DAY 3",
    banner: "CHECKPOINT 3! FINAL LAP!",
    title: "DAY 3 — ALGOS, PIXELS & ALPHA",
    dateLabel: "7 FEB 2027",
    subtitle: "One last sprint before the trophies drop and legends are crowned!",
    accent: "#ff8c88",
    secondary: "#38e8ff",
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
    banner: "RACE FINISH! // TBA VAULT",
    title: "BONUS STAGE — TBA SECRET DROP",
    dateLabel: "DATE TBA",
    subtitle: "Checkered flag crossed! Exact drop times incoming soon!",
    accent: "#ffe135",
    secondary: "#38e8ff",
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
  { zNorm: 0.08, side: 1, variant: "motto", title: "DREAM. DARE.", sub: "DEVELOP.", bg: "#0e1826", fg: "#ffe135", border: "#38e8ff", icon: "⚡" },
  { zNorm: 0.13, side: -1, variant: "iiit", title: "IIIT BBSR", sub: "4-7 FEB 2027", bg: "#124ce8", fg: "#ffffff", border: "#ffe135", icon: "🏁" },
  { zNorm: 0.18, side: 1, variant: "techsoc" },
  { zNorm: 0.21, side: -1, variant: "cnc", title: "CRAFT N CODE", sub: "24H • NO SLEEP!", bg: "#d92b1e", fg: "#ffe135", border: "#ffffff", icon: "</>" },
  { zNorm: 0.31, side: 1, variant: "ctf", title: "CTF ARENA", sub: "HACK THE FLAG", bg: "#0e1826", fg: "#5ef58d", border: "#5ef58d", icon: "⚑" },
  { zNorm: 0.37, side: -1, variant: "roborash", title: "ROBO RASH", sub: "EAT MY DIRT!", bg: "#f04e14", fg: "#ffffff", border: "#ffe135", icon: "⚙" },
  { zNorm: 0.42, side: 1, variant: "tars" },
  { zNorm: 0.46, side: -1, variant: "botbowl", title: "BOT BOWL", sub: "FULL TORQUE!", bg: "#117e12", fg: "#ffe135", border: "#ffffff", icon: "⚽" },
  { zNorm: 0.56, side: 1, variant: "flytron", title: "FLYTRON", sub: "SEND IT SKY HIGH", bg: "#0284c7", fg: "#ffffff", border: "#38e8ff", icon: "✈" },
  { zNorm: 0.62, side: -1, variant: "buildathon", title: "BUILDATHON", sub: "WIRE • PRAY • WIN", bg: "#8832c4", fg: "#ffe135", border: "#ffffff", icon: "⚡" },
  { zNorm: 0.69, side: 1, variant: "d3logo" },
  { zNorm: 0.72, side: -1, variant: "kombat", title: "CODE KOMBAT", sub: "1V1 KO ARENA", bg: "#d92b1e", fg: "#ffffff", border: "#ffe135", icon: "⚔" },
  { zNorm: 0.81, side: 1, variant: "uiux", title: "UI/UX SHOWDOWN", sub: "PIXELS GO BRRR", bg: "#1a75ff", fg: "#ffffff", border: "#ffe135", icon: "◈" },
  { zNorm: 0.86, side: -1, variant: "quant", title: "QUANTFEST", sub: "ALPHA ONLY $$", bg: "#0e1826", fg: "#5ef58d", border: "#ffe135", icon: "📈" },
  { zNorm: 0.92, side: 1, variant: "motto", title: "ZERO BRAKES", sub: "ONLY VIBES", bg: "#f04e14", fg: "#ffe135", border: "#ffffff", icon: "🔥" },
  { zNorm: 0.96, side: -1, variant: "iiit", title: "SECRET TBA", sub: "VAULT AHEAD!", bg: "#7c3518", fg: "#ffe135", border: "#ffffff", icon: "★" },
];

// Check which checkpoint (if any) the car is currently stopped at / passing through
function getVisibleCheckpointIndex(u: number): number | null {
  for (let i = 0; i < CHECKPOINTS.length; i++) {
    const cp = CHECKPOINTS[i];
    const windowSize = cp.kind === "finish" ? 0.065 : cp.kind === "partial" ? 0.055 : 0.052;
    if (Math.abs(u - cp.u) <= windowSize) {
      return i;
    }
  }
  return null;
}

// Smooth Pole Position S-curves
function getRoadCurveAt(u: number): number {
  return (
    Math.sin(u * Math.PI * 4) * 1.15 +
    Math.sin(u * Math.PI * 2 + 0.6) * 0.65
  );
}

// ============================================================================
// EXACT PIXELATED F1 CAR (MATCHING car_race.html PALETTE & DETAILS)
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
  ctx.rotate(steer * 0.04);

  // Dark oval contact shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.beginPath();
  ctx.ellipse(0, 6, 86, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  const tread = Math.sin(wheelPhase) > 0 ? 0 : 4;

  // Front steerable tires (#14161a + #2d323a tread)
  ctx.fillStyle = "#14161a";
  ctx.fillRect(-62 + steer * 6, -36, 20, 22);
  ctx.fillRect(42 + steer * 6, -36, 20, 22);
  ctx.fillStyle = "#2d323a";
  ctx.fillRect(-58 + steer * 6, -33 + tread, 12, 4);
  ctx.fillRect(46 + steer * 6, -33 + tread, 12, 4);

  // Front wing (#f04e14)
  ctx.fillStyle = "#f04e14";
  ctx.fillRect(-56, -19, 112, 7);

  // Wide matte-black rear tires
  ctx.fillStyle = "#14161a";
  ctx.fillRect(-78, -32, 32, 38);
  ctx.fillRect(46, -32, 32, 38);
  ctx.fillStyle = "#2d323a";
  for (let ty = -28; ty < 4; ty += 9) {
    ctx.fillRect(-74, ty + tread, 10, 4);
    ctx.fillRect(-58, ty + (4 - tread), 8, 4);
    ctx.fillRect(50, ty + tread, 10, 4);
    ctx.fillRect(66, ty + (4 - tread), 8, 4);
  }
  // Inner rim hubs (#3a3c42)
  ctx.fillStyle = "#3a3c42";
  ctx.fillRect(-46, -21, 5, 16);
  ctx.fillRect(41, -21, 5, 16);

  // Main low chassis & sidepods (#f04e14)
  ctx.fillStyle = "#f04e14";
  ctx.fillRect(-42, -32, 84, 30);
  // Engine cover spine
  ctx.fillStyle = "#ff6830";
  ctx.fillRect(-26, -48, 52, 20);
  ctx.fillStyle = "#d92b1e";
  ctx.fillRect(-10, -52, 20, 24);

  // Rear diffuser (#124ce8) & inner engine bay (#8832c4)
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
  ctx.fillRect(-68, -61, 136, 13);
  ctx.fillStyle = "#ff7d47";
  ctx.fillRect(-66, -61, 132, 4);
  ctx.fillStyle = "#d92b1e";
  ctx.fillRect(-72, -65, 8, 27);
  ctx.fillRect(64, -65, 8, 27);

  ctx.fillStyle = "#ffe135";
  ctx.font = "bold 9px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("D3 FEST", 0, -54);

  // Bright cyan cockpit collar (#2bb8f0)
  ctx.fillStyle = "#2bb8f0";
  ctx.fillRect(-22, -71, 44, 10);

  // Royal blue helmet (#1852e8) + yellow visor (#ffd200)
  ctx.fillStyle = "#1852e8";
  ctx.fillRect(-15, -87, 30, 18);
  ctx.fillStyle = "#ffd200";
  ctx.fillRect(-11, -82, 22, 7);
  ctx.fillStyle = "#60a5fa";
  ctx.fillRect(-12, -85, 7, 3);

  // Small exhaust spark while driving
  if (bob !== 0) {
    const fl = Math.random() > 0.5 ? 1 : 0.6;
    ctx.fillStyle = "#ffe135";
    ctx.fillRect(-6, -1, 12, 5 * fl);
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
  const lastTriggeredCpRef = useRef<number | null>(null);
  const confettiRef = useRef<
    { x: number; y: number; vx: number; vy: number; color: string; size: number }[]
  >([]);

  const [visibleCpIdx, setVisibleCpIdx] = useState<number | null>(null);
  const [passedCount, setPassedCount] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [crtOn, setCrtOn] = useState(false);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const eventMap = useMemo(() => {
    const m = new Map<string, EventItem>();
    for (const ev of FEST_CONFIG.events) m.set(ev.id, ev);
    return m;
  }, []);

  // Load real logos for roadside billboards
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

  const triggerBanner = useCallback((text: string) => {
    setBannerText(text);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBannerText(null), 1500);
  }, []);

  const spawnFinishConfetti = useCallback(() => {
    const colors = ["#ffe135", "#38e8ff", "#e03020", "#5ef58d", "#f04e14", "#ffffff"];
    const arr = [];
    for (let i = 0; i < 95; i++) {
      arr.push({
        x: Math.random(),
        y: -0.05 - Math.random() * 0.25,
        vx: (Math.random() - 0.5) * 0.26,
        vy: 0.24 + Math.random() * 0.45,
        color: colors[i % colors.length],
        size: 5 + Math.random() * 6,
      });
    }
    confettiRef.current = arr;
  }, []);

  // Scroll listener drives the F1 car along the Pole Position track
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
      speedRef.current = Math.min(290, Math.round(vel * 0.2));
      lastScroll = y;
      lastTs = now;
      scrollPctRef.current = pct;
      setScrollPct(pct);

      // Passed main checkpoints count (out of 3)
      let passed = 0;
      if (pct >= 0.3) passed++;
      if (pct >= 0.54) passed++;
      if (pct >= 0.77) passed++;
      setPassedCount(passed);

      // Show event showcase ONLY when inside a checkpoint zone!
      const cpIdx = getVisibleCheckpointIndex(pct);
      setVisibleCpIdx(cpIdx);

      if (cpIdx !== null && cpIdx !== lastTriggeredCpRef.current) {
        lastTriggeredCpRef.current = cpIdx;
        playSfx(cpIdx === 4 ? "powerup" : "coin");
        triggerBanner(CHECKPOINTS[cpIdx].banner);
        if (cpIdx === 4) spawnFinishConfetti();
      } else if (cpIdx === null) {
        lastTriggeredCpRef.current = null;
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

  // Main 60fps Pseudo-3D Canvas Renderer (IDENTICAL PALETTE TO car_race.html)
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

      // Gray steel posts (#9aa2ab)
      ctx.fillStyle = "#9aa2ab";
      ctx.fillRect(boardX + bw * 0.16, sy - postH, postW, postH);
      ctx.fillRect(boardX + bw * 0.84 - postW, sy - postH, postW, postH);

      // Subtle shadow
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(boardX + 4 * scale, boardY + 4 * scale, bw, bh);

      if (spec.variant === "d3logo") {
        ctx.fillStyle = "#0e1826";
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
        ctx.fillStyle = "#0e1826";
        ctx.fillRect(boardX, boardY, bw, bh);
        ctx.strokeStyle = isTech ? "#38e8ff" : "#ff8c88";
        ctx.lineWidth = Math.max(1.5, 4 * scale);
        ctx.strokeRect(boardX, boardY, bw, bh);
        const img = isTech ? logosRef.current.techsoc : logosRef.current.tars;
        if (img) {
          const s = Math.min(bw * 0.48, bh - 12 * scale);
          ctx.drawImage(img, boardX + 8 * scale, boardY + (bh - s) / 2, s, s);
        }
        ctx.fillStyle = isTech ? "#38e8ff" : "#ff8c88";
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

      ctx.fillStyle = spec.bg || "#0e1826";
      ctx.fillRect(boardX, boardY, bw, bh);
      ctx.strokeStyle = spec.border || "#f4f4f4";
      ctx.lineWidth = Math.max(1.5, 4 * scale);
      ctx.strokeRect(boardX, boardY, bw, bh);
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
      const pylonH = 132 * scale;
      const leftX = roadCenterX - roadHalfW - pylonW * 1.4;
      const rightX = roadCenterX + roadHalfW + pylonW * 0.4;

      // Ground strip on road (exact car_race.html colors)
      const stripH = Math.max(3, 14 * scale);
      if (cp.kind === "finish") {
        const squares = 12;
        const sqW = (roadHalfW * 2) / squares;
        for (let i = 0; i < squares; i++) {
          ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#111111";
          ctx.fillRect(roadCenterX - roadHalfW + i * sqW, roadY - stripH / 2, sqW, stripH / 2);
          ctx.fillStyle = i % 2 === 1 ? "#ffffff" : "#111111";
          ctx.fillRect(roadCenterX - roadHalfW + i * sqW, roadY, sqW, stripH / 2);
        }
      } else {
        ctx.fillStyle = passed ? "#38e8ff" : cp.kind === "partial" ? "#38e8ff" : "#ffe135";
        ctx.fillRect(roadCenterX - roadHalfW, roadY - stripH / 2, roadHalfW * 2, stripH);
      }

      // Twin pylons (#2f3e46 base + glowing beacon top matching car_race.html)
      ctx.fillStyle = "#2f3e46";
      ctx.fillRect(leftX, roadY - pylonH, pylonW, pylonH);
      ctx.fillRect(rightX, roadY - pylonH, pylonW, pylonH);

      const beaconColor = passed
        ? "#5ef58d"
        : cp.kind === "partial"
          ? "#38e8ff"
          : "#ffbb00";
      ctx.fillStyle = beaconColor;
      ctx.fillRect(leftX - 2 * scale, roadY - pylonH - 12 * scale, pylonW + 4 * scale, 12 * scale);
      ctx.fillRect(rightX - 2 * scale, roadY - pylonH - 12 * scale, pylonW + 4 * scale, 12 * scale);

      // Full arch overhead for ALL checkpoints (including Day 0 partial checkpoint!)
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
        ctx.fillStyle = "#111827";
        ctx.font = `bold ${Math.max(6, 13 * scale)}px 'Press Start 2P', monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("FINISH • TBA", roadCenterX, barY + barH / 2);
      } else {
        ctx.fillStyle = "#0e1826";
        ctx.fillRect(leftX, barY, barW, barH);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1.5, 3.5 * scale);
        ctx.strokeRect(leftX, barY, barW, barH);
        ctx.fillStyle = cp.kind === "partial" ? "#38e8ff" : "#ffe135";
        ctx.font = `bold ${Math.max(6, 12 * scale)}px 'Press Start 2P', monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${cp.shortLabel} • ${cp.dateLabel}`, roadCenterX, barY + barH / 2);
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const horizonY = Math.round(H * 0.43);

      // Smoothly interpolate car along circuit
      const diff = scrollPctRef.current - smoothPctRef.current;
      smoothPctRef.current += diff * Math.min(1, dt * 8);
      const u = smoothPctRef.current;

      if (Math.abs(diff) < 0.001) {
        speedRef.current *= Math.pow(0.04, dt);
        if (speedRef.current < 1) speedRef.current = 0;
      }
      setSpeedKmh(Math.round(speedRef.current));
      wheelPhase += Math.abs(diff) * 95 + (speedRef.current > 2 ? dt * 20 : 0);
      cloudOffset += dt * 11;

      // 1. Bright Cyan-Blue Sky (#0895ea) — exact car_race.html
      ctx.fillStyle = "#0895ea";
      ctx.fillRect(0, 0, W, horizonY);

      // 2. Two flat pixel-art clouds (#d4eeff / #ffffff)
      const drawCloud = (baseX: number, y: number, sc: number) => {
        const cx = ((baseX + cloudOffset) % (W + 240)) - 120;
        ctx.fillStyle = "#d4eeff";
        ctx.fillRect(cx + 8 * sc, y + 15 * sc, 48 * sc, 4 * sc);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx + 6 * sc, y + 11 * sc, 52 * sc, 5 * sc);
        ctx.fillRect(cx + 14 * sc, y + 6 * sc, 34 * sc, 5 * sc);
        ctx.fillRect(cx + 23 * sc, y + 2 * sc, 15 * sc, 4 * sc);
      };
      drawCloud(W * 0.14, horizonY * 0.28, Math.max(1.2, W / 640));
      drawCloud(W * 0.68, horizonY * 0.4, Math.max(1, W / 780));

      // 3. Jagged dark slate-blue mountains (#1a4b6e)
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

      // 4. SMOOTH SOLID arcade green ground (#117e12) — exact car_race.html (no checkered/banded grass!)
      const roadHeight = H - horizonY;
      ctx.fillStyle = "#117e12";
      ctx.fillRect(0, horizonY, W, roadHeight);

      // Draw flat slate-gray asphalt road (#2f3e46), crisp curbs (#d92b1e / #f2f2f2), yellow shoulders (#e8c820)
      const strips = 68;
      const trackZ = u * 100;

      for (let i = 0; i < strips; i++) {
        const t0 = i / strips;
        const t1 = (i + 1) / strips;
        const p0 = t0 * t0;
        const p1 = t1 * t1;
        const y0 = horizonY + p0 * roadHeight;
        const y1 = horizonY + p1 * roadHeight;
        const sh = y1 - y0 + 1;

        const zSeg = 1 / Math.max(0.06, t0 * 0.94 + 0.06);
        const worldZ = trackZ + zSeg * 0.85;

        const curveShift = (1 - t0) * (1 - t0) * camCurve * Math.min(W * 0.22, 200);
        const roadHalfW = (0.045 + p0 * 0.44) * Math.min(W * 1.12, 1180);
        const cx = W / 2 + curveShift;

        // Solid alternating red (#d92b1e) and white (#f2f2f2) side curbs
        const curbW = Math.max(2, roadHalfW * 0.11);
        const isRedCurb = Math.floor(worldZ * 2.2) % 2 === 0;
        ctx.fillStyle = isRedCurb ? "#d92b1e" : "#f2f2f2";
        ctx.fillRect(cx - roadHalfW - curbW, y0, curbW, sh);
        ctx.fillRect(cx + roadHalfW, y0, curbW, sh);

        // Flat solid dark slate-gray asphalt (#2f3e46)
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

        // Crisp white dashed center line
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
          const sx = W / 2 + curveShift + spec.side * (roadHalfW + 105 * scale);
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

      drawables.sort((a, b) => b.rel - a.rel);
      for (const d of drawables) d.draw();

      // 6. Player F1 Car
      const carScale = Math.max(0.75, Math.min(1.25, W / 980));
      const carY = H - Math.max(76, Math.min(112, H * 0.12));
      const bob = speedRef.current > 3 ? Math.sin(now * 0.045) * 2.2 : 0;
      drawPlayerF1Car(ctx, W / 2, carY, carScale, camCurve * 0.55, bob, wheelPhase);

      // 7. Finish-line confetti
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

  const activeCP = visibleCpIdx !== null ? CHECKPOINTS[visibleCpIdx] : null;

  return (
    <div className="relative h-[680vh] w-full bg-[#0895ea] select-none">
      <style jsx>{`
        @keyframes cpBurstIn {
          0% {
            opacity: 0;
            transform: scale(0.72) translateY(18px) rotate(-1.5deg);
          }
          65% {
            opacity: 1;
            transform: scale(1.03) translateY(-4px) rotate(0.4deg);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0) rotate(0deg);
          }
        }
        .cp-burst {
          animation: cpBurstIn 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* FIXED FULL-VIEWPORT POLE POSITION ARCADE STAGE */}
      <div className="fixed inset-0 overflow-hidden bg-[#0895ea]">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Optional CRT Scanlines (matching car_race.html, OFF by default) */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
          style={{
            opacity: crtOn ? 1 : 0,
            backgroundImage:
              "repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.18) 3px, rgba(0,0,0,0.18) 4px)",
          }}
        />

        {/* EXACT POLE POSITION TOP ARCADE HUD (below global navbar) */}
        <div className="pointer-events-none absolute top-[clamp(3.3rem,7.2dvh,4.5rem)] left-0 right-0 z-20 px-3 sm:px-6">
          <div
            className="max-w-7xl mx-auto grid grid-cols-3 items-start gap-2 font-pixel text-[clamp(8px,1.5vw,15px)] leading-snug"
            style={{ textShadow: "2px 2px 0 rgba(0,0,0,0.85)" }}
          >
            <div className="text-left">
              <p className="text-[#ff8c88]">TOP</p>
              <p className="text-white">D³ 2027</p>
              <p className="text-[#38e8ff] text-[0.72em] mt-0.5">
                CP {passedCount}/3
              </p>
            </div>

            <div className="text-center flex flex-col items-center">
              <p className="text-[#ffe135]">
                {activeCP ? activeCP.shortLabel : "RACING!"}
              </p>
              <div className="mt-1 w-24 sm:w-44 h-2.5 bg-[#0e1826]/85 border-2 border-white relative overflow-hidden">
                <div
                  className="h-full bg-[#ffe135]"
                  style={{ width: `${Math.round(scrollPct * 100)}%` }}
                />
                {CHECKPOINTS.map((cp) => (
                  <span
                    key={cp.id}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#e03020]"
                    style={{ left: `${cp.u * 100}%` }}
                  />
                ))}
              </div>
            </div>

            <div className="text-right">
              <p className="text-[#5ef58d]">
                LAP {Math.min(4, passedCount + 1)}/4
              </p>
              <p className="text-[#e0f8ff]">
                {String(speedKmh).padStart(3, "0")} <span className="text-[0.72em]">KM/H</span>
              </p>
            </div>
          </div>
        </div>

        {/* EVENT BANNER (car_race.html exact red-shadow yellow text) */}
        {bannerText && (
          <div className="pointer-events-none absolute top-[17%] left-1/2 -translate-x-1/2 z-30 text-center whitespace-nowrap">
            <p
              className="font-pixel text-[clamp(12px,2.8vw,26px)] text-[#ffe135]"
              style={{
                textShadow: "3px 3px 0 #e03020, 5px 5px 0 rgba(0,0,0,0.85)",
              }}
            >
              {bannerText}
            </p>
          </div>
        )}

        {/* CHECKPOINT SCHEDULE POP-IN (ONLY VISIBLE WHEN AT A CHECKPOINT!) */}
        {activeCP && (
          <div className="pointer-events-none absolute inset-x-0 top-[clamp(6.4rem,14dvh,8.4rem)] bottom-[clamp(6.6rem,17dvh,9.2rem)] z-25 px-2.5 sm:px-6 flex items-center justify-center">
            <div
              key={activeCP.id}
              className="cp-burst pointer-events-auto relative w-full max-w-4xl bg-[#0e1826]/92 border-4 border-white rounded-lg p-3 sm:p-5 max-h-full overflow-y-auto"
              style={{
                boxShadow: "0 7px 0 #e03020, 0 16px 36px rgba(0,0,0,0.58)",
              }}
            >
              {/* Checkered Racing Top Strip */}
              <div
                className="absolute inset-x-0 top-0 h-2.5 rounded-t-sm"
                style={{
                  backgroundImage:
                    activeCP.kind === "finish"
                      ? "repeating-linear-gradient(90deg, #ffffff 0px, #ffffff 12px, #111827 12px, #111827 24px)"
                      : "repeating-linear-gradient(90deg, #ffe135 0px, #ffe135 16px, #e03020 16px, #e03020 32px, #38e8ff 32px, #38e8ff 48px)",
                }}
              />

              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 pb-2.5 mb-3 border-b-2 border-white/25">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 font-pixel text-[clamp(6.5px,1.4vw,9px)] text-[#111827] font-bold border-2 border-white"
                      style={{ backgroundColor: activeCP.accent }}
                    >
                      {activeCP.kind === "finish" ? (
                        <Flag className="w-3 h-3" />
                      ) : (
                        <Zap className="w-3 h-3" />
                      )}
                      {activeCP.dateLabel}
                    </span>
                    <span className="font-pixel text-[clamp(5.5px,1.3vw,8px)] text-[#38e8ff] uppercase tracking-wider">
                      {activeCP.kind === "partial"
                        ? "PARTIAL CHECKPOINT"
                        : activeCP.kind === "finish"
                          ? "FINAL WINNING CHECKPOINT"
                          : `CHECKPOINT ${visibleCpIdx} / 3`}
                    </span>
                  </div>
                  <h1
                    className="font-pixel text-[clamp(0.75rem,2.3vw,1.3rem)] leading-snug text-[#ffe135]"
                    style={{
                      textShadow: "3px 3px 0 #e03020, 4px 4px 0 rgba(0,0,0,0.85)",
                    }}
                  >
                    {activeCP.title}
                  </h1>
                  <p className="font-vt323 text-[clamp(1rem,2.4vw,1.3rem)] text-[#e0f8ff] leading-tight mt-0.5">
                    {activeCP.subtitle}
                  </p>
                </div>

                <Link
                  href="/events"
                  onClick={() => playSfx("blip")}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-[#111827] font-pixel text-[8px] sm:text-[9px] font-bold border-4 border-white rounded-md active:translate-y-0.5"
                  style={{
                    background: "linear-gradient(180deg, #fff066 0%, #f2c929 100%)",
                    boxShadow: "0 4px 0 #9e6b00",
                  }}
                >
                  <span>EVENTS</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {/* Crazy Tilted Arcade Event Cards */}
              <div
                className={`grid gap-2.5 sm:gap-3 ${
                  activeCP.events.length === 1
                    ? "grid-cols-1 max-w-xl mx-auto"
                    : activeCP.events.length <= 3
                      ? "grid-cols-1 sm:grid-cols-3"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                }`}
              >
                {activeCP.events.map((meta, idx) => {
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
                      className="bg-[#111827] border-2 rounded-md p-2.5 sm:p-3 flex flex-col justify-between transition-transform hover:scale-[1.03] hover:rotate-0"
                      style={{
                        borderColor: isSaved ? "#5ef58d" : "#ffffff",
                        boxShadow: isSaved
                          ? "0 4px 0 #117e12"
                          : `0 4px 0 ${idx % 2 === 0 ? "#e03020" : "#124ce8"}`,
                        transform: idx % 2 === 0 ? "rotate(-0.6deg)" : "rotate(0.6deg)",
                      }}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1.5 mb-1">
                          <span
                            className="px-1.5 py-0.5 font-pixel text-[6.5px] sm:text-[7px] text-[#111827] font-bold"
                            style={{ backgroundColor: activeCP.accent }}
                          >
                            {meta.hypeTag || ev.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleSavedEvent(ev.id)}
                            aria-label="Bookmark event"
                            className={`p-1 border cursor-pointer shrink-0 ${
                              isSaved
                                ? "border-[#5ef58d] text-[#5ef58d]"
                                : "border-white/40 text-zinc-300 hover:text-[#ffe135] hover:border-[#ffe135]"
                            }`}
                          >
                            <Bookmark className="w-3 h-3" />
                          </button>
                        </div>

                        <h2 className="font-pixel text-[9px] sm:text-[10.5px] text-[#ffe135] leading-snug mb-1">
                          {ev.title}
                        </h2>

                        {meta.durationBadge && (
                          <span className="inline-block mb-1 px-1.5 py-0.5 bg-[#e03020] border border-white font-pixel text-[6.5px] text-white">
                            {meta.durationBadge}
                          </span>
                        )}

                        <p className="font-vt323 text-base text-[#e0f8ff] leading-tight line-clamp-2 mb-2">
                          {meta.note || ev.subtitle}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-white/20 pt-1.5 font-vt323 text-sm sm:text-base text-white">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#38e8ff] shrink-0" />
                          {ev.venue}
                        </span>
                        <span className="text-white/40">|</span>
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
                <div className="mt-3 flex flex-wrap items-center justify-center gap-3 pt-2.5 border-t-2 border-white/20">
                  <span className="inline-flex items-center gap-1 font-pixel text-[8px] text-[#5ef58d]">
                    <Sparkles className="w-3.5 h-3.5" /> ALL CHECKPOINTS CLEARED!
                  </span>
                  <Link
                    href="/about"
                    onClick={() => playSfx("powerup")}
                    className="px-3.5 py-1.5 bg-[#5ef58d] hover:bg-[#86efac] text-[#111827] font-pixel text-[8px] font-bold border-2 border-white"
                    style={{ boxShadow: "0 3px 0 #117e12" }}
                  >
                    NEXT: ABOUT D³ →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* COMPACT BOTTOM-RIGHT CRT TOGGLE (matching car_race.html utility-bar) */}
        <div className="absolute bottom-3 right-3 z-35 hidden sm:flex">
          <button
            type="button"
            onClick={() => setCrtOn((v) => !v)}
            className="font-pixel text-[8px] px-2.5 py-1.5 rounded-md border-2 border-white/85 bg-[#0e1826]/80 hover:bg-[#182a44] text-[#f4f8fb] cursor-pointer"
          >
            CRT: {crtOn ? "ON" : "OFF"}
          </button>
        </div>

        {/* BOTTOM QUICK-JUMP CHECKPOINT BAR */}
        <div className="absolute bottom-2.5 sm:bottom-3.5 inset-x-0 z-30 px-2 sm:px-4 flex flex-col items-center gap-1.5 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 sm:gap-2 bg-[#0e1826]/85 border-2 border-white rounded-md px-2 py-1.5 shadow-[0_4px_0_rgba(0,0,0,0.65)]">
            {CHECKPOINTS.map((cp, idx) => {
              const active = visibleCpIdx === idx;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => {
                    playSfx("blip");
                    jumpToCheckpoint(idx);
                  }}
                  className={`px-2 sm:px-3 py-1 font-pixel text-[7px] sm:text-[9px] border-2 rounded-sm cursor-pointer transition-transform active:translate-y-0.5 ${
                    active
                      ? "bg-[#ffe135] text-[#111827] border-white scale-105"
                      : "bg-[#111827] text-[#f4f8fb] border-white/35 hover:border-[#38e8ff]"
                  }`}
                >
                  {cp.shortLabel}
                </button>
              );
            })}
          </div>
          <span className="font-pixel text-[7px] sm:text-[8px] text-white drop-shadow-[1px_1px_0_#000] bg-black/45 px-2.5 py-0.5 rounded-full">
            ↕ {activeCP ? "SCROLL TO KEEP DRIVING" : "DRIVING TO NEXT CHECKPOINT..."}
          </span>
        </div>
      </div>
    </div>
  );
}
