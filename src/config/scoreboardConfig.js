// Google Apps Script Web App URL (set via VITE_SCOREBOARD_SCRIPT_URL or fallback below)
export const SCOREBOARD_SCRIPT_URL =
  import.meta.env.VITE_SCOREBOARD_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbyGlUWaG1IE8tskeEnjfwCh9ct-quWClE6Y64ndVuuoOOf4bDZUZkHD5BkaOCZqFs1T/exec';

export const INITIAL_FP = 100000;
export const POLL_INTERVAL_MS = 8000;

export const PROBLEM_TRACKS = [
  'Social Innovation & Social Business',
  'Emerging Technology (AI, CS-IT, Cybersecurity, EdTech)',
  'Media, Entertainment & Design',
];

export const TEAM_NAMES = [
  'garibb Coders',
  'Fourbits',
  'BLOOD Z',
  'Brainiac',
  'Poised Bro',
  'AceNovaX',
  'Gravity Thinkers',
  'Codenode',
  'Farmers ki Bol e',
  'Neural Nodes',
  'Prodosh and Co',
];

export const DEFAULT_TEAMS = TEAM_NAMES.map((name, idx) => ({
  id: `team-${idx + 1}`,
  name,
  track: 'Founder Squad',
  fp: INITIAL_FP,
  lastChange: 'Initial Allocation (+1,00,000 FP)',
  assignedProblem: '',
  order: idx + 1,
}));

export const formatFP = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('en-IN');
};

export const fetchScoreboardData = async () => {
  if (!SCOREBOARD_SCRIPT_URL) {
    return {
      isConfigured: false,
      auctionActive: false,
      activeTrack: 'ALL',
      trackCounts: {},
      teams: DEFAULT_TEAMS,
      logs: [],
      currentProblem: null,
      availableNumbers: Array.from({ length: 45 }, (_, i) => i + 1),
      totalProblems: 45,
      remainingCount: 45,
      updatedAt: null,
    };
  }

  const sep = SCOREBOARD_SCRIPT_URL.includes('?') ? '&' : '?';
  const res = await fetch(`${SCOREBOARD_SCRIPT_URL}${sep}_ts=${Date.now()}`, {
    method: 'GET',
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Failed to load scoreboard');
  }

  return {
    isConfigured: true,
    auctionActive: Boolean(data.auctionActive),
    activeTrack: data.activeTrack || 'ALL',
    trackCounts: data.trackCounts || {},
    teams: Array.isArray(data.teams) ? data.teams : [],
    logs: Array.isArray(data.logs) ? data.logs : [],
    currentProblem: data.currentProblem || null,
    availableNumbers: Array.isArray(data.availableNumbers) ? data.availableNumbers : [],
    totalProblems: Number(data.totalProblems) || 0,
    remainingCount: Number(data.remainingCount) || 0,
    updatedAt: data.updatedAt || new Date().toISOString(),
  };
};

export const postScoreboardAction = async (payload) => {
  if (!SCOREBOARD_SCRIPT_URL) {
    throw new Error('SCOREBOARD_SCRIPT_URL is not configured yet.');
  }

  // Use text/plain to avoid CORS preflight on Google Apps Script Web Apps
  const res = await fetch(SCOREBOARD_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Action failed');
  }

  return data;
};
