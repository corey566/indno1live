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

export default function DraggableOverlayEditor({
  overlays,
  onPositionChange,
  onSizeChange,
  activeAdId,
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

  const getContainerRect = () => containerRef.current?.getBoundingClientRect();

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
      if (!rect) return;

      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

      if (dragging) {
        const currentOverlay = overlays.find((o) => o.id === dragging.id);
        if (!currentOverlay) return;

        const dxPercent = ((clientX - dragging.startX) / rect.width) * 100;
        const dyPercent = ((clientY - dragging.startY) / rect.height) * 100;

        const maxX = Math.max(
          0,
          100 - (Number(currentOverlay.width) / rect.width) * 100,
        );
        const maxY = Math.max(
          0,
          100 - (Number(currentOverlay.height) / rect.height) * 100,
        );

        const newX = Math.min(Math.max(dragging.origPx + dxPercent, 0), maxX);
        const newY = Math.min(Math.max(dragging.origPy + dyPercent, 0), maxY);

        onPositionChange(dragging.id, newX, newY);
      }

      if (resizing) {
        const dx = clientX - resizing.startX;
        const dy = clientY - resizing.startY;

        const newW = Math.min(
          Math.max(resizing.origW + dx, 40),
          rect.width * 0.95,
        );
        const newH = Math.min(
          Math.max(resizing.origH + dy, 20),
          rect.height * 0.95,
        );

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
    <div className="space-y-2">
      <p className="text-zinc-500 text-xs">
        Drag overlays to reposition them on the video. Use the bottom-right
        handle to resize.
      </p>

      <div
        ref={containerRef}
        className="relative w-full bg-black rounded-xl overflow-hidden select-none touch-none"
        style={{ aspectRatio: "16 / 9" }}
        onClick={() => setSelected(null)}
      >
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-zinc-700 text-center">
            <div className="text-5xl mb-2">▶</div>
            <div className="text-xs uppercase tracking-widest">
              Video Preview Area
            </div>
            <div className="text-xs text-zinc-800 mt-1">
              Drag overlays to reposition
            </div>
          </div>
        </div>

        {activeOverlays.map((overlay) => {
          const isSelected = selected === overlay.id;
          const isActiveAd = overlay.type === "ad" && overlay.id === activeAdId;
          const isVideo = /\.(mp4|webm)(\?|$)/i.test(overlay.image_url);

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
              {isVideo ? (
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

              <div className="absolute -top-5 left-0 text-xs bg-zinc-900/90 px-1.5 py-0.5 rounded text-white whitespace-nowrap pointer-events-none">
                {TYPE_LABELS[overlay.type]} {overlay.type}
                {isActiveAd ? " 🔴 LIVE" : ""}
              </div>

              <div
                className="absolute bottom-0 right-0 w-5 h-5 bg-white/80 rounded-tl cursor-se-resize flex items-center justify-center text-zinc-800 text-xs font-bold"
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
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-zinc-700 text-xs">
              No active overlays — add one below
            </p>
          </div>
        )}
      </div>

      <div className="flex gap-4 text-xs text-zinc-600">
        <span>
          <span className="text-blue-400">—</span> Logo
        </span>
        <span>
          <span className="text-orange-400">—</span> Ad
        </span>
        <span>
          <span className="text-purple-400">—</span> Banner
        </span>
      </div>
    </div>
  );
}
