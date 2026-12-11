"use client";

import React from "react";
import { usePlayer } from "@/lib/player-context";
import {
  ACHIEVEMENTS,
  ARCADE_THEMES,
  AVATARS,
  EVENT_GHOST_IDS,
  SPONSOR_WAVE_IDS,
  WORLDS,
} from "@/lib/arcade-data";
import { PixelAvatar } from "./PixelAvatar";
import { useRetroAudio } from "@/components/retro-audio";
import {
  X,
  Trophy,
  Lock,
  Check,
  Coins,
  Compass,
  Ghost,
  Rocket,
  Sparkles,
  Palette,
  Download,
} from "lucide-react";

export function PlayerProfileModal() {
  const {
    state,
    isProfileOpen,
    setProfileOpen,
    selectAvatar,
    unlockAvatar,
    toggleReducedMotion,
    selectOrUnlockTheme,
    toggleCrt,
  } = usePlayer();
  const { playSfx } = useRetroAudio();

  if (!isProfileOpen) return null;

  const visitedCount = state.visitedPages.length;
  const ghostsCount = state.discoveredGhosts.length;
  const sponsorCleared = SPONSOR_WAVE_IDS.every((w) =>
    state.clearedSponsorWaves.includes(w)
  );
  const progressPct = Math.round(
    ((visitedCount / WORLDS.length) * 0.4 +
      (state.unlockedAchievements.length / ACHIEVEMENTS.length) * 0.35 +
      (Math.min(state.collectedCoinIds.length, 26) / 26) * 0.25) *
      100
  );

  const handleDownloadPass = () => {
    playSfx("powerup");
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 500;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#060314";
    ctx.fillRect(0, 0, 900, 500);

    // Grid lines
    ctx.strokeStyle = "rgba(0, 240, 255, 0.12)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 900; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 500);
      ctx.stroke();
    }
    for (let y = 0; y <= 500; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(900, y);
      ctx.stroke();
    }

    // Neon border
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, 868, 468);
    ctx.strokeStyle = "#ff007f";
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 844, 444);

    // Header
    ctx.fillStyle = "#ffe600";
    ctx.font = "bold 28px monospace";
    ctx.fillText("D3 FEST 2026 // ARCADE PASS", 56, 84);

    ctx.fillStyle = "#00f0ff";
    ctx.font = "18px monospace";
    ctx.fillText("IIIT BHUBANESWAR • DREAM. DARE. DEVELOP.", 56, 118);

    // Avatar Badge
    const activeAvatar =
      AVATARS.find((a) => a.id === state.selectedAvatar) ?? AVATARS[0];
    ctx.fillStyle = activeAvatar.accentColor;
    ctx.fillRect(56, 155, 160, 160);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 155, 160, 160);

    ctx.fillStyle = "#000000";
    ctx.font = "bold 20px monospace";
    ctx.fillText("PLAYER 01", 80, 225);
    ctx.font = "bold 16px monospace";
    ctx.fillText(activeAvatar.id.toUpperCase(), 80, 255);

    // Stats
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px monospace";
    ctx.fillText(`AVATAR: ${activeAvatar.name}`, 250, 190);

    ctx.fillStyle = "#ffe600";
    ctx.fillText(`COINS: ${state.coins}`, 250, 235);

    ctx.fillStyle = "#39ff14";
    ctx.fillText(
      `ACHIEVEMENTS: ${state.unlockedAchievements.length}/${ACHIEVEMENTS.length}`,
      250,
      280
    );

    ctx.fillStyle = "#ff7bf5";
    ctx.fillText(
      `WORLDS: ${visitedCount}/${WORLDS.length} • QUESTS SAVED: ${state.savedEventIds.length}`,
      250,
      325
    );

    // Footer
    ctx.fillStyle = "#94a3b8";
    ctx.font = "16px monospace";
    ctx.fillText(
      `RANK: ${progressPct >= 80 ? "ARCADE LEGEND" : progressPct >= 40 ? "CYBER EXPLORER" : "ROOKIE CHALLENGER"} (${progressPct}% COMPLETE)`,
      56,
      405
    );
    ctx.fillStyle = "#00f0ff";
    ctx.fillText("d3fest.techsoc-iiitbbsr.com", 56, 440);

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "d3-fest-2026-arcade-pass.png";
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Player Profile"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#070616] border-4 border-[#00f0ff] p-4 sm:p-6 shadow-[0_0_40px_rgba(0,240,255,0.35)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-white/15 pb-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-black border border-[#00f0ff]">
              <PixelAvatar
                avatarId={state.selectedAvatar}
                state="idle"
                size={40}
                reducedMotion={state.reducedMotion}
              />
            </div>
            <div>
              <h2 className="font-pixel text-sm sm:text-base text-white">
                PLAYER 01 // PROFILE &amp; SHOP
              </h2>
              <p className="font-vt323 text-lg text-[#00f0ff]">
                Exploration Progress: {progressPct}% • Balance:{" "}
                <span className="text-[#ffe600]">{state.coins} COINS</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playSfx("blip");
              setProfileOpen(false);
            }}
            className="px-2.5 py-1.5 bg-red-500/20 border border-red-500 text-red-400 hover:bg-red-500 hover:text-white font-pixel text-[10px] flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>CLOSE</span>
          </button>
        </div>

        {/* Exploration Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="p-3 bg-black/80 border border-[#ffe600]/40">
            <div className="flex items-center gap-1.5 text-[#ffe600] font-pixel text-[9px] mb-1">
              <Coins className="w-3.5 h-3.5" />
              <span>COINS</span>
            </div>
            <p className="font-pixel text-base text-white">{state.coins}</p>
            <p className="font-vt323 text-sm text-zinc-400">
              {state.collectedCoinIds.length} unique found
            </p>
          </div>
          <div className="p-3 bg-black/80 border border-[#00f0ff]/40">
            <div className="flex items-center gap-1.5 text-[#00f0ff] font-pixel text-[9px] mb-1">
              <Compass className="w-3.5 h-3.5" />
              <span>WORLDS</span>
            </div>
            <p className="font-pixel text-base text-white">
              {visitedCount} / {WORLDS.length}
            </p>
            <p className="font-vt323 text-sm text-zinc-400">Pages visited</p>
          </div>
          <div className="p-3 bg-black/80 border border-[#ff7bf5]/40">
            <div className="flex items-center gap-1.5 text-[#ff7bf5] font-pixel text-[9px] mb-1">
              <Ghost className="w-3.5 h-3.5" />
              <span>GHOSTS</span>
            </div>
            <p className="font-pixel text-base text-white">
              {ghostsCount} / {EVENT_GHOST_IDS.length}
            </p>
            <p className="font-vt323 text-sm text-zinc-400">
              Event categories
            </p>
          </div>
          <div className="p-3 bg-black/80 border border-[#39ff14]/40">
            <div className="flex items-center gap-1.5 text-[#39ff14] font-pixel text-[9px] mb-1">
              <Rocket className="w-3.5 h-3.5" />
              <span>SPONSORS</span>
            </div>
            <p className="font-pixel text-base text-white">
              {sponsorCleared ? "CLEARED" : `${state.clearedSponsorWaves.length}/5`}
            </p>
            <p className="font-vt323 text-sm text-zinc-400">
              Alien formation
            </p>
          </div>
        </div>

        {/* Character Inventory & Unlock Shop */}
        <div className="mb-6">
          <h3 className="font-pixel text-xs text-[#ffe600] mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>CHARACTER INVENTORY &amp; UNLOCK SHOP</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {AVATARS.map((char) => {
              const isUnlocked = state.unlockedAvatars.includes(char.id);
              const isActive = state.selectedAvatar === char.id;
              const canAfford = state.coins >= char.cost;

              return (
                <div
                  key={char.id}
                  className={`p-3 bg-black/85 border-2 flex flex-col justify-between items-center text-center gap-2 ${
                    isActive
                      ? "border-[#39ff14] shadow-[0_0_15px_rgba(57,255,20,0.3)]"
                      : isUnlocked
                      ? "border-white/25"
                      : "border-zinc-800"
                  }`}
                >
                  <div className="p-2 bg-[#0b0a1d] border border-white/10">
                    <PixelAvatar
                      avatarId={char.id}
                      state={isActive ? "run" : "idle"}
                      size={52}
                      reducedMotion={state.reducedMotion}
                    />
                  </div>
                  <div>
                    <p className="font-pixel text-[9px] text-white leading-tight">
                      {char.name}
                    </p>
                    <p className="font-vt323 text-sm text-zinc-400 mt-0.5">
                      {isUnlocked
                        ? isActive
                          ? "EQUIPPED"
                          : "UNLOCKED"
                        : `${char.cost} COINS`}
                    </p>
                  </div>

                  {isUnlocked ? (
                    <button
                      type="button"
                      disabled={isActive}
                      onClick={() => {
                        playSfx("blip");
                        selectAvatar(char.id);
                      }}
                      className={`w-full py-1.5 font-pixel text-[8px] uppercase border cursor-pointer ${
                        isActive
                          ? "bg-[#39ff14] text-black border-white font-bold cursor-default"
                          : "bg-zinc-900 hover:bg-white hover:text-black text-white border-white/30"
                      }`}
                    >
                      {isActive ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-2.5 h-2.5" /> ACTIVE
                        </span>
                      ) : (
                        "EQUIP"
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => unlockAvatar(char.id)}
                      className={`w-full py-1.5 font-pixel text-[8px] uppercase border flex items-center justify-center gap-1 ${
                        canAfford
                          ? "bg-[#ffe600] hover:bg-[#ffe600]/90 text-black border-white font-bold cursor-pointer"
                          : "bg-zinc-950 text-zinc-500 border-zinc-800 cursor-not-allowed"
                      }`}
                    >
                      <Lock className="w-2.5 h-2.5" />
                      <span>UNLOCK ({char.cost})</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Achievements */}
        <div className="mb-5">
          <h3 className="font-pixel text-xs text-[#39ff14] mb-3 flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span>
              ACHIEVEMENTS ({state.unlockedAchievements.length}/
              {ACHIEVEMENTS.length})
            </span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = state.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`p-3 border flex items-center justify-between gap-3 ${
                    unlocked
                      ? "bg-[#39ff14]/10 border-[#39ff14]/60"
                      : "bg-black/60 border-white/10 opacity-75"
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`font-pixel text-[10px] ${
                        unlocked ? "text-[#39ff14]" : "text-zinc-300"
                      }`}
                    >
                      {ach.name}
                    </p>
                    <p className="font-vt323 text-base text-zinc-400 leading-tight">
                      {ach.description}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-1 font-pixel text-[8px] border ${
                      unlocked
                        ? "bg-[#39ff14] text-black border-white"
                        : "bg-black text-[#ffe600] border-[#ffe600]/40"
                    }`}
                  >
                    {unlocked ? "UNLOCKED" : `+${ach.reward}C`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* CRT Theme Shop */}
        <div className="mb-6">
          <h3 className="font-pixel text-xs text-[#ff7bf5] mb-3 flex items-center gap-2">
            <Palette className="w-4 h-4" />
            <span>ARCADE DISPLAY THEMES</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {ARCADE_THEMES.map((t) => {
              const unlocked = state.unlockedThemes.includes(t.id);
              const selected = state.theme === t.id;
              const canAfford = state.coins >= t.cost;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectOrUnlockTheme(t.id)}
                  disabled={!unlocked && !canAfford}
                  className={`p-2.5 border-2 text-left flex flex-col justify-between gap-2 transition-all ${
                    selected
                      ? "bg-[#00f0ff]/15 border-[#00f0ff] cursor-pointer"
                      : unlocked || canAfford
                      ? "bg-black/75 border-white/20 hover:border-white cursor-pointer"
                      : "bg-black/40 border-white/10 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="w-3.5 h-3.5 border border-white"
                      style={{ backgroundColor: t.previewColor }}
                    />
                    <span className="font-pixel text-[8px] text-[#ffe600]">
                      {selected ? "ACTIVE" : unlocked ? "OWNED" : `${t.cost}C`}
                    </span>
                  </div>
                  <div>
                    <p className="font-pixel text-[8px] text-white">{t.name}</p>
                    <p className="font-vt323 text-sm text-zinc-400 leading-tight mt-0.5">
                      {t.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accessibility & Preferences + Pass Download */}
        <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
          <p className="font-vt323 text-base text-zinc-400">
            Progress is saved locally in your browser. No login required.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPass}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#ffe600] hover:bg-[#fde047] text-black border border-white font-pixel text-[9px] font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              DOWNLOAD ARCADE PASS
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx("blip");
                toggleCrt();
              }}
              className="px-3 py-1.5 bg-black border border-white/30 hover:border-[#39ff14] font-pixel text-[9px] text-white cursor-pointer"
            >
              CRT: {state.crtEnabled ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={toggleReducedMotion}
              className="px-3 py-1.5 bg-black border border-white/30 hover:border-[#00f0ff] font-pixel text-[9px] text-white cursor-pointer"
            >
              REDUCED MOTION: {state.reducedMotion ? "ON" : "OFF"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
