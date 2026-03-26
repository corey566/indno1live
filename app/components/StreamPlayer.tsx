"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Overlay {
  id: number;
  type: "logo" | "ad" | "banner";
  image_url: string;
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center";
  width: number;
  height: number;
  opacity: number;
  ad_duration: number;
  display_order: number;
}

interface Stream {
  id: number;
  title: string;
  sport_type: string;
  youtube_url: string;
  team1?: string;
  team2?: string;
  is_live: boolean;
}

interface StreamPlayerProps {
  stream: Stream;
  overlays: Overlay[];
  newsText?: string;
}

const POSITION_CLASSES: Record<string, string> = {
  "top-left": "top-3 left-3",
  "top-right": "top-3 right-3",
  "bottom-left": "bottom-12 left-3",
  "bottom-right": "bottom-12 right-3",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
};

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.slice(1);
    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
}

export default function StreamPlayer({ stream, overlays, newsText }: StreamPlayerProps) {
  const [mounted, setMounted] = useState(false);
  const [adIndex, setAdIndex] = useState(-1);
  const [adVisible, setAdVisible] = useState(false);
  const adTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ads = useMemo(() => overlays.filter((o) => o.type === "ad"), [overlays]);
  const logos = useMemo(() => overlays.filter((o) => o.type === "logo"), [overlays]);
  const banners = useMemo(() => overlays.filter((o) => o.type === "banner"), [overlays]);

  const scheduleNextAd = useCallback(() => {
    if (ads.length === 0) return;
    const delay = 5 * 60 * 1000;
    adTimerRef.current = setTimeout(() => {
      setAdIndex((i) => (i + 1) % ads.length);
      setAdVisible(true);
    }, delay);
  }, [ads]);

  useEffect(() => {
    setMounted(true);
    scheduleNextAd();
    return () => {
      if (adTimerRef.current) clearTimeout(adTimerRef.current);
    };
  }, [scheduleNextAd]);

  const handleAdDone = useCallback(() => {
    setAdVisible(false);
    scheduleNextAd();
  }, [scheduleNextAd]);

  const videoId = extractYouTubeId(stream.youtube_url);
  const embedUrl = videoId
    ? `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&modestbranding=1&rel=0&controls=1`
    : null;

  const newsDuration = Math.trunc((newsText || "").length * 0.25) || 20;

  if (!mounted) return <div className="aspect-video w-full bg-black rounded-xl animate-pulse" />;

  const currentAd = ads[adIndex];

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-black aspect-video shadow-2xl border border-zinc-800">
      {/* YouTube iframe */}
      {embedUrl ? (
        <iframe
          src={embedUrl}
          title={stream.title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-white/50 text-sm">
          Invalid YouTube URL
        </div>
      )}

      {/* Logo overlays */}
      {logos.map((logo) => (
        <div
          key={logo.id}
          className={`absolute z-20 pointer-events-none ${POSITION_CLASSES[logo.position] || "top-3 left-3"}`}
          style={{ opacity: logo.opacity }}
        >
          <img
            src={logo.image_url}
            alt="Logo"
            width={logo.width}
            height={logo.height}
            style={{ width: logo.width, height: logo.height, objectFit: "contain" }}
          />
        </div>
      ))}

      {/* Banner overlays */}
      {banners.map((banner) => (
        <div
          key={banner.id}
          className={`absolute z-20 pointer-events-none ${POSITION_CLASSES[banner.position] || "bottom-12 left-3"}`}
          style={{ opacity: banner.opacity }}
        >
          <img
            src={banner.image_url}
            alt="Banner"
            width={banner.width}
            height={banner.height}
            style={{ width: banner.width, height: banner.height, objectFit: "contain" }}
          />
        </div>
      ))}

      {/* Live badge */}
      {stream.is_live && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <span className="flex items-center gap-1 bg-red-600 text-white text-xs font-black uppercase px-3 py-1 rounded-full shadow-lg">
            <span className="animate-pulse">●</span> LIVE
          </span>
        </div>
      )}

      {/* Full-screen Ad overlay */}
      <AnimatePresence>
        {adVisible && currentAd && (
          <motion.div
            key={`ad-${currentAd.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-black"
          >
            <img
              src={currentAd.image_url}
              alt="Advertisement"
              className="max-w-full max-h-full object-contain"
            />
            <AdCountdown duration={currentAd.ad_duration} onDone={handleAdDone} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* News ticker */}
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

function AdCountdown({ duration, onDone }: { duration: number; onDone: () => void }) {
  const [remaining, setRemaining] = useState(duration);

  useEffect(() => {
    if (remaining <= 0) { onDone(); return; }
    const t = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [remaining, onDone]);

  return (
    <div className="absolute top-4 right-4 bg-black/70 text-white text-xs font-bold px-3 py-1.5 rounded-full">
      Ad ends in {remaining}s
    </div>
  );
}
