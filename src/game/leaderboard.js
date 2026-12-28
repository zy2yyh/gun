// Persistent Tactical Leaderboard System for HELIOS-07
// Zero-dependency offline-first store with deterministic scoring, speedrun sorting,
// seeded division benchmarks, UTF-8 share-code export/import, and opt-in ?leaderboard_api hook.

export const LEADERBOARD_STORAGE_KEY = 'gun_leaderboard_v1';
export const CALLSIGN_STORAGE_KEY = 'gun_callsign_v1';
export const MAX_PERSONAL_ENTRIES = 50;
const SHARE_PREFIX = 'GUNLB1:';

function clamp(v, lo, hi) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

export function sanitizeCallsign(raw, fallback = 'OPERATOR') {
  const cleaned = String(raw ?? '')
    .replace(/[<>"'`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);
  return cleaned || fallback;
}

export function computeTacticalScore({
  elapsedTime = 0,
  accuracyPercent = 0,
  remainingHp = 0,
  kills = 0,
  victory = true,
} = {}) {
  if (!victory) {
    return { total: 0, base: 0, speed: 0, accuracy: 0, survival: 0, combat: 0 };
  }
  const sec = clamp(elapsedTime, 0, 3600);
  const acc = clamp(accuracyPercent, 0, 100);
  const hp = clamp(remainingHp, 0, 100);
  const elim = Math.max(0, Math.floor(Number(kills) || 0));

  const base = 1000;
  const speed = Math.max(0, Math.round((360 - Math.min(360, sec)) * 4.5));
  const accuracy = Math.round(acc * 5);
  const survival = Math.round(hp * 3);
  const combat = Math.min(500, elim * 120);
  const total = base + speed + accuracy + survival + combat;

  return { total, base, speed, accuracy, survival, combat };
}

export function computeLeaderboardGrade(score = 0, elapsedTime = 999, remainingHp = 0) {
  const s = Number(score) || 0;
  const sec = Number.isFinite(Number(elapsedTime)) ? Number(elapsedTime) : 999;
  const hp = Number(remainingHp) || 0;
  if (s >= 2750) return 'S+';
  if (s >= 2350 || (sec <= 180 && hp >= 80)) return 'S';
  if (s >= 1950) return 'A';
  if (s >= 1550) return 'B';
  return 'C';
}

function makeBenchmark(id, callsign, elapsedTime, accuracyPercent, remainingHp, kills) {
  const breakdown = computeTacticalScore({ elapsedTime, accuracyPercent, remainingHp, kills, victory: true });
  return {
    id,
    callsign,
    score: breakdown.total,
    grade: computeLeaderboardGrade(breakdown.total, elapsedTime, remainingHp),
    elapsedTime,
    accuracyPercent,
    remainingHp,
    kills,
    recordedAt: 0,
    isBenchmark: true,
  };
}

export const DEFAULT_BENCHMARKS = Object.freeze([
  makeBenchmark('par_vanguard', 'VANGUARD-01', 108, 78, 100, 1),
  makeBenchmark('par_kestrel', 'KESTREL-04', 155, 64, 82, 1),
  makeBenchmark('par_spectre', 'SPECTRE-07', 215, 50, 68, 1),
  makeBenchmark('par_rookie', 'ROOKIE-12', 290, 36, 48, 1),
]);

export function sortLeaderboardEntries(entries = [], sortBy = 'score') {
  const list = [...entries];
  if (sortBy === 'time') {
    list.sort((a, b) => {
      if (a.elapsedTime !== b.elapsedTime) return a.elapsedTime - b.elapsedTime;
      if (b.score !== a.score) return b.score - a.score;
      return (a.recordedAt || 0) - (b.recordedAt || 0);
    });
  } else {
    list.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.elapsedTime !== b.elapsedTime) return a.elapsedTime - b.elapsedTime;
      if (b.accuracyPercent !== a.accuracyPercent) return b.accuracyPercent - a.accuracyPercent;
      return (a.recordedAt || 0) - (b.recordedAt || 0);
    });
  }
  return list;
}

function normalizeStoredEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const elapsedTime = Number(clamp(raw.elapsedTime, 1, 86400).toFixed(2));
  const accuracyPercent = Math.round(clamp(raw.accuracyPercent, 0, 100));
  const remainingHp = Math.round(clamp(raw.remainingHp ?? 100, 0, 100));
  const kills = Math.max(0, Math.min(99, Math.floor(Number(raw.kills) || 0)));
  const breakdown = computeTacticalScore({ elapsedTime, accuracyPercent, remainingHp, kills, victory: true });
  const score = breakdown.total;
  const grade = computeLeaderboardGrade(score, elapsedTime, remainingHp);
  const id = String(raw.id || `run_${Math.round(elapsedTime * 100)}_${score}`).slice(0, 48);
  const recordedAt = Number.isFinite(Number(raw.recordedAt)) ? Math.floor(Number(raw.recordedAt)) : Date.now();
  return {
    id,
    callsign: sanitizeCallsign(raw.callsign, 'OPERATOR'),
    score,
    grade,
    elapsedTime,
    accuracyPercent,
    remainingHp,
    kills,
    recordedAt,
    isBenchmark: false,
  };
}

function utf8ToBase64(str) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8').toString('base64');
  }
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeLeaderboardShare(entries = []) {
  const payload = entries
    .filter((e) => e && !e.isBenchmark)
    .slice(0, MAX_PERSONAL_ENTRIES)
    .map((e) => ({
      i: e.id,
      c: sanitizeCallsign(e.callsign),
      t: Number(clamp(e.elapsedTime, 1, 86400).toFixed(2)),
      a: Math.round(clamp(e.accuracyPercent, 0, 100)),
      h: Math.round(clamp(e.remainingHp, 0, 100)),
      k: Math.max(0, Math.min(99, Math.floor(Number(e.kills) || 0))),
      r: Number.isFinite(Number(e.recordedAt)) ? Math.floor(Number(e.recordedAt)) : 0,
    }));
  const json = JSON.stringify({ v: 1, runs: payload });
  return SHARE_PREFIX + utf8ToBase64(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeLeaderboardShare(code = '') {
  const trimmed = String(code || '').trim();
  if (!trimmed.startsWith(SHARE_PREFIX)) return null;
  try {
    let b64 = trimmed.slice(SHARE_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const parsed = JSON.parse(base64ToUtf8(b64));
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.runs)) return null;
    const out = [];
    for (const item of parsed.runs.slice(0, MAX_PERSONAL_ENTRIES)) {
      const normalized = normalizeStoredEntry({
        id: item.i,
        callsign: item.c,
        elapsedTime: item.t,
        accuracyPercent: item.a,
        remainingHp: item.h,
        kills: item.k,
        recordedAt: item.r,
      });
      if (normalized) out.push(normalized);
    }
    return out;
  } catch {
    return null;
  }
}

export function parseLeaderboardApiUrl(search = '') {
  try {
    const raw = new URLSearchParams(String(search || '')).get('leaderboard_api');
    if (!raw) return null;
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function getDefaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

export class LeaderboardStore {
  constructor({ storage = undefined, apiUrl = null } = {}) {
    this.storage = storage === undefined ? getDefaultStorage() : storage;
    this.apiUrl = apiUrl || null;
    this._callsign = this._loadCallsign();
    this._personal = this._loadPersonal();
    this._remoteEntries = [];
    this.lastRecordedId = null;
  }

  _loadCallsign() {
    try {
      const raw = this.storage?.getItem(CALLSIGN_STORAGE_KEY);
      if (raw) return sanitizeCallsign(raw, 'OPERATOR');
    } catch {
      // Ignore storage failures
    }
    return 'OPERATOR';
  }

  _saveCallsign() {
    try {
      this.storage?.setItem(CALLSIGN_STORAGE_KEY, this._callsign);
    } catch {
      // Ignore storage failures
    }
  }

  _loadPersonal() {
    try {
      const raw = this.storage?.getItem(LEADERBOARD_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeStoredEntry).filter(Boolean).slice(0, MAX_PERSONAL_ENTRIES);
    } catch {
      return [];
    }
  }

  _savePersonal() {
    try {
      this.storage?.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(this._personal));
    } catch {
      // Ignore storage failures
    }
  }

  _trimPersonal() {
    if (this._personal.length <= MAX_PERSONAL_ENTRIES) return;
    const byScore = sortLeaderboardEntries(this._personal, 'score');
    const fastest = sortLeaderboardEntries(this._personal, 'time')[0];
    const kept = byScore.slice(0, MAX_PERSONAL_ENTRIES);
    if (fastest && !kept.some((e) => e.id === fastest.id)) {
      kept[kept.length - 1] = fastest;
    }
    this._personal = kept;
  }

  getCallsign() {
    return this._callsign;
  }

  setCallsign(raw) {
    this._callsign = sanitizeCallsign(raw, 'OPERATOR');
    this._saveCallsign();
    return this._callsign;
  }

  recordRun({
    victory = false,
    elapsedTime = 0,
    kills = 0,
    accuracyPercent = 0,
    remainingHp = 100,
    callsign = null,
    now = Date.now(),
  } = {}) {
    if (!victory) {
      this.lastRecordedId = null;
      return {
        recorded: false,
        entry: null,
        score: 0,
        grade: 'KIA',
        rankAll: null,
        rankPersonal: null,
        isNewPersonalBest: false,
        isFastestClear: false,
      };
    }

    const prevBestScore = this._personal.reduce((m, e) => Math.max(m, e.score), 0);
    const prevFastest = this._personal.reduce((m, e) => Math.min(m, e.elapsedTime), Infinity);

    const activeCallsign = callsign ? this.setCallsign(callsign) : this._callsign;
    const sec = Number(clamp(elapsedTime, 1, 86400).toFixed(2));
    const acc = Math.round(clamp(accuracyPercent, 0, 100));
    const hp = Math.round(clamp(remainingHp, 0, 100));
    const elim = Math.max(0, Math.min(99, Math.floor(Number(kills) || 0)));
    const breakdown = computeTacticalScore({
      elapsedTime: sec,
      accuracyPercent: acc,
      remainingHp: hp,
      kills: elim,
      victory: true,
    });
    const grade = computeLeaderboardGrade(breakdown.total, sec, hp);
    const id = `run_${now}_${Math.round(sec * 100)}_${this._personal.length + 1}`;
    const entry = {
      id,
      callsign: activeCallsign,
      score: breakdown.total,
      grade,
      elapsedTime: sec,
      accuracyPercent: acc,
      remainingHp: hp,
      kills: elim,
      recordedAt: now,
      isBenchmark: false,
    };

    this._personal.push(entry);
    this._trimPersonal();
    this._savePersonal();
    this.lastRecordedId = entry.id;

    const allRanked = this.getEntries({ scope: 'all', sortBy: 'score', limit: 200 });
    const personalRanked = this.getEntries({ scope: 'personal', sortBy: 'score', limit: 200 });
    const rankAll = allRanked.find((e) => e.id === entry.id)?.rank || null;
    const rankPersonal = personalRanked.find((e) => e.id === entry.id)?.rank || null;

    if (this.apiUrl) {
      this._submitRemote(entry);
    }

    return {
      recorded: true,
      entry,
      score: entry.score,
      breakdown,
      grade: entry.grade,
      rankAll,
      rankPersonal,
      isNewPersonalBest: entry.score > prevBestScore,
      isFastestClear: entry.elapsedTime < prevFastest,
    };
  }

  updateEntryCallsign(entryId, rawCallsign) {
    const clean = this.setCallsign(rawCallsign);
    const target = this._personal.find((e) => e.id === entryId);
    if (target) {
      target.callsign = clean;
      this._savePersonal();
    }
    return clean;
  }

  getPersonalCount() {
    return this._personal.length;
  }

  getEntries({ scope = 'all', sortBy = 'score', limit = 20 } = {}) {
    let pool = [];
    if (scope === 'personal') {
      pool = [...this._personal];
    } else {
      pool = [...this._personal, ...this._remoteEntries, ...DEFAULT_BENCHMARKS];
    }
    const sorted = sortLeaderboardEntries(pool, sortBy);
    const maxItems = Math.max(1, Math.min(200, Math.floor(Number(limit) || 20)));
    return sorted.slice(0, maxItems).map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
      isLatest: Boolean(this.lastRecordedId && entry.id === this.lastRecordedId),
    }));
  }

  getSummary() {
    const count = this._personal.length;
    if (count === 0) {
      return {
        totalClears: 0,
        bestScore: 0,
        fastestTime: null,
        bestGrade: '-',
        avgAccuracy: 0,
      };
    }
    const bestByScore = sortLeaderboardEntries(this._personal, 'score')[0];
    const fastest = sortLeaderboardEntries(this._personal, 'time')[0];
    const avgAccuracy = Math.round(
      this._personal.reduce((sum, e) => sum + e.accuracyPercent, 0) / count
    );
    return {
      totalClears: count,
      bestScore: bestByScore.score,
      fastestTime: fastest.elapsedTime,
      bestGrade: bestByScore.grade,
      avgAccuracy,
    };
  }

  exportShareCode() {
    if (this._personal.length === 0) return '';
    return encodeLeaderboardShare(this._personal);
  }

  importShareCode(code) {
    const decoded = decodeLeaderboardShare(code);
    if (!decoded) return { ok: false, importedCount: 0, totalPersonal: this._personal.length };
    const existingIds = new Set(this._personal.map((e) => e.id));
    let importedCount = 0;
    for (const entry of decoded) {
      if (existingIds.has(entry.id)) continue;
      existingIds.add(entry.id);
      this._personal.push(entry);
      importedCount += 1;
    }
    this._trimPersonal();
    this._savePersonal();
    return { ok: true, importedCount, totalPersonal: this._personal.length };
  }

  clearPersonal() {
    this._personal = [];
    this.lastRecordedId = null;
    this._savePersonal();
    return 0;
  }

  async _submitRemote(entry) {
    if (!this.apiUrl || typeof fetch !== 'function') return;
    try {
      await fetch(this.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
    } catch {
      // Offline / unreachable remote API degrades seamlessly to local leaderboard.
    }
  }
}

export function createLeaderboardStore(opts = {}) {
  return new LeaderboardStore(opts);
}
