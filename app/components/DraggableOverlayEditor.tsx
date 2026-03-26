"use client";
import React, { useRef, useState, useCallback, useEffect } from "react";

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
  is_active: boolean;
}

interface Props {
  overlays: Overlay[];
  onPositionChange: (id: number, pos_x: number, pos_y: number) => void;
  onSizeChange: (id: number, width: number, height: number) => void;
  activeAdId: number | null;
  youtubeUrl?: string;
}

const TYPE_COLORS = {
  logo: "border-blue-400",
  ad: "border-orange-400",
  banner: "border-purple-400",
};

const TYPE_LABELS = {
  logo: "🏷️ Logo",
  ad: "📢 Ad",
  banner: "🖼️ Banner",
};

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.slice(1);
    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
}

export default function DraggableOverlayEditor({
  overlays,
  onPositionChange,
  onSizeChange,
  activeAdId,
  youtubeUrl,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [dragging, setDragging] = useState<{
    id: number;
    startX: number;
    startY: number;
    origPx: number;
    origPy: number;
  } | null>(null);

  const [resizing, setResizing] = useState<{
    id: number;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const [selected, setSelected] = useState<number | null>(null);
  const [showStream, setShowStream] = useState(true);

  const getContainerRect = () => containerRef.current?.getBoundingClientRect();

  const videoId = extractYouTubeId(youtubeUrl || "");
  const embedUrl = videoId
    ? `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&modestbranding=1&rel=0&controls=0`
    : null;

  const handleDragStart = useCallback(
    (e: React.MouseEvent | React.TouchEvent, overlay: Overlay) => {
      e.preventDefault();
      e.stopPropagation();

      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

      setSelected(overlay.id);
      setDragging({
        id: overlay.id,
        startX: clientX,
        startY: clientY,
        origPx: Number(overlay.pos_x),
        origPy: Number(overlay.pos_y),
      });
    },
    [],
  );

  const handleResizeStart = useCallback(
    (e: React.MouseEvent | React.TouchEvent, overlay: Overlay) => {
      e.preventDefault();
      e.stopPropagation();

      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

      setSelected(overlay.id);
      setResizing({
        id: overlay.id,
        startX: clientX,
        startY: clientY,
        origW: Number(overlay.width),
        origH: Number(overlay.height),
      });
    },
    [],
  );

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if ("touches" in e) e.preventDefault();

      const rect = getContainerRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;

      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

      if (dragging) {
        const currentOverlay = overlays.find((o) => o.id === dragging.id);
        if (!currentOverlay) return;

        const dxPercent = ((clientX - dragging.startX) / rect.width) * 100;
        const dyPercent = ((clientY - dragging.startY) / rect.height) * 100;

        const overlayWidthPct = (Number(currentOverlay.width) / rect.width) * 100;
        const overlayHeightPct = (Number(currentOverlay.height) / rect.height) * 100;

        const maxX = Math.max(0, 100 - overlayWidthPct);
        const maxY = Math.max(0, 100 - overlayHeightPct);

        const newX = Math.min(Math.max(dragging.origPx + dxPercent, 0), maxX);
        const newY = Math.min(Math.max(dragging.origPy + dyPercent, 0), maxY);

        onPositionChange(dragging.id, newX, newY);
      }

      if (resizing) {
        const dx = clientX - resizing.startX;
        const dy = clientY - resizing.startY;

        const newW = Math.min(Math.max(resizing.origW + dx, 40), rect.width * 0.95);
        const newH = Math.min(Math.max(resizing.origH + dy, 20), rect.height * 0.95);

        onSizeChange(resizing.id, Math.round(newW), Math.round(newH));
      }
    };

    const handleUp = () => {
      setDragging(null);
      setResizing(null);
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleUp);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleUp);
    };
  }, [dragging, resizing, overlays, onPositionChange, onSizeChange]);

  const activeOverlays = overlays.filter((o) => o.is_active);

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-zinc-400 text-xs">
          Drag overlays anywhere on the preview to reposition. Use the ↘ handle to resize.
        </p>
        {embedUrl && (
          <button
            type="button"
            onClick={() => setShowStream((v) => !v)}
            className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors ${
              showStream
                ? "bg-red-600/20 border-red-600/50 text-red-400"
                : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white"
            }`}
          >
            {showStream ? "▶ Stream ON" : "▶ Stream OFF"}
          </button>
        )}
      </div>

      {/* Editor canvas */}
      <div
        ref={containerRef}
        className="relative w-full rounded-xl overflow-hidden select-none touch-none border border-zinc-700"
        style={{
          aspectRatio: "16 / 9",
          background: "#000",
          minHeight: "200px",
        }}
        onClick={() => setSelected(null)}
      >
        {/* YouTube iframe (pointer-events-none so drag still works) */}
        {embedUrl && showStream ? (
          <iframe
            src={embedUrl}
            title="Stream Preview"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            className="absolute inset-0 w-full h-full"
            style={{ pointerEvents: "none" }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-zinc-700 text-5xl mb-2">▶</div>
              <div className="text-zinc-600 text-xs uppercase tracking-widest">
                {embedUrl ? "Stream hidden" : "Video Preview Area"}
              </div>
            </div>
          </div>
        )}

        {/* Transparent capture layer — prevents iframe from eating mouse events */}
        <div className="absolute inset-0" style={{ zIndex: 10 }} />

        {/* Active overlays */}
        {activeOverlays.map((overlay) => {
          const isSelected = selected === overlay.id;
          const isActiveAd = overlay.type === "ad" && overlay.id === activeAdId;
          const isVideoFile = /\.(mp4|webm)(\?|$)/i.test(overlay.image_url);

          return (
            <div
              key={overlay.id}
              className={`absolute group cursor-grab active:cursor-grabbing border-2 rounded transition-shadow touch-none ${
                TYPE_COLORS[overlay.type]
              } ${
                isSelected
                  ? "shadow-[0_0_0_2px_white] border-solid"
                  : "border-dashed hover:border-solid"
              } ${isActiveAd ? "ring-2 ring-orange-400" : ""}`}
              style={{
                left: `${Number(overlay.pos_x)}%`,
                top: `${Number(overlay.pos_y)}%`,
                width: `${Number(overlay.width)}px`,
                height: `${Number(overlay.height)}px`,
                opacity: Number(overlay.opacity),
                zIndex: isSelected ? 30 : 20,
              }}
              onMouseDown={(e) => handleDragStart(e, overlay)}
              onTouchStart={(e) => handleDragStart(e, overlay)}
              onClick={(e) => {
                e.stopPropagation();
                setSelected(overlay.id);
              }}
            >
              {isVideoFile ? (
                <video
                  src={overlay.image_url}
                  className="w-full h-full object-contain pointer-events-none"
                  muted
                  loop
                  autoPlay
                  playsInline
                  draggable={false}
                />
              ) : (
                <img
                  src={overlay.image_url}
                  alt={overlay.type}
                  className="w-full h-full object-contain pointer-events-none"
                  draggable={false}
                />
              )}

              {/* Label */}
              <div className="absolute -top-6 left-0 text-xs bg-zinc-900/95 px-2 py-0.5 rounded text-white whitespace-nowrap pointer-events-none border border-zinc-700">
                {TYPE_LABELS[overlay.type]}
                {isActiveAd ? " 🔴 LIVE" : ""}
              </div>

              {/* Resize handle */}
              <div
                className="absolute bottom-0 right-0 w-5 h-5 bg-white/90 rounded-tl cursor-se-resize flex items-center justify-center text-zinc-900 text-xs font-bold hover:bg-white transition-colors"
                style={{ zIndex: 31 }}
                onMouseDown={(e) => handleResizeStart(e, overlay)}
                onTouchStart={(e) => handleResizeStart(e, overlay)}
                title="Drag to resize"
              >
                ↘
              </div>
            </div>
          );
        })}

        {activeOverlays.length === 0 && (
          <div className="absolute inset-0 flex items-end justify-center pb-4 pointer-events-none" style={{ zIndex: 15 }}>
            <p className="text-zinc-500 text-xs bg-black/60 px-3 py-1 rounded-full">
              No active overlays — add one below
            </p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-xs text-zinc-500">
        <span><span className="text-blue-400 font-bold">—</span> Logo</span>
        <span><span className="text-orange-400 font-bold">—</span> Ad</span>
        <span><span className="text-purple-400 font-bold">—</span> Banner</span>
        {activeAdId && <span className="text-orange-400 font-bold animate-pulse">● Ad is live</span>}
      </div>
    </div>
  );
}
