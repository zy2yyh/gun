import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DICT,
  ZONE_EN_MAP,
  normalizeLang,
  detectInitialLang,
  getLang,
  setLang,
  toggleLang,
  onLangChange,
  t,
  translateZoneName,
} from '../src/i18n/i18n.js';
import { MissionSystem } from '../src/mission/missionSystem.js';
import { AudioSystem } from '../src/audio/audioSystem.js';
import {
  formatKeybindLegend,
  computeReloadPromptState,
  formatStanceReadout,
  formatPointerHintState,
  formatSettingsSummary,
  formatSettingsSliderReadout,
  formatPauseStatusSummary,
  formatMissionDebriefStats,
  formatFireModeBadge,
} from '../src/ui/hud.js';
import { createLevelData } from '../src/level/levelData.js';

const CJK_RE = /[\u4e00-\u9fff]/;

test('i18n dictionaries have 100% key parity, placeholder parity, and zero leaked CJK in English', () => {
  const zhKeys = Object.keys(DICT.zh).sort();
  const enKeys = Object.keys(DICT.en).sort();
  assert.deepEqual(enKeys, zhKeys, 'DICT.en and DICT.zh must share identical key sets');
  assert.ok(zhKeys.length >= 100, `Expected >= 100 i18n keys, got ${zhKeys.length}`);

  const extractPlaceholders = (str) => [...str.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  for (const key of zhKeys) {
    const zhVal = DICT.zh[key];
    const enVal = DICT.en[key];
    assert.equal(typeof zhVal, 'string', `DICT.zh['${key}'] must be string`);
    assert.equal(typeof enVal, 'string', `DICT.en['${key}'] must be string`);
    assert.ok(zhVal.trim().length > 0, `DICT.zh['${key}'] must be non-empty`);
    assert.ok(enVal.trim().length > 0, `DICT.en['${key}'] must be non-empty`);
    assert.deepEqual(
      extractPlaceholders(enVal),
      extractPlaceholders(zhVal),
      `Placeholder mismatch on key '${key}'`
    );
    // Language setting label intentionally displays bilingual hint "Language / 语言"
    if (key !== 'settings.language') {
      assert.equal(CJK_RE.test(enVal), false, `DICT.en['${key}'] must not contain CJK characters: "${enVal}"`);
    }
  }

  // Every zone in levelData.zones must have a clean English translation
  const levelData = createLevelData();
  for (const z of levelData.zones) {
    const enZone = translateZoneName(z.name, 'en');
    assert.ok(enZone && enZone !== z.name, `Missing English translation for zone "${z.name}"`);
    assert.equal(CJK_RE.test(enZone), false, `Zone English translation must not contain CJK: "${enZone}"`);
  }
  for (const [zhZ, enZ] of Object.entries(ZONE_EN_MAP)) {
    assert.ok(zhZ.length > 0 && enZ.length > 0);
    assert.equal(CJK_RE.test(enZ), false, `ZONE_EN_MAP['${zhZ}'] must not contain CJK: "${enZ}"`);
  }
});

test('i18n auto-detection respects URL ?lang > localStorage > navigator.language > headless fallback', () => {
  assert.equal(normalizeLang('en-US'), 'en');
  assert.equal(normalizeLang('zh-CN'), 'zh');
  assert.equal(normalizeLang('fr-FR'), null);

  // URL ?lang beats storage and browser language
  assert.equal(detectInitialLang({ search: '?lang=en', stored: 'zh', navigatorLang: 'zh-CN', isBrowser: true }), 'en');
  assert.equal(detectInitialLang({ search: '?cam=spawn&lang=zh-CN', stored: 'en', navigatorLang: 'en-US', isBrowser: true }), 'zh');

  // localStorage beats navigator.language
  assert.equal(detectInitialLang({ search: '', stored: 'en', navigatorLang: 'zh-CN', isBrowser: true }), 'en');
  assert.equal(detectInitialLang({ search: '', stored: 'zh', navigatorLang: 'en-US', isBrowser: true }), 'zh');

  // navigator.language routes Chinese -> zh and all international locales -> en
  assert.equal(detectInitialLang({ search: '', stored: '', navigatorLang: 'zh-CN', isBrowser: true }), 'zh');
  assert.equal(detectInitialLang({ search: '', stored: '', navigatorLang: 'zh-TW', isBrowser: true }), 'zh');
  assert.equal(detectInitialLang({ search: '', stored: '', navigatorLang: 'en-US', isBrowser: true }), 'en');
  assert.equal(detectInitialLang({ search: '', stored: '', navigatorLang: 'ja-JP', isBrowser: true }), 'en');
  assert.equal(detectInitialLang({ search: '', stored: '', navigatorLang: 'de-DE', isBrowser: true }), 'en');

  // Headless Node environment defaults deterministically to 'zh'
  assert.equal(detectInitialLang({ isBrowser: false }), 'zh');
});

test('i18n live language switching updates MissionSystem, HUD helpers, AudioSystem cues & subscribers cleanly', () => {
  const prev = getLang();
  const seen = [];
  const unsub = onLangChange((lang) => seen.push(lang));
  try {
    setLang('en', { persist: false });
    assert.equal(getLang(), 'en');

    const mission = new MissionSystem();
    assert.equal(CJK_RE.test(mission.getObjectiveText()), false);
    assert.equal(CJK_RE.test(mission.getDoorStatusText()), false);
    assert.match(mission.getObjectiveText(), /Cut Both Power Feeds 0\/2/);
    assert.match(mission.getDoorStatusText(), /Blast Door Locked/);

    const legend = formatKeybindLegend();
    assert.equal(legend.length, 10);
    for (const item of legend) {
      assert.equal(CJK_RE.test(item.action), false, `English keybind leaked CJK: ${item.action}`);
    }

    assert.equal(CJK_RE.test(computeReloadPromptState(0, 30, 60, false).text), false);
    assert.equal(CJK_RE.test(formatStanceReadout(true, false).label), false);
    assert.equal(CJK_RE.test(formatPointerHintState(false, false).text), false);
    assert.equal(CJK_RE.test(formatSettingsSummary('medium', false, false).text), false);
    assert.equal(CJK_RE.test(formatSettingsSliderReadout('quality', 'medium')), false);
    assert.equal(CJK_RE.test(formatPauseStatusSummary(true, false, false).statusText), false);
    assert.equal(CJK_RE.test(formatPauseStatusSummary(true, false, false).nextObjective), false);
    assert.equal(CJK_RE.test(formatMissionDebriefStats(120, 50, 30, 4).eliminationsLabel), false);
    assert.equal(CJK_RE.test(formatFireModeBadge('auto', false, 30).label), false);

    const cues = [];
    const audio = new AudioSystem((txt) => cues.push(txt));
    audio.playEmptyClick();
    audio.playBreakerSwitch('A');
    audio.playDoorUnlock();
    assert.equal(cues.length, 3);
    for (const c of cues) {
      assert.equal(CJK_RE.test(c), false, `English audio cue leaked CJK: ${c}`);
    }

    // Toggle back to Chinese and verify exact restoration
    assert.equal(toggleLang(), 'zh');
    assert.equal(mission.getObjectiveText(), '切断两路供电 0/2');
    assert.equal(t('menu.start'), '开始');
    assert.deepEqual(seen, ['en', 'zh']);
  } finally {
    unsub();
    setLang(prev, { persist: false });
  }
});

test('i18n template interpolation replaces variables cleanly and preserves missing tokens', () => {
  assert.equal(t('toast.powerCut', { zone: 'A', count: 1 }, 'en'), 'Zone A power cut (1/2)');
  assert.equal(t('toast.powerCut', { zone: 'B', count: 2 }, 'zh'), 'B 区供电已切断（2/2）');
  assert.equal(t('nonexistent.key', null, 'en'), 'nonexistent.key');
});

test('i18n keeps standalone dist/gun.html well under 2.000 MB hard ceiling', async () => {
  const fs = await import('node:fs');
  const distUrl = new URL('../dist/gun.html', import.meta.url);
  const bytes = fs.statSync(distUrl).size;
  const kb = bytes / 1024;
  assert.ok(kb <= 1575.0 && bytes < 2097152, `Expected bilingual dist/gun.html <= 1,575.0 KB, got ${kb.toFixed(1)} KB`);
});
