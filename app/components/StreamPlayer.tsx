"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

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

interface StreamPlayerProps {
  stream: Stream;
  overlays: Overlay[];
  newsText?: string;
  pollInterval?: number;
}

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.slice(1);
    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
}

function isVideo(url: string) {
  return /\.(mp4|webm)(\?|$)/i.test(url);
}

export default function StreamPlayer({ stream: initialStream, overlays: initialOverlays, newsText, pollInterval = 2000 }: StreamPlayerProps) {
  const [mounted, setMounted] = useState(false);
  const [stream, setStream] = useState(initialStream);
  const [overlays, setOverlays] = useState(initialOverlays);
  const [adCountdown, setAdCountdown] = useState<number | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { setMounted(true); }, []);

  // Poll for live ad state changes
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/streams/${stream.id}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        setStream(data.stream);
        setOverlays(data.overlays);
      } catch {}
    };

    const interval = setInterval(poll, pollInterval);
    return () => clearInterval(interval);
  }, [stream.id, pollInterval]);

  // Manage ad countdown
  const activeAd = useMemo(() => {
    if (!stream.ad_active || !stream.active_overlay_id) return null;
    return overlays.find((o) => o.id === stream.active_overlay_id && o.type === "ad") || null;
  }, [stream.ad_active, stream.active_overlay_id, overlays]);

  useEffect(() => {
    if (activeAd) {
      setAdCountdown(activeAd.ad_duration);
      if (countdownRef.current) clearInterval(countdownRef.current);
      countdownRef.current = setInterval(() => {
        setAdCountdown((prev) => {
          if (prev === null || prev <= 1) return activeAd.ad_duration;
          return prev - 1;
        });
      }, 1000);
    } else {
      setAdCountdown(null);
      if (countdownRef.current) clearInterval(countdownRef.current);
    }
    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
  }, [activeAd]);

  const logos = useMemo(() => overlays.filter((o) => o.type === "logo" && o.id !== stream.active_overlay_id), [overlays, stream.active_overlay_id]);
  const banners = useMemo(() => overlays.filter((o) => o.type === "banner"), [overlays]);

  const videoId = extractYouTubeId(stream.youtube_url);
  const embedUrl = videoId
    ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&modestbranding=1&rel=0&controls=0&showinfo=0&iv_load_policy=3&cc_load_policy=0&disablekb=1&fs=0&playsinline=1`
    : null;

  const newsDuration = Math.trunc((newsText || "").length * 0.25) || 20;

  if (!mounted) return (
    <div className="aspect-video w-full rounded-2xl animate-pulse border border-amber-900/20"
      style={{ background: 'linear-gradient(135deg, #1a0a03, #2a1005)' }} />
  );

  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-black aspect-video shadow-2xl border border-amber-900/20">
      {/* YouTube iframe — oversized by 10% and centered so YouTube branding at edges is clipped out */}
      {embedUrl ? (
        <iframe
          src={embedUrl}
          title={stream.title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          style={{ position: 'absolute', top: '-5%', left: '-5%', width: '110%', height: '110%', border: 'none', pointerEvents: 'none' }}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-amber-300/30 text-sm">
          Invalid YouTube URL
        </div>
      )}

      {/* Logo overlays */}
      {logos.map((logo) => (
        <div
          key={logo.id}
          className="absolute z-20 pointer-events-none"
          style={{ left: `${logo.pos_x}%`, top: `${logo.pos_y}%`, opacity: logo.opacity }}
        >
          {isVideo(logo.image_url) ? (
            <video src={logo.image_url} width={logo.width} height={logo.height} autoPlay muted loop
              style={{ width: logo.width, height: logo.height, objectFit: "contain" }} />
          ) : (
            <img src={logo.image_url} alt="Logo" style={{ width: logo.width, height: logo.height, objectFit: "contain" }} />
          )}
        </div>
      ))}

      {/* Banner overlays */}
      {banners.map((banner) => (
        <div
          key={banner.id}
          className="absolute z-20 pointer-events-none"
          style={{ left: `${banner.pos_x}%`, top: `${banner.pos_y}%`, opacity: banner.opacity }}
        >
          {isVideo(banner.image_url) ? (
            <video src={banner.image_url} width={banner.width} height={banner.height} autoPlay muted loop
              style={{ width: banner.width, height: banner.height, objectFit: "contain" }} />
          ) : (
            <img src={banner.image_url} alt="Banner" style={{ width: banner.width, height: banner.height, objectFit: "contain" }} />
          )}
        </div>
      ))}

      {/* Live badge */}
      {stream.is_live && !activeAd && (
        <div className="absolute top-3 left-3 z-30 pointer-events-none">
          <span className="flex items-center gap-1 bg-red-600 text-white text-xs font-black uppercase px-2.5 py-1 rounded-full shadow-lg shadow-red-900/50">
            <span className="animate-pulse">●</span> LIVE
          </span>
        </div>
      )}

      {/* Full-screen Ad overlay */}
      <AnimatePresence>
        {activeAd && (
          <motion.div
            key={`ad-${activeAd.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-black"
            style={{ opacity: activeAd.opacity }}
          >
            {isVideo(activeAd.image_url) ? (
              <video
                src={activeAd.image_url}
                style={{ width: activeAd.width || "100%", height: activeAd.height || "100%", objectFit: "contain" }}
                autoPlay muted loop
              />
            ) : (
              <img
                src={activeAd.image_url}
                alt="Advertisement"
                style={{
                  width: activeAd.width < 200 ? "100%" : activeAd.width,
                  maxWidth: "100%",
                  maxHeight: "100%",
                  objectFit: "contain"
                }}
              />
            )}
            {adCountdown !== null && (
              <div className="absolute top-4 right-4 bg-black/80 text-white text-xs font-bold px-3 py-1.5 rounded-full border border-white/10">
                Ad ends in {adCountdown}s
              </div>
            )}
            <div className="absolute top-4 left-4 flex items-center gap-1 bg-gradient-to-r from-amber-600 to-orange-600 text-white text-xs font-black uppercase px-2.5 py-1 rounded-full shadow-lg">
              <span className="animate-pulse">●</span> AD
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* News ticker */}
      {newsText && !activeAd && (
        <div className="absolute bottom-0 left-0 w-full z-30 pointer-events-none">
          <div className="flex items-stretch" style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', borderTop: '1px solid rgba(180,83,9,0.4)' }}>
            <div className="text-white px-4 py-1.5 flex items-center justify-center font-black italic uppercase text-xs tracking-tighter whitespace-nowrap"
              style={{ background: 'linear-gradient(to right, #b45309, #c2410c)' }}>
              <span className="animate-pulse mr-2">●</span> LIVE
            </div>
            <div className="flex-1 py-1.5 overflow-hidden whitespace-nowrap flex items-center">
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: "-100%" }}
                transition={{ repeat: Infinity, duration: newsDuration, ease: "linear" }}
                className="inline-block text-amber-100 font-bold text-sm uppercase px-4"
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
