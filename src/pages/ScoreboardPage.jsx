import React, { useState, useEffect, useCallback } from 'react';
import {
  INITIAL_FP,
  POLL_INTERVAL_MS,
  DEFAULT_TEAMS,
  formatFP,
  fetchScoreboardData,
} from '../config/scoreboardConfig';

export const ScoreboardPage = ({ onBack }) => {
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const [isConfigured, setIsConfigured] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [syncError, setSyncError] = useState(null);
  const [selectedTrack, setSelectedTrack] = useState('ALL');

  const loadLiveBoard = useCallback(async () => {
    try {
      const data = await fetchScoreboardData();
      if (data.teams && data.teams.length > 0) {
        setTeams(data.teams);
      }
      setIsConfigured(data.isConfigured);
      setLastUpdated(data.updatedAt);
      setSyncError(null);
    } catch (err) {
      setSyncError(err.message || 'Sync delayed');
    }
  }, []);

  useEffect(() => {
    loadLiveBoard();
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadLiveBoard();
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [loadLiveBoard]);

  // Sort teams by FP descending, preserving original order on ties
  const sortedTeams = [...teams].sort((a, b) => {
    if (b.fp !== a.fp) return b.fp - a.fp;
    return (a.order || 0) - (b.order || 0);
  });

  const uniqueTracks = ['ALL', ...Array.from(new Set(teams.map((t) => t.track).filter(Boolean)))];

  const filteredTeams =
    selectedTrack === 'ALL'
      ? sortedTeams
      : sortedTeams.filter((t) => t.track === selectedTrack);

  const maxFp = Math.max(INITIAL_FP, ...sortedTeams.map((t) => Number(t.fp) || 0));

  const formatTime = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="relative z-10 min-h-screen bg-[#0A0A0A]/85 text-[#FFF9F2] pt-24 pb-20 px-4 sm:px-6">
      {/* Top Header / Back Navigation (Strictly Read-Only — No Admin Controls) */}
      <div className="max-w-6xl mx-auto mb-10 flex flex-wrap items-center justify-between gap-4 border-b-2 border-black/80 pb-6">
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#1C0509] border-2 border-black text-[#FFC800] hover:text-white hover:bg-[#E11D48] transition-all shadow-[3px_3px_0px_#000] font-mono text-xs sm:text-sm font-bold tracking-wider"
        >
          <span className="transform group-hover:-translate-x-1 transition-transform">←</span>
          <span>BACK TO MAIN ADDA</span>
        </button>

        <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#1C0509] border-2 border-black shadow-[2px_2px_0px_#000]">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              syncError ? 'bg-[#FFC800]' : 'bg-[#7CFF3A] animate-pulse'
            }`}
          />
          <span className="font-mono text-[11px] sm:text-xs text-[#7CFF3A] font-bold tracking-widest uppercase">
            {isConfigured
              ? syncError
                ? 'RECONNECTING LIVE FEED'
                : `LIVE SYNCED${lastUpdated ? ` · ${formatTime(lastUpdated)}` : ''}`
              : 'STARTING POOL · 1,00,000 FP / TEAM'}
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Page Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-block px-4 py-1.5 rounded-full bg-[#E11D48] text-white border-2 border-black shadow-[3px_3px_0px_#000] font-bebas text-sm sm:text-base tracking-[0.2em] uppercase mb-4">
            FOUNDER POINTS &amp; AUCTION BOARD
          </div>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-bebas uppercase text-white tracking-wide leading-none mb-4">
            FOUNDERS' <span className="text-[#FFC800]">STOCK EXCHANGE</span>
          </h1>
          <p className="text-sm sm:text-base font-poppins text-[#FFF9F2]/75 leading-relaxed">
            Every finalist squad starts with <span className="text-[#FFC800] font-bold">1,00,000 FP</span>. Spend Founder Points in the live auction for exclusive perks, priority slots, and mentor advantages.
          </p>
        </div>

        {/* Track Filter Tabs (only shown when multiple tracks exist) */}
        {uniqueTracks.length > 2 && (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-8">
            {uniqueTracks.map((track) => (
              <button
                key={track}
                onClick={() => setSelectedTrack(track)}
                className={`px-4 py-1.5 rounded-full border-2 border-black font-mono text-xs font-bold tracking-wider transition-all shadow-[2px_2px_0px_#000] uppercase ${
                  selectedTrack === track
                    ? 'bg-[#E11D48] text-white -translate-y-0.5'
                    : 'bg-[#1C0509] text-white/70 hover:text-white hover:bg-[#2A080E]'
                }`}
              >
                {track === 'ALL' ? '✦ ALL SQUADS' : `● ${track}`}
              </button>
            ))}
          </div>
        )}

        {/* Team FP Balances Board */}
        <div className="max-w-4xl mx-auto mb-16 bg-[#1C0509] border-2 border-black rounded-2xl p-6 sm:p-8 shadow-[6px_6px_0px_#000]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black/80 pb-4 mb-6">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🏦</span>
                <h2 className="font-bebas text-xl sm:text-2xl tracking-wider text-[#FFC800]">
                  TEAM FP BALANCES ({filteredTeams.length} SQUADS)
                </h2>
              </div>
              <span className="text-xs font-mono text-[#7CFF3A] font-bold">
                ● BASE POOL: 1,00,000 FP
              </span>
            </div>

            <div className="flex flex-col gap-3.5">
              {filteredTeams.map((team, idx) => {
                const rank = idx + 1;
                const pct = Math.max(4, Math.min(100, Math.round(((Number(team.fp) || 0) / maxFp) * 100)));

                return (
                  <div
                    key={team.id || idx}
                    className="p-4 rounded-xl bg-[#120205] border-2 border-black shadow-[3px_3px_0px_#000] hover:border-[#E11D48] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-9 h-9 flex-shrink-0 rounded-full border-2 border-black flex items-center justify-center font-bebas text-base font-bold shadow-[2px_2px_0px_#000] ${
                            rank === 1
                              ? 'bg-[#FFC800] text-black'
                              : rank === 2
                              ? 'bg-[#E11D48] text-white'
                              : rank === 3
                              ? 'bg-[#19D3F3] text-black'
                              : 'bg-[#2A080E] text-white'
                          }`}
                        >
                          #{rank}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-bebas text-lg sm:text-xl text-white group-hover:text-[#FFC800] transition-colors truncate tracking-wide">
                            {team.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-white/60">
                            <span className="uppercase tracking-wider">{team.track || 'Founder Squad'}</span>
                            {team.lastChange && (
                              <>
                                <span className="text-white/30">·</span>
                                <span className="text-[#19D3F3] truncate max-w-[220px] sm:max-w-[320px]">
                                  {team.lastChange}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="font-mono text-base sm:text-xl font-extrabold text-[#FFC800]">
                          {formatFP(team.fp)} <span className="text-xs font-bold text-white/60">FP</span>
                        </div>
                      </div>
                    </div>

                    {/* FP Remaining Bar */}
                    <div className="mt-3 w-full h-1.5 rounded-full bg-black/80 overflow-hidden border border-white/5">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          background:
                            rank === 1
                              ? 'linear-gradient(90deg, #FFC800, #FFE600)'
                              : 'linear-gradient(90deg, #E11D48, #FFC800)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
      </div>
    </div>
  );
};
