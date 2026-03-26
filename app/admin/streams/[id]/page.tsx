"use client";
import { useState, useEffect, FormEvent, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Overlay {
  id: number;
  type: "logo" | "ad" | "banner";
  image_url: string;
  position: string;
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
}

const SPORTS = ["cricket", "football", "basketball", "tennis", "other"];
const POSITIONS = ["top-left", "top-right", "bottom-left", "bottom-right", "center"];
const OVERLAY_TYPES = ["logo", "ad", "banner"];

export default function EditStream({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [stream, setStream] = useState<Stream | null>(null);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [overlayForm, setOverlayForm] = useState({
    type: "logo",
    image_url: "",
    position: "top-left",
    width: 120,
    height: 60,
    opacity: 0.9,
    ad_duration: 30,
  });
  const [addingOverlay, setAddingOverlay] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => {
      if (!r.ok) router.push("/admin/login");
    });
    loadData();
  }, [id, router]);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch(`/api/streams/${id}`);
      if (!res.ok) { router.push("/admin"); return; }
      const data = await res.json();
      setStream(data.stream);
      setOverlays(data.overlays);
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
      if (!res.ok) { setError(data.error); return; }
      setStream(data.stream);
      setSuccess("Saved successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function addOverlay(e: FormEvent) {
    e.preventDefault();
    setAddingOverlay(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overlays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stream_id: id, ...overlayForm }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setOverlays((prev) => [...prev, data.overlay]);
      setOverlayForm({ type: "logo", image_url: "", position: "top-left", width: 120, height: 60, opacity: 0.9, ad_duration: 30 });
    } catch {
      setError("Network error");
    } finally {
      setAddingOverlay(false);
    }
  }

  async function deleteOverlay(overlayId: number) {
    if (!confirm("Delete this overlay?")) return;
    await fetch(`/api/admin/overlays/${overlayId}`, { method: "DELETE" });
    setOverlays((prev) => prev.filter((o) => o.id !== overlayId));
  }

  async function toggleOverlay(overlay: Overlay) {
    const res = await fetch(`/api/admin/overlays/${overlay.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !overlay.is_active }),
    });
    if (res.ok) {
      setOverlays((prev) =>
        prev.map((o) => (o.id === overlay.id ? { ...o, is_active: !o.is_active } : o))
      );
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-zinc-500">Loading...</div>
  );
  if (!stream) return null;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur px-6 py-4 flex items-center gap-4 sticky top-0 z-50">
        <Link href="/admin" className="text-zinc-500 hover:text-white transition-colors text-sm">← Dashboard</Link>
        <h1 className="font-black uppercase tracking-widest text-sm">Edit Stream</h1>
        <div className="ml-auto flex gap-3">
          <Link href={`/watch/${id}`} target="_blank" className="text-xs border border-zinc-700 hover:border-zinc-500 text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors">
            Watch ↗
          </Link>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg">{error}</div>}
        {success && <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 rounded-lg">{success}</div>}

        {/* Stream Form */}
        <form onSubmit={saveStream} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
          <h2 className="font-bold uppercase tracking-widest text-xs text-zinc-500">Stream Details</h2>

          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">Title</label>
            <input type="text" value={stream.title} onChange={(e) => setStream({ ...stream, title: e.target.value })} required maxLength={255}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
          </div>

          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">Sport</label>
            <div className="flex gap-2 flex-wrap">
              {SPORTS.map((s) => (
                <button key={s} type="button" onClick={() => setStream({ ...stream, sport_type: s })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors border ${stream.sport_type === s ? "border-red-500 bg-red-600/20 text-red-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">YouTube URL</label>
            <input type="url" value={stream.youtube_url} onChange={(e) => setStream({ ...stream, youtube_url: e.target.value })} required
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">Team 1</label>
              <input type="text" value={stream.team1 || ""} onChange={(e) => setStream({ ...stream, team1: e.target.value })} maxLength={150}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
            </div>
            <div>
              <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">Team 2</label>
              <input type="text" value={stream.team2 || ""} onChange={(e) => setStream({ ...stream, team2: e.target.value })} maxLength={150}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-2">Scheduled Date & Time</label>
            <input type="datetime-local" value={stream.scheduled_at ? new Date(stream.scheduled_at).toISOString().slice(0, 16) : ""}
              onChange={(e) => setStream({ ...stream, scheduled_at: e.target.value })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <div onClick={() => setStream({ ...stream, is_live: !stream.is_live })}
                className={`w-12 h-6 rounded-full transition-colors relative ${stream.is_live ? "bg-red-600" : "bg-zinc-700"}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${stream.is_live ? "translate-x-7" : "translate-x-1"}`} />
              </div>
              <span className="text-sm font-bold">Live</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <div onClick={() => setStream({ ...stream, is_active: !stream.is_active })}
                className={`w-12 h-6 rounded-full transition-colors relative ${stream.is_active ? "bg-green-600" : "bg-zinc-700"}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${stream.is_active ? "translate-x-7" : "translate-x-1"}`} />
              </div>
              <span className="text-sm font-bold">Active</span>
            </label>
          </div>

          <button type="submit" disabled={saving}
            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-3 rounded-lg text-sm font-bold uppercase tracking-widest transition-colors">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        {/* Overlays */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
          <h2 className="font-bold uppercase tracking-widest text-xs text-zinc-500">Overlays (Logo / Ads / Banners)</h2>

          {/* Existing overlays */}
          {overlays.length === 0 ? (
            <div className="text-center py-6 text-zinc-600 text-sm border border-dashed border-zinc-800 rounded-lg">
              No overlays yet — add a logo, ad, or banner below
            </div>
          ) : (
            <div className="space-y-2">
              {overlays.map((o) => (
                <div key={o.id} className={`flex items-center gap-3 p-3 rounded-lg border ${o.is_active ? "border-zinc-700 bg-zinc-800/50" : "border-zinc-800 bg-zinc-900 opacity-50"}`}>
                  <div className="w-12 h-8 bg-zinc-700 rounded overflow-hidden shrink-0">
                    <img src={o.image_url} alt="" className="w-full h-full object-contain" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-black uppercase px-2 py-0.5 rounded ${o.type === "ad" ? "bg-orange-600/20 text-orange-400" : o.type === "logo" ? "bg-blue-600/20 text-blue-400" : "bg-purple-600/20 text-purple-400"}`}>
                        {o.type}
                      </span>
                      <span className="text-xs text-zinc-500">{o.position}</span>
                      {o.type === "ad" && <span className="text-xs text-zinc-600">{o.ad_duration}s</span>}
                    </div>
                    <div className="text-xs text-zinc-600 truncate mt-0.5">{o.image_url}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => toggleOverlay(o)} className={`text-xs px-2 py-1 rounded border ${o.is_active ? "border-zinc-600 text-zinc-400 hover:border-red-600 hover:text-red-400" : "border-green-800 text-green-600 hover:border-green-500"} transition-colors`}>
                      {o.is_active ? "Hide" : "Show"}
                    </button>
                    <button onClick={() => deleteOverlay(o.id)} className="text-xs px-2 py-1 rounded border border-zinc-800 text-zinc-600 hover:border-red-900 hover:text-red-500 transition-colors">
                      Del
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add overlay form */}
          <form onSubmit={addOverlay} className="border border-zinc-800 rounded-lg p-4 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Add Overlay</h3>

            <div className="grid grid-cols-3 gap-2">
              {OVERLAY_TYPES.map((t) => (
                <button key={t} type="button" onClick={() => setOverlayForm({ ...overlayForm, type: t })}
                  className={`py-2 rounded-lg text-xs font-bold capitalize border transition-colors ${overlayForm.type === t ? "border-red-500 bg-red-600/20 text-red-400" : "border-zinc-700 text-zinc-400"}`}>
                  {t === "ad" ? "📢 Ad" : t === "logo" ? "🏷️ Logo" : "🖼️ Banner"}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">Image URL *</label>
              <input type="url" value={overlayForm.image_url} onChange={(e) => setOverlayForm({ ...overlayForm, image_url: e.target.value })} required
                placeholder="https://example.com/logo.png"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
            </div>

            {overlayForm.type !== "ad" && (
              <div>
                <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">Position</label>
                <div className="grid grid-cols-3 gap-2">
                  {POSITIONS.map((p) => (
                    <button key={p} type="button" onClick={() => setOverlayForm({ ...overlayForm, position: p })}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-colors ${overlayForm.position === p ? "border-red-500 bg-red-600/20 text-red-400" : "border-zinc-700 text-zinc-500"}`}>
                      {p.replace("-", " ")}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">
                  {overlayForm.type === "ad" ? "Ad Duration (s)" : "Width (px)"}
                </label>
                <input type="number" value={overlayForm.type === "ad" ? overlayForm.ad_duration : overlayForm.width}
                  onChange={(e) => setOverlayForm({ ...overlayForm, [overlayForm.type === "ad" ? "ad_duration" : "width"]: parseInt(e.target.value) })}
                  min={overlayForm.type === "ad" ? 1 : 20} max={overlayForm.type === "ad" ? 300 : 800}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
              </div>
              <div>
                <label className="block text-zinc-400 text-xs uppercase tracking-widest mb-1">
                  {overlayForm.type === "ad" ? "Opacity" : "Height (px)"}
                </label>
                <input type="number" value={overlayForm.type === "ad" ? overlayForm.opacity : overlayForm.height}
                  onChange={(e) => setOverlayForm({ ...overlayForm, [overlayForm.type === "ad" ? "opacity" : "height"]: parseFloat(e.target.value) })}
                  min={overlayForm.type === "ad" ? 0 : 10} max={overlayForm.type === "ad" ? 1 : 600}
                  step={overlayForm.type === "ad" ? 0.1 : 1}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500 transition-colors" />
              </div>
            </div>

            <button type="submit" disabled={addingOverlay}
              className="w-full border border-red-600 hover:bg-red-600/20 disabled:opacity-50 text-red-400 py-2 rounded-lg text-sm font-bold uppercase tracking-widest transition-colors">
              {addingOverlay ? "Adding..." : "+ Add Overlay"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
