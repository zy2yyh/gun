import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DICT,
  ZONE_EN_MAP,
  SIGN_3D_EN_BY_ID,
  STORY_3D_BOARDS,
  normalizeLang,
  detectInitialLang,
  getLang,
  setLang,
  toggleLang,
  onLangChange,
  t,
  translateZoneName,
  getLocalizedSignContent,
  getDynamicBreakerSignStyle,
  getDynamicDoorSignStyle,
  getStoryBoardContent,
} from '../src/i18n/i18n.js';
import * as THREE from 'three';
import { buildLevelScene, syncLevelSignLanguage } from '../src/level/levelBuilder.js';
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
    audio.playReloadComplete();
    audio.playBreakerSwitch('A');
    audio.playDoorUnlock();
    audio.playPlayerHit();
    audio.playPaHornDestroy();
    audio.playRecorderPickup();
    audio.playWinchStart();
    audio.playVictory();
    audio.playDefeat();
    audio.resetLoops();
    assert.equal(cues.length, 10);
    for (const c of cues) {
      assert.equal(CJK_RE.test(c), false, `English audio cue leaked CJK: ${c}`);
    }

    // Smoke-test every AudioSystem.prototype.play* method to prevent TDZ/shadowing regressions
    for (const methodName of Object.getOwnPropertyNames(AudioSystem.prototype)) {
      if (!methodName.startsWith('play')) continue;
      assert.doesNotThrow(() => {
        audio[methodName]('A', false, false);
      }, `AudioSystem.${methodName}() must not throw`);
    }
    audio.resetLoops();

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

test('3D signage dictionaries cover all 20 level signs, dynamic breaker/door signs & story boards with zero EN CJK', () => {
  const levelData = createLevelData();
  assert.ok(levelData.signs.length >= 20, `Expected >= 20 mounted 3D signs, got ${levelData.signs.length}`);
  for (const s of levelData.signs) {
    assert.ok(SIGN_3D_EN_BY_ID[s.id], `Missing English 3D sign mapping for '${s.id}'`);
    const en = getLocalizedSignContent(s, 'en');
    assert.ok(en.text && en.text.trim().length > 0, `Empty EN text for '${s.id}'`);
    assert.equal(CJK_RE.test(en.text), false, `EN 3D sign text leaked CJK on '${s.id}': "${en.text}"`);
    if (en.subtext) {
      assert.equal(CJK_RE.test(en.subtext), false, `EN 3D sign subtext leaked CJK on '${s.id}': "${en.subtext}"`);
    }
    const zh = getLocalizedSignContent(s, 'zh');
    assert.equal(zh.text, s.text);
  }

  for (const key of ['A', 'B']) {
    for (const isCut of [false, true]) {
      const st = getDynamicBreakerSignStyle(key, isCut, 'en');
      assert.equal(CJK_RE.test(st.text), false, `Breaker ${key} EN text leaked CJK: ${st.text}`);
      assert.equal(CJK_RE.test(st.subtext), false, `Breaker ${key} EN subtext leaked CJK: ${st.subtext}`);
    }
  }
  for (const open of [false, true]) {
    const st = getDynamicDoorSignStyle(open, ['A', 'B'], 'en');
    assert.equal(CJK_RE.test(st.text), false, `Door EN text leaked CJK: ${st.text}`);
    assert.equal(CJK_RE.test(st.subtext), false, `Door EN subtext leaked CJK: ${st.subtext}`);
  }

  const sbEn = getStoryBoardContent('en');
  const sbZh = getStoryBoardContent('zh');
  assert.deepEqual(Object.keys(sbEn).sort(), Object.keys(sbZh).sort());
  const allEnStrings = [
    sbEn.rosterHeader,
    ...sbEn.rosterNormal,
    ...sbEn.rosterAlert,
    ...sbEn.noteA,
    ...sbEn.noteB,
    ...sbEn.stencilTunnel,
    ...sbEn.stencilZoneA,
    ...sbEn.stencilZoneB,
  ];
  for (const line of allEnStrings) {
    assert.ok(line.trim().length > 0);
    assert.equal(CJK_RE.test(line), false, `STORY_3D_BOARDS.en leaked CJK: "${line}"`);
  }
});

test('syncLevelSignLanguage redraws all static, dynamic & story 3D sign textures in-place on live EN<->ZH switch', () => {
  const prevDoc = globalThis.document;
  const prevLang = getLang();
  const drawnTexts = [];
  const mockGrad = { addColorStop() {} };
  const makeMockCtx = () => ({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1,
    globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    shadowColor: '', shadowBlur: 0, shadowOffsetY: 0,
    fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    fill() {}, stroke() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    fillText(txt) { drawnTexts.push(String(txt)); },
    strokeText() {}, setLineDash() {}, clip() {}, rect() {}, drawImage() {},
    measureText: (txt) => ({ width: String(txt || '').length * 10 }),
    createLinearGradient: () => mockGrad, createRadialGradient: () => mockGrad,
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {},
  });
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => makeMockCtx(), style: {} }) };
  try {
    setLang('zh', { persist: false });
    const scene = new THREE.Scene();
    const handles = buildLevelScene(scene, createLevelData(), null);
    const mission = new MissionSystem();

    assert.ok(handles.localizedSignTargets.length >= 10 && handles.localizedSignTargets.length < 20,
      `Expected deduplicated static sign texture targets (tower faces shared), got ${handles.localizedSignTargets.length}`);
    assert.equal(typeof handles.refreshStorySignLanguage, 'function');

    drawnTexts.length = 0;
    setLang('en', { persist: false });
    assert.equal(syncLevelSignLanguage(handles, mission), true);
    assert.equal(handles._lastSignLang, 'en');
    // Idempotent second call in same language does zero redundant canvas redraws
    assert.equal(syncLevelSignLanguage(handles, mission), false);

    assert.ok(drawnTexts.includes('CENTRAL CONTROL'), 'Expected CENTRAL CONTROL drawn on 3D roof sign');
    assert.ok(drawnTexts.includes('SUBSTATION'), 'Expected SUBSTATION drawn on 3D Tower A sign');
    assert.ok(drawnTexts.includes('PUMP HOUSE'), 'Expected PUMP HOUSE drawn on 3D Tower B sign');
    assert.ok(drawnTexts.includes('← ZONE A SUBSTATION'), 'Expected West directional sign in English');
    assert.ok(drawnTexts.includes('ZONE B PUMP HOUSE →'), 'Expected East directional sign in English');
    assert.ok(drawnTexts.includes('CREST CABLE CAR'), 'Expected Dam Crest station sign in English');
    assert.ok(drawnTexts.includes('BLAST DOOR LOCKED'), 'Expected dynamic door sign in English');
    assert.ok(drawnTexts.includes('ZONE A SWITCHGEAR'), 'Expected dynamic breaker A sign in English');
    assert.ok(drawnTexts.includes('HELIOS-07 // SHIFT PATROL LOG'), 'Expected Control Room whiteboard in English');
    assert.ok(drawnTexts.includes('MAINT NOTICE'), 'Expected Switchgear A sticky note in English');

    // Switch back to ZH and verify Chinese restoration
    drawnTexts.length = 0;
    setLang('zh', { persist: false });
    assert.equal(syncLevelSignLanguage(handles, mission), true);
    assert.ok(drawnTexts.includes('中央控制室'), 'Expected Chinese roof sign restored');
    assert.ok(drawnTexts.includes('HELIOS-07 // 值班巡检记录表'), 'Expected Chinese duty whiteboard restored');
  } finally {
    setLang(prevLang, { persist: false });
    globalThis.document = prevDoc;
  }
});

test('i18n keeps standalone dist/gun.html well under 2.000 MB hard ceiling', async () => {
  const fs = await import('node:fs');
  const distUrl = new URL('../dist/gun.html', import.meta.url);
  const bytes = fs.statSync(distUrl).size;
  const kb = bytes / 1024;
  assert.ok(kb <= 1585.0 && bytes < 2097152, `Expected bilingual + 3D signage dist/gun.html <= 1,585.0 KB, got ${kb.toFixed(1)} KB`);
});
