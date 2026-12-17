import React, { useState, useEffect, useCallback } from 'react';
import { content } from '../content';
import {
  INITIAL_FP,
  POLL_INTERVAL_MS,
  DEFAULT_TEAMS,
  formatFP,
  fetchScoreboardData,
} from '../config/scoreboardConfig';

export const ScoreboardPage = ({ onBack }) => {
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const [logs, setLogs] = useState([]);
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
      setLogs(data.logs || []);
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

        {/* Live Kolkata Market Ticker Bar */}
        <div className="bg-[#1C0509] border-2 border-black rounded-xl p-3 mb-10 overflow-hidden shadow-[4px_4px_0px_#000]">
          <div className="flex gap-8 whitespace-nowrap animate-marquee">
            {content.scoreboard.ticker.map((item, idx) => (
              <div key={idx} className="inline-flex items-center gap-2.5 font-mono text-xs">
                <span className="text-white font-bold">{item.sym}</span>
                <span className="text-[#FFC800] font-extrabold">{item.price}</span>
                <span className="text-[#7CFF3A] font-bold">{item.chg}</span>
              </div>
            ))}
          </div>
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

        {/* Main Content Grid: Team FP Balances (Left) & Live Auction Log + Perks (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-16">
          {/* Team FP Leaderboard */}
          <div className="lg:col-span-8 bg-[#1C0509] border-2 border-black rounded-2xl p-6 sm:p-8 shadow-[6px_6px_0px_#000]">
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

          {/* Right Column: Live Auction Ledger + Unlockable Perks */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Live Auction & Transaction Log */}
            <div className="bg-[#1C0509] border-2 border-black rounded-2xl p-5 shadow-[6px_6px_0px_#000]">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <span className="font-bebas text-lg tracking-wider text-[#19D3F3]">
                  ⚡ LIVE AUCTION LEDGER
                </span>
                <span className="font-mono text-[10px] text-white/50 uppercase">
                  AUTO-SYNC
                </span>
              </div>

              {logs.length > 0 ? (
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                  {logs.slice(0, 15).map((entry, lIdx) => {
                    const isPositive = Number(entry.delta) > 0;
                    const isReset = Number(entry.delta) === 0;
                    return (
                      <div
                        key={lIdx}
                        className="p-3 rounded-xl bg-[#120205] border border-black shadow-[2px_2px_0px_#000]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bebas text-sm text-white tracking-wide truncate">
                            {entry.teamName}
                          </span>
                          <span
                            className={`font-mono text-xs font-extrabold flex-shrink-0 ${
                              isReset
                                ? 'text-[#FFC800]'
                                : isPositive
                                ? 'text-[#7CFF3A]'
                                : 'text-[#E11D48]'
                            }`}
                          >
                            {isReset
                              ? 'RESET'
                              : `${isPositive ? '+' : ''}${formatFP(entry.delta)} FP`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1 text-[11px] font-mono text-white/60">
                          <span className="truncate">{entry.reason}</span>
                          {entry.timestamp && (
                            <span className="text-white/40 flex-shrink-0">
                              {formatTime(entry.timestamp)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#120205] border border-white/10 text-center">
                  <p className="font-mono text-xs text-white/60 leading-relaxed">
                    All squads hold <span className="text-[#FFC800] font-bold">1,00,000 FP</span>. Auction bids &amp; milestone updates will appear here live.
                  </p>
                </div>
              )}
            </div>

            {/* Perks & Rewards */}
            <div className="flex items-center gap-2 px-1">
              <span className="text-xs font-mono text-[#E11D48] uppercase tracking-wider font-extrabold">
                ✦ AUCTION PERKS &amp; REWARDS
              </span>
            </div>

            <div className="flex flex-col gap-3.5">
              {content.scoreboard.perks.map((perk, pIdx) => (
                <div
                  key={pIdx}
                  className="comic-card p-5 hover:border-[#FFC800] transition-colors"
                >
                  <span className="text-2xl mb-2 block">{perk.icon}</span>
                  <h4 className="font-bebas text-base sm:text-lg text-white mb-1 tracking-wide">
                    {perk.title}
                  </h4>
                  <p className="text-xs font-poppins text-white/70 leading-relaxed">
                    {perk.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Back Button Card */}
            <div className="p-6 rounded-2xl bg-[#1C0509] border-2 border-black text-center shadow-[4px_4px_0px_#000]">
              <p className="font-comic text-xs text-white/80 mb-4">
                "Ready to inspect the problem tracks and awards?"
              </p>
              <button
                onClick={onBack}
                className="w-full py-3 rounded-full bg-[#E11D48] border-2 border-black text-white font-bebas text-base tracking-wider hover:bg-[#BE123C] shadow-[3px_3px_0px_#000] transition-all"
              >
                RETURN TO MAIN ARENA
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
