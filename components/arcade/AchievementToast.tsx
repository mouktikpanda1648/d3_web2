"use client";

import { useEffect } from "react";
import { Trophy, X, Sparkles } from "lucide-react";
import { usePlayer } from "@/lib/player-context";

export function AchievementToast() {
  const { recentAchievement, dismissAchievement } = usePlayer();

  useEffect(() => {
    if (!recentAchievement) return;
    const timer = window.setTimeout(() => {
      dismissAchievement();
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [recentAchievement, dismissAchievement]);

  if (!recentAchievement) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[90] pointer-events-none max-w-[92vw] sm:max-w-sm"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto relative overflow-hidden border-[3px] border-[#FFD700] bg-[#090B16]/95 text-white shadow-[0_0_24px_rgba(255,215,0,0.45),6px_6px_0_#000] animate-bounce-once">
        {/* Crazy animated arcade top stripe */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FF007F] via-[#FFD700] to-[#00E5FF]" />

        <div className="flex items-start gap-3 p-3 sm:p-3.5">
          {/* Trophy badge */}
          <div className="shrink-0 flex items-center justify-center w-10 h-10 border-2 border-[#FFD700] bg-[#FFD700]/15 text-[#FFD700] shadow-[2px_2px_0_#000]">
            <Trophy className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
              <span className="font-press-start text-[9px] sm:text-[10px] tracking-wider text-[#FFD700] uppercase">
                ACHIEVEMENT UNLOCKED!
              </span>
            </div>

            <div className="mt-1 font-press-start text-[11px] sm:text-xs text-white leading-snug">
              {recentAchievement.name}
            </div>

            <p className="mt-0.5 font-vt323 text-base sm:text-lg text-slate-300 leading-tight">
              {recentAchievement.description}
            </p>

            <div className="mt-2 inline-flex items-center gap-1.5 border border-[#FFD700]/70 bg-[#FFD700]/15 px-2 py-0.5 font-press-start text-[9px] text-[#FFD700]">
              +{recentAchievement.reward} COINS
            </div>
          </div>

          <button
            type="button"
            onClick={dismissAchievement}
            aria-label="Dismiss achievement notification"
            className="shrink-0 p-1 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
