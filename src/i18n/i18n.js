// Zero-dependency bilingual i18n engine (Simplified Chinese 'zh' & English 'en').
// Detection priority: URL ?lang=en|zh > localStorage('gun_lang_v1') > navigator.language > 'zh' (Node/headless fallback).

export const LANG_STORAGE_KEY = 'gun_lang_v1';
export const SUPPORTED_LANGS = ['zh', 'en'];

export const ZONE_EN_MAP = {
  '检修隧道（安全区）': 'Maintenance Tunnel (Safe Zone)',
  '检修隧道': 'Maintenance Tunnel',
  '南侧入口广场': 'South Entry Plaza',
  '西侧高架栈桥': 'West Trestle Catwalk',
  '东侧低位排水渠': 'East Drainage Channel',
  'A 区 · 露天变压器场': 'Zone A · 115kV Substation',
  'B 区 · 排水泵房': 'Zone B · Drainage Pump House',
  '横向维修廊道': 'Cross-Maintenance Corridor',
  '中央控制室': 'Central Control Room',
  '中央控制室广场': 'Control Room Courtyard',
  '西侧楼梯': 'West Stairwell',
  '东侧坡道': 'East Access Ramp',
  '坝顶缆车站': 'Dam Crest Cable Car',
  '山间水电站': 'Helios Hydroelectric',
};

export const DICT = {
  zh: {
    'doc.title': 'gun',

    // Keybinds
    'key.wasd': '四向移动',
    'key.shift': '按住冲刺',
    'key.c': '切换蹲姿（低顶防站起）',
    'key.lmb': '连续射击（600 RPM）',
    'key.rmb': '全息开镜（专注视野）',
    'key.r': '换弹（战术 / 空仓拉栓）',
    'key.t': '战术手电开关',
    'key.v': '检视武器',
    'key.e': '交互 / 长按切断供电',
    'key.esc': '暂停行动',
    'key.space': '跳跃 · 鼠标环视瞄准',

    // Main menu
    'menu.weather': '暴雨 7°C',
    'menu.kicker': '赫利俄斯水电站 · SECTOR 07',
    'menu.subtitle': '第一人称雨夜战术潜入与撤离',
    'menu.step1': '切断 <strong>A 变压器场</strong> 与 <strong>B 排水泵房</strong> 两路供电',
    'menu.step2': '进入 <strong>中央控制室</strong> 取走橙色数据记录器',
    'menu.step3': '登上 <strong>坝顶缆车</strong> 启动绞盘并坚守 8 秒撤离',
    'menu.start': '开始',
    'menu.settings': '设置',
    'menu.controls': '操作说明',
    'menu.bottomHint': 'WASD 移动 · 鼠标瞄准 · 右键全息开镜 · E 交互 · H 隐藏界面 · Esc 暂停',

    // Pause screen
    'pause.title': '行动已暂停',
    'pause.desc': '模拟、空间音频与任务计时均已冻结。点击“继续行动”将重新锁定视角并回到现场。',
    'pause.resume': '继续行动',
    'pause.settings': '设置',
    'pause.controls': '操作说明',
    'pause.restart': '重新开始',
    'pause.menu': '返回主菜单',
    'pause.progress': '进度 {done}/{total} · A{a} B{b} REC{r}',
    'pause.nextCutBoth': '切断 A、B 两路供电',
    'pause.nextCutA': '切断 A 区供电',
    'pause.nextCutB': '切断 B 区供电',
    'pause.nextRecorder': '进入控制室取得记录器',
    'pause.nextExtract': '前往大坝顶缆车撤离',

    // Settings screen
    'settings.title': '系统设置',
    'settings.language': '界面语言 / Language',
    'settings.sens': '鼠标灵敏度',
    'settings.vol': '主音量',
    'settings.bob': '镜头晃动',
    'settings.quality': '画质档位',
    'settings.qualHigh': '高',
    'settings.qualMedShort': '中',
    'settings.qualLowShort': '低',
    'settings.qualMed': '中画质',
    'settings.qualLow': '低画质',
    'settings.dynRes': '动态渲染分辨率',
    'settings.showFps': '显示帧率 (FPS)',
    'settings.audioOn': '音频开启',
    'settings.audioMuted': '静音',
    'settings.fpsOn': 'FPS 显示',
    'settings.fpsOff': 'FPS 隐藏',
    'settings.reset': '恢复默认',
    'settings.back': '确认并返回',

    // Controls screen
    'controls.title': '操作说明',
    'controls.colMove': '移动与姿态',
    'controls.colCombat': '战斗与界面',
    'controls.back': '返回',

    // Result debrief
    'result.victoryBadge': '撤离成功',
    'result.defeatBadge': '行动失败',
    'result.victoryTitle': '已乘缆车安全撤离',
    'result.defeatTitle': '行动中止 · 生命归零',
    'result.victoryDesc': '橙色数据记录器已带离赫利俄斯水电站。按 Enter 可再次潜入。',
    'result.defeatDesc': '你在交火中倒下。按 Enter 可完整重置并重新潜入。',
    'result.statTime': '本局用时',
    'result.statKills': '击倒守卫',
    'result.statAcc': '命中率',
    'result.killsLabel': '{count} 名守卫',
    'result.restart': '重新开始（Enter）',
    'result.menu': '返回主菜单',

    // HUD
    'hud.pillA': 'A 变压器场',
    'hud.pillADone': 'A区已断电',
    'hud.pillB': 'B 排水泵房',
    'hud.pillBDone': 'B区已断电',
    'hud.alarm': '设施警报',
    'hud.flashlight': '[T] 灯',
    'hud.stanceStand': '站立',
    'hud.stanceCrouch': '蹲伏',
    'hud.stanceSprint': '冲刺',
    'hud.fireAuto': '连发',
    'hud.fireSemi': '单发',
    'hud.fireReload': '换弹',
    'hud.fireDry': '空仓',
    'hud.pointerHint': '点击画面锁定鼠标视角 · ESC 暂停',
    'hud.reloadEmptyPrompt': '弹匣已空 · 按 [R]',
    'hud.reloadDepleted': '弹药耗尽',
    'hud.reloadLowPrompt': '按 [R] 换弹',
    'hud.reloadEmptyProgress': '空仓换弹 · {pct}%',
    'hud.reloadTacProgress': '战术换弹 · {pct}%',
    'hud.ammoEmptyShort': '弹匣已空 · R',
    'hud.ammoCritical': '弹药危急',
    'hud.ammoLow': '弹药偏低',
    'hud.reserveLow': '备弹偏低',
    'hud.extractHolding': '缆车撤离中 · 保持在车厢内',
    'hud.extractReturn': '返回车厢继续撤离',
    'hud.extractDefault': '缆车撤离中',
    'hud.restoredToast': 'HUD 已恢复（按 H 隐藏界面）',

    // Mission objectives & door status
    'mission.victory': '撤离成功',
    'mission.defeat': '任务失败',
    'mission.cutPower': '切断两路供电 {cut}/2',
    'mission.enterCtrl': '进入中央控制室取得橙色记录器',
    'mission.goDam': '前往坝顶缆车站',
    'mission.extractHold': '留在缆车内撤离 ({sec} / {dur} 秒)',
    'mission.extractReturn': '返回缆车车厢继续撤离 ({sec} / {dur} 秒)',
    'mission.doorOpen': '中央控制室应急门已开启',
    'mission.doorLocked': '应急门已锁定：缺少 {missing} 区断电',
    'mission.missingJoiner': '、',

    // Interact prompts & 3D markers & toasts
    'interact.cuttingPower': '正在切断 {zone} 区供电...',
    'interact.holdCutPower': '[按住 E 1.5秒] 切断 {zone} 区供电',
    'interact.takeRecorder': '[按 E] 取得橙色记录器',
    'interact.startWinch': '[按 E] 启动缆车绞盘撤离',
    'interact.needRecorder': '需先取得中央控制室的橙色记录器',
    'marker.cutA': '切断 A',
    'marker.cutB': '切断 B',
    'marker.recorder': '记录器',
    'marker.extract': '缆车撤离',
    'toast.start': '潜入开始：切断 A、B 两路供电',
    'toast.lowCeiling': '上方低顶空间不足，无法站起',
    'toast.killHead': '精准爆头 · 击倒守卫',
    'toast.killBody': '已击倒守卫',
    'toast.powerCut': '{zone} 区供电已切断（{count}/2）',
    'toast.doorOpened': '两路供电已切断，中央控制室应急门已开启！',
    'toast.recorderTaken': '取得橙色记录器！警报触发，前往坝顶缆车站',
    'toast.winchStarted': '缆车绞盘已启动！留在车厢内等待 8 秒',
    'toast.extractComplete': '撤离完成！缆车正在驶离坝顶...',

    // Audio accessibility visual cues
    'cue.enemyFire': '敌方开火',
    'cue.co2Vent': 'CO2 气瓶泄压',
    'cue.dryFire': '弹匣已空 · 按 R 换弹',
    'cue.reloadDone': '换弹完成',
    'cue.paDestroyed': '广播喇叭已损毁',
    'cue.underFire': '受到射击',
    'cue.powerCut': '{zone} 区供电已切断',
    'cue.doorOpened': '中央控制室应急门已开启',
    'cue.alarm': '已取得橙色记录器 · 设施警报响起',
    'cue.winchStart': '缆车绞盘已启动 · 保持在车厢内',
    'cue.victory': '缆车驶离 · 撤离成功',
    'cue.defeat': '生命归零 · 任务失败',

    // Startup / WebGL2 error
    'err.webglHeading': '无法启动 3D 渲染（缺少 WebGL 2）',
    'err.webglMissing': '当前浏览器或显卡环境不支持 WebGL 2，无法启动 gun。请启用硬件加速或使用最新版桌面 Chrome。',
    'err.webglHint': '建议检查项：确保浏览器已开启硬件加速、升级至桌面 Chrome 最新版本，并确认显卡驱动正常。',
    'err.initPrefix': '初始化游戏时发生错误：{msg}',
  },

  en: {
    'doc.title': 'gun — HELIOS-07',

    // Keybinds
    'key.wasd': 'Move (4-way)',
    'key.shift': 'Hold to Sprint',
    'key.c': 'Toggle Crouch (Low-Ceiling Safe)',
    'key.lmb': 'Full-Auto Fire (600 RPM)',
    'key.rmb': 'Holographic ADS (Focus Mode)',
    'key.r': 'Reload (Tactical / Dry Bolt-Rack)',
    'key.t': 'Toggle Weapon Flashlight',
    'key.v': 'Inspect Weapon',
    'key.e': 'Interact / Hold to Cut Power',
    'key.esc': 'Pause Mission',
    'key.space': 'Jump · Mouse Look & Aim',

    // Main menu
    'menu.weather': 'STORM 7°C',
    'menu.kicker': 'HELIOS HYDROELECTRIC · SECTOR 07',
    'menu.subtitle': 'First-Person Rainy-Night Tactical Infiltration & Extraction',
    'menu.step1': 'Cut power at <strong>Zone A Substation</strong> & <strong>Zone B Pump House</strong>',
    'menu.step2': 'Breach <strong>Central Control Room</strong> & recover the orange flight recorder',
    'menu.step3': 'Board the <strong>Dam Crest Cable Car</strong>, engage winch & hold for 8s',
    'menu.start': 'DEPLOY',
    'menu.settings': 'SETTINGS',
    'menu.controls': 'CONTROLS',
    'menu.bottomHint': 'WASD Move · Mouse Aim · RMB Holo ADS · E Interact · H Hide HUD · Esc Pause',

    // Pause screen
    'pause.title': 'MISSION PAUSED',
    'pause.desc': 'Simulation, spatial audio, and mission clock are frozen. Click Resume to re-lock pointer and return to the field.',
    'pause.resume': 'RESUME',
    'pause.settings': 'SETTINGS',
    'pause.controls': 'CONTROLS',
    'pause.restart': 'RESTART',
    'pause.menu': 'MAIN MENU',
    'pause.progress': 'PROGRESS {done}/{total} · A{a} B{b} REC{r}',
    'pause.nextCutBoth': 'Cut Zone A & B power',
    'pause.nextCutA': 'Cut Zone A power',
    'pause.nextCutB': 'Cut Zone B power',
    'pause.nextRecorder': 'Recover Control Room recorder',
    'pause.nextExtract': 'Extract at Dam Crest cable car',

    // Settings screen
    'settings.title': 'PREFERENCES',
    'settings.language': 'Language / 语言',
    'settings.sens': 'Mouse Sensitivity',
    'settings.vol': 'Master Volume',
    'settings.bob': 'Head Bobbing',
    'settings.quality': 'Graphics Quality',
    'settings.qualHigh': 'HIGH',
    'settings.qualMedShort': 'MED',
    'settings.qualLowShort': 'LOW',
    'settings.qualMed': 'Medium',
    'settings.qualLow': 'Low',
    'settings.dynRes': 'Dynamic Resolution',
    'settings.showFps': 'Show FPS Counter',
    'settings.audioOn': 'Audio On',
    'settings.audioMuted': 'Muted',
    'settings.fpsOn': 'FPS Shown',
    'settings.fpsOff': 'FPS Hidden',
    'settings.reset': 'RESET',
    'settings.back': 'APPLY & BACK',

    // Controls screen
    'controls.title': 'CONTROLS',
    'controls.colMove': 'MOVEMENT & STANCE',
    'controls.colCombat': 'COMBAT & INTERFACE',
    'controls.back': 'BACK',

    // Result debrief
    'result.victoryBadge': 'EXTRACTED',
    'result.defeatBadge': 'MISSION FAILED',
    'result.victoryTitle': 'Safe Extraction via Crest Gondola',
    'result.defeatTitle': 'Operation Aborted · Operator Down',
    'result.victoryDesc': 'Orange data recorder secured from Helios Hydroelectric Facility. Press Enter to deploy again.',
    'result.defeatDesc': 'You fell in combat. Press Enter for a full reset and fresh infiltration.',
    'result.statTime': 'TIME',
    'result.statKills': 'HOSTILES',
    'result.statAcc': 'ACCURACY',
    'result.killsLabel': '{count} Hostiles',
    'result.restart': 'DEPLOY AGAIN (Enter)',
    'result.menu': 'MAIN MENU',

    // HUD
    'hud.pillA': 'ZONE A SUBSTATION',
    'hud.pillADone': 'ZONE A CUT',
    'hud.pillB': 'ZONE B PUMPS',
    'hud.pillBDone': 'ZONE B CUT',
    'hud.alarm': 'FACILITY ALARM',
    'hud.flashlight': '[T] LIGHT',
    'hud.stanceStand': 'STAND',
    'hud.stanceCrouch': 'CROUCH',
    'hud.stanceSprint': 'SPRINT',
    'hud.fireAuto': 'FULL',
    'hud.fireSemi': 'SINGLE',
    'hud.fireReload': 'RELOAD',
    'hud.fireDry': 'EMPTY',
    'hud.pointerHint': 'CLICK VIEWPORT TO LOCK MOUSE · ESC PAUSE',
    'hud.reloadEmptyPrompt': 'MAG EMPTY · PRESS [R]',
    'hud.reloadDepleted': 'NO AMMO',
    'hud.reloadLowPrompt': 'PRESS [R] TO RELOAD',
    'hud.reloadEmptyProgress': 'DRY RELOAD · {pct}%',
    'hud.reloadTacProgress': 'TAC RELOAD · {pct}%',
    'hud.ammoEmptyShort': 'EMPTY · R',
    'hud.ammoCritical': 'AMMO CRITICAL',
    'hud.ammoLow': 'LOW AMMO',
    'hud.reserveLow': 'LOW RESERVE',
    'hud.extractHolding': 'EXTRACTING · STAY INSIDE CABIN',
    'hud.extractReturn': 'RETURN TO CABIN TO RESUME',
    'hud.extractDefault': 'EXTRACTING',
    'hud.restoredToast': 'HUD Restored (Press H to hide)',

    // Mission objectives & door status
    'mission.victory': 'Extraction Complete',
    'mission.defeat': 'Mission Failed',
    'mission.cutPower': 'Cut Both Power Feeds {cut}/2',
    'mission.enterCtrl': 'Enter Control Room & Grab Orange Recorder',
    'mission.goDam': 'Proceed to Dam Crest Cable Car',
    'mission.extractHold': 'Hold Inside Cable Car ({sec} / {dur}s)',
    'mission.extractReturn': 'Return to Cable Car Cabin ({sec} / {dur}s)',
    'mission.doorOpen': 'Control Room Blast Door Unlocked',
    'mission.doorLocked': 'Blast Door Locked: Cut Zone {missing} Power',
    'mission.missingJoiner': ' & ',

    // Interact prompts & 3D markers & toasts
    'interact.cuttingPower': 'Cutting Zone {zone} power...',
    'interact.holdCutPower': '[HOLD E 1.5s] Cut Zone {zone} Power',
    'interact.takeRecorder': '[PRESS E] Grab Orange Recorder',
    'interact.startWinch': '[PRESS E] Start Cable Car Winch',
    'interact.needRecorder': 'Recover the orange recorder in Central Control first',
    'marker.cutA': 'CUT A',
    'marker.cutB': 'CUT B',
    'marker.recorder': 'RECORDER',
    'marker.extract': 'EXTRACT',
    'toast.start': 'Infiltration active: cut Zone A & B power feeds',
    'toast.lowCeiling': 'Overhead clearance too low to stand',
    'toast.killHead': 'HEADSHOT · HOSTILE DOWN',
    'toast.killBody': 'HOSTILE ELIMINATED',
    'toast.powerCut': 'Zone {zone} power cut ({count}/2)',
    'toast.doorOpened': 'Both feeds cut — Control Room blast door unlocked!',
    'toast.recorderTaken': 'Recorder secured! Facility alarm triggered — move to Dam Crest',
    'toast.winchStarted': 'Winch engaged! Hold inside cable car for 8 seconds',
    'toast.extractComplete': 'Extraction complete! Cable car departing dam crest...',

    // Audio accessibility visual cues
    'cue.enemyFire': 'Hostile Gunfire',
    'cue.co2Vent': 'CO2 Cylinder Venting',
    'cue.dryFire': 'Mag Empty · Press R',
    'cue.reloadDone': 'Reload Complete',
    'cue.paDestroyed': 'PA Horn Destroyed',
    'cue.underFire': 'Taking Fire',
    'cue.powerCut': 'Zone {zone} Power Cut',
    'cue.doorOpened': 'Control Room Door Unlocked',
    'cue.alarm': 'Recorder Secured · Facility Alarm',
    'cue.winchStart': 'Winch Engaged · Stay Inside',
    'cue.victory': 'Cable Car Departing · Extracted',
    'cue.defeat': 'Operator Down · Mission Failed',

    // Startup / WebGL2 error
    'err.webglHeading': 'Unable to Start 3D Renderer (WebGL 2 Required)',
    'err.webglMissing': 'Your browser or GPU does not support WebGL 2, which is required to run gun. Enable hardware acceleration or use the latest desktop Chrome/Edge.',
    'err.webglHint': 'Checklist: enable browser hardware acceleration, update to the latest desktop Chrome or Edge, and verify your graphics drivers.',
    'err.initPrefix': 'Initialization error: {msg}',
  },
};

export function normalizeLang(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s === 'zh' || s.startsWith('zh-') || s.startsWith('zh_')) return 'zh';
  if (s === 'en' || s.startsWith('en-') || s.startsWith('en_')) return 'en';
  return null;
}

export function detectInitialLang({ search = null, stored = null, navigatorLang = null, isBrowser = null } = {}) {
  const browserEnv = isBrowser !== null ? Boolean(isBrowser) : typeof window !== 'undefined' && typeof document !== 'undefined';

  // 1. URL query ?lang=en|zh
  const rawSearch = search !== null ? search : browserEnv ? window.location?.search || '' : '';
  if (rawSearch) {
    try {
      const params = new URLSearchParams(rawSearch);
      const fromUrl = normalizeLang(params.get('lang'));
      if (fromUrl) return fromUrl;
    } catch {
      // ignore malformed query strings
    }
  }

  // 2. Persisted user choice in localStorage
  let fromStorage = normalizeLang(stored);
  if (!fromStorage && stored === null && browserEnv) {
    try {
      fromStorage = normalizeLang(window.localStorage?.getItem(LANG_STORAGE_KEY));
    } catch {
      // ignore storage errors
    }
  }
  if (fromStorage) return fromStorage;

  // 3. Browser navigator language (Chinese -> 'zh', all other international locales -> 'en')
  if (navigatorLang !== null) {
    const rawNav = String(navigatorLang || '').trim().toLowerCase();
    if (rawNav) return rawNav.startsWith('zh') ? 'zh' : 'en';
  } else if (browserEnv && typeof navigator !== 'undefined') {
    const navLang = (Array.isArray(navigator.languages) && navigator.languages[0]) || navigator.language || '';
    const rawNav = String(navLang).trim().toLowerCase();
    if (rawNav) return rawNav.startsWith('zh') ? 'zh' : 'en';
  }

  // 4. Headless / Node deterministic default preserves existing test expectations
  return 'zh';
}

let currentLang = detectInitialLang();
const listeners = new Set();

function _syncDocumentLang(lang) {
  if (typeof document === 'undefined') return;
  try {
    if (document.documentElement) {
      document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    }
    const title = DICT[lang]?.['doc.title'];
    if (title && typeof document.title === 'string') {
      document.title = title;
    }
  } catch {
    // ignore headless mock document limitations
  }
}

_syncDocumentLang(currentLang);

export function getLang() {
  return currentLang;
}

export function setLang(lang, { persist = true } = {}) {
  const next = normalizeLang(lang);
  if (!next) return currentLang;
  const changed = next !== currentLang;
  currentLang = next;
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }
  _syncDocumentLang(next);
  if (changed) {
    for (const fn of listeners) {
      try {
        fn(next);
      } catch {
        // isolate listener errors
      }
    }
  }
  return currentLang;
}

export function toggleLang() {
  return setLang(currentLang === 'en' ? 'zh' : 'en');
}

export function onLangChange(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function t(key, vars = null, langOverride = null) {
  const lang = normalizeLang(langOverride) || currentLang;
  const table = DICT[lang] || DICT.zh;
  let str = table[key];
  if (str === undefined) str = DICT.zh[key];
  if (str === undefined) return key;
  if (vars && typeof vars === 'object') {
    str = str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
  }
  return str;
}

export function translateZoneName(rawZoneName, langOverride = null) {
  const lang = normalizeLang(langOverride) || currentLang;
  const raw = String(rawZoneName || '');
  if (lang !== 'en') return raw;
  return ZONE_EN_MAP[raw] || raw;
}
