import { notFound } from "next/navigation";
import pool from "@/lib/db";
import StreamPlayer from "@/components/StreamPlayer";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

async function getStreamData(id: string) {
  const streamId = parseInt(id, 10);
  if (isNaN(streamId)) return null;

  const streamRes = await pool.query(
    `SELECT id, title, sport_type, youtube_url, team1, team2, scheduled_at, is_live, is_active, ad_active, active_overlay_id
     FROM streams WHERE id = $1`,
    [streamId]
  );
  if (!streamRes.rows[0]) return null;

  const stream = streamRes.rows[0];

  const overlaysRes = await pool.query(
    `SELECT id, type, image_url, pos_x, pos_y, width, height, opacity, ad_duration, display_order
     FROM overlays WHERE stream_id = $1 AND is_active = TRUE ORDER BY display_order ASC`,
    [streamId]
  );

  return { stream, overlays: overlaysRes.rows };
}

const SPORT_ICONS: Record<string, string> = {
  cricket: "🏏",
  football: "⚽",
  basketball: "🏀",
  tennis: "🎾",
  other: "🎯",
};

function StatusScreen({ type, title, scheduledAt }: {
  type: 'not-started' | 'ended' | 'unavailable';
  title: string;
  scheduledAt?: string;
}) {
  const configs = {
    'not-started': {
      icon: '⏳',
      headline: 'Live Has Not Started Yet',
      sub: scheduledAt
        ? `Scheduled for ${new Date(scheduledAt).toLocaleString()}`
        : 'This match has not started yet. Please check back soon.',
      color: 'from-amber-700 to-orange-800',
      badge: 'UPCOMING',
      badgeColor: 'bg-amber-600',
    },
    'ended': {
      icon: '🏁',
      headline: 'Live Match Has Ended',
      sub: 'This broadcast has concluded. Thank you for watching.',
      color: 'from-zinc-700 to-zinc-800',
      badge: 'ENDED',
      badgeColor: 'bg-zinc-600',
    },
    'unavailable': {
      icon: '⚠️',
      headline: 'Video Not Available',
      sub: 'This stream is currently unavailable. Please try again later.',
      color: 'from-red-900 to-zinc-900',
      badge: 'UNAVAILABLE',
      badgeColor: 'bg-red-700',
    },
  };

  const c = configs[type];

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-amber-900/30 shadow-2xl flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #1a0a03, #2e1005, #1a0a03)' }}>
      <div className="absolute inset-0 opacity-20"
        style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #ca8a04 0%, transparent 60%)' }} />
      <div className="relative z-10 text-center px-8">
        <div className="text-6xl mb-4">{c.icon}</div>
        <div className={`inline-flex items-center gap-2 ${c.badgeColor} text-white text-xs font-black uppercase px-3 py-1 rounded-full mb-4 tracking-widest`}>
          {c.badge}
        </div>
        <h2 className="text-white font-black text-2xl mb-3">{c.headline}</h2>
        <p className="text-amber-300/70 text-sm mb-2 font-medium">{title}</p>
        <p className="text-zinc-400 text-xs">{c.sub}</p>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl hover:from-amber-500 hover:to-orange-500 transition-all shadow-lg">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  const data = await getStreamData(id);
  if (!data) notFound();

  const { stream, overlays } = data;
  const icon = SPORT_ICONS[stream.sport_type] || "🎯";

  // Determine stream status
  let streamStatus: 'live' | 'not-started' | 'ended' | 'unavailable' = 'live';
  if (!stream.is_active) {
    streamStatus = 'unavailable';
  } else if (!stream.is_live) {
    if (stream.scheduled_at && new Date(stream.scheduled_at).getTime() > Date.now()) {
      streamStatus = 'not-started';
    } else {
      streamStatus = 'ended';
    }
  }

  return (
    <div className="min-h-screen text-white" style={{ background: 'linear-gradient(to bottom, #1f0d04, #150a03)' }}>
      <div className="max-w-5xl mx-auto px-4 py-6">

        {/* Back navigation */}
        <Link href="/" className="inline-flex items-center gap-2 text-amber-400/60 hover:text-amber-400 text-sm font-medium transition-colors mb-5">
          ← Back to Home
        </Link>

        {/* Match header */}
        <div className="mb-5 p-4 rounded-xl border border-amber-900/30"
          style={{ background: 'linear-gradient(135deg, #2a1005, #1f0d04)' }}>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-2xl">{icon}</span>
                <span className="text-amber-400/70 text-xs uppercase tracking-widest font-bold capitalize
                  bg-amber-950/50 px-2 py-0.5 rounded border border-amber-900/30">{stream.sport_type}</span>
                {streamStatus === 'live' ? (
                  <span className="flex items-center gap-1 bg-red-600 text-white text-xs font-black uppercase px-2 py-0.5 rounded-full shadow-lg shadow-red-900/30">
                    <span className="animate-pulse">●</span> LIVE
                  </span>
                ) : streamStatus === 'not-started' ? (
                  <span className="flex items-center gap-1 bg-amber-700 text-white text-xs font-bold uppercase px-2 py-0.5 rounded-full">
                    ◷ Upcoming
                  </span>
                ) : streamStatus === 'ended' ? (
                  <span className="flex items-center gap-1 bg-zinc-700 text-white text-xs font-bold uppercase px-2 py-0.5 rounded-full">
                    ■ Ended
                  </span>
                ) : (
                  <span className="flex items-center gap-1 bg-red-900 text-red-300 text-xs font-bold uppercase px-2 py-0.5 rounded-full">
                    ✕ Unavailable
                  </span>
                )}
              </div>
              <h1 className="text-xl font-black text-white">{stream.title}</h1>
              {(stream.team1 || stream.team2) && (
                <p className="text-amber-300/60 text-sm mt-1 font-medium">
                  {stream.team1}{stream.team2 ? ` vs ${stream.team2}` : ""}
                </p>
              )}
              {stream.scheduled_at && !stream.is_live && (
                <p className="text-amber-400/40 text-xs mt-1.5 flex items-center gap-1">
                  <span>📅</span>
                  {new Date(stream.scheduled_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Player or Status Screen */}
        {streamStatus === 'live' ? (
          <StreamPlayer
            stream={stream}
            overlays={overlays}
            newsText="LIVE BROADCAST • INDNO1 PLATFORM ONLINE • Watch responsibly • Betting involves financial risk"
          />
        ) : (
          <StatusScreen
            type={streamStatus === 'unavailable' ? 'unavailable' : streamStatus}
            title={stream.title}
            scheduledAt={stream.scheduled_at}
          />
        )}
      </div>
    </div>
  );
}
