import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_BENCHMARKS,
  MAX_PERSONAL_ENTRIES,
  sanitizeCallsign,
  computeTacticalScore,
  computeLeaderboardGrade,
  encodeLeaderboardShare,
  decodeLeaderboardShare,
  parseLeaderboardApiUrl,
  createLeaderboardStore,
} from '../src/game/leaderboard.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('computeTacticalScore & computeLeaderboardGrade scale deterministically and reject defeats', () => {
  const defeat = computeTacticalScore({ elapsedTime: 90, accuracyPercent: 90, remainingHp: 100, kills: 1, victory: false });
  assert.equal(defeat.total, 0);

  const elite = computeTacticalScore({ elapsedTime: 95, accuracyPercent: 85, remainingHp: 100, kills: 1, victory: true });
  const slow = computeTacticalScore({ elapsedTime: 290, accuracyPercent: 36, remainingHp: 48, kills: 1, victory: true });

  assert.ok(elite.total > slow.total, `Expected elite (${elite.total}) > slow (${slow.total})`);
  assert.equal(computeLeaderboardGrade(elite.total, 95, 100), 'S+');
  assert.equal(computeLeaderboardGrade(slow.total, 290, 48), 'B');
  assert.equal(computeLeaderboardGrade(1100, 420, 10), 'C');
  assert.deepEqual(DEFAULT_BENCHMARKS.map((b) => b.grade), ['S+', 'S', 'A', 'B']);
});

test('LeaderboardStore records victories, ignores defeats, ranks against benchmarks, and persists to storage', () => {
  const storage = createMemoryStorage();
  const store = createLeaderboardStore({ storage });

  // Initial board has seeded benchmarks only
  assert.equal(store.getPersonalCount(), 0);
  const initialAll = store.getEntries({ scope: 'all', sortBy: 'score' });
  assert.equal(initialAll.length, DEFAULT_BENCHMARKS.length);
  assert.equal(initialAll[0].callsign, 'VANGUARD-01');

  // Defeat should not pollute personal records
  const defeatRes = store.recordRun({ victory: false, elapsedTime: 80, kills: 1, accuracyPercent: 90, remainingHp: 0 });
  assert.equal(defeatRes.recorded, false);
  assert.equal(store.getPersonalCount(), 0);

  // Record a strong victory that beats #1 benchmark
  const win1 = store.recordRun({
    victory: true,
    elapsedTime: 92,
    kills: 1,
    accuracyPercent: 88,
    remainingHp: 100,
    callsign: 'ALPHA-7',
    now: 1700000001000,
  });
  assert.equal(win1.recorded, true);
  assert.equal(win1.rankAll, 1);
  assert.equal(win1.rankPersonal, 1);
  assert.equal(win1.isNewPersonalBest, true);
  assert.equal(win1.isFastestClear, true);
  assert.equal(win1.grade, 'S+');

  // Record a faster but lower-accuracy run to verify score vs speedrun sorting
  const win2 = store.recordRun({
    victory: true,
    elapsedTime: 84,
    kills: 0,
    accuracyPercent: 20,
    remainingHp: 40,
    now: 1700000002000,
  });
  assert.equal(win2.isNewPersonalBest, false);
  assert.equal(win2.isFastestClear, true);

  const byScore = store.getEntries({ scope: 'personal', sortBy: 'score' });
  const byTime = store.getEntries({ scope: 'personal', sortBy: 'time' });
  assert.equal(byScore[0].id, win1.entry.id);
  assert.equal(byTime[0].id, win2.entry.id);

  // Rename entry callsign & verify reload from storage
  const renamed = store.updateEntryCallsign(win2.entry.id, ' <b>干员-07</b> ');
  assert.equal(renamed, 'b干员-07/b');

  const reloaded = createLeaderboardStore({ storage });
  assert.equal(reloaded.getPersonalCount(), 2);
  assert.equal(reloaded.getCallsign(), 'b干员-07/b');
  const summary = reloaded.getSummary();
  assert.equal(summary.totalClears, 2);
  assert.equal(summary.bestScore, win1.score);
  assert.equal(summary.fastestTime, 84);
});

test('Share code encode/decode supports UTF-8 callsigns, deduplicates imports, and rejects bad codes', () => {
  const storageA = createMemoryStorage();
  const storeA = createLeaderboardStore({ storage: storageA });
  storeA.recordRun({
    victory: true,
    elapsedTime: 132,
    kills: 1,
    accuracyPercent: 70,
    remainingHp: 90,
    callsign: '夜雨干员',
    now: 1700000010000,
  });

  const code = storeA.exportShareCode();
  assert.ok(code.startsWith('GUNLB1:'));

  const decoded = decodeLeaderboardShare(code);
  assert.equal(decoded.length, 1);
  assert.equal(decoded[0].callsign, '夜雨干员');

  const storeB = createLeaderboardStore({ storage: createMemoryStorage() });
  const imp1 = storeB.importShareCode(code);
  assert.equal(imp1.ok, true);
  assert.equal(imp1.importedCount, 1);

  // Importing the same code again deduplicates cleanly
  const imp2 = storeB.importShareCode(code);
  assert.equal(imp2.ok, true);
  assert.equal(imp2.importedCount, 0);
  assert.equal(storeB.getPersonalCount(), 1);

  // Corrupted share code fails gracefully
  assert.equal(decodeLeaderboardShare('INVALID_CODE'), null);
  assert.equal(storeB.importShareCode('GUNLB1:!!!not-valid!!!').ok, false);

  // Clear wipes only personal entries, leaving benchmarks intact
  storeB.clearPersonal();
  assert.equal(storeB.getPersonalCount(), 0);
  assert.equal(storeB.getEntries({ scope: 'all' }).length, DEFAULT_BENCHMARKS.length);
});

test('Callsign sanitization, API URL validation, and MAX_PERSONAL_ENTRIES retention preserve fastest run', () => {
  assert.equal(sanitizeCallsign('  <script>alert</script>  '), 'scriptalert/sc');
  assert.equal(sanitizeCallsign('   '), 'OPERATOR');

  assert.equal(parseLeaderboardApiUrl('?leaderboard_api=https://scores.example.com/api'), 'https://scores.example.com/api');
  assert.equal(parseLeaderboardApiUrl('?leaderboard_api=javascript:alert(1)'), null);
  assert.equal(parseLeaderboardApiUrl(''), null);

  const store = createLeaderboardStore({ storage: createMemoryStorage() });
  // Insert 52 runs where one low-HP/low-accuracy run is the absolute fastest clear
  const fastestRun = store.recordRun({
    victory: true,
    elapsedTime: 62,
    kills: 0,
    accuracyPercent: 0,
    remainingHp: 1,
    callsign: 'SPEED-01',
    now: 1700000000000,
  });
  for (let i = 0; i < MAX_PERSONAL_ENTRIES + 5; i += 1) {
    store.recordRun({
      victory: true,
      elapsedTime: 100 + i,
      kills: 1,
      accuracyPercent: 95,
      remainingHp: 100,
      callsign: `OP-${i}`,
      now: 1700000001000 + i,
    });
  }

  assert.equal(store.getPersonalCount(), MAX_PERSONAL_ENTRIES);
  const personalByTime = store.getEntries({ scope: 'personal', sortBy: 'time', limit: 60 });
  assert.equal(personalByTime[0].id, fastestRun.entry.id);
});
