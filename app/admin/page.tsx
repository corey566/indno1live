"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
  created_at: string;
}

const SPORT_ICONS: Record<string, string> = {
  cricket: "🏏",
  football: "⚽",
  basketball: "🏀",
  tennis: "🎾",
  other: "🎯",
};

export default function AdminDashboard() {
  const router = useRouter();
  const [streams, setStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [adminName, setAdminName] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { router.push("/admin/login"); return; }
        setAdminName(d.username);
        loadStreams();
      })
      .catch(() => router.push("/admin/login"));
  }, [router]);

  async function loadStreams() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/streams");
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setStreams(data.streams);
    } catch {
      setError("Failed to load streams");
    } finally {
      setLoading(false);
    }
  }

  async function toggleLive(stream: Stream) {
    setTogglingId(stream.id);
    try {
      const res = await fetch(`/api/admin/streams/${stream.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_live: !stream.is_live }),
      });
      if (res.ok) {
        setStreams((prev) =>
          prev.map((s) => (s.id === stream.id ? { ...s, is_live: !s.is_live } : s))
        );
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteStream(id: number) {
    if (!confirm("Delete this stream? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await fetch(`/api/admin/streams/${id}`, { method: "DELETE" });
      setStreams((prev) => prev.filter((s) => s.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Top bar */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎯</span>
          <div>
            <h1 className="font-black uppercase tracking-widest text-sm">Admin Dashboard</h1>
            <p className="text-zinc-500 text-xs">Sports Streaming Control Panel</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-zinc-500 text-xs hidden sm:block">
            Logged in as <span className="text-white font-bold">{adminName}</span>
          </span>
          <Link href="/" target="_blank" className="text-xs text-zinc-400 hover:text-white transition-colors border border-zinc-700 px-3 py-1.5 rounded-lg">
            View Site ↗
          </Link>
          <button onClick={logout} className="text-xs text-red-400 hover:text-red-300 transition-colors border border-red-900 px-3 py-1.5 rounded-lg">
            Logout
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Streams", value: streams.length, icon: "📺" },
            { label: "Live Now", value: streams.filter((s) => s.is_live).length, icon: "🔴" },
            { label: "Active", value: streams.filter((s) => s.is_active).length, icon: "✅" },
            { label: "Sports", value: new Set(streams.map((s) => s.sport_type)).size, icon: "🏆" },
          ].map((stat) => (
            <div key={stat.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className="text-2xl font-black text-white">{stat.value}</div>
              <div className="text-zinc-500 text-xs uppercase tracking-widest">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Streams list */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black uppercase tracking-widest">Streams</h2>
          <Link
            href="/admin/streams/new"
            className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            + New Stream
          </Link>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-zinc-500">Loading streams...</div>
        ) : streams.length === 0 ? (
          <div className="text-center py-16 text-zinc-600 border-2 border-dashed border-zinc-800 rounded-xl">
            <div className="text-4xl mb-3">📺</div>
            <p className="font-bold text-zinc-500">No streams yet</p>
            <p className="text-zinc-600 text-sm mt-1">Create your first stream to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {streams.map((stream) => (
              <div
                key={stream.id}
                className={`bg-zinc-900 border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors ${
                  stream.is_live ? "border-red-600/50" : "border-zinc-800"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-lg">{SPORT_ICONS[stream.sport_type] || "🎯"}</span>
                    <span className="font-bold text-white truncate">{stream.title}</span>
                    {stream.is_live && (
                      <span className="flex items-center gap-1 bg-red-600 text-white text-xs font-black uppercase px-2 py-0.5 rounded-full">
                        <span className="animate-pulse">●</span> LIVE
                      </span>
                    )}
                    {!stream.is_active && (
                      <span className="bg-zinc-700 text-zinc-400 text-xs font-bold uppercase px-2 py-0.5 rounded-full">
                        Inactive
                      </span>
                    )}
                  </div>
                  <div className="text-zinc-500 text-xs truncate">{stream.youtube_url}</div>
                  {(stream.team1 || stream.team2) && (
                    <div className="text-zinc-400 text-xs mt-1">
                      {stream.team1} {stream.team2 ? `vs ${stream.team2}` : ""}
                    </div>
                  )}
                  {stream.scheduled_at && (
                    <div className="text-zinc-600 text-xs mt-1">
                      Scheduled: {new Date(stream.scheduled_at).toLocaleString()}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/watch/${stream.id}`}
                    target="_blank"
                    className="text-xs border border-zinc-700 hover:border-zinc-500 text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Watch ↗
                  </Link>
                  <Link
                    href={`/admin/streams/${stream.id}`}
                    className="text-xs border border-zinc-700 hover:border-zinc-500 text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => toggleLive(stream)}
                    disabled={togglingId === stream.id}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                      stream.is_live
                        ? "bg-red-600/20 border border-red-600 text-red-400 hover:bg-red-600/30"
                        : "bg-green-600/20 border border-green-600 text-green-400 hover:bg-green-600/30"
                    }`}
                  >
                    {togglingId === stream.id ? "..." : stream.is_live ? "Stop Live" : "Go Live"}
                  </button>
                  <button
                    onClick={() => deleteStream(stream.id)}
                    disabled={deletingId === stream.id}
                    className="text-xs border border-zinc-800 hover:border-red-900 text-zinc-600 hover:text-red-400 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {deletingId === stream.id ? "..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
