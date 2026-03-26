import { notFound } from "next/navigation";
import pool from "@/lib/db";
import StreamPlayer from "@/app/components/StreamPlayer";

interface Props {
  params: Promise<{ id: string }>;
}

async function getStreamData(id: string) {
  const streamId = parseInt(id, 10);
  if (isNaN(streamId)) return null;

  const streamRes = await pool.query(
    `SELECT id, title, sport_type, youtube_url, team1, team2, scheduled_at, is_live
     FROM streams WHERE id = $1 AND is_active = TRUE`,
    [streamId]
  );
  if (!streamRes.rows[0]) return null;

  const overlaysRes = await pool.query(
    `SELECT id, type, image_url, position, width, height, opacity, ad_duration, display_order
     FROM overlays WHERE stream_id = $1 AND is_active = TRUE ORDER BY display_order ASC`,
    [streamId]
  );

  return { stream: streamRes.rows[0], overlays: overlaysRes.rows };
}

const SPORT_ICONS: Record<string, string> = {
  cricket: "🏏",
  football: "⚽",
  basketball: "🏀",
  tennis: "🎾",
  other: "🎯",
};

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  const data = await getStreamData(id);
  if (!data) notFound();

  const { stream, overlays } = data;
  const icon = SPORT_ICONS[stream.sport_type] || "🎯";

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Match header */}
        <div className="mb-4 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl">{icon}</span>
              <span className="text-zinc-500 text-xs uppercase tracking-widest font-bold capitalize">{stream.sport_type}</span>
              {stream.is_live && (
                <span className="flex items-center gap-1 bg-red-600 text-white text-xs font-black uppercase px-2 py-0.5 rounded-full">
                  <span className="animate-pulse">●</span> LIVE
                </span>
              )}
            </div>
            <h1 className="text-xl font-black text-white">{stream.title}</h1>
            {(stream.team1 || stream.team2) && (
              <p className="text-zinc-400 text-sm mt-0.5">
                {stream.team1} {stream.team2 ? `vs ${stream.team2}` : ""}
              </p>
            )}
            {stream.scheduled_at && !stream.is_live && (
              <p className="text-zinc-600 text-xs mt-1">
                Scheduled: {new Date(stream.scheduled_at).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {/* Player */}
        <StreamPlayer
          stream={stream}
          overlays={overlays}
          newsText="LIVE BROADCAST • INDNO1 PLATFORM ONLINE • Watch responsibly • Betting involves financial risk"
        />
      </div>
    </div>
  );
}
