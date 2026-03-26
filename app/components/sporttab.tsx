'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';

const sportsCategories = [
  { id: 'cricket', label: 'Cricket', icon: '🏏' },
  { id: 'football', label: 'Football', icon: '⚽' },
  { id: 'basketball', label: 'Basketball', icon: '🏀' },
];

interface LiveStream {
  id: number;
  title: string;
  sport_type: string;
  youtube_url: string;
  team1?: string;
  team2?: string;
  scheduled_at?: string;
  is_live: boolean;
}

function getStreamStatus(stream: LiveStream): 'live' | 'upcoming' | 'ended' {
  if (stream.is_live) return 'live';
  if (stream.scheduled_at) {
    const scheduledTime = new Date(stream.scheduled_at).getTime();
    if (scheduledTime > Date.now()) return 'upcoming';
  }
  return 'ended';
}

function shouldShowStream(stream: LiveStream): boolean {
  const status = getStreamStatus(stream);
  return status === 'live' || status === 'upcoming';
}

export default function SportsTabs() {
  const [activeTab, setActiveTab] = useState('cricket');
  const [streams, setStreams] = useState<Record<string, LiveStream[]>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchAll() {
      setIsLoading(true);
      try {
        const results = await Promise.all(
          sportsCategories.map((s) =>
            fetch(`/api/streams?sport=${s.id}`)
              .then((r) => r.json())
              .then((d) => ({ sport: s.id, streams: d.streams || [] }))
              .catch(() => ({ sport: s.id, streams: [] }))
          )
        );
        const map: Record<string, LiveStream[]> = {};
        results.forEach(({ sport, streams }) => { map[sport] = streams; });
        setStreams(map);
      } finally {
        setIsLoading(false);
      }
    }
    fetchAll();
  }, []);

  const allStreams = streams[activeTab] || [];
  const currentStreams = allStreams.filter(shouldShowStream);

  return (
    <div className="live-section w-full">
      {/* Section Title */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-1 h-6 bg-gradient-to-b from-yellow-400 to-orange-500 rounded-full" />
        <h2 className="text-white font-black text-lg uppercase tracking-wider">Live & Upcoming</h2>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 border-b border-amber-900/40 pb-3">
        {sportsCategories.map((sport) => {
          const sportStreams = (streams[sport.id] || []).filter(shouldShowStream);
          const liveCount = sportStreams.filter((s) => s.is_live).length;
          return (
            <button
              key={sport.id}
              onClick={() => setActiveTab(sport.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold uppercase tracking-wide transition-all ${
                activeTab === sport.id
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg shadow-amber-900/30'
                  : 'bg-amber-950/40 border border-amber-900/30 text-amber-300/70 hover:text-white hover:border-amber-700/50'
              }`}
            >
              <span>{sport.icon}</span>
              {sport.label}
              {liveCount > 0 && (
                <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full animate-pulse">{liveCount}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-amber-950/30 animate-pulse border border-amber-900/20" />
          ))}
        </div>
      ) : currentStreams.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-amber-900/30 rounded-xl">
          <div className="text-4xl mb-3">{sportsCategories.find((s) => s.id === activeTab)?.icon}</div>
          <p className="text-amber-300/50 text-sm font-medium">No {activeTab} matches scheduled</p>
          <p className="text-amber-300/30 text-xs mt-1">Check back later for upcoming matches</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentStreams.map((stream) => {
            const status = getStreamStatus(stream);
            return (
              <Link
                key={stream.id}
                href={`/watch/${stream.id}`}
                className="group block rounded-xl border transition-all duration-200 overflow-hidden cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #3d1f08, #2a1408)',
                  borderColor: status === 'live' ? 'rgba(220,38,38,0.5)' : 'rgba(180,83,9,0.3)',
                }}
              >
                {/* Card header */}
                <div className="flex items-center justify-between px-4 pt-3 pb-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-400">
                    <span>{sportsCategories.find((s) => s.id === stream.sport_type)?.icon}</span>
                    {stream.sport_type}
                  </span>
                  {status === 'live' ? (
                    <span className="flex items-center gap-1 bg-red-600 text-white text-xs font-black uppercase px-2 py-0.5 rounded-full">
                      <span className="animate-pulse">●</span> LIVE
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 bg-amber-900/50 text-amber-400 text-xs font-bold uppercase px-2 py-0.5 rounded-full border border-amber-700/40">
                      <span>◷</span> Upcoming
                    </span>
                  )}
                </div>

                {/* Match info */}
                <div className="px-4 pb-3">
                  <p className="text-white font-bold text-sm truncate mb-2 group-hover:text-amber-300 transition-colors">{stream.title}</p>
                  {(stream.team1 || stream.team2) && (
                    <div className="space-y-1.5">
                      {stream.team1 && (
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full bg-white shadow-sm" />
                          <span className="text-white/80 text-xs font-medium">{stream.team1}</span>
                        </div>
                      )}
                      {stream.team1 && stream.team2 && (
                        <div className="text-amber-500/50 text-xs text-center font-bold">VS</div>
                      )}
                      {stream.team2 && (
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm" />
                          <span className="text-white/80 text-xs font-medium">{stream.team2}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {status === 'upcoming' && stream.scheduled_at && (
                    <div className="mt-2 flex items-center gap-1.5 text-amber-400/70 text-xs">
                      <span>📅</span>
                      <span>{new Date(stream.scheduled_at).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                {/* Bottom accent */}
                <div className={`h-0.5 w-full ${status === 'live' ? 'bg-gradient-to-r from-red-600 to-red-800' : 'bg-gradient-to-r from-amber-700 to-orange-800'}`} />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
