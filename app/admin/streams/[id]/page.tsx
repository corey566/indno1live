"use client";
import {
  useState,
  useEffect,
  FormEvent,
  use,
  useRef,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DraggableOverlayEditor from "@/components/DraggableOverlayEditor";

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
  display_order: number;
}

interface Stream {
  id: number;
  title: string;
  sport_type: string;
  youtube_url: string;
  team1?: string;
  team2?: string;
  scheduled_at?: string;
  is_live: boolean;
  is_active: boolean;
  ad_active: boolean;
  active_overlay_id?: number | null;
}

const SPORTS = ["cricket", "football", "basketball", "tennis", "other"];
const OVERLAY_TYPES = ["logo", "ad", "banner"];

export default function EditStream({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [stream, setStream] = useState<Stream | null>(null);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const positionSaveTimers = useRef<
    Record<number, ReturnType<typeof setTimeout>>
  >({});

  const [overlayForm, setOverlayForm] = useState({
    type: "logo",
    image_url: "",
    pos_x: 5,
    pos_y: 5,
    width: 140,
    height: 70,
    opacity: 0.95,
    ad_duration: 30,
  });
  const [addingOverlay, setAddingOverlay] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [togglingAd, setTogglingAd] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => {
      if (!r.ok) router.push("/admin/login");
    });
    loadData();
  }, [id, router]);

  async function loadData() {
    setLoading(true);
    try {
      const [streamRes, overlaysRes] = await Promise.all([
        fetch(`/api/streams/${id}`),
        fetch(`/api/admin/streams/${id}/overlays`),
      ]);
      if (!streamRes.ok) {
        router.push("/admin");
        return;
      }
      const streamData = await streamRes.json();
      setStream(streamData.stream);

      if (overlaysRes.ok) {
        const overlaysData = await overlaysRes.json();
        setOverlays(
          (overlaysData.overlays || []).map((o: any) => ({
            ...o,
            pos_x: Number(o.pos_x),
            pos_y: Number(o.pos_y),
            width: Number(o.width),
            height: Number(o.height),
            opacity: Number(o.opacity),
            ad_duration: Number(o.ad_duration),
            display_order: Number(o.display_order),
            is_active: Boolean(o.is_active),
          })),
        );
      }
    } catch {
      setError("Failed to load stream");
    } finally {
      setLoading(false);
    }
  }

  async function saveStream(e: FormEvent) {
    e.preventDefault();
    if (!stream) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/streams/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stream),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setStream(data.stream);
      setSuccess("Saved!");
      setTimeout(() => setSuccess(""), 2000);
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }
  function formatNumber(value: unknown, fallback = "0") {
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(0) : fallback;
  }
  async function uploadFile(file: File) {
    setUploadingFile(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return null;
      }
      return data.url as string;
    } catch {
      setError("Upload failed");
      return null;
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadFile(file);
    if (url) setOverlayForm((f) => ({ ...f, image_url: url }));
  }

  async function addOverlay(e: FormEvent) {
    e.preventDefault();
    if (!overlayForm.image_url) {
      setError("Please provide an image URL or upload a file");
      return;
    }
    setAddingOverlay(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overlays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stream_id: id, ...overlayForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setOverlays((prev) => [...prev, data.overlay]);
      setOverlayForm({
        type: "logo",
        image_url: "",
        pos_x: 5,
        pos_y: 5,
        width: 140,
        height: 70,
        opacity: 0.95,
        ad_duration: 30,
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setError("Network error");
    } finally {
      setAddingOverlay(false);
    }
  }

  const handlePositionChange = useCallback(
    (overlayId: number, pos_x: number, pos_y: number) => {
      setOverlays((prev) =>
        prev.map((o) => (o.id === overlayId ? { ...o, pos_x, pos_y } : o)),
      );
      if (positionSaveTimers.current[overlayId])
        clearTimeout(positionSaveTimers.current[overlayId]);
      positionSaveTimers.current[overlayId] = setTimeout(async () => {
        await fetch(`/api/admin/overlays/${overlayId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pos_x, pos_y }),
        });
      }, 300);
    },
    [],
  );

  const handleSizeChange = useCallback(
    (overlayId: number, width: number, height: number) => {
      setOverlays((prev) =>
        prev.map((o) => (o.id === overlayId ? { ...o, width, height } : o)),
      );
      if (positionSaveTimers.current[overlayId])
        clearTimeout(positionSaveTimers.current[overlayId]);
      positionSaveTimers.current[overlayId] = setTimeout(async () => {
        await fetch(`/api/admin/overlays/${overlayId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ width, height }),
        });
      }, 300);
    },
    [],
  );

  async function deleteOverlay(overlayId: number) {
    if (!confirm("Delete this overlay?")) return;
    if (stream?.active_overlay_id === overlayId) {
      await toggleAd(false, null);
    }
    await fetch(`/api/admin/overlays/${overlayId}`, { method: "DELETE" });
    setOverlays((prev) => prev.filter((o) => o.id !== overlayId));
  }

  async function toggleOverlayActive(overlay: Overlay) {
    const res = await fetch(`/api/admin/overlays/${overlay.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !overlay.is_active }),
    });
    if (res.ok)
      setOverlays((prev) =>
        prev.map((o) =>
          o.id === overlay.id ? { ...o, is_active: !o.is_active } : o,
        ),
      );
  }

  async function toggleAd(active: boolean, overlayId: number | null) {
    if (!stream) return;
    setTogglingAd(true);
    try {
      const res = await fetch(`/api/admin/streams/${id}/ad`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ad_active: active,
          active_overlay_id: overlayId,
        }),
      });
      const data = await res.json();
      if (res.ok)
        setStream((s) =>
          s
            ? {
                ...s,
                ad_active: data.stream.ad_active,
                active_overlay_id: data.stream.active_overlay_id,
              }
            : s,
        );
    } finally {
      setTogglingAd(false);
    }
  }

  if (loading)
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-zinc-500">
        Loading...
      </div>
    );
  if (!stream) return null;

  const adOverlays = overlays.filter((o) => o.type === "ad" && o.is_active);
  const activeAdOverlay = overlays.find(
    (o) => o.id === stream.active_overlay_id,
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur px-6 py-4 flex items-center gap-4 sticky top-0 z-50">
        <Link
          href="/admin"
          className="text-zinc-500 hover:text-white transition-colors text-sm"
        >
          ← Dashboard
        </Link>
        <h1 className="font-black uppercase tracking-widest text-sm">
          Edit Stream
        </h1>
        <div className="ml-auto flex gap-3">
          <Link
            href={`/watch/${id}`}
            target="_blank"
            className="text-xs border border-zinc-700 hover:border-zinc-500 text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors"
          >
            Watch ↗
          </Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 rounded-lg">
            {success}
          </div>
        )}

        {/* Stream Form */}
        <form
          onSubmit={saveStream}
          className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5"
        >
          <h2 className="font-bold uppercase tracking-widest text-xs text-zinc-500">
            Stream Details
          </h2>
          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">
              Title
            </label>
            <input
              type="text"
              value={stream.title}
              onChange={(e) => setStream({ ...stream, title: e.target.value })}
              required
              maxLength={255}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500"
            />
          </div>
          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">
              Sport
            </label>
            <div className="flex gap-2 flex-wrap">
              {SPORTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStream({ ...stream, sport_type: s })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-colors ${stream.sport_type === s ? "border-red-500 bg-red-600/20 text-red-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">
              YouTube URL
            </label>
            <input
              type="url"
              value={stream.youtube_url}
              onChange={(e) =>
                setStream({ ...stream, youtube_url: e.target.value })
              }
              required
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">
                Team 1
              </label>
              <input
                type="text"
                value={stream.team1 || ""}
                onChange={(e) =>
                  setStream({ ...stream, team1: e.target.value })
                }
                maxLength={150}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">
                Team 2
              </label>
              <input
                type="text"
                value={stream.team2 || ""}
                onChange={(e) =>
                  setStream({ ...stream, team2: e.target.value })
                }
                maxLength={150}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">
              Scheduled Date & Time
            </label>
            <input
              type="datetime-local"
              value={
                stream.scheduled_at
                  ? new Date(stream.scheduled_at).toISOString().slice(0, 16)
                  : ""
              }
              onChange={(e) =>
                setStream({ ...stream, scheduled_at: e.target.value })
              }
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex items-center gap-6">
            {[
              { key: "is_live", label: "Live", color: "bg-red-600" },
              { key: "is_active", label: "Active", color: "bg-green-600" },
            ].map(({ key, label, color }) => (
              <label
                key={key}
                className="flex items-center gap-3 cursor-pointer"
              >
                <div
                  onClick={() =>
                    setStream({ ...stream, [key]: !(stream as any)[key] })
                  }
                  className={`w-12 h-6 rounded-full transition-colors relative ${(stream as any)[key] ? color : "bg-zinc-700"}`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${(stream as any)[key] ? "translate-x-7" : "translate-x-1"}`}
                  />
                </div>
                <span className="text-sm font-bold">{label}</span>
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-3 rounded-lg text-sm font-bold uppercase tracking-widest transition-colors"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        {/* Ad Control Panel */}
        <div
          className={`border rounded-xl p-6 space-y-4 transition-colors ${stream.ad_active ? "bg-orange-900/20 border-orange-600/50" : "bg-zinc-900 border-zinc-800"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold uppercase tracking-widest text-xs text-zinc-500">
                Ad Control
              </h2>
              {stream.ad_active && activeAdOverlay && (
                <p className="text-orange-400 text-xs mt-1">
                  🔴 Ad is live on all viewer screens
                </p>
              )}
            </div>
            {stream.ad_active && (
              <button
                onClick={() => toggleAd(false, null)}
                disabled={togglingAd}
                className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                ⏹ Stop Ad
              </button>
            )}
          </div>

          {adOverlays.length === 0 ? (
            <p className="text-zinc-600 text-sm">
              Add an ad overlay below to enable ad controls.
            </p>
          ) : (
            <div className="grid gap-2">
              {adOverlays.map((ad) => {
                const isActive =
                  stream.active_overlay_id === ad.id && stream.ad_active;
                return (
                  <div
                    key={ad.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${isActive ? "border-orange-500 bg-orange-500/10" : "border-zinc-700 bg-zinc-800/50"}`}
                  >
                    <div className="w-16 h-10 bg-zinc-700 rounded overflow-hidden shrink-0">
                      {ad.image_url.match(/\.(mp4|webm)/i) ? (
                        <video
                          src={ad.image_url}
                          className="w-full h-full object-cover"
                          muted
                        />
                      ) : (
                        <img
                          src={ad.image_url}
                          alt="Ad"
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-zinc-400 truncate">
                        {ad.image_url.split("/").pop()}
                      </div>
                      <div className="text-xs text-zinc-600">
                        {ad.ad_duration}s loop · {ad.width}×{ad.height}px
                      </div>
                    </div>
                    {isActive ? (
                      <div className="flex items-center gap-1 text-orange-400 text-xs font-bold">
                        <span className="animate-pulse">●</span> ON AIR
                      </div>
                    ) : (
                      <button
                        onClick={() => toggleAd(true, ad.id)}
                        disabled={togglingAd}
                        className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                      >
                        ▶ Start Ad
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Drag-and-drop Overlay Editor */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="font-bold uppercase tracking-widest text-xs text-zinc-500">
            Overlay Editor
          </h2>
          <DraggableOverlayEditor
            overlays={overlays}
            onPositionChange={handlePositionChange}
            onSizeChange={handleSizeChange}
            activeAdId={stream.active_overlay_id || null}
            youtubeUrl={stream.youtube_url}
          />

          {/* Overlay list */}
          {overlays.length > 0 && (
            <div className="space-y-2 mt-2">
              {overlays.map((o) => (
                <div
                  key={o.id}
                  className={`rounded-lg border transition-colors ${o.is_active ? "border-zinc-700 bg-zinc-800/50" : "border-zinc-800 bg-zinc-900/30"}`}
                >
                  <div className="flex items-center gap-3 p-3">
                    <div className={`w-12 h-8 bg-zinc-700 rounded overflow-hidden shrink-0 ${!o.is_active ? "opacity-40" : ""}`}>
                      {o.image_url.match(/\.(mp4|webm)/i) ? (
                        <video src={o.image_url} className="w-full h-full object-cover" muted />
                      ) : (
                        <img src={o.image_url} alt="" className="w-full h-full object-contain" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-black uppercase px-2 py-0.5 rounded ${o.type === "ad" ? "bg-orange-600/20 text-orange-400" : o.type === "logo" ? "bg-blue-600/20 text-blue-400" : "bg-purple-600/20 text-purple-400"}`}>
                          {o.type}
                        </span>
                        {!o.is_active && (
                          <span className="text-xs text-zinc-600 uppercase font-bold">hidden</span>
                        )}
                        <span className="text-xs text-zinc-500">
                          {formatNumber(o.pos_x)}%, {formatNumber(o.pos_y)}%
                        </span>
                        <span className="text-xs text-zinc-600">
                          {o.width}×{o.height}px
                        </span>
                      </div>
                      <div className="text-xs text-zinc-600 truncate mt-0.5">
                        {o.image_url.split("/").pop()}
                      </div>
                    </div>
                    <button
                      onClick={() => toggleOverlayActive(o)}
                      className={`shrink-0 text-xs px-2 py-1 rounded border transition-colors font-bold ${o.is_active ? "border-zinc-600 text-zinc-400 hover:border-red-600 hover:text-red-400" : "border-green-700 text-green-500 hover:border-green-500"}`}
                    >
                      {o.is_active ? "Hide" : "Show"}
                    </button>
                    <button
                      onClick={() => deleteOverlay(o.id)}
                      className="shrink-0 text-xs px-2 py-1 rounded border border-zinc-800 text-zinc-600 hover:border-red-900 hover:text-red-500 transition-colors"
                    >
                      Del
                    </button>
                  </div>
                  {/* Opacity slider */}
                  <div className="px-3 pb-3 flex items-center gap-3">
                    <span className="text-xs text-zinc-600 w-14 shrink-0">Opacity</span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={o.opacity}
                      onChange={(e) => {
                        const newOpacity = parseFloat(e.target.value);
                        setOverlays((prev) => prev.map((ov) => ov.id === o.id ? { ...ov, opacity: newOpacity } : ov));
                        if (positionSaveTimers.current[o.id]) clearTimeout(positionSaveTimers.current[o.id]);
                        positionSaveTimers.current[o.id] = setTimeout(() => {
                          fetch(`/api/admin/overlays/${o.id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ opacity: newOpacity }),
                          });
                        }, 300);
                      }}
                      className="flex-1 h-1.5 accent-orange-500"
                    />
                    <span className="text-xs text-zinc-400 w-8 text-right">{Math.round(o.opacity * 100)}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add overlay form */}
          <form
            onSubmit={addOverlay}
            className="border border-zinc-800 rounded-lg p-4 space-y-4 mt-4"
          >
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
              Add Overlay
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {OVERLAY_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setOverlayForm({ ...overlayForm, type: t })}
                  className={`py-2 rounded-lg text-xs font-bold capitalize border transition-colors ${overlayForm.type === t ? "border-red-500 bg-red-600/20 text-red-400" : "border-zinc-700 text-zinc-400"}`}
                >
                  {t === "ad"
                    ? "📢 Ad"
                    : t === "logo"
                      ? "🏷️ Logo"
                      : "🖼️ Banner"}
                </button>
              ))}
            </div>

            {/* Upload or URL */}
            <div>
              <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">
                Media (Image / GIF / Video)
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFile}
                  className="shrink-0 bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors flex items-center gap-1"
                >
                  {uploadingFile ? "Uploading..." : "⬆ Upload"}
                </button>
                <input
                  type="text"
                  value={overlayForm.image_url}
                  onChange={(e) =>
                    setOverlayForm({
                      ...overlayForm,
                      image_url: e.target.value,
                    })
                  }
                  placeholder="or paste URL..."
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/mp4,video/webm"
                className="hidden"
                onChange={handleFileChange}
              />
              {overlayForm.image_url && (
                <div className="mt-2 h-16 bg-zinc-800 rounded-lg overflow-hidden">
                  {overlayForm.image_url.match(/\.(mp4|webm)/i) ? (
                    <video
                      src={overlayForm.image_url}
                      className="h-full mx-auto object-contain"
                      muted
                    />
                  ) : (
                    <img
                      src={overlayForm.image_url}
                      alt="Preview"
                      className="h-full mx-auto object-contain"
                    />
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">
                  Width (px)
                </label>
                <input
                  type="number"
                  value={overlayForm.width}
                  onChange={(e) =>
                    setOverlayForm({
                      ...overlayForm,
                      width: parseInt(e.target.value),
                    })
                  }
                  min={20}
                  max={800}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">
                  Height (px)
                </label>
                <input
                  type="number"
                  value={overlayForm.height}
                  onChange={(e) =>
                    setOverlayForm({
                      ...overlayForm,
                      height: parseInt(e.target.value),
                    })
                  }
                  min={10}
                  max={600}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">
                  Opacity (0–1)
                </label>
                <input
                  type="number"
                  value={overlayForm.opacity}
                  onChange={(e) =>
                    setOverlayForm({
                      ...overlayForm,
                      opacity: parseFloat(e.target.value),
                    })
                  }
                  min={0}
                  max={1}
                  step={0.05}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                />
              </div>
              {overlayForm.type === "ad" && (
                <div>
                  <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">
                    Loop Duration (s)
                  </label>
                  <input
                    type="number"
                    value={overlayForm.ad_duration}
                    onChange={(e) =>
                      setOverlayForm({
                        ...overlayForm,
                        ad_duration: parseInt(e.target.value),
                      })
                    }
                    min={1}
                    max={300}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={addingOverlay || uploadingFile}
              className="w-full border border-red-600 hover:bg-red-600/20 disabled:opacity-50 text-red-400 py-2 rounded-lg text-sm font-bold uppercase tracking-widest transition-colors"
            >
              {addingOverlay ? "Adding..." : "+ Add Overlay"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
