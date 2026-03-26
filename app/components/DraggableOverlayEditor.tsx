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
}

const TYPE_COLORS = {
  logo: "border-blue-500",
  ad: "border-orange-500",
  banner: "border-purple-500",
};

const TYPE_LABELS = {
  logo: "🏷️",
  ad: "📢",
  banner: "🖼️",
};

export default function DraggableOverlayEditor({ overlays, onPositionChange, onSizeChange, activeAdId }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{ id: number; startX: number; startY: number; origPx: number; origPy: number } | null>(null);
  const [resizing, setResizing] = useState<{ id: number; startX: number; startY: number; origW: number; origH: number } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const getContainerRect = () => containerRef.current?.getBoundingClientRect();

  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent, overlay: Overlay) => {
    e.preventDefault();
    e.stopPropagation();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    setSelected(overlay.id);
    setDragging({ id: overlay.id, startX: clientX, startY: clientY, origPx: overlay.pos_x, origPy: overlay.pos_y });
  }, []);

  const handleResizeStart = useCallback((e: React.MouseEvent | React.TouchEvent, overlay: Overlay) => {
    e.preventDefault();
    e.stopPropagation();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    setResizing({ id: overlay.id, startX: clientX, startY: clientY, origW: overlay.width, origH: overlay.height });
  }, []);

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
      const rect = getContainerRect();
      if (!rect) return;

      if (dragging) {
        const dx = ((clientX - dragging.startX) / rect.width) * 100;
        const dy = ((clientY - dragging.startY) / rect.height) * 100;
        const newX = Math.min(Math.max(dragging.origPx + dx, 0), 90);
        const newY = Math.min(Math.max(dragging.origPy + dy, 0), 90);
        onPositionChange(dragging.id, newX, newY);
      }

      if (resizing) {
        const dx = clientX - resizing.startX;
        const dy = clientY - resizing.startY;
        const newW = Math.min(Math.max(resizing.origW + dx, 40), rect.width * 0.9);
        const newH = Math.min(Math.max(resizing.origH + dy, 20), rect.height * 0.9);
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
  }, [dragging, resizing, onPositionChange, onSizeChange]);

  const activeOverlays = overlays.filter((o) => o.is_active);

  return (
    <div className="space-y-2">
      <p className="text-zinc-500 text-xs">Drag overlays to reposition them on the video. Use the ↔ handle to resize.</p>

      <div
        ref={containerRef}
        className="relative w-full bg-black rounded-xl overflow-hidden select-none"
        style={{ aspectRatio: "16/9" }}
        onClick={() => setSelected(null)}
      >
        {/* Video frame mockup */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-zinc-700 text-center">
            <div className="text-5xl mb-2">▶</div>
            <div className="text-xs uppercase tracking-widest">Video Preview Area</div>
            <div className="text-xs text-zinc-800 mt-1">Drag overlays below to reposition</div>
          </div>
        </div>

        {/* Overlays */}
        {activeOverlays.map((overlay) => {
          const isSelected = selected === overlay.id;
          const isActiveAd = overlay.type === "ad" && overlay.id === activeAdId;
          const isVideo = overlay.image_url.match(/\.(mp4|webm)(\?|$)/i);

          return (
            <div
              key={overlay.id}
              className={`absolute group cursor-grab active:cursor-grabbing border-2 rounded transition-shadow ${
                TYPE_COLORS[overlay.type]
              } ${isSelected ? "shadow-[0_0_0_2px_white]" : "border-dashed hover:border-solid"} ${
                isActiveAd ? "ring-2 ring-orange-400" : ""
              }`}
              style={{
                left: `${overlay.pos_x}%`,
                top: `${overlay.pos_y}%`,
                width: overlay.width,
                height: overlay.height,
                opacity: overlay.opacity,
                zIndex: isSelected ? 30 : 20,
              }}
              onMouseDown={(e) => handleDragStart(e, overlay)}
              onTouchStart={(e) => handleDragStart(e, overlay)}
              onClick={(e) => { e.stopPropagation(); setSelected(overlay.id); }}
            >
              {/* Media */}
              {isVideo ? (
                <video src={overlay.image_url} className="w-full h-full object-contain" muted loop autoPlay />
              ) : (
                <img src={overlay.image_url} alt={overlay.type} className="w-full h-full object-contain pointer-events-none" />
              )}

              {/* Type badge */}
              <div className="absolute -top-5 left-0 text-xs bg-zinc-900/90 px-1.5 py-0.5 rounded text-white whitespace-nowrap pointer-events-none">
                {TYPE_LABELS[overlay.type]} {overlay.type}{isActiveAd ? " 🔴 LIVE" : ""}
              </div>

              {/* Resize handle (bottom-right) */}
              <div
                className="absolute bottom-0 right-0 w-5 h-5 bg-white/80 rounded-tl cursor-se-resize flex items-center justify-center text-zinc-800 text-xs font-bold"
                onMouseDown={(e) => handleResizeStart(e, overlay)}
                onTouchStart={(e) => handleResizeStart(e, overlay)}
                title="Drag to resize"
              >
                ↔
              </div>
            </div>
          );
        })}

        {activeOverlays.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-zinc-700 text-xs">No active overlays — add one below</p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-xs text-zinc-600">
        <span><span className="text-blue-400">—</span> Logo</span>
        <span><span className="text-orange-400">—</span> Ad</span>
        <span><span className="text-purple-400">—</span> Banner</span>
      </div>
    </div>
  );
}
