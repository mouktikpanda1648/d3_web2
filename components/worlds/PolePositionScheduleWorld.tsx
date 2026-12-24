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
  Bookmark,
} from "lucide-react";

// ============================================================================
// DAY-WISE CHECKPOINT DATA (MATCHES public/car_race_schedule.html 3D GANTRIES)
// ============================================================================
interface CheckpointEventMeta {
  id: string;
  hypeTag?: string;
  durationBadge?: string;
}

interface CheckpointDef {
  id: string;
  scrollU: number; // 0..1 scroll progress
  trackU: number; // 0..0.94 exact Three.js track position
  kind: "partial" | "main" | "finish";
  shortLabel: string;
  banner: string;
  dateLabel: string;
  tagline: string;
  accent: string;
  events: CheckpointEventMeta[];
}

const MAX_TRACK_U = 0.94;

const CHECKPOINTS: CheckpointDef[] = [
  {
    id: "day-0",
    scrollU: 0.08 / MAX_TRACK_U,
    trackU: 0.08,
    kind: "partial",
    shortLabel: "DAY 0",
    banner: "DAY 0 // IGNITION!",
    dateLabel: "4 FEB 2027",
    tagline: "WARM-UP LAP • LIGHTS OUT SOON!",
    accent: "#38e8ff",
    events: [{ id: "welcoming-ceremony", hypeTag: "OPENING CEREMONY" }],
  },
  {
    id: "day-1",
    scrollU: 0.28 / MAX_TRACK_U,
    trackU: 0.28,
    kind: "main",
    shortLabel: "DAY 1",
    banner: "CHECKPOINT 1! +15s",
    dateLabel: "5 FEB 2027",
    tagline: "NO SLEEP • FULL THROTTLE!",
    accent: "#ffe135",
    events: [
      { id: "craft-n-code", hypeTag: "FLAGSHIP HACKATHON", durationBadge: "RUNS 5–6 FEB" },
      { id: "ctf-arena", hypeTag: "CYBER WARFARE", durationBadge: "RUNS 5–7 FEB" },
      { id: "robo-rash", hypeTag: "ALL-TERRAIN RUSH" },
    ],
  },
  {
    id: "day-2",
    scrollU: 0.50 / MAX_TRACK_U,
    trackU: 0.5,
    kind: "main",
    shortLabel: "DAY 2",
    banner: "CHECKPOINT 2! +15s",
    dateLabel: "6 FEB 2027",
    tagline: "METAL • DRONES • MAYHEM!",
    accent: "#5ef58d",
    events: [
      { id: "bot-bowl", hypeTag: "ROBOSOCCER CLASH" },
      { id: "flytron", hypeTag: "FPV SKY DUELS" },
      { id: "buildathon", hypeTag: "HARDWARE SPRINT", durationBadge: "RUNS 6–7 FEB" },
    ],
  },
  {
    id: "day-3",
    scrollU: 0.72 / MAX_TRACK_U,
    trackU: 0.72,
    kind: "main",
    shortLabel: "DAY 3",
    banner: "CHECKPOINT 3! FINAL LAP!",
    dateLabel: "7 FEB 2027",
    tagline: "ALGOS • PIXELS • ALPHA!",
    accent: "#ff8c88",
    events: [
      { id: "code-kombat", hypeTag: "1V1 KO DUELS" },
      { id: "ui-ux-showdown", hypeTag: "DESIGN SPRINT" },
      { id: "quantfest", hypeTag: "ALGO TRADING" },
      { id: "closing-ceremony", hypeTag: "GRAND FINALE" },
    ],
  },
  {
    id: "tba",
    scrollU: 1.0,
    trackU: 0.94,
    kind: "finish",
    shortLabel: "TBA",
    banner: "FINISH! // TBA VAULT",
    dateLabel: "DATE TBA",
    tagline: "SECRET BONUS DROP • TIMES SOON!",
    accent: "#ffe135",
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

function getVisibleCheckpointIndex(pct: number): number | null {
  for (let i = 0; i < CHECKPOINTS.length; i++) {
    const cp = CHECKPOINTS[i];
    const windowSize = cp.kind === "finish" ? 0.068 : 0.062;
    if (Math.abs(pct - cp.scrollU) <= windowSize) return i;
  }
  return null;
}

export function PolePositionScheduleWorld() {
  const { state, toggleSavedEvent } = usePlayer();
  const { playSfx } = useRetroAudio();

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastTriggeredCpRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const [visibleCpIdx, setVisibleCpIdx] = useState<number | null>(null);
  const [passedCount, setPassedCount] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [crtOn, setCrtOn] = useState(false);
  const [bannerText, setBannerText] = useState<string | null>(null);

  const eventMap = useMemo(() => {
    const m = new Map<string, EventItem>();
    for (const ev of FEST_CONFIG.events) m.set(ev.id, ev);
    return m;
  }, []);

  const sendToGame = useCallback((payload: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(payload, "*");
  }, []);

  const triggerBanner = useCallback((text: string) => {
    setBannerText(text);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBannerText(null), 1500);
  }, []);

  useEffect(() => {
    let lastScroll = window.scrollY;
    let lastTs = performance.now();
    let decayTimer: number | null = null;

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
      setSpeedKmh(Math.min(290, Math.round(vel * 0.18)));
      lastScroll = y;
      lastTs = now;
      setScrollPct(pct);

      // Drive the exact 3D car_race.html Three.js game!
      sendToGame({ type: "RACE_PROGRESS", u: pct * MAX_TRACK_U });

      if (decayTimer) window.clearTimeout(decayTimer);
      decayTimer = window.setTimeout(() => setSpeedKmh(0), 160);

      let passed = 0;
      if (pct >= CHECKPOINTS[1].scrollU) passed++;
      if (pct >= CHECKPOINTS[2].scrollU) passed++;
      if (pct >= CHECKPOINTS[3].scrollU) passed++;
      setPassedCount(passed);

      const cpIdx = getVisibleCheckpointIndex(pct);
      setVisibleCpIdx(cpIdx);

      if (cpIdx !== null && cpIdx !== lastTriggeredCpRef.current) {
        lastTriggeredCpRef.current = cpIdx;
        playSfx(cpIdx === 4 ? "powerup" : "coin");
        triggerBanner(CHECKPOINTS[cpIdx].banner);
      } else if (cpIdx === null) {
        lastTriggeredCpRef.current = null;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (decayTimer) window.clearTimeout(decayTimer);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, [playSfx, sendToGame, triggerBanner]);

  const toggleCrt = useCallback(() => {
    setCrtOn((prev) => {
      const next = !prev;
      sendToGame({ type: "CRT_TOGGLE", on: next });
      return next;
    });
  }, [sendToGame]);

  const jumpToCheckpoint = useCallback((idx: number) => {
    const cp = CHECKPOINTS[idx];
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    window.scrollTo({ top: cp.scrollU * maxScroll, behavior: "smooth" });
  }, []);

  const activeCP = visibleCpIdx !== null ? CHECKPOINTS[visibleCpIdx] : null;

  return (
    <div className="relative h-[1200vh] w-full bg-[#0895ea] select-none">
      <style jsx>{`
        @keyframes skyCardBoom {
          0% {
            opacity: 0;
            transform: translateY(-28px) scale(0.72) rotate(-3deg);
          }
          65% {
            opacity: 1;
            transform: translateY(4px) scale(1.05) rotate(0.8deg);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1) var(--tilt, rotate(0deg));
          }
        }
        .sky-card-boom {
          animation: skyCardBoom 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* FIXED EXACT 3D car_race.html STAGE */}
      <div className="fixed inset-0 overflow-hidden bg-[#0895ea]">
        <iframe
          ref={iframeRef}
          src="/car_race_schedule.html"
          title="D3 Fest Pole Position 3D Schedule"
          className="w-full h-full border-0 pointer-events-none block"
          onLoad={() => {
            sendToGame({ type: "RACE_PROGRESS", u: scrollPct * MAX_TRACK_U });
            sendToGame({ type: "CRT_TOGGLE", on: crtOn });
          }}
        />

        {/* TOP POLE POSITION ARCADE HUD */}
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
                    style={{ left: `${cp.scrollU * 100}%` }}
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

        {/* EVENT FLASH BANNER */}
        {bannerText && !activeCP && (
          <div className="pointer-events-none absolute top-[20%] left-1/2 -translate-x-1/2 z-30 text-center whitespace-nowrap">
            <p
              className="font-pixel text-[clamp(14px,3vw,28px)] text-[#ffe135]"
              style={{
                textShadow: "3px 3px 0 #e03020, 5px 5px 0 rgba(0,0,0,0.85)",
              }}
            >
              {bannerText}
            </p>
          </div>
        )}

        {/* BIGGER & CRAZIER CONNECTED CHECKPOINT CARDS (NO MODAL — LIVE 3D TRACK VISIBLE!) */}
        {activeCP && (
          <div
            key={activeCP.id}
            className="pointer-events-none absolute inset-x-0 top-[clamp(6.1rem,13dvh,7.8rem)] bottom-[clamp(6.2rem,15dvh,8rem)] z-25 px-2.5 sm:px-6 flex flex-col items-center justify-start gap-2.5 overflow-y-auto"
          >
            {/* Big Floating Racing Checkpoint Banner */}
            <div
              className="sky-card-boom pointer-events-auto inline-flex flex-wrap items-center justify-center gap-2.5 bg-[#0e1826]/95 border-4 border-white px-4 py-2 rounded-md"
              style={{
                boxShadow: `0 6px 0 #e03020, 0 12px 24px rgba(0,0,0,0.5)`,
                ["--tilt" as string]: "rotate(-0.6deg)",
              }}
            >
              <span
                className="inline-flex items-center gap-1.5 font-pixel text-[clamp(8px,1.7vw,12px)] font-bold text-[#111827] px-2.5 py-1 border-2 border-white"
                style={{ backgroundColor: activeCP.accent }}
              >
                {activeCP.kind === "finish" ? (
                  <Flag className="w-3.5 h-3.5" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
                {activeCP.shortLabel} • {activeCP.dateLabel}
              </span>
              <span
                className="font-pixel text-[clamp(8px,1.7vw,12px)] text-[#ffe135] tracking-wider"
                style={{ textShadow: "2px 2px 0 #e03020" }}
              >
                {activeCP.tagline}
              </span>
              <Link
                href="/events"
                onClick={() => playSfx("blip")}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#ffe135] hover:bg-[#fff066] text-[#111827] font-pixel text-[7.5px] sm:text-[9px] font-bold border-2 border-white"
                style={{ boxShadow: "0 3px 0 #9e6b00" }}
              >
                <span>ARENA</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Neon Connecting Rail */}
            <div className="w-full max-w-5xl h-1 bg-white shadow-[0_0_12px_#ffe135,0_2px_0_#e03020]" />

            {/* Bigger, Crazier Tilted Connected Pit-Board Cards */}
            <div className="pointer-events-auto w-full max-w-6xl flex flex-wrap items-stretch justify-center gap-3 sm:gap-4 pt-1 pb-4">
              {activeCP.events.map((meta, idx) => {
                const ev = eventMap.get(meta.id);
                if (!ev) return null;
                const isSaved = state.savedEventIds.includes(ev.id);
                const isNonComp =
                  ev.category === "Workshops & Tech Talk" ||
                  ev.category === "Ceremonies" ||
                  ev.id === "experience-center";
                const tilt = idx % 2 === 0 ? "rotate(-1.3deg)" : "rotate(1.3deg)";
                const shadowCol = isSaved
                  ? "#117e12"
                  : idx % 3 === 0
                    ? "#e03020"
                    : idx % 3 === 1
                      ? "#124ce8"
                      : "#9e6b00";

                return (
                  <div
                    key={ev.id}
                    className="sky-card-boom relative flex flex-col justify-between bg-[#0e1826]/95 border-4 border-white rounded-md p-3.5 sm:p-4 min-w-[180px] sm:min-w-[225px] max-w-[300px] grow sm:grow-0 transition-transform duration-150 hover:scale-105 hover:rotate-0 overflow-visible"
                    style={{
                      animationDelay: `${idx * 55}ms`,
                      boxShadow: `0 7px 0 ${shadowCol}, 0 14px 26px rgba(0,0,0,0.55)`,
                      ["--tilt" as string]: tilt,
                    }}
                  >
                    {/* Hanging Cable to Rail */}
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-1 h-3.5 bg-white shadow-[0_0_6px_#ffe135]" />

                    {/* Top Racing Stripe */}
                    <div
                      className="h-2 -mx-3.5 -mt-3.5 sm:-mx-4 sm:-mt-4 mb-2.5"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(90deg, #ffe135 0px, #ffe135 12px, #e03020 12px, #e03020 24px, #38e8ff 24px, #38e8ff 36px)",
                      }}
                    />

                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span
                          className="px-2 py-0.5 font-pixel text-[7px] sm:text-[8px] text-[#111827] font-bold border border-white"
                          style={{ backgroundColor: activeCP.accent }}
                        >
                          {meta.hypeTag || ev.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSavedEvent(ev.id)}
                          aria-label="Bookmark event"
                          className={`p-1 border-2 cursor-pointer shrink-0 ${
                            isSaved
                              ? "border-[#5ef58d] text-[#5ef58d]"
                              : "border-white/50 text-zinc-200 hover:text-[#ffe135] hover:border-[#ffe135]"
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <h2
                        className="font-pixel text-[10.5px] sm:text-xs md:text-[13px] text-[#ffe135] leading-snug mb-1.5"
                        style={{ textShadow: "2px 2px 0 #e03020" }}
                      >
                        {ev.title}
                      </h2>

                      {meta.durationBadge && (
                        <span className="inline-block mb-1.5 px-2 py-0.5 bg-[#e03020] border border-white font-pixel text-[7px] text-white animate-pulse">
                          {meta.durationBadge}
                        </span>
                      )}

                      <p className="font-vt323 text-lg sm:text-xl text-[#e0f8ff] leading-tight mb-2.5 line-clamp-2">
                        {ev.subtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-vt323 text-lg sm:text-xl text-white border-t-2 border-white/20 pt-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#38e8ff] shrink-0" />
                        {ev.venue}
                      </span>
                      <span className="text-white/40">|</span>
                      {isNonComp ? (
                        <span className="inline-flex items-center gap-1 text-[#ffe135]">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          {ev.time || "TBA"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#ffe135]">
                          <Trophy className="w-3.5 h-3.5 shrink-0" />
                          {ev.prize || "TBA"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* BOTTOM-RIGHT CRT TOGGLE */}
        <div className="absolute bottom-3 right-3 z-35 hidden sm:flex">
          <button
            type="button"
            onClick={toggleCrt}
            className="font-pixel text-[8px] px-2.5 py-1.5 rounded-md border-2 border-white/85 bg-[#0e1826]/80 hover:bg-[#182a44] text-[#f4f8fb] cursor-pointer"
          >
            CRT: {crtOn ? "ON" : "OFF"}
          </button>
        </div>

        {/* BOTTOM QUICK-JUMP CHECKPOINT BAR */}
        <div className="absolute bottom-2.5 sm:bottom-3.5 inset-x-0 z-30 px-2 sm:px-4 flex flex-col items-center gap-1.5 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 sm:gap-2 bg-[#0e1826]/88 border-2 border-white rounded-md px-2 py-1.5 shadow-[0_4px_0_rgba(0,0,0,0.65)]">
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
