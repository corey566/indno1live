"use client";
import { useState, useEffect, useCallback } from "react";
import StreamPlayer from "./StreamPlayer";
import { motion, AnimatePresence } from "framer-motion";

interface Stream {
  id: number;
  title: string;
  sport_type: string;
  youtube_url: string;
  team1?: string;
  team2?: string;
  is_live: boolean;
  ad_active: boolean;
  active_overlay_id?: number | null;
}

interface Overlay {
  id: number;
  type: "logo" | "ad" | "banner";
  image_url: string;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  opacity: number;
  ad_duration: number;
  display_order: number;
}

const SPORT_ICONS: Record<string, string> = {
  cricket: "🏏", football: "⚽", basketball: "🏀", tennis: "🎾", other: "🎯",
};

const ROTATION_MS = 30_000;

export default function HomeLivePlayer({ newsText }: { newsText?: string }) {
  const [streams, setStreams] = useState<Stream[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStreams = useCallback(async () => {
    try {
      const res = await fetch("/api/streams?live=true");
      const data = await res.json();
      if (data.streams?.length > 0) {
        // Shuffle so it starts with a random stream each load
        const shuffled = [...data.streams].sort(() => Math.random() - 0.5);
        setStreams(shuffled);
        setCurrentIdx(0);
      }
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { loadStreams(); }, [loadStreams]);

  // Load overlays when current stream changes
  useEffect(() => {
    const current = streams[currentIdx];
    if (!current) return;
    fetch(`/api/streams/${current.id}`)
      .then((r) => r.json())
      .then((d) => {
        setStreams((prev) => prev.map((s, i) => i === currentIdx ? { ...s, ...d.stream } : s));
        setOverlays(d.overlays || []);
      })
      .catch(() => {});
  }, [currentIdx, streams.length]);

  // Auto-rotate through streams
  useEffect(() => {
    if (streams.length <= 1) return;
    const t = setInterval(() => {
      setCurrentIdx((i) => (i + 1) % streams.length);
    }, ROTATION_MS);
    return () => clearInterval(t);
  }, [streams.length]);

  const current = streams[currentIdx];

  if (loading) {
    return <div className="aspect-video w-full max-w-4xl bg-zinc-900 rounded-xl animate-pulse mx-auto" />;
  }

  if (!current) {
    // No DB live streams — render the static fallback player
    return <FallbackEmbed newsText={newsText} />;
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-3">
      {/* Stream info header */}
      <div className="flex items-center justify-between gap-4 flex-wrap px-1">
        <div className="flex items-center gap-2">
          <span className="text-xl">{SPORT_ICONS[current.sport_type] || "🎯"}</span>
          <div>
            <div className="text-white font-bold text-sm">{current.title}</div>
            {(current.team1 || current.team2) && (
              <div className="text-zinc-400 text-xs">{current.team1}{current.team2 ? ` vs ${current.team2}` : ""}</div>
            )}
          </div>
          <span className="flex items-center gap-1 bg-red-600 text-white text-xs font-black uppercase px-2 py-0.5 rounded-full ml-2">
            <span className="animate-pulse">●</span> LIVE
          </span>
        </div>

        {/* Stream switcher dots */}
        {streams.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-zinc-600 text-xs">{currentIdx + 1}/{streams.length}</span>
            <div className="flex gap-1.5">
              {streams.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => setCurrentIdx(i)}
                  title={s.title}
                  className={`rounded-full transition-all ${i === currentIdx ? "w-5 h-2 bg-red-500" : "w-2 h-2 bg-zinc-600 hover:bg-zinc-400"}`}
                />
              ))}
            </div>
            <button onClick={() => setCurrentIdx((i) => (i + 1) % streams.length)}
              className="text-zinc-500 hover:text-white text-xs border border-zinc-700 px-2 py-1 rounded-lg transition-colors">
              Next ›
            </button>
          </div>
        )}
      </div>

      {/* Player */}
      <AnimatePresence mode="wait">
        <motion.div key={current.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <StreamPlayer stream={current} overlays={overlays} newsText={newsText} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const FALLBACK_URL = "https://www.youtube.com/embed/QqB8gshJv7o";

function FallbackEmbed({ newsText }: { newsText?: string }) {
  const newsDuration = Math.trunc(((newsText || "").length) * 0.25) || 20;
  return (
    <div className="relative w-full max-w-4xl mx-auto overflow-hidden rounded-xl bg-black aspect-video shadow-2xl border border-zinc-800">
      <iframe
        src={`${FALLBACK_URL}?autoplay=1&mute=1&modestbranding=1&rel=0&controls=1`}
        title="Live Stream"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 w-full h-full"
      />
      {newsText && (
        <div className="absolute bottom-0 left-0 w-full z-30 pointer-events-none">
          <div className="flex items-stretch bg-black/80 backdrop-blur-md border-t border-red-600">
            <div className="bg-red-600 text-white px-4 py-1.5 flex items-center justify-center font-black italic uppercase text-xs tracking-tighter whitespace-nowrap">
              <span className="animate-pulse mr-2">●</span> LIVE
            </div>
            <div className="flex-1 py-1.5 overflow-hidden whitespace-nowrap flex items-center">
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: "-100%" }}
                transition={{ repeat: Infinity, duration: newsDuration, ease: "linear" }}
                className="inline-block text-white font-bold text-sm uppercase px-4"
              >
                {newsText} • {newsText}
              </motion.div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
