/**
 * Persistência local (localStorage). Nada é enviado para servidores: o
 * progresso, o tema e o volume vivem apenas neste navegador.
 */

export const STORAGE_KEY = 'teoria-musical-v1';
export const STATE_EVENT = 'tm:state';
export const THEME_EVENT = 'tm:theme';

const BAND_IDS = ['graves', 'medios-graves', 'medios', 'medios-agudos', 'agudos'];

function blankBands() {
  return Object.fromEntries(BAND_IDS.map((id) => [id, { trials: 0, correct: 0 }]));
}

function freshState() {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    settings: {
      theme: 'dark',
      volume: 0.8,
      earMode: 'musica',
      bpmDifficulty: 'medio',
    },
    ear: {
      trials: 0,
      correct: 0,
      streak: 0,
      bestStreak: 0,
      bestScore: 0,
      sessions: 0,
      difficultyDb: 6,
      byBand: blankBands(),
      byDirection: { boost: { trials: 0, correct: 0 }, cut: { trials: 0, correct: 0 } },
      degree: { trials: 0, correct: 0 },
    },
    theory: {
      completed: {},
      bestScores: {},
      attempts: {},
      lastLessonId: null,
    },
    dj: {
      camelot: { rounds: 0, correct: 0, bestStreak: 0 },
      bpm: { rounds: 0, correct: 0, bestError: null, lastError: null },
      key: { rounds: 0, correct: 0, bestStreak: 0 },
    },
    music: {
      analyzed: 0,
      recent: [],
    },
    activity: {},
  };
}

function mergeState(parsed) {
  const base = freshState();
  if (!parsed || typeof parsed !== 'object') return base;
  const s = {
    ...base,
    ...parsed,
    settings: { ...base.settings, ...(parsed.settings || {}) },
    ear: {
      ...base.ear,
      ...(parsed.ear || {}),
      byBand: { ...base.ear.byBand, ...((parsed.ear && parsed.ear.byBand) || {}) },
      byDirection: { ...base.ear.byDirection, ...((parsed.ear && parsed.ear.byDirection) || {}) },
      degree: { ...base.ear.degree, ...((parsed.ear && parsed.ear.degree) || {}) },
    },
    theory: {
      ...base.theory,
      ...(parsed.theory || {}),
      completed: { ...((parsed.theory && parsed.theory.completed) || {}) },
      bestScores: { ...((parsed.theory && parsed.theory.bestScores) || {}) },
      attempts: { ...((parsed.theory && parsed.theory.attempts) || {}) },
    },
    dj: {
      ...base.dj,
      ...(parsed.dj || {}),
      camelot: { ...base.dj.camelot, ...((parsed.dj && parsed.dj.camelot) || {}) },
      bpm: { ...base.dj.bpm, ...((parsed.dj && parsed.dj.bpm) || {}) },
      key: { ...base.dj.key, ...((parsed.dj && parsed.dj.key) || {}) },
    },
    music: {
      ...base.music,
      ...(parsed.music || {}),
      recent: Array.isArray(parsed.music?.recent) ? parsed.music.recent.slice(0, 8) : [],
    },
    activity: parsed.activity && typeof parsed.activity === 'object' ? { ...parsed.activity } : {},
  };
  for (const id of BAND_IDS) {
    if (!s.ear.byBand[id] || typeof s.ear.byBand[id] !== 'object') s.ear.byBand[id] = { trials: 0, correct: 0 };
  }
  return s;
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    return mergeState(JSON.parse(raw));
  } catch {
    return freshState();
  }
}

let currentState = loadState();

export function getState() {
  return currentState;
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
  } catch {
    // Sem espaço ou armazenamento bloqueado: o app continua funcionando na sessão.
  }
}

export function updateState(mutator, { silent = false } = {}) {
  if (typeof mutator !== 'function') throw new Error('updateState espera uma função.');
  mutator(currentState);
  persist();
  if (!silent) {
    try {
      window.dispatchEvent(new CustomEvent(STATE_EVENT, { detail: currentState }));
    } catch {
      // ambiente sem window (testes isolados)
    }
  }
  return currentState;
}

export function resetState() {
  currentState = freshState();
  persist();
  try {
    window.dispatchEvent(new CustomEvent(STATE_EVENT, { detail: currentState }));
  } catch {
    // noop
  }
  return currentState;
}

export function applyTheme(theme, { notify = true } = {}) {
  const value = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = value;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', value === 'light' ? '#f5f3ff' : '#090d19');
  try {
    window.localStorage.setItem('teoria-musical-theme', value);
  } catch {
    // noop
  }
  if (notify) {
    try {
      window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: value }));
    } catch {
      // noop
    }
  }
}

export function getStoredTheme() {
  try {
    return window.localStorage.getItem('teoria-musical-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/* ------------------------------------------------------------------ */
/* Datas / atividade / streak                                          */
/* ------------------------------------------------------------------ */

export function dateKeyLocal(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addActivity(state, kind, amount = 1) {
  if (!['ear', 'theory', 'dj', 'music'].includes(kind)) return state;
  const key = dateKeyLocal();
  const today = state.activity[key] || { ear: 0, theory: 0, dj: 0, music: 0 };
  today[kind] = (today[kind] || 0) + amount;
  state.activity[key] = today;
  // Mantém um histórico enxuto (últimos 120 dias).
  const keys = Object.keys(state.activity).sort();
  if (keys.length > 120) {
    for (const old of keys.slice(0, keys.length - 120)) delete state.activity[old];
  }
  return state;
}

export function totalActivityForDay(entry) {
  if (!entry) return 0;
  return (entry.ear || 0) + (entry.theory || 0) + (entry.dj || 0) + (entry.music || 0);
}

export function getStreak(state = currentState, now = new Date()) {
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let streak = 0;
  // Se hoje ainda não teve atividade, a sequência de ontem continua valendo.
  if (!totalActivityForDay(state.activity[dateKeyLocal(cursor)])) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 366; i += 1) {
    const key = dateKeyLocal(cursor);
    if (totalActivityForDay(state.activity[key]) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function lastNDays(state = currentState, n = 7, end = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    d.setDate(d.getDate() - i);
    const key = dateKeyLocal(d);
    out.push({ key, date: d, entry: state.activity[key] || { ear: 0, theory: 0, dj: 0, music: 0 } });
  }
  return out;
}

export function bandAccuracy(entry) {
  if (!entry || !entry.trials) return 0;
  return Math.round((entry.correct / entry.trials) * 100);
}
