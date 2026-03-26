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

  const currentStreams = streams[activeTab] || [];

  return (
    <div className="live-section w-full">
      {/* Tabs */}
      <div className="flex gap-2 mb-4 border-b border-zinc-800 pb-3">
        {sportsCategories.map((sport) => {
          const count = (streams[sport.id] || []).filter((s) => s.is_live).length;
          return (
            <button
              key={sport.id}
              onClick={() => setActiveTab(sport.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold uppercase tracking-wide transition-colors ${
                activeTab === sport.id
                  ? 'bg-red-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <span>{sport.icon}</span>
              {sport.label}
              {count > 0 && (
                <span className="bg-red-500/30 text-red-400 text-xs px-1.5 py-0.5 rounded-full">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="text-center text-[#ffb800] animate-pulse py-12">
          Loading {activeTab} streams...
        </div>
      ) : currentStreams.length === 0 ? (
        <div className="text-center text-zinc-600 py-10 border-2 border-dashed border-zinc-800 rounded-xl">
          <div className="text-3xl mb-2">{sportsCategories.find((s) => s.id === activeTab)?.icon}</div>
          <p className="text-sm">No {activeTab} streams scheduled</p>
        </div>
      ) : (
        <div className="live-grid">
          {currentStreams.map((stream) => (
            <Link key={stream.id} href={`/watch/${stream.id}`} className="live-card block hover:border-red-600 transition-colors cursor-pointer">
              <div className="live-header">
                <span className="live-tag">
                  {sportsCategories.find((s) => s.id === stream.sport_type)?.icon} {stream.sport_type}
                </span>
                <span className={`live-badge flex items-center gap-1 ${stream.is_live ? 'text-red-400' : 'text-zinc-500'}`}>
                  {stream.is_live ? <><span className="animate-pulse text-red-500">●</span> Live</> : '○ Scheduled'}
                </span>
              </div>
              <div className="mt-2">
                <p className="text-white font-bold text-sm truncate">{stream.title}</p>
                {(stream.team1 || stream.team2) && (
                  <div className="mt-2 space-y-1">
                    {stream.team1 && (
                      <div className="team-row">
                        <div className="team-info">
                          <div className="team-icon" style={{ background: 'white' }} />
                          <span className="team-name">{stream.team1}</span>
                        </div>
                      </div>
                    )}
                    {stream.team2 && (
                      <div className="team-row">
                        <div className="team-info">
                          <div className="team-icon" style={{ background: '#dc2626' }} />
                          <span className="team-name">{stream.team2}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {stream.scheduled_at && !stream.is_live && (
                  <div className="match-time text-xs text-zinc-500 mt-1">
                    {new Date(stream.scheduled_at).toLocaleString()}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
