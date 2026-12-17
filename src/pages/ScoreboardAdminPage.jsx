import React, { useState, useEffect, useCallback } from 'react';
import {
  SCOREBOARD_SCRIPT_URL,
  INITIAL_FP,
  PROBLEM_TRACKS,
  DEFAULT_TEAMS,
  formatFP,
  fetchScoreboardData,
  postScoreboardAction,
} from '../config/scoreboardConfig';

const SESSION_PIN_KEY = 'fh_fp_admin_pin';

const QUICK_DELTAS = [
  { label: '-5,000', value: -5000, type: 'bid' },
  { label: '-10,000', value: -10000, type: 'bid' },
  { label: '-15,000', value: -15000, type: 'bid' },
  { label: '-25,000', value: -25000, type: 'bid' },
  { label: '-50,000', value: -50000, type: 'bid' },
  { label: '+5,000', value: 5000, type: 'bonus' },
  { label: '+10,000', value: 10000, type: 'bonus' },
  { label: '+25,000', value: 25000, type: 'bonus' },
];

export const ScoreboardAdminPage = ({ onBack }) => {
  const [pin, setPin] = useState(() => sessionStorage.getItem(SESSION_PIN_KEY) || '');
  const [pinInput, setPinInput] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const [logs, setLogs] = useState([]);
  const [auctionActive, setAuctionActive] = useState(false);
  const [activeTrack, setActiveTrack] = useState('ALL');
  const [trackCounts, setTrackCounts] = useState({});
  const [currentProblem, setCurrentProblem] = useState(null);
  const [availableNumbers, setAvailableNumbers] = useState([]);
  const [totalProblems, setTotalProblems] = useState(45);
  const [remainingCount, setRemainingCount] = useState(45);
  const [selectedTeamId, setSelectedTeamId] = useState('team-1');
  const [deltaAmount, setDeltaAmount] = useState(-10000);
  const [reason, setReason] = useState('Auction Bid Won');

  const [assignProblemNum, setAssignProblemNum] = useState('');
  const [assignBidFp, setAssignBidFp] = useState(10000);

  const [editProbNum, setEditProbNum] = useState(1);
  const [editProbStatement, setEditProbStatement] = useState('');
  const [editProbDesc, setEditProbDesc] = useState('');
  const [editProbTrack, setEditProbTrack] = useState(PROBLEM_TRACKS[0]);

  const [renameName, setRenameName] = useState('');
  const [renameTrack, setRenameTrack] = useState('');

  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamTrack, setNewTeamTrack] = useState('Founder Squad');
  const [newTeamFp, setNewTeamFp] = useState(INITIAL_FP);

  const syncStateFromResponse = (data) => {
    if (data.teams && data.teams.length > 0) {
      setTeams(data.teams);
    }
    setLogs(data.logs || []);
    setAuctionActive(Boolean(data.auctionActive));
    setActiveTrack(data.activeTrack || 'ALL');
    setTrackCounts(data.trackCounts || {});
    setCurrentProblem(data.currentProblem || null);
    setAvailableNumbers(data.availableNumbers || []);
    if (data.totalProblems) setTotalProblems(data.totalProblems);
    setRemainingCount(data.remainingCount ?? 0);
    if (data.currentProblem?.number) {
      setAssignProblemNum(String(data.currentProblem.number));
    }
  };

  const loadBoard = useCallback(async () => {
    try {
      const data = await fetchScoreboardData();
      syncStateFromResponse(data);
    } catch {
      // handled in UI status if needed
    }
  }, []);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  // Auto-verify saved session PIN if script URL is configured
  useEffect(() => {
    if (!pin || !SCOREBOARD_SCRIPT_URL) return;
    postScoreboardAction({ pin, action: 'verify' })
      .then(() => setIsUnlocked(true))
      .catch(() => {
        sessionStorage.removeItem(SESSION_PIN_KEY);
        setPin('');
        setIsUnlocked(false);
      });
  }, [pin]);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) || teams[0];

  useEffect(() => {
    if (selectedTeam) {
      setRenameName(selectedTeam.name);
      setRenameTrack(selectedTeam.track || '');
    }
  }, [selectedTeamId, selectedTeam?.name, selectedTeam?.track]);

  const handleUnlock = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!SCOREBOARD_SCRIPT_URL) {
      setAuthError('Set SCOREBOARD_SCRIPT_URL in src/config/scoreboardConfig.js first.');
      return;
    }
    if (!pinInput.trim()) {
      setAuthError('Enter your Admin PIN.');
      return;
    }

    setIsBusy(true);
    try {
      await postScoreboardAction({ pin: pinInput.trim(), action: 'verify' });
      sessionStorage.setItem(SESSION_PIN_KEY, pinInput.trim());
      setPin(pinInput.trim());
      setIsUnlocked(true);
      setPinInput('');
    } catch (err) {
      setAuthError(err.message || 'Invalid PIN');
    } finally {
      setIsBusy(false);
    }
  };

  const handleAdjustFP = async (e) => {
    e.preventDefault();
    if (!selectedTeam) return;
    const numericDelta = Number(deltaAmount);
    if (!numericDelta || isNaN(numericDelta)) {
      setStatusMsg('Enter a valid non-zero FP amount.');
      return;
    }

    setIsBusy(true);
    setStatusMsg('');
    try {
      const res = await postScoreboardAction({
        pin,
        action: 'adjust',
        teamId: selectedTeam.id,
        delta: numericDelta,
        reason: reason.trim() || 'Auction Update',
      });
      setTeams(res.teams || teams);
      setLogs(res.logs || logs);
      setStatusMsg(
        `Updated ${selectedTeam.name}: ${numericDelta > 0 ? '+' : ''}${formatFP(numericDelta)} FP`
      );
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRenameTeam = async (e) => {
    e.preventDefault();
    if (!selectedTeam) return;
    setIsBusy(true);
    setStatusMsg('');
    try {
      const res = await postScoreboardAction({
        pin,
        action: 'rename',
        teamId: selectedTeam.id,
        name: renameName.trim(),
        track: renameTrack.trim(),
      });
      setTeams(res.teams || teams);
      setStatusMsg(`Saved details for ${renameName.trim() || selectedTeam.name}`);
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddTeam = async (e) => {
    e.preventDefault();
    const trimmedName = newTeamName.trim();
    if (!trimmedName) {
      setStatusMsg('Enter a team name to add.');
      return;
    }
    setIsBusy(true);
    setStatusMsg('');
    try {
      const res = await postScoreboardAction({
        pin,
        action: 'add',
        name: trimmedName,
        track: newTeamTrack.trim() || 'Founder Squad',
        fp: Number(newTeamFp) || INITIAL_FP,
      });
      const updatedTeams = res.teams || teams;
      setTeams(updatedTeams);
      setLogs(res.logs || logs);
      if (updatedTeams.length > 0) {
        setSelectedTeamId(updatedTeams[updatedTeams.length - 1].id);
      }
      setNewTeamName('');
      setNewTeamFp(INITIAL_FP);
      setStatusMsg(`Added new team: ${trimmedName}`);
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveProblem = async (e) => {
    e.preventDefault();
    const trimmedTitle = editProbStatement.trim();
    if (!trimmedTitle) {
      setStatusMsg('Enter a problem statement title.');
      return;
    }
    setIsBusy(true);
    setStatusMsg('');
    try {
      const numToSave = Number(editProbNum) || undefined;
      const res = await postScoreboardAction({
        pin,
        action: 'upsertProblem',
        problemNumber: numToSave,
        statement: trimmedTitle,
        description: editProbDesc.trim(),
        track: editProbTrack,
      });
      syncStateFromResponse(res);
      const savedNum = res.savedProblemNumber || numToSave;
      setEditProbStatement('');
      setEditProbDesc('');
      if (savedNum) {
        setEditProbNum(savedNum + 1);
      }
      setStatusMsg(`Saved Problem #${savedNum}: "${trimmedTitle}"`);
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleAuction = async () => {
    setIsBusy(true);
    setStatusMsg('');
    try {
      const nextActive = !auctionActive;
      const res = await postScoreboardAction({ pin, action: 'setAuctionActive', active: nextActive });
      syncStateFromResponse(res);
      setStatusMsg(
        nextActive
          ? 'Auction Stage ACTIVATED on public scoreboard!'
          : 'Auction Stage HIDDEN (public now sees "Auction Dropping Soon").'
      );
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDrawRandom = async () => {
    setIsBusy(true);
    setStatusMsg('');
    try {
      const res = await postScoreboardAction({ pin, action: 'drawRandom', track: activeTrack });
      syncStateFromResponse(res);
      setStatusMsg(
        res.currentProblem
          ? `Drawn Problem #${res.currentProblem.number} (${res.currentProblem.track || activeTrack}) onto Live Stage!`
          : 'No problem drawn.'
      );
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleTrackSwitch = async (track) => {
    setActiveTrack(track);
    try {
      const res = await postScoreboardAction({ pin, action: 'setActiveTrack', track });
      syncStateFromResponse(res);
    } catch {
      // local state already updated for next draw
    }
  };

  const handleClearStage = async () => {
    setIsBusy(true);
    setStatusMsg('');
    try {
      const res = await postScoreboardAction({ pin, action: 'clearStage' });
      syncStateFromResponse(res);
      setStatusMsg('Stage cleared. Problem returned to random pool.');
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAssignProblem = async (e) => {
    e.preventDefault();
    const num = Number(assignProblemNum);
    if (!num || !selectedTeam) {
      setStatusMsg('Select a Problem # and a Team.');
      return;
    }
    setIsBusy(true);
    setStatusMsg('');
    try {
      const res = await postScoreboardAction({
        pin,
        action: 'assignProblem',
        problemNumber: num,
        teamId: selectedTeam.id,
        bidFp: Math.max(0, Number(assignBidFp) || 0),
      });
      syncStateFromResponse(res);
      setAssignProblemNum('');
      setStatusMsg(
        `Assigned Problem #${num} to ${selectedTeam.name} (-${formatFP(assignBidFp)} FP)`
      );
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetAll = async () => {
    if (!window.confirm(`Reset ALL ${teams.length} teams back to 1,00,000 FP and clear auction logs?`)) {
      return;
    }
    setIsBusy(true);
    setStatusMsg('');
    try {
      const res = await postScoreboardAction({ pin, action: 'reset' });
      setTeams(res.teams || teams);
      setLogs(res.logs || []);
      setStatusMsg(`All teams reset to ${formatFP(INITIAL_FP)} FP.`);
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleLock = () => {
    sessionStorage.removeItem(SESSION_PIN_KEY);
    setPin('');
    setIsUnlocked(false);
  };

  return (
    <div className="relative z-10 min-h-screen bg-[#0A0A0A]/90 text-[#FFF9F2] pt-24 pb-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-black pb-5 mb-8">
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-full bg-[#1C0509] border-2 border-black text-[#FFC800] hover:bg-[#E11D48] hover:text-white font-mono text-xs font-bold shadow-[3px_3px_0px_#000] transition-all"
          >
            ← BACK TO SITE
          </button>

          <div className="flex items-center gap-3">
            <a
              href="#/scoreboard"
              className="px-4 py-2 rounded-full bg-[#1C0509] border-2 border-black text-[#19D3F3] hover:border-[#19D3F3] font-mono text-xs font-bold shadow-[3px_3px_0px_#000]"
            >
              VIEW PUBLIC BOARD ↗
            </a>
            {isUnlocked && (
              <button
                onClick={handleLock}
                className="px-4 py-2 rounded-full bg-[#E11D48] border-2 border-black text-white font-mono text-xs font-bold shadow-[3px_3px_0px_#000]"
              >
                LOCK CONSOLE
              </button>
            )}
          </div>
        </div>

        {!SCOREBOARD_SCRIPT_URL && (
          <div className="mb-8 p-5 rounded-2xl bg-[#1C0509] border-2 border-[#FFC800] shadow-[4px_4px_0px_#000]">
            <h2 className="font-bebas text-xl text-[#FFC800] tracking-wider mb-1">
              GOOGLE SHEET BACKEND NOT CONNECTED YET
            </h2>
            <p className="font-mono text-xs text-white/80 leading-relaxed">
              1. Paste <span className="text-[#19D3F3]">scripts/google-apps-script.gs</span> into your Google Sheet's{' '}
              <span className="text-white font-bold">Extensions → Apps Script</span>, run{' '}
              <span className="text-white font-bold">setupSheets</span>, and deploy as Web App (Anyone).
              <br />
              2. Paste the Web App URL into{' '}
              <span className="text-[#7CFF3A]">src/config/scoreboardConfig.js</span> (or{' '}
              <span className="text-[#7CFF3A]">VITE_SCOREBOARD_SCRIPT_URL</span>).
            </p>
          </div>
        )}

        {!isUnlocked ? (
          <form
            onSubmit={handleUnlock}
            className="max-w-md mx-auto p-8 rounded-2xl bg-[#1C0509] border-2 border-black shadow-[6px_6px_0px_#000]"
          >
            <div className="inline-block px-3 py-1 rounded bg-[#E11D48] text-white font-mono text-[10px] font-bold uppercase tracking-widest mb-3">
              RESTRICTED · AUCTION CONTROL
            </div>
            <h1 className="font-bebas text-3xl text-white tracking-wide mb-2">
              ENTER ADMIN PIN
            </h1>
            <p className="font-poppins text-xs text-white/70 mb-5">
              Verified directly against your Google Apps Script backend.
            </p>

            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Admin PIN"
              className="w-full px-4 py-3 rounded-xl bg-[#120205] border-2 border-black text-white font-mono text-sm focus:outline-none focus:border-[#FFC800] mb-4"
              autoFocus
            />

            {authError && (
              <p className="font-mono text-xs text-[#E11D48] mb-4 font-bold">{authError}</p>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="w-full py-3 rounded-full bg-[#FFC800] hover:bg-[#FFE600] text-black font-bebas text-lg tracking-wider border-2 border-black shadow-[3px_3px_0px_#000] disabled:opacity-50"
            >
              {isBusy ? 'VERIFYING...' : 'UNLOCK FP CONSOLE'}
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Random Problem Draw + Auction Bid & FP Adjuster */}
            <div className="lg:col-span-7 space-y-6">
              {/* Random Problem Auction & Number-Only Assignment */}
              <div className="p-6 rounded-2xl bg-[#1C0509] border-2 border-[#19D3F3] shadow-[6px_6px_0px_#000]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="font-bebas text-2xl text-[#19D3F3] tracking-wider">
                    🎲 RANDOM PROBLEM AUCTION STAGE
                  </h2>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-white/70">
                      <span className="text-[#FFC800] font-bold">{remainingCount}</span> / {totalProblems} LEFT
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleAuction}
                      disabled={isBusy}
                      className={`px-3.5 py-1.5 rounded-full border-2 border-black font-mono text-[11px] font-extrabold uppercase tracking-wider shadow-[2px_2px_0px_#000] transition-all disabled:opacity-50 ${
                        auctionActive
                          ? 'bg-[#E11D48] text-white hover:bg-[#BE123C]'
                          : 'bg-[#7CFF3A] text-black hover:bg-[#95FF60]'
                      }`}
                    >
                      {auctionActive ? '⏸️ HIDE AUCTION' : '🚀 ACTIVATE AUCTION'}
                    </button>
                  </div>
                </div>

                {/* Track Filter for Random Draw */}
                <div className="mb-4">
                  <div className="font-mono text-[10px] text-white/50 uppercase mb-1.5">
                    Active Auction Track (Random Draw picks only from selected track)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTrackSwitch('ALL')}
                      className={`px-2.5 py-1 rounded-lg border font-mono text-[10px] font-bold transition-all ${
                        activeTrack === 'ALL'
                          ? 'bg-[#19D3F3] text-black border-black'
                          : 'bg-[#120205] text-white/70 border-white/15 hover:border-[#19D3F3]'
                      }`}
                    >
                      ALL ({remainingCount}/{totalProblems})
                    </button>
                    {PROBLEM_TRACKS.map((tr) => {
                      const counts = trackCounts[tr] || { remaining: 0, total: 0 };
                      const shortLabel = tr.startsWith('Social')
                        ? 'Social Innovation'
                        : tr.startsWith('Emerging')
                        ? 'Emerging Tech'
                        : 'Media & Design';
                      return (
                        <button
                          type="button"
                          key={tr}
                          onClick={() => handleTrackSwitch(tr)}
                          className={`px-2.5 py-1 rounded-lg border font-mono text-[10px] font-bold transition-all ${
                            activeTrack === tr
                              ? 'bg-[#19D3F3] text-black border-black'
                              : 'bg-[#120205] text-white/70 border-white/15 hover:border-[#19D3F3]'
                          }`}
                        >
                          {shortLabel} ({counts.remaining}/{counts.total})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Current Stage Status */}
                <div className="p-4 rounded-xl bg-[#120205] border border-white/10 mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] text-white/50 uppercase">
                      CURRENTLY ON STAGE
                    </div>
                    <div className="font-bebas text-xl text-white tracking-wide">
                      {currentProblem
                        ? `PROBLEM #${currentProblem.number} — ${currentProblem.statement}`
                        : 'STAGE EMPTY (READY TO DRAW)'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDrawRandom}
                      disabled={isBusy}
                      className="px-4 py-2 rounded-full bg-[#FFC800] hover:bg-[#FFE600] text-black font-bebas text-base tracking-wider border-2 border-black shadow-[3px_3px_0px_#000] disabled:opacity-50"
                    >
                      🎲 DRAW RANDOM
                    </button>
                    {currentProblem && (
                      <button
                        type="button"
                        onClick={handleClearStage}
                        disabled={isBusy}
                        className="px-3 py-2 rounded-full bg-[#1C0509] border border-white/20 text-white/80 hover:text-white font-mono text-[11px] font-bold"
                      >
                        SKIP
                      </button>
                    )}
                  </div>
                </div>

                {/* Assign Strictly By Problem Number */}
                <form onSubmit={handleAssignProblem} className="space-y-3">
                  <div className="font-mono text-[11px] text-white/60 uppercase">
                    Assign Strictly by Problem Number → Selected Squad ({selectedTeam?.name})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={assignProblemNum}
                      onChange={(e) => setAssignProblemNum(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-[#19D3F3] font-mono text-xs font-bold focus:outline-none focus:border-[#19D3F3]"
                    >
                      <option value="">Select Problem #</option>
                      {availableNumbers.map((num) => (
                        <option key={num} value={num}>
                          Problem #{num}{currentProblem?.number === num ? ' (ON STAGE)' : ''}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={assignBidFp}
                      onChange={(e) => setAssignBidFp(e.target.value)}
                      placeholder="Bid FP to deduct"
                      className="px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-[#FFC800] font-mono text-xs font-bold focus:outline-none focus:border-[#19D3F3]"
                    />

                    <button
                      type="submit"
                      disabled={isBusy || !assignProblemNum}
                      className="px-4 py-2.5 rounded-xl bg-[#19D3F3] hover:bg-[#3CE0FC] text-black font-bebas text-base tracking-wider border-2 border-black shadow-[3px_3px_0px_#000] disabled:opacity-40"
                    >
                      🔨 ASSIGN #{assignProblemNum || '?'}
                    </button>
                  </div>
                </form>
              </div>

              <form
                onSubmit={handleAdjustFP}
                className="p-6 rounded-2xl bg-[#1C0509] border-2 border-black shadow-[6px_6px_0px_#000]"
              >
                <h2 className="font-bebas text-2xl text-[#FFC800] tracking-wider mb-4">
                  ⚡ AUCTION BID / FP UPDATE
                </h2>

                {/* Quick Team Grid */}
                <label className="block font-mono text-[11px] text-white/60 uppercase mb-2">
                  Select Squad
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-5">
                  {teams.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setSelectedTeamId(t.id)}
                      className={`p-2 rounded-xl border-2 border-black text-left transition-all ${
                        t.id === selectedTeamId
                          ? 'bg-[#FFC800] text-black shadow-[2px_2px_0px_#000]'
                          : 'bg-[#120205] text-white hover:border-[#FFC800]'
                      }`}
                    >
                      <div className="font-bebas text-sm truncate">{t.name}</div>
                      <div className="font-mono text-[10px] font-bold opacity-80">
                        {formatFP(t.fp)}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Quick Delta Buttons */}
                <label className="block font-mono text-[11px] text-white/60 uppercase mb-2">
                  Quick Amount (Deduct for Auction / Add Bonus)
                </label>
                <div className="flex flex-wrap gap-2 mb-4">
                  {QUICK_DELTAS.map((q) => (
                    <button
                      type="button"
                      key={q.label}
                      onClick={() => setDeltaAmount(q.value)}
                      className={`px-3 py-1.5 rounded-lg border-2 border-black font-mono text-xs font-bold transition-all ${
                        Number(deltaAmount) === q.value
                          ? 'bg-[#FFC800] text-black'
                          : q.type === 'bid'
                          ? 'bg-[#120205] text-[#E11D48] hover:border-[#E11D48]'
                          : 'bg-[#120205] text-[#7CFF3A] hover:border-[#7CFF3A]'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block font-mono text-[11px] text-white/60 uppercase mb-1.5">
                      Custom FP Delta (- deduct / + add)
                    </label>
                    <input
                      type="number"
                      step="500"
                      value={deltaAmount}
                      onChange={(e) => setDeltaAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-[#FFC800] font-mono text-sm font-bold focus:outline-none focus:border-[#FFC800]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] text-white/60 uppercase mb-1.5">
                      Auction Item / Reason
                    </label>
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-white font-mono text-xs focus:outline-none focus:border-[#FFC800]"
                    />
                  </div>
                </div>

                {statusMsg && (
                  <div className="mb-4 p-3 rounded-xl bg-[#120205] border border-[#7CFF3A]/40 font-mono text-xs text-[#7CFF3A]">
                    {statusMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white font-bebas text-xl tracking-wider border-2 border-black shadow-[4px_4px_0px_#000] disabled:opacity-50"
                >
                  {isBusy
                    ? 'SAVING TO GOOGLE SHEET...'
                    : `APPLY ${Number(deltaAmount) > 0 ? '+' : ''}${formatFP(deltaAmount)} FP TO ${selectedTeam?.name?.toUpperCase()}`}
                </button>
              </form>

              {/* Rename Selected Team */}
              <form
                onSubmit={handleRenameTeam}
                className="p-6 rounded-2xl bg-[#1C0509] border-2 border-black shadow-[6px_6px_0px_#000]"
              >
                <h3 className="font-bebas text-xl text-[#19D3F3] tracking-wider mb-3">
                  ✏️ RENAME / EDIT SELECTED TEAM
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <input
                    type="text"
                    value={renameName}
                    onChange={(e) => setRenameName(e.target.value)}
                    placeholder="Team Name"
                    className="px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-white font-mono text-xs focus:outline-none focus:border-[#19D3F3]"
                  />
                  <input
                    type="text"
                    value={renameTrack}
                    onChange={(e) => setRenameTrack(e.target.value)}
                    placeholder="Track (e.g. Emerging Tech)"
                    className="px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-white font-mono text-xs focus:outline-none focus:border-[#19D3F3]"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="px-5 py-2 rounded-full bg-[#19D3F3] text-black font-bebas text-base tracking-wider border-2 border-black shadow-[3px_3px_0px_#000]"
                  >
                    SAVE TEAM INFO
                  </button>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-full bg-[#120205] border border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48] hover:text-white font-mono text-xs font-bold"
                  >
                    RESET ALL TO 1,00,000 FP
                  </button>
                </div>
              </form>

              {/* Add / Edit Problem Statement & Description */}
              <form
                onSubmit={handleSaveProblem}
                className="p-6 rounded-2xl bg-[#1C0509] border-2 border-black shadow-[6px_6px_0px_#000]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-bebas text-xl text-[#FFC800] tracking-wider">
                    📝 ADD / EDIT PROBLEM STATEMENT
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditProbNum(totalProblems + 1)}
                    className="px-2.5 py-1 rounded bg-[#120205] border border-white/15 font-mono text-[10px] text-[#19D3F3] hover:border-[#19D3F3]"
                  >
                    + NEW (#{totalProblems + 1})
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-3">
                  <div>
                    <label className="block font-mono text-[10px] text-white/50 uppercase mb-1">
                      Problem #
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={editProbNum}
                      onChange={(e) => setEditProbNum(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-[#19D3F3] font-mono text-xs font-bold focus:outline-none focus:border-[#FFC800]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-mono text-[10px] text-white/50 uppercase mb-1">
                      Track
                    </label>
                    <select
                      value={editProbTrack}
                      onChange={(e) => setEditProbTrack(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-[#FFC800] font-mono text-xs font-bold focus:outline-none focus:border-[#FFC800]"
                    >
                      {PROBLEM_TRACKS.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="block font-mono text-[10px] text-white/50 uppercase mb-1">
                    Problem Statement / Title
                  </label>
                  <input
                    type="text"
                    value={editProbStatement}
                    onChange={(e) => setEditProbStatement(e.target.value)}
                    placeholder="e.g. Hyperlocal Cold-Chain Telemetry for Rural Fisheries"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-white font-mono text-xs focus:outline-none focus:border-[#FFC800]"
                  />
                </div>

                <div className="mb-4">
                  <label className="block font-mono text-[10px] text-white/50 uppercase mb-1">
                    Description / Context
                  </label>
                  <textarea
                    rows={3}
                    value={editProbDesc}
                    onChange={(e) => setEditProbDesc(e.target.value)}
                    placeholder="Detailed problem description, constraints, or target users..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-white font-poppins text-xs focus:outline-none focus:border-[#FFC800] resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="px-6 py-2.5 rounded-full bg-[#FFC800] hover:bg-[#FFE600] text-black font-bebas text-base tracking-wider border-2 border-black shadow-[3px_3px_0px_#000] disabled:opacity-50"
                >
                  {isBusy ? 'SAVING...' : `💾 SAVE PROBLEM #${editProbNum || '?'}`}
                </button>
              </form>

              {/* Add Additional Team */}
              <form
                onSubmit={handleAddTeam}
                className="p-6 rounded-2xl bg-[#1C0509] border-2 border-black shadow-[6px_6px_0px_#000]"
              >
                <h3 className="font-bebas text-xl text-[#7CFF3A] tracking-wider mb-3">
                  ➕ ADD ADDITIONAL TEAM
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="New Team Name"
                    className="px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-white font-mono text-xs focus:outline-none focus:border-[#7CFF3A]"
                  />
                  <input
                    type="text"
                    value={newTeamTrack}
                    onChange={(e) => setNewTeamTrack(e.target.value)}
                    placeholder="Track"
                    className="px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-white font-mono text-xs focus:outline-none focus:border-[#7CFF3A]"
                  />
                  <input
                    type="number"
                    step="1000"
                    value={newTeamFp}
                    onChange={(e) => setNewTeamFp(e.target.value)}
                    placeholder="Starting FP"
                    className="px-3.5 py-2.5 rounded-xl bg-[#120205] border-2 border-black text-[#FFC800] font-mono text-xs font-bold focus:outline-none focus:border-[#7CFF3A]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="px-6 py-2.5 rounded-full bg-[#7CFF3A] hover:bg-[#95FF60] text-black font-bebas text-base tracking-wider border-2 border-black shadow-[3px_3px_0px_#000] disabled:opacity-50"
                >
                  {isBusy ? 'ADDING...' : '+ ADD TEAM TO BOARD'}
                </button>
              </form>
            </div>

            {/* Right: Live Standings Preview */}
            <div className="lg:col-span-5 p-6 rounded-2xl bg-[#1C0509] border-2 border-black shadow-[6px_6px_0px_#000]">
              <h3 className="font-bebas text-xl text-white tracking-wider mb-4">
                📊 CURRENT SHEET BALANCES
              </h3>
              <div className="space-y-2.5">
                {teams.map((t, idx) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#120205] border border-black"
                  >
                    <div>
                      <div className="font-bebas text-base text-white flex items-center gap-2">
                        <span>{idx + 1}. {t.name}</span>
                        {t.assignedProblem && (
                          <span className="px-1.5 py-0.5 rounded bg-[#19D3F3]/15 border border-[#19D3F3]/40 font-mono text-[10px] text-[#19D3F3]">
                            PS {t.assignedProblem}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-white/50">{t.track}</div>
                    </div>
                    <div className="font-mono text-sm font-extrabold text-[#FFC800]">
                      {formatFP(t.fp)} FP
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
