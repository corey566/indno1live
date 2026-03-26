import { Suspense } from "react";
import HomeLivePlayer from "./components/HomeLivePlayer";
import TrandingGame from './components/TrandingGame';
import CasinoBets from '@/components/CasinoBets';
import Sporttab from './components/sporttab';

const NEWS_TEXT = "LIVE BROADCAST CONNECTED • INDNO1 PLATFORM ONLINE • IT Team @ INDNO1 * 622 To ensure fund security and fulfill Anti-Money Laundering (AML) • compliance obligations, we must verify our users identities. This typically • involves submitting government-issued ID or proof of address • Providing authentic information is crucial to preventing account and fund freezing.";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 gap-6">

      {/* Live Stream Player — rotates through DB live streams, falls back to static embed */}
      <Suspense fallback={<div className="aspect-video w-full max-w-4xl bg-zinc-900 rounded-xl animate-pulse" />}>
        <HomeLivePlayer newsText={NEWS_TEXT} />
      </Suspense>

      <div className="mt-2 pt-5 flex flex-col gap-6 w-full">
        {/* Live Sports — DB-driven (Cricket / Football / Basketball) */}
        <Sporttab />

        {/* Casino Bets */}
        <CasinoBets />

        {/* Trending Games */}
        <TrandingGame />
      </div>
    </main>
  );
}
