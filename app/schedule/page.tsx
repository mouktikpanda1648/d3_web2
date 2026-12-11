"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { FEST_CONFIG, type EventItem } from "@/lib/d3fest.config";
import { usePlayer } from "@/lib/player-context";
import { useRetroAudio } from "@/components/retro-audio";
import { RetroFooter } from "@/components/retro-footer";
import {
  CalendarDays,
  Clock,
  MapPin,
  Bookmark,
  Download,
  Sparkles,
  ArrowRight,
  Filter,
} from "lucide-react";

interface ScheduleSlot {
  event: EventItem;
  day: 1 | 2 | 3 | 4;
  slotTime: string;
  track: string;
}

const DAY_LABELS: Record<1 | 2 | 3 | 4, { title: string; subtitle: string }> = {
  1: { title: "DAY 01", subtitle: "Opening Ceremony & 24H Hackathon Kickoff" },
  2: { title: "DAY 02", subtitle: "Coding Battles, Robotics & Hardware Sprints" },
  3: { title: "DAY 03", subtitle: "AI, CyberOps, Design & Pitch Arenas" },
  4: { title: "DAY 04", subtitle: "Grand Finals, Gaming & Closing Ceremony" },
};

function assignDayAndSlot(ev: EventItem, idx: number): ScheduleSlot {
  const day = ((idx % 4) + 1) as 1 | 2 | 3 | 4;
  const times = ["09:30 AM", "11:30 AM", "02:00 PM", "04:30 PM", "07:00 PM"];
  const slotTime = ev.time !== "TBA" ? ev.time : times[idx % times.length];
  return {
    event: ev,
    day,
    slotTime,
    track: ev.category,
  };
}

function buildIcsFile(slots: ScheduleSlot[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//D3 FEST 2026//IIIT Bhubaneswar//EN",
    "CALSCALE:GREGORIAN",
  ];

  slots.forEach(({ event, day, slotTime }) => {
    const dayStr = String(10 + day).padStart(2, "0");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@d3fest26.iiit-bh.ac.in`,
      `SUMMARY:${event.title} — D3 Fest '26`,
      `DESCRIPTION:${event.subtitle} (${event.category}). ${event.description.replace(/\n/g, " ")}`,
      `LOCATION:${event.venue}`,
      `DTSTART:202611${dayStr}T100000`,
      `DTEND:202611${dayStr}T120000`,
      `X-D3-SLOT:${slotTime}`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default function SchedulePage() {
  const { state, toggleSavedEvent } = usePlayer();
  const { playSfx } = useRetroAudio();
  const [selectedDay, setSelectedDay] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [onlySaved, setOnlySaved] = useState(false);

  const allSlots = useMemo(
    () => FEST_CONFIG.events.map((ev, idx) => assignDayAndSlot(ev, idx)),
    []
  );

  const visibleSlots = useMemo(() => {
    return allSlots.filter((s) => {
      if (selectedDay !== 0 && s.day !== selectedDay) return false;
      if (onlySaved && !state.savedEventIds.includes(s.event.id)) return false;
      return true;
    });
  }, [allSlots, selectedDay, onlySaved, state.savedEventIds]);

  const handleExportIcs = () => {
    playSfx("powerup");
    const target =
      state.savedEventIds.length > 0
        ? allSlots.filter((s) => state.savedEventIds.includes(s.event.id))
        : visibleSlots;
    const ics = buildIcsFile(target);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "d3-fest-2026-quest-schedule.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-transparent text-white pt-20 pb-16 px-4 sm:px-6 flex flex-col">
      <div className="max-w-6xl mx-auto w-full flex-1">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-black border-2 border-[#00f0ff] text-[#00f0ff] font-pixel text-[10px] tracking-wider mb-3">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>QUEST LOG // 4-DAY TIMELINE</span>
          </div>
          <h1 className="font-pac text-3xl sm:text-5xl text-[#ffe600] tracking-wider mb-2">
            FEST SCHEDULE
          </h1>
          <p className="font-vt323 text-xl text-zinc-300">
            Bookmark events to build your personal D³ Quest Log, then export them straight to your calendar.
          </p>
        </div>

        {/* Filter Bar + Export */}
        <div className="bg-[#09061c] border-2 border-[#00f0ff]/40 p-4 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSfx("blip");
                setSelectedDay(0);
              }}
              className={`px-3 py-1.5 font-pixel text-[9px] border-2 cursor-pointer ${
                selectedDay === 0
                  ? "bg-[#ffe600] text-black border-white font-bold"
                  : "bg-black text-zinc-300 border-white/20 hover:border-white"
              }`}
            >
              ALL 4 DAYS
            </button>
            {([1, 2, 3, 4] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  playSfx("blip");
                  setSelectedDay(d);
                }}
                className={`px-3 py-1.5 font-pixel text-[9px] border-2 cursor-pointer ${
                  selectedDay === d
                    ? "bg-[#00f0ff] text-black border-white font-bold"
                    : "bg-black text-zinc-300 border-white/20 hover:border-white"
                }`}
              >
                {DAY_LABELS[d].title}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSfx("blip");
                setOnlySaved((v) => !v);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[9px] border-2 cursor-pointer ${
                onlySaved
                  ? "bg-[#39ff14] text-black border-white font-bold"
                  : "bg-black text-[#39ff14] border-[#39ff14]/50 hover:border-[#39ff14]"
              }`}
            >
              <Filter className="w-3 h-3" />
              MY QUESTS ({state.savedEventIds.length})
            </button>

            <button
              type="button"
              onClick={handleExportIcs}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#ff007f] hover:bg-[#ff007f]/90 text-white border-2 border-white font-pixel text-[9px] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              EXPORT .ICS
            </button>
          </div>
        </div>

        {/* Timeline List */}
        {visibleSlots.length === 0 ? (
          <div className="bg-[#09061c] border-2 border-white/15 p-10 text-center">
            <Sparkles className="w-8 h-8 text-[#ffe600] mx-auto mb-3" />
            <p className="font-pixel text-xs text-white mb-2">
              NO QUESTS SAVED FOR THIS FILTER YET
            </p>
            <p className="font-vt323 text-xl text-zinc-400 mb-4">
              Bookmark events below or in the 17-Arena Hub to build your personal fest itinerary.
            </p>
            <button
              type="button"
              onClick={() => setOnlySaved(false)}
              className="px-4 py-2 bg-[#00f0ff] text-black font-pixel text-[9px] font-bold border border-white cursor-pointer"
            >
              SHOW ALL EVENTS
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleSlots.map(({ event, day, slotTime }) => {
              const saved = state.savedEventIds.includes(event.id);
              return (
                <div
                  key={event.id}
                  className={`p-4 sm:p-5 border-2 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    saved
                      ? "bg-[#071a12] border-[#39ff14]"
                      : "bg-[#09061c] border-white/15 hover:border-[#00f0ff]"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="shrink-0 w-24 p-2 bg-black border border-[#ffe600]/50 text-center">
                      <p className="font-pixel text-[8px] text-[#ffe600]">
                        {DAY_LABELS[day].title}
                      </p>
                      <p className="font-vt323 text-lg text-white leading-tight mt-0.5">
                        {slotTime}
                      </p>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 bg-black border border-[#00f0ff]/40 text-[#00f0ff] font-pixel text-[8px]">
                          {event.category}
                        </span>
                        <span className="font-pixel text-[8px] text-zinc-400">
                          {event.level}
                        </span>
                      </div>
                      <h2 className="font-pixel text-sm sm:text-base text-white">
                        {event.title}
                      </h2>
                      <p className="font-vt323 text-lg text-[#ff7bf5]">
                        {event.subtitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 mt-1.5 font-vt323 text-base text-zinc-300">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#39ff14]" />
                          {event.venue}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#ffe600]" />
                          Team: {event.teamFormat || "Open"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSavedEvent(event.id)}
                      className={`flex items-center gap-1.5 px-3 py-2 border-2 font-pixel text-[8px] cursor-pointer ${
                        saved
                          ? "bg-[#39ff14] text-black border-white font-bold"
                          : "bg-black text-zinc-200 border-white/25 hover:border-[#39ff14]"
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      {saved ? "SAVED" : "SAVE QUEST"}
                    </button>

                    <Link
                      href="/events"
                      onClick={() => playSfx("blip")}
                      className="flex items-center gap-1 px-3 py-2 bg-[#00f0ff] text-black font-pixel text-[8px] font-bold border-2 border-white"
                    >
                      <span>ARENA</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-16">
        <RetroFooter />
      </div>
    </div>
  );
}
