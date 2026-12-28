// Main GameEngine orchestrating simulation, rendering, input, mission, combat, audio, and UI.

import { GAME_CONFIG } from '../config/gameConfig.js';
import { t, translateZoneName, onLangChange } from '../i18n/i18n.js';
import { FixedTimestepLoop } from '../core/loop.js';
import { InputManager } from '../core/input.js';
import { CollisionWorld } from '../physics/collision.js';
import {
  createLevelData,
  populateCollisionWorld,
  isPointInBox,
  getZoneNameAt,
} from '../level/levelData.js';
import {
  buildLevelScene,
  syncLevelVisuals,
  syncLevelSignLanguage,
  damageDestructibleProp,
  resetDestructibleProps,
  getControlRoomWindowStatus,
  computePaAlarmGain,
} from '../level/levelBuilder.js';
import {
  isPositionIndoors,
  isPositionInControlRoom,
  isPositionInPumpHouse,
  isUnderMetalCanopy,
} from '../level/livingWorld.js';
import { PlayerController, detectFootstepSurface } from '../player/playerController.js';
import { WeaponSystem } from '../weapon/weaponSystem.js';
import { MissionSystem, MISSION_OUTCOME } from '../mission/missionSystem.js';
import { EnemyAgent } from '../enemy/enemyLogic.js';
import { EnemyView } from '../enemy/enemyView.js';
import { GameRenderer } from '../render/renderer.js';
import { computeSuppressorRainSteamIntensity } from '../render/weaponViewmodel.js';
import { AudioSystem } from '../audio/audioSystem.js';
import { HudManager } from '../ui/hud.js';
import { MultiplayerManager, TEAM } from '../multiplayer/multiplayerManager.js';
import { RemotePlayerView } from '../multiplayer/remotePlayerView.js';

const SETTINGS_STORAGE_KEY = 'gun_m1_settings_v1';

// Pure deterministic R13 URL query helper for automated ?ads=1 optical sightline inspection!
export function parseAdsQueryFlag(search = '') {
  try {
    return new URLSearchParams(String(search || '')).get('ads') === '1';
  } catch {
    return false;
  }
}

function loadSavedSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...GAME_CONFIG.defaultSettings };
    const parsed = JSON.parse(raw);
    return { ...GAME_CONFIG.defaultSettings, ...parsed };
  } catch {
    return { ...GAME_CONFIG.defaultSettings };
  }
}

function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Gracefully ignored under restricted file:// storage policies.
  }
}

export class GameEngine {
  constructor(canvasContainer, uiRoot) {
    this.canvasContainer = canvasContainer;
    this.uiRoot = uiRoot;
    this.settings = loadSavedSettings();

    // Phase: 'menu' | 'playing' | 'paused' | 'departure' | 'result'
    this.phase = 'menu';
    this.visualTime = 0;
    this.departureTimer = 0;
    this.currentInteractHint = null;
    this._menuParallaxX = 0;
    this._menuParallaxY = 0;
    this._menuTargetParallaxX = 0;
    this._menuTargetParallaxY = 0;

    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', (e) => {
        if (this.phase !== 'menu') return;
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        this._menuTargetParallaxX = (e.clientX / w - 0.5) * 2;
        this._menuTargetParallaxY = (e.clientY / h - 0.5) * 2;
      });
      // M1.5 Photo-Mode clean UI toggle ('H' key during play hides/restores ALL HUD cleanly!)
      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyH' && !e.repeat && this.phase === 'playing') {
          this.hud?.togglePhotoMode();
        }
      });
    }

    // 1. Level blueprint & collision world
    this.levelData = createLevelData();
    this.collisionWorld = new CollisionWorld(GAME_CONFIG.world.bounds);
    populateCollisionWorld(this.collisionWorld, this.levelData);

    // 2. Renderer (checks WebGL 2 availability)
    this.renderer = new GameRenderer(this.canvasContainer, this.settings);
    this.levelHandles = buildLevelScene(
      this.renderer.scene,
      this.levelData,
      this.renderer.planarReflection.sharedUniforms
    );

    // 3. Gameplay systems
    this.player = new PlayerController(this.levelData.playerSpawn, GAME_CONFIG.player);
    this.weapon = new WeaponSystem(GAME_CONFIG.weapon);
    this.mission = new MissionSystem(GAME_CONFIG.mission);
    this._unsubSignLang = onLangChange((lang) => {
      syncLevelSignLanguage(this.levelHandles, this.mission, lang);
    });

    // 4. Enemies (array-driven for seamless M2 scaling) & Multiplayer PvP state
    this.enemies = [];
    this._initEnemies();
    this.multiplayer = null;
    this.remoteViews = new Map();
    this._mpOpts = null;

    // 5. Audio + HUD + Input
    this.hud = new HudManager(
      this.uiRoot,
      {
        onStart: () => this.startNewRun(),
        onStartMultiplayer: (opts) => this.startMultiplayerMatch(opts),
        onRtcAction: (action, code, opts) => this._handleRtcSignalAction(action, code, opts),
        onResume: () => this.resume(),
        onRestart: () => this.restart(),
        onReturnToMenu: () => this.returnToMenu(),
        onSettingsChange: (next) => this.updateSettings(next),
        onUiHover: () => this.audio?.playUiHover(),
        onUiClick: () => this.audio?.playUiClick(),
      },
      this.settings
    );

    this.audio = new AudioSystem((cueText, isWarn) => {
      if (this.phase === 'playing' || this.phase === 'departure') {
        this.hud.pushAudioCue(cueText, isWarn);
      }
    });
    this.audio.setVolume(this.settings.masterVolume);
    this.renderer.onShellBounce = (bounceNum) => {
      if (this.phase === 'playing') {
        this.audio.playShellClink?.(bounceNum, this._detectPlayerFootSurface());
      }
    };

    this.input = new InputManager(this.renderer.getDomElement(), {
      onPauseRequested: (reason) => this._handlePauseRequest(reason),
      onPointerLockChange: () => {},
      onEnterPressed: () => {
        if (this.phase === 'result') {
          this.restart();
        }
      },
    });
    this.input.attach();

    // Clicking canvas during play re-locks pointer if released without pause
    this.renderer.getDomElement().addEventListener('click', () => {
      if (this.phase === 'playing' && !this.input.pointerLocked) {
        this.audio.unlock();
        this.input.requestPointerLock();
      }
    });

    // 6. Fixed-timestep simulation loop
    this.loop = new FixedTimestepLoop({
      fixedStep: GAME_CONFIG.simulation.fixedStep,
      maxFrameDelta: GAME_CONFIG.simulation.maxFrameDelta,
      maxSubSteps: GAME_CONFIG.simulation.maxSubSteps,
      onFixedUpdate: (dt) => this._fixedUpdate(dt),
      onRender: (dt) => this._renderFrame(dt),
    });

    // Initial menu state render (or opt-in deterministic benchmark camera preset via URL params)
    syncLevelVisuals(this.levelHandles, this.mission, 0, 0);
    this.hud.showScreen('menu');
    this.loop.setPaused(true);
    this._setupBenchmarkOverlayIfRequested();
    this.loop.start();
  }

  _setupBenchmarkOverlayIfRequested() {
    if (typeof window === 'undefined' || !window.location?.search) return;
    const params = new URLSearchParams(window.location.search);
    const camPreset = params.get('cam');
    const showPerf = params.get('perf') === '1';
    const hideUi = params.get('hideui') === '1';
    const cleanMode = params.get('clean') === '1';
    const hideGun = params.get('hidegun') === '1';
    const freeze = params.get('freeze') === '1';
    const live = params.get('live') === '1';
    const qualityOverride = params.get('quality');

    if (qualityOverride === 'low' || qualityOverride === 'medium') {
      this.updateSettings({ quality: qualityOverride });
      this.hud.syncSettingsUI(this.settings);
    }

    this._benchConfig = {
      camPreset,
      showPerf,
      hideUi,
      cleanMode,
      freeze,
      frameTimes: [],
      perfEl: null,
    };
    if (cleanMode) this.hud.setCleanMode(true);

    if (showPerf) {
      const el = document.createElement('div');
      el.id = 'bench-perf-strip';
      el.style.cssText =
        'position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;' +
        'background:rgba(8,12,18,0.88);border:1px solid rgba(234,181,71,0.65);color:#e6e9ec;' +
        'font:700 12px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;padding:5px 12px;letter-spacing:0.04em;';
      document.body.appendChild(el);
      this._benchConfig.perfEl = el;
    }

    const PRESETS = {
      spawn: { pos: { x: 0, y: 0, z: 44.5 }, yaw: 0, pitch: -0.02 },
      zoneA: { pos: { x: -37.2, y: 4.0, z: 10.2 }, yaw: 0.72, pitch: -0.04 },
      courtyard: { pos: { x: -5.5, y: 4.0, z: 0.8 }, yaw: 0.06, pitch: -0.02 },
      control: { pos: { x: 0, y: 4.0, z: -12.4 }, yaw: 0, pitch: -0.05, openDoor: true },
      dam: { pos: { x: -16.5, y: 10.0, z: -41.5 }, yaw: -0.95, pitch: 0.02 },
      // Close-up & vista visual craft audit cameras
      breakerB: { pos: { x: 47.4, y: 0.0, z: 3.5 }, yaw: -Math.PI / 2, pitch: -0.14 },
      transformer: { pos: { x: -45.2, y: 4.0, z: 7.4 }, yaw: 0.92, pitch: 0.05 },
      enemy: { pos: { x: -5.3, y: 4.0, z: -3.2 }, yaw: 0.08, pitch: -0.04 },
      mountains: { pos: { x: 10.0, y: 14.5, z: -49.5 }, yaw: 0.06, pitch: 0.02 },
      lampClose: { pos: { x: 0.0, y: 4.0, z: -13.9 }, yaw: 0.0, pitch: 1.04, openDoor: true },
      controlScada: { pos: { x: -0.8, y: 4.0, z: -15.4 }, yaw: 0.405, pitch: -0.075, openDoor: true },
      metalDoor: { pos: { x: 0.0, y: 4.0, z: -6.8 }, yaw: 0.0, pitch: -0.08 },
      // 50-Pass Object Realism Macro Audit Cameras
      mugClose: { pos: { x: 1.06, y: 3.74, z: -16.82 }, yaw: 0.0, pitch: -0.50, openDoor: true },
      recorderClose: { pos: { x: 0.32, y: 3.96, z: -16.22 }, yaw: 0.08, pitch: -0.36, openDoor: true },
      chairClose: { pos: { x: -2.55, y: 3.77, z: -14.95 }, yaw: 0.825, pitch: -0.535, openDoor: true },
      toolboxClose: { pos: { x: 1.85, y: 3.47, z: -15.35 }, yaw: -0.575, pitch: -0.76, openDoor: true },
      cableCarClose: { pos: { x: -7.6, y: 11.4, z: -41.4 }, yaw: -0.894, pitch: 0.05 },
      enemyClose: { pos: { x: -5.45, y: 4.0, z: -2.55 }, yaw: 0.04, pitch: -0.135 },
      pumpClose: { pos: { x: 42.8, y: 0.0, z: 12.2 }, yaw: 0.08, pitch: -0.06 },
      stairsClose: { pos: { x: -24.4, y: 4.0, z: -19.8 }, yaw: 0.0, pitch: 0.20 },
      // R01, R03, R04 & R06 Dedicated Audit Cameras (preserve all existing presets!)
      windowClose: { pos: { x: -6.9, y: 4.0, z: -5.2 }, yaw: 0.0, pitch: 0.38 },
      opticClose: { pos: { x: 0.0, y: 0.0, z: 42.5 }, yaw: 0.0, pitch: 0.02 },
      consoleClose: { pos: { x: -5.35, y: 4.18, z: -15.20 }, yaw: 1.38, pitch: -0.19, openDoor: true },
      tunnelInfra: { pos: { x: -2.05, y: 0.0, z: 45.25 }, yaw: 2.36, pitch: -0.15 },
      damHoist: { pos: { x: -21.2, y: 10.0, z: -43.4 }, yaw: 0.62, pitch: 0.14 },
      breakerClose: { pos: { x: -47.45, y: 4.0, z: 3.50 }, yaw: Math.PI / 2, pitch: -0.20 },
      // R07 Inspection Camera framing West Trestle galvanized grating, kickplate, stanchion baseplates & bulkhead cage light!
      catwalkClose: { pos: { x: -41.5, y: 4.0, z: 20.0 }, yaw: -0.36, pitch: -0.22 },
    };

    const forceFlashlight = params.get('flashlight') === '1';
    const forceAds = parseAdsQueryFlag(window.location.search);
    const inspectParam = params.get('inspect');
    this._benchConfig.forceAds = forceAds;

    if (forceAds && !(camPreset && PRESETS[camPreset])) {
      this.weapon.adsBlend = 1.0;
    }

    if (camPreset && PRESETS[camPreset]) {
      const p = PRESETS[camPreset];
      this.phase = 'playing';
      this.hud.showScreen('playing');
      this.loop.setPaused(!live); // Hold fixed camera pose deterministically unless ?live=1 interactive test requested!
      this.player.position = { ...p.pos };
      this.player.yaw = p.yaw;
      this.player.pitch = p.pitch;
      if (p.openDoor) {
        this.mission.breakers.A = true;
        this.mission.breakers.B = true;
        this.mission.doorOpen = true;
        this.levelHandles.doorUnlockElapsed = 3.0;
        this.collisionWorld.setColliderActive('control_door', false);
      }
      if (p.flashlight || forceFlashlight) {
        this.weapon.flashlightOn = true;
      }
      if (forceAds) {
        this.weapon.adsBlend = 1.0;
      }
      if (inspectParam !== null && inspectParam !== '0') {
        const parsed = parseFloat(inspectParam);
        const prog = Number.isFinite(parsed) && parsed > 0 && parsed < 1 ? parsed : 0.66;
        this.weapon.isInspecting = true;
        this.weapon.inspectTimer = this.weapon.inspectDuration * (1 - prog);
        this.renderer.weaponView?.snapInspectPose(prog);
      }
      if (freeze) {
        this.visualTime = 8.4; // Deterministic mid-storm non-lightning instant
      }
      if (hideUi || cleanMode) {
        this.hud.el.hud.classList.add('hidden');
      }
      if (hideGun) {
        this.renderer.weaponView?.setVisible(false);
        this._benchConfig.hideGun = true;
      }
    }
  }

  _initEnemies() {
    for (let i = 0; i < this.levelData.enemies.length; i += 1) {
      const def = this.levelData.enemies[i];
      const agent = new EnemyAgent(def, GAME_CONFIG.enemy, 101 + i * 37);
      const view = new EnemyView(agent);
      this.renderer.scene.add(view.root);
      view.sync();
      if (this.levelHandles?.reflectionHideList && view.reflectionHideMeshes) {
        this.levelHandles.reflectionHideList.push(...view.reflectionHideMeshes);
      }
      this.enemies.push({ agent, view });
    }
  }

  updateSettings(next) {
    this.settings = { ...this.settings, ...next };
    saveSettings(this.settings);
    this.audio.setVolume(this.settings.masterVolume);
    this.renderer.onShellBounce = (bounceNum) => {
      if (this.phase === 'playing') {
        this.audio.playShellClink?.(bounceNum, this._detectPlayerFootSurface());
      }
    };
    this.renderer.applySettings(this.settings);
    if (this.levelHandles?.moonLight) {
      this.levelHandles.moonLight.castShadow = this.settings.quality !== 'low';
    }
  }

  startNewRun() {
    this._stopMultiplayer();
    this.audio.unlock();
    this._resetSimulationState();
    this.phase = 'playing';
    this.audio.setPaused(false);
    this.hud.showScreen('playing');
    this.loop.setPaused(false);
    this.input.requestPointerLock();
    this.hud.showToast(t('toast.start'), 2.4);
  }

  _stopMultiplayer() {
    if (this.multiplayer) {
      this.multiplayer.stop();
      this.multiplayer = null;
    }
    for (const view of this.remoteViews.values()) {
      this.renderer.scene.remove(view.root);
      view.dispose();
    }
    this.remoteViews.clear();
    this.hud?.updateMultiplayerHud?.(null);
  }

  async _handleRtcSignalAction(action, code, opts) {
    try {
      if (!this.multiplayer || this.multiplayer.mode !== 'webrtc') {
        this._setupMultiplayerInstance({ ...opts, mode: 'webrtc' });
        this.multiplayer.start();
      }
      if (action === 'offer') {
        return await this.multiplayer.transport.createWebRTCOfferCode();
      }
      if (action === 'answer') {
        return await this.multiplayer.transport.acceptWebRTCOfferAndCreateAnswer(code);
      }
      if (action === 'apply') {
        await this.multiplayer.transport.acceptWebRTCAnswerCode(code);
        this.hud.showToast('WebRTC P2P Connected', 2.0);
      }
    } catch (err) {
      this.hud.showToast(String(err?.message || err), 2.5);
    }
    return '';
  }

  _setupMultiplayerInstance(opts) {
    this._stopMultiplayer();
    this._mpOpts = { ...opts };
    this.multiplayer = new MultiplayerManager({
      ...opts,
      onLocalDamaged: (damage, attackerPos) => {
        const applied = this.player.applyDamage(damage, attackerPos, false);
        if (applied) this.audio.playPlayerHit();
        return { killed: this.player.hp <= 0 };
      },
      onRemoteShot: (msg) => {
        if (msg.origin && msg.endPoint) {
          this.renderer.spawnTracer(msg.origin, msg.endPoint, msg.team !== this.multiplayer?.team);
          this.audio.playShot(true, { isIndoors: isPositionIndoors(this.player.position), distance: 12 });
        }
      },
      onKillFeed: (entry) => {
        this.hud.showToast(`${entry.killer} ▸ ${entry.victim}`, 1.8);
      },
      onMatchEnd: (winnerTeam) => {
        const won = winnerTeam === this.multiplayer?.team;
        this.hud.showToast(winnerTeam === TEAM.RED ? t('mp.winRed') : t('mp.winBlue'), 3.0);
        this._finishToResult(won);
      },
    });
  }

  startMultiplayerMatch(opts) {
    this.audio.unlock();
    if (!this.multiplayer || this.multiplayer.mode !== opts.mode || this.multiplayer.room !== opts.room) {
      this._setupMultiplayerInstance(opts);
      this.multiplayer.start();
    } else if (!this.multiplayer.active) {
      this.multiplayer.start();
    }
    this._resetSimulationState();
    // Hide solo AI guards in PvP mode and open control room blast door for full map arenas
    for (const entry of this.enemies) {
      entry.agent.hp = 0;
      entry.view.root.visible = false;
    }
    this.collisionWorld.setColliderActive('control_door', false);
    this.mission.doorOpen = true;

    const sp = this.multiplayer.getNextSpawn(this.multiplayer.team);
    this.player.position = { ...sp.position };
    this.player.yaw = sp.yaw;
    this.player.pitch = 0;

    this.phase = 'playing';
    this.audio.setPaused(false);
    this.hud.showScreen('playing');
    this.loop.setPaused(false);
    this.input.requestPointerLock();
    const teamLabel = this.multiplayer.team === TEAM.RED ? t('mp.teamRed') : t('mp.teamBlue');
    this.hud.showToast(t('mp.joinedToast', { room: this.multiplayer.room, team: teamLabel }), 2.4);
  }

  restart() {
    if (this.multiplayer?.active && this._mpOpts) {
      this.startMultiplayerMatch(this._mpOpts);
      return;
    }
    this.startNewRun();
  }

  resume() {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.phase = 'playing';
    this.input.clearAll();
    this.audio.setPaused(false);
    this.hud.showScreen('playing');
    this.loop.setPaused(false);
    this.input.requestPointerLock();
  }

  pause() {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.clearAll();
    this.input.exitPointerLock();
    this.audio.setPaused(true);
    this.loop.setPaused(true);
    this.hud.syncPauseStatus(this.mission);
    this.hud.showScreen('pause');
  }

  returnToMenu() {
    this._stopMultiplayer();
    this._resetSimulationState();
    this.phase = 'menu';
    this.input.clearAll();
    this.input.exitPointerLock();
    this.audio.setPaused(true);
    this.loop.setPaused(true);
    this.hud.showScreen('menu');
  }

  _handlePauseRequest() {
    if (this.phase === 'playing') {
      this.pause();
    }
  }

  _resetSimulationState() {
    this.departureTimer = 0;
    this.currentInteractHint = null;
    this._shotBurstCount = 0;
    this._shotBurstTimer = 0;
    this.mission.reset();
    this.player.reset();
    this.weapon.reset();
    this.audio.resetLoops();
    this.renderer.clearEffects();
    this.renderer.setFlashlightState(false, false);
    this.renderer.weaponView?.resetOpticWetness?.(0);
    resetDestructibleProps(this.levelHandles);
    this.levelHandles.livingWorld?.reset();
    this.hud.clearTransientHud();
    this.input.clearAll();

    // Restore dynamic control room door, breakable observation windows & destructible enamel mug colliders
    this.collisionWorld.setColliderActive('control_door', true);
    this.collisionWorld.setColliderActive('ctrl_glass_w', true);
    this.collisionWorld.setColliderActive('ctrl_glass_e', true);
    this.collisionWorld.setColliderActive('destruct_mug_ctrl_mug', true);
    if (this.levelHandles.controlDoorMesh && this.levelHandles.controlDoorBasePos) {
      this.levelHandles.controlDoorMesh.position.copy(this.levelHandles.controlDoorBasePos);
    }

    // Reset existing enemies in place (guaranteed zero duplicate spawns & cleared wounds/blood pools across restarts)
    for (const entry of this.enemies) {
      entry.agent.reset();
      entry.view.root.visible = true;
      entry.view.clearWounds?.();
      entry.view.sync(0);
    }

    syncLevelVisuals(this.levelHandles, this.mission, this.visualTime, 0);
  }

  _fixedUpdate(dt) {
    if (this.phase === 'departure') {
      this.departureTimer += dt;
      if (this.departureTimer >= GAME_CONFIG.mission.departureCameraDuration) {
        this._finishToResult(true);
      }
      return;
    }

    if (this.phase !== 'playing') return;

    const inputState = this.input.consumeFrameState();

    // 1. Weapon update (may cancel sprint on fire, handles KeyT flashlight & KeyV weapon inspection)
    const forceAdsLock = Boolean(this._benchConfig?.forceAds);
    const weaponRes = this.weapon.update(dt, {
      fireHeld: inputState.fireHeld,
      firePressed: inputState.firePressed,
      aimHeld: inputState.aimHeld || forceAdsLock,
      reloadPressed: inputState.reloadPressed,
      flashlightToggled: inputState.flashlightToggled,
      inspectPressed: inputState.inspectPressed,
      isSprinting: this.player.sprinting,
    });
    if (forceAdsLock) {
      this.weapon.adsBlend = 1.0;
    }

    if (weaponRes.flashlightToggled) {
      this.audio.playFlashlightToggle?.(weaponRes.flashlightOn);
      this.renderer.setFlashlightState?.(weaponRes.flashlightOn, isPositionIndoors(this.player.position));
    }
    if (weaponRes.inspectStarted) {
      this.audio.playWeaponInspect?.();
    }

    if (weaponRes.cancelSprint) {
      this.player.cancelSprint();
      inputState.sprint = false;
    }
    if (weaponRes.reloadStarted) this.audio.playReloadStart(weaponRes.reloadWasEmpty);
    if (weaponRes.boltSlapTriggered) this.audio.playBoltSlap?.();
    if (weaponRes.reloadCompleted) this.audio.playReloadComplete();
    if (weaponRes.emptyClicked) this.audio.playEmptyClick();

    // 2. Player movement & capsule collision
    const playerEvents = this.player.update(dt, inputState, this.collisionWorld, this.settings);
    if (playerEvents.standBlocked) {
      this.hud.showToast(t('toast.lowCeiling'), 1.4);
    }
    if (playerEvents.footstep || playerEvents.landedHard) {
      const footSurf = this._detectPlayerFootSurface();
      this.audio.playFootstep(footSurf, this.player.sprinting || playerEvents.landedHard);
      this.levelHandles.livingWorld?.onPlayerFootstep(this.player.position, this.player.yaw);
    }

    // 3. Player firing hitscan + muzzle wall-occlusion check
    if (this._shotBurstTimer > 0) {
      this._shotBurstTimer = Math.max(0, this._shotBurstTimer - dt);
      if (this._shotBurstTimer <= 0) this._shotBurstCount = 0;
    }
    if (weaponRes.fired) {
      this._handlePlayerShot(weaponRes);
    }

    // 4. Interaction checks (breakers hold E, recorder tap E, winch tap E, locked door prompt)
    this._updateInteractions(dt, inputState);

    // 5. Enemies FSM update & counter-fire
    const playerAlive = this.player.hp > 0;
    const playerEye = this.player.getEyePosition();
    const playerLookDir = this.player.getLookDirection();
    for (const entry of this.enemies) {
      const eEvents = entry.agent.update(dt, {
        playerPos: this.player.position,
        playerEyePos: playerEye,
        playerRadius: GAME_CONFIG.player.radius,
        playerHeight: this.player.getCapsuleHeight(),
        playerAlive,
        collisionWorld: this.collisionWorld,
        playerFlashlightOn: this.weapon.flashlightOn,
        playerLookDir,
      });

      if (eEvents.bloodDrop) {
        this.renderer.spawnBloodSplatter(eEvents.bloodDrop, { x: 0, y: 1, z: 0 }, 0.24);
      }

      for (const shot of eEvents.firedShots) {
        const shotDist = Math.hypot(
          shot.origin.x - playerEye.x,
          shot.origin.y - playerEye.y,
          shot.origin.z - playerEye.z
        );
        const shotOccluded = !this.collisionWorld.hasLineOfSight(shot.origin, playerEye, 'sight');
        this.audio.playShot(true, {
          isIndoors: isPositionIndoors(this.player.position),
          occluded: shotOccluded,
          distance: shotDist,
        });
        this.renderer.spawnTracer(shot.origin, shot.endPoint, true);
        this.renderer.spawnEnemyMuzzleSmoke?.(entry.view.getMuzzleWorldPosition?.() || shot.origin);
        const ejectPose = entry.view.getEjectionPortWorldPose?.();
        if (ejectPose) {
          this.renderer.spawnEnemyEjectedCasing?.(ejectPose.position, ejectPose.dir, entry.agent.position.y);
        }
        if (shot.hitPlayer) {
          const applied = this.player.applyDamage(
            shot.damage,
            shot.attackerPos,
            this.mission.damageImmune
          );
          if (applied) {
            this.audio.playPlayerHit();
          }
        } else {
          this.renderer.spawnImpact(shot.endPoint, { x: 0, y: 1, z: 0 }, false, 'concrete');
        }
      }
    }

    // 5b. Multiplayer Red vs Blue PvP sync & respawn
    if (this.multiplayer?.active) {
      this.multiplayer.update(dt, this.player);
    } else {
      // 6. Mission tick (solo infiltration mode)
      const inExtractionZone = isPointInBox(this.player.position, this.levelData.extractionZone);
      this.mission.step(dt, {
        playerHp: this.player.hp,
        inExtractionZone,
        paused: false,
      });

      // 7. Process emitted mission events
      const events = this.mission.consumeEvents();
      for (const ev of events) {
        this._handleMissionEvent(ev);
      }
    }

    // 8. Spatial & Dynamic Web Audio Soundscape (Rain indoor muffling & broken-window penetration, Transformer A & Pump B spool-down, Dam roar, Thunder delay, Breathing!)
    const ctrlWinStatus = getControlRoomWindowStatus(this.levelHandles);
    this.audio.update(dt, {
      alarmActive: this.mission.alarmActive,
      winchStarted: this.mission.winchStarted,
      paused: false,
      playerPos: this.player.position,
      isIndoors: isPositionIndoors(this.player.position),
      inControlRoom: isPositionInControlRoom(this.player.position),
      inPumpHouse: isPositionInPumpHouse(this.player.position),
      underMetalCanopy: isUnderMetalCanopy(this.player.position),
      brokenWindowCount: ctrlWinStatus.brokenCount,
      crackedWindowCount: ctrlWinStatus.crackedCount,
      totalWindowCount: ctrlWinStatus.totalCount,
      isSprinting: this.player.sprinting,
      powerACut: this.mission.breakers.A,
      powerBCut: this.mission.breakers.B,
      paAlarmGain: computePaAlarmGain(this.levelHandles?.paHornMap),
      timeSeconds: this.visualTime,
    });
  }

  _detectPlayerFootSurface() {
    return detectFootstepSurface(this.player.position);
  }

  _handlePlayerShot(weaponRes) {
    const playerIndoors = isPositionIndoors(this.player.position);
    const inTunnel = playerIndoors && this.player.position.z >= 45.0 && this.player.position.z <= 54.0 && Math.abs(this.player.position.x) <= 7.2;
    const zoneTag = inTunnel ? 'tunnel' : isPositionInControlRoom(this.player.position) ? 'control' : 'plaza';
    this.audio.playShot(false, { isIndoors: playerIndoors, zoneTag });
    this._shotBurstCount = (this._shotBurstTimer > 0 ? (this._shotBurstCount || 0) : 0) + 1;
    this._shotBurstTimer = 1.25;
    if (!playerIndoors && this._shotBurstCount >= 2) {
      const sizzle = computeSuppressorRainSteamIntensity(this._shotBurstCount, this.weapon.barrelHeat, false);
      if (sizzle > 0) this.audio.playSuppressorRainSizzle?.(sizzle);
    }
    this.player.applyRecoilKick(weaponRes.recoilKickPitch, weaponRes.recoilKickYaw);

    const eye = this.player.getEyePosition();
    const baseDir = this.player.getLookDirection(weaponRes.shotSpreadY, weaponRes.shotSpreadX);
    const maxRange = GAME_CONFIG.weapon.maxRange;

    // Notify enemies within 25m of gunfire
    for (const entry of this.enemies) {
      entry.agent.notifyGunshot(this.player.position);
    }

    // Primary ray from crosshair
    const wallHit = this.collisionWorld.raycast(eye, baseDir, maxRange, 'bullets');
    const wallDist = wallHit ? wallHit.distance : maxRange;

    // Extra muzzle wall-occlusion check when barrel is right against a wall/cover
    const muzzleWorld = this.renderer.getMuzzleWorldPosition();
    const eyeToMuzzleVec = {
      x: muzzleWorld.x - eye.x,
      y: muzzleWorld.y - eye.y,
      z: muzzleWorld.z - eye.z,
    };
    const eyeToMuzzleLen = Math.hypot(eyeToMuzzleVec.x, eyeToMuzzleVec.y, eyeToMuzzleVec.z);
    let muzzleBlockedHit = null;
    if (eyeToMuzzleLen > 0.02) {
      const segHit = this.collisionWorld.raycast(
        eye,
        {
          x: eyeToMuzzleVec.x / eyeToMuzzleLen,
          y: eyeToMuzzleVec.y / eyeToMuzzleLen,
          z: eyeToMuzzleVec.z / eyeToMuzzleLen,
        },
        eyeToMuzzleLen + 0.08,
        'bullets'
      );
      if (segHit) {
        muzzleBlockedHit = segHit;
      }
    }

    const handleWorldBulletHit = (hit) => {
      let fxSurface = hit.surface;
      let playedCustomAudio = false;
      if (hit.collider?.meta?.destructible) {
        const res = damageDestructibleProp(this.levelHandles, hit.collider.meta, hit.point, this.visualTime);
        if (hit.collider.meta.destructible === 'window') {
          if (res.cracked) {
            fxSurface = 'glass_crack';
            this.audio.playGlassShatter?.('crack');
            playedCustomAudio = true;
          } else if (res.shattered) {
            this.collisionWorld.setColliderActive(hit.collider.id, false);
            fxSurface = 'glass_shatter';
            this.audio.playGlassShatter?.('shatter');
            playedCustomAudio = true;
          } else if (res.alreadyBroken) {
            fxSurface = 'concrete';
          }
        } else if (hit.collider.meta.destructible === 'mug') {
          if (res.shattered) {
            this.collisionWorld.setColliderActive(hit.collider.id, false);
            fxSurface = 'ceramic';
            this.audio.playCeramicShatter?.();
            playedCustomAudio = true;
          } else if (res.alreadyBroken) {
            fxSurface = 'metal';
          }
        } else if (hit.collider.meta.destructible === 'co2_extinguisher') {
          if (res.ruptured) {
            fxSurface = 'co2_extinguisher';
            this.audio.playCo2Vent?.();
            this.renderer.emitCo2VentPuffs?.(res.pos, res.ventDir, 1.0, 8);
            playedCustomAudio = true;
          } else {
            // Repeat hits on already-ruptured CO2 cylinder emit metallic sparks cleanly without duplicating vents!
            fxSurface = 'metal';
          }
        } else if (hit.collider.meta.destructible === 'cctv_camera') {
          if (res.destroyed) {
            fxSurface = 'cctv_camera';
            this.audio.playCctvDestroy?.();
            playedCustomAudio = true;
          } else {
            fxSurface = 'metal';
          }
        } else if (hit.collider.meta.destructible === 'pa_horn') {
          if (res.destroyed) {
            fxSurface = 'pa_horn';
            this.audio.playPaHornDestroy?.();
            playedCustomAudio = true;
          } else {
            fxSurface = 'metal';
          }
        } else if (res.alreadyBroken) {
          fxSurface = 'metal';
        }
      }
      this.renderer.spawnTracer(muzzleWorld, hit.point, false, this.player.position.y);
      this.renderer.spawnImpact(hit.point, hit.normal, false, fxSurface, this.player.position.y + 0.03);
      if (!playedCustomAudio) {
        this.audio.playImpact?.(fxSurface);
      }
    };

    if (muzzleBlockedHit) {
      handleWorldBulletHit(muzzleBlockedHit);
      return;
    }

    // Check remote opposing-faction PvP players in multiplayer mode
    if (this.multiplayer?.active) {
      const mpHit = this.multiplayer.raycastRemotePlayers(eye, baseDir, wallDist);
      const tracerEnd = mpHit ? mpHit.point : wallHit ? wallHit.point : {
        x: eye.x + baseDir.x * 80, y: eye.y + baseDir.y * 80, z: eye.z + baseDir.z * 80,
      };
      this.multiplayer.broadcastLocalShot(muzzleWorld, tracerEnd);
      if (mpHit) {
        const dmg = this.weapon.getDamageForPart(mpHit.part);
        const res = this.multiplayer.reportHitOnRemote(mpHit.peer.id, dmg, mpHit.part, this.player.position);
        if (res.applied) {
          this.weapon.recordHit(res.killed);
          const isHead = mpHit.part === 'head';
          this.hud.triggerHitmarker(isHead, res.killed);
          this.audio.playHit(isHead, res.killed);
          this.renderer.spawnTracer(muzzleWorld, mpHit.point, false, this.player.position.y);
          this.renderer.spawnImpact(mpHit.point, mpHit.normal, true, isHead ? 'enemy_head' : 'enemy', mpHit.peer.position.y + 0.03);
          return;
        }
      }
    }

    // Check alive enemy segmented hitboxes up to nearest wall distance
    let bestEnemyHit = null;
    let bestEnemyEntry = null;
    for (const entry of this.enemies) {
      const hit = entry.agent.raycastHit(eye, baseDir, wallDist);
      if (hit && (!bestEnemyHit || hit.distance < bestEnemyHit.distance)) {
        bestEnemyHit = hit;
        bestEnemyEntry = entry;
      }
    }

    // Also verify clear line from muzzle to hit point so corners right at the muzzle still block shots
    const targetPoint = bestEnemyHit
      ? bestEnemyHit.point
      : wallHit
        ? wallHit.point
        : {
            x: eye.x + baseDir.x * 80,
            y: eye.y + baseDir.y * 80,
            z: eye.z + baseDir.z * 80,
          };

    const mDx = targetPoint.x - muzzleWorld.x;
    const mDy = targetPoint.y - muzzleWorld.y;
    const mDz = targetPoint.z - muzzleWorld.z;
    const mDist = Math.hypot(mDx, mDy, mDz);
    if (bestEnemyHit && mDist > 0.1) {
      const muzzleRayHit = this.collisionWorld.raycast(
        muzzleWorld,
        { x: mDx / mDist, y: mDy / mDist, z: mDz / mDist },
        Math.min(mDist - 0.08, GAME_CONFIG.weapon.muzzleWallCheckDist),
        'bullets'
      );
      if (muzzleRayHit) {
        handleWorldBulletHit(muzzleRayHit);
        return;
      }
    }

    if (bestEnemyHit) {
      const dmg = this.weapon.getDamageForPart(bestEnemyHit.part);
      const dmgRes = bestEnemyHit.enemy.takeDamage(dmg, this.player.position, baseDir, bestEnemyHit.part);
      this.weapon.recordHit(dmgRes.killed);
      const isHead = bestEnemyHit.part === 'head';
      this.hud.triggerHitmarker(isHead, Boolean(dmgRes.killed));
      this.audio.playHit(isHead, dmgRes.killed);
      // Attach real 3D bullet-hole & crimson blood-stain decal directly onto the struck body part + flinch!
      bestEnemyEntry?.view.addWound?.(bestEnemyHit.point, bestEnemyHit.normal, bestEnemyHit.part, baseDir);
      this.renderer.spawnTracer(muzzleWorld, bestEnemyHit.point, false, this.player.position.y);
      this.renderer.spawnImpact(
        bestEnemyHit.point,
        bestEnemyHit.normal,
        true,
        isHead ? 'enemy_head' : 'enemy',
        bestEnemyHit.enemy.position.y + 0.03
      );
      // Project arterial exit blood splatter onto wall behind enemy + blood droplets onto floor beneath!
      const behindWallHit = this.collisionWorld.raycast(bestEnemyHit.point, baseDir, 4.6, 'movement');
      if (behindWallHit) {
        this.renderer.spawnBloodSplatter(behindWallHit.point, behindWallHit.normal, isHead ? 1.25 : 0.95);
      }
      this.renderer.spawnBloodSplatter(
        {
          x: bestEnemyHit.point.x + baseDir.x * 0.35 + (Math.random() - 0.5) * 0.25,
          y: bestEnemyHit.enemy.position.y + 0.025,
          z: bestEnemyHit.point.z + baseDir.z * 0.35 + (Math.random() - 0.5) * 0.25,
        },
        { x: 0, y: 1, z: 0 },
        0.55
      );
      if (dmgRes.killed) {
        this.hud.showToast(isHead ? t('toast.killHead') : t('toast.killBody'), 1.4);
      }
    } else if (wallHit) {
      handleWorldBulletHit(wallHit);
    } else {
      this.renderer.spawnTracer(muzzleWorld, targetPoint, false, this.player.position.y);
    }
  }

  _checkInteractableReach(item) {
    const eye = this.player.getEyePosition();
    const look = this.player.getLookDirection();
    const dx = item.position.x - eye.x;
    const dy = item.position.y - eye.y;
    const dz = item.position.z - eye.z;
    const dist = Math.hypot(dx, dy, dz);
    const inRange = dist <= item.range;

    let aimed = false;
    if (dist > 0.001) {
      const cosA = (dx * look.x + dy * look.y + dz * look.z) / dist;
      aimed = cosA >= GAME_CONFIG.mission.breakerAimCosThreshold;
    }

    const ignoreIds = item.colliderId ? new Set([item.colliderId]) : null;
    const unobstructed = inRange && aimed && this.collisionWorld.hasLineOfSight(eye, item.position, 'sight', ignoreIds);
    return { dist, inRange, aimed, unobstructed };
  }

  _updateInteractions(dt, inputState) {
    const items = this.levelData.interactables;
    let hint = null;

    // 1. Evaluate Breakers A & B
    let activeBreakerKey = null;
    let activeBreakerReach = null;
    for (const key of ['A', 'B']) {
      if (this.mission.breakers[key]) continue;
      const item = items[`breaker_${key}`];
      const reach = this._checkInteractableReach(item);
      if (reach.inRange && reach.aimed && reach.unobstructed) {
        activeBreakerKey = key;
        activeBreakerReach = reach;
        break;
      }
    }

    const holdRes = this.mission.updateBreakerHold(dt, {
      targetId: activeBreakerKey,
      interactHeld: inputState.interactHeld,
      inRange: Boolean(activeBreakerReach?.inRange),
      aimed: Boolean(activeBreakerReach?.aimed),
      unobstructed: Boolean(activeBreakerReach?.unobstructed),
    });

    if (activeBreakerKey && !this.mission.breakers[activeBreakerKey]) {
      hint = {
        text: inputState.interactHeld
          ? t('interact.cuttingPower', { zone: activeBreakerKey })
          : t('interact.holdCutPower', { zone: activeBreakerKey }),
        progress: holdRes.progress,
        locked: false,
      };
    }

    // 2. Evaluate Orange Recorder inside Control Room
    if (!hint && !this.mission.recorderTaken) {
      const recReach = this._checkInteractableReach(items.recorder);
      if (recReach.inRange && recReach.aimed && recReach.unobstructed) {
        if (this.mission.doorOpen) {
          hint = { text: t('interact.takeRecorder'), progress: 0, locked: false };
          if (inputState.interactPressed) {
            this.mission.tryTakeRecorder(recReach);
          }
        } else {
          hint = { text: this.mission.getDoorStatusText(), progress: 0, locked: true };
        }
      }
    }

    // 3. Evaluate Cable Car Winch
    if (!hint && !this.mission.winchStarted) {
      const winchReach = this._checkInteractableReach(items.winch);
      if (winchReach.inRange && winchReach.aimed && winchReach.unobstructed) {
        if (this.mission.recorderTaken) {
          hint = { text: t('interact.startWinch'), progress: 0, locked: false };
          if (inputState.interactPressed) {
            this.mission.tryStartWinch(winchReach);
          }
        } else {
          hint = { text: t('interact.needRecorder'), progress: 0, locked: true };
        }
      }
    }

    // 4. Early arrival prompt at locked Control Room emergency door
    if (!hint && !this.mission.doorOpen && isPointInBox(this.player.position, this.levelData.doorTriggerZone)) {
      hint = {
        text: this.mission.getDoorStatusText(),
        progress: 0,
        locked: true,
      };
    }

    this.currentInteractHint = hint;
  }

  _handleMissionEvent(ev) {
    if (ev.type === 'breaker_cut') {
      this.audio.playBreakerSwitch(ev.breaker);
      this.hud.showToast(t('toast.powerCut', { zone: ev.breaker, count: ev.count }), 2.2);
    } else if (ev.type === 'door_opened') {
      this.collisionWorld.setColliderActive('control_door', false);
      this.audio.playDoorUnlock(computePaAlarmGain(this.levelHandles?.paHornMap));
      this.hud.showToast(t('toast.doorOpened'), 2.8);
    } else if (ev.type === 'recorder_taken') {
      this.audio.playRecorderPickup();
      this.hud.showToast(t('toast.recorderTaken'), 3.0);
    } else if (ev.type === 'alarm_triggered') {
      for (const entry of this.enemies) {
        entry.agent.notifyAlarm();
      }
    } else if (ev.type === 'winch_started') {
      this.audio.playWinchStart();
      this.hud.showToast(t('toast.winchStarted'), 2.6);
    } else if (ev.type === 'mission_victory') {
      this.phase = 'departure';
      this.departureTimer = 0;
      this.input.clearAll();
      this.audio.playVictory();
      this.hud.showToast(t('toast.extractComplete'), 3.0);
    } else if (ev.type === 'mission_defeat') {
      this.audio.playDefeat();
      this._finishToResult(false);
    }
  }

  _finishToResult(victory) {
    this.phase = 'result';
    this.input.clearAll();
    this.input.exitPointerLock();
    this.audio.stopWinchLoop();
    this.loop.setPaused(true);
    this.hud.showResult({
      victory,
      elapsedTime: this.mission.elapsedTime,
      kills: this.weapon.kills,
      accuracyPercent: this.weapon.getAccuracyPercent(),
      shotsFired: this.weapon.shotsFired,
      shotsHit: this.weapon.shotsHit,
      remainingHp: this.player.hp,
    });
  }

  _buildObjectiveMarkers() {
    const activeIds = this.mission.getActiveObjectiveIds();
    const markers = [];
    const items = this.levelData.interactables;
    const eye = this.player.getEyePosition();

    for (const id of activeIds) {
      const item = items[id];
      if (!item) continue;
      const targetPos = item.markerPosition || item.position;
      const proj = this.renderer.projectToScreen(targetPos);
      const dist = Math.hypot(
        targetPos.x - eye.x,
        targetPos.y - eye.y,
        targetPos.z - eye.z
      );
      const shortLabel =
        id === 'breaker_A'
          ? t('marker.cutA')
          : id === 'breaker_B'
            ? t('marker.cutB')
            : id === 'recorder'
              ? t('marker.recorder')
              : t('marker.extract');
      const bearingDeg = ((Math.atan2(targetPos.x - eye.x, -(targetPos.z - eye.z)) * 180) / Math.PI + 360) % 360;
      const ignoreIds = item.colliderId ? new Set([item.colliderId]) : null;
      const occluded = !this.collisionWorld.hasLineOfSight(eye, targetPos, 'sight', ignoreIds);
      markers.push({
        label: shortLabel,
        distance: dist,
        x: proj.x,
        y: proj.y,
        bearingDeg,
        occluded,
        urgent: this.mission.alarmActive,
      });
    }
    return markers;
  }

  _renderFrame(dt) {
    const tRenderStart = performance.now();
    if (
      (this.phase === 'playing' || this.phase === 'departure' || this.phase === 'menu') &&
      !this._benchConfig?.freeze
    ) {
      this.visualTime += dt;
    }

    const departureProgress =
      this.phase === 'departure'
        ? Math.min(1, this.departureTimer / GAME_CONFIG.mission.departureCameraDuration)
        : 0;

    const isFrozen = Boolean(this._benchConfig?.freeze);
    const lightFocusPos = this.phase === 'menu' ? this.renderer.camera.position : this.player.position;
    syncLevelVisuals(this.levelHandles, this.mission, this.visualTime, departureProgress, lightFocusPos, dt, isFrozen);
    if (!isFrozen && this.levelHandles.activeCo2Vents?.length > 0) {
      for (const vent of this.levelHandles.activeCo2Vents) {
        this.renderer.emitCo2VentPuffs?.(vent.origin, vent.dir, vent.intensity);
      }
    }

    for (const entry of this.enemies) {
      entry.view.sync(this.visualTime, isFrozen);
    }

    // Sync procedural Red vs Blue remote player views cleanly
    if (this.multiplayer?.active) {
      for (const [id, peer] of this.multiplayer.peers.entries()) {
        let view = this.remoteViews.get(id);
        if (!view) {
          view = new RemotePlayerView(peer);
          this.renderer.scene.add(view.root);
          this.remoteViews.set(id, view);
        }
        view.sync(dt);
      }
      for (const [id, view] of this.remoteViews.entries()) {
        if (!this.multiplayer.peers.has(id)) {
          this.renderer.scene.remove(view.root);
          view.dispose();
          this.remoteViews.delete(id);
        }
      }
      this.hud.updateMultiplayerHud(this.multiplayer);
    }

    if (this.phase === 'menu') {
      // Smooth cursor parallax + rule-of-thirds asymmetric framing over wet spillway & dam!
      const pLerp = Math.min(1, dt * 4.0);
      this._menuParallaxX += (this._menuTargetParallaxX - this._menuParallaxX) * pLerp;
      this._menuParallaxY += (this._menuTargetParallaxY - this._menuParallaxY) * pLerp;

      const sway = Math.sin(this.visualTime * 0.2) * 3.4;
      this.renderer.weaponRoot.visible = false;
      this.renderer.camera.fov = 62;
      this.renderer.camera.updateProjectionMatrix();
      this.renderer.camera.position.set(
        -13.5 + sway + this._menuParallaxX * 1.6,
        6.2 - this._menuParallaxY * 0.65,
        39.2
      );
      this.renderer.camera.lookAt(-12.0 + this._menuParallaxX * 0.9, 9.2 - this._menuParallaxY * 0.5, -32.0);
      this.hud.updateMenuClock(this.visualTime);
    } else {
      const departureState =
        this.phase === 'departure'
          ? {
              active: true,
              progress: departureProgress,
              carPosition: this.levelHandles.cableCarGroup.position,
            }
          : null;
      // Wall-proximity automatic gun-tuck raycast & flashlight target-distance anti-overexposure raycast
      let wallProximity = 0;
      let flashlightHitDist = 18.0;
      if (this.phase === 'playing') {
        const eye = this.player.getEyePosition();
        const look = this.player.getLookDirection();
        const proxHit = this.collisionWorld.raycast(eye, look, 0.88, 'movement');
        if (proxHit && proxHit.distance < 0.86) {
          wallProximity = Math.max(0, Math.min(1, (0.86 - proxHit.distance) / 0.42));
        }
        if (this.weapon.flashlightOn) {
          const flHit = this.collisionWorld.raycast(eye, look, 10.0, 'bullets');
          if (flHit) flashlightHitDist = flHit.distance;
        }
      }
      const playerIndoors = isPositionIndoors(this.player.position);
      if (this._benchConfig?.forceAds) {
        this.weapon.adsBlend = 1.0;
      }
      this.renderer.updateCameraAndWeapon(
        dt,
        this.player,
        this.weapon,
        departureState,
        wallProximity,
        playerIndoors,
        Boolean(this._benchConfig?.freeze),
        this.visualTime
      );
      this.renderer.setFlashlightState?.(
        this.phase === 'playing' && this.weapon.flashlightOn,
        playerIndoors,
        flashlightHitDist,
        dt
      );
      if (this._benchConfig?.hideGun) {
        this.renderer.weaponRoot.visible = false;
      }
    }
    if (this.phase === 'menu') {
      this.renderer.setFlashlightState?.(false, false);
    }

    this.renderer.updateAtmosphere(this.visualTime, this.phase === 'menu' ? null : this.player.position);
    this.renderer.postProcess?.updateAutoExposure(dt, this.player.position, this.phase === 'menu');

    if (this.phase === 'playing' || this.phase === 'departure') {
      this.renderer.updateDynamicResolution(dt, this.loop.fps);
      this.hud.updateHud(dt, {
        mission: this.mission,
        player: this.player,
        weapon: this.weapon,
        zoneName: translateZoneName(getZoneNameAt(this.player.position, this.levelData.zones)),
        fps: this.loop.fps,
        interactHint: this.currentInteractHint,
        objectiveMarkers: this._buildObjectiveMarkers(),
        pointerLocked: this.input.pointerLocked,
        isDeparture: this.phase === 'departure',
        isFrozen: Boolean(this._benchConfig?.freeze),
        cleanMode: Boolean(this._benchConfig?.cleanMode),
      });
    }

    this.renderer.render({
      phase: this.phase,
      playerPos: this.player.position,
      reflectionHideList: this.levelHandles.reflectionHideList,
      timeSeconds: this.visualTime,
    });

    if (this._benchConfig?.perfEl) {
      const frameMs = Math.max(0.1, dt * 1000);
      const cpuMs = performance.now() - tRenderStart;
      this._benchConfig.frameTimes.push(frameMs);
      if (this._benchConfig.frameTimes.length > 45) this._benchConfig.frameTimes.shift();
      const avgMs =
        this._benchConfig.frameTimes.reduce((a, b) => a + b, 0) /
        Math.max(1, this._benchConfig.frameTimes.length);
      const st = this.renderer.getRenderStats();
      const preset = this._benchConfig.camPreset || 'menu';
      const q = this.settings.quality.toUpperCase();
      this._benchConfig.perfEl.textContent =
        `CAM:${preset} | ${q} | BUF:${st.bufferW}x${st.bufferH} | FPS:${this.loop.fps} | FRAME:${avgMs.toFixed(1)}ms (CPU:${cpuMs.toFixed(1)}ms) | DC:${st.drawCalls} | TRIS:${Math.round(st.triangles / 1000)}k`;
    }
  }

  getDebugSnapshot() {
    return {
      phase: this.phase,
      fps: this.loop.fps,
      resScale: this.renderer.resScale,
      player: {
        position: { ...this.player.position },
        hp: this.player.hp,
        crouched: this.player.crouched,
        sprinting: this.player.sprinting,
        grounded: this.player.grounded,
      },
      weapon: {
        mag: this.weapon.mag,
        reserve: this.weapon.reserve,
        isReloading: this.weapon.isReloading,
        isInspecting: this.weapon.isInspecting,
        flashlightOn: this.weapon.flashlightOn,
        shotsFired: this.weapon.shotsFired,
        shotsHit: this.weapon.shotsHit,
        kills: this.weapon.kills,
      },
      mission: {
        breakers: { ...this.mission.breakers },
        doorOpen: this.mission.doorOpen,
        recorderTaken: this.mission.recorderTaken,
        alarmActive: this.mission.alarmActive,
        winchStarted: this.mission.winchStarted,
        extractionProgress: this.mission.extractionProgress,
        outcome: this.mission.outcome,
        elapsedTime: this.mission.elapsedTime,
        objectiveText: this.mission.getObjectiveText(),
      },
      enemyCount: this.enemies.length,
      enemies: this.enemies.map((e) => ({
        id: e.agent.id,
        hp: e.agent.hp,
        state: e.agent.state,
        position: { ...e.agent.position },
      })),
    };
  }
}
