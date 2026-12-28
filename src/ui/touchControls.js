// Mobile & Tablet Multi-Touch FPS Overlay:
// - Left floating virtual thumbstick (outer rim push auto-sprints)
// - Right touch-look swipe zone + fire-button aim-drag tracking
// - Ergonomic tactical action cluster (Fire, ADS toggle, Interact hold, Reload, Jump, Crouch, Light, Pause)

import { t, onLangChange } from '../i18n/i18n.js';

export function detectTouchDevice({
  search = null,
  maxTouchPoints = null,
  hasOntouchstart = null,
  coarsePointer = null,
} = {}) {
  const rawSearch = search !== null ? String(search) : typeof window !== 'undefined' ? window.location?.search || '' : '';
  try {
    const params = new URLSearchParams(rawSearch);
    const override = params.get('touch');
    if (override === '1' || override === 'true') return true;
    if (override === '0' || override === 'false') return false;
  } catch {
    // Ignore malformed query string
  }

  const pts =
    maxTouchPoints !== null
      ? Number(maxTouchPoints)
      : typeof navigator !== 'undefined'
        ? Number(navigator.maxTouchPoints || 0)
        : 0;
  const ontouch =
    hasOntouchstart !== null
      ? Boolean(hasOntouchstart)
      : typeof window !== 'undefined' && 'ontouchstart' in window;
  const coarse =
    coarsePointer !== null
      ? Boolean(coarsePointer)
      : typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;

  return Boolean(coarse || (pts > 0 && ontouch));
}

// Pure deterministic virtual joystick solver with inner deadzone & outer-rim forward auto-sprint.
export function computeVirtualStickVector(dx = 0, dy = 0, maxRadius = 52, deadzone = 0.14) {
  const rx = Number.isFinite(Number(dx)) ? Number(dx) : 0;
  const ry = Number.isFinite(Number(dy)) ? Number(dy) : 0;
  const r = Math.max(10, Number(maxRadius) || 52);
  const dist = Math.hypot(rx, ry);
  const clampedDist = Math.min(r, dist);
  const normMag = clampedDist / r;

  if (normMag <= deadzone) {
    return { forward: 0, right: 0, sprint: false, knobX: 0, knobY: 0, magnitude: 0 };
  }

  const inv = dist > 1e-5 ? 1 / dist : 0;
  const rescaled = (normMag - deadzone) / (1 - deadzone);
  const right = Number((rx * inv * rescaled).toFixed(4));
  const forward = Number((-ry * inv * rescaled).toFixed(4)); // screen up (-Y) is forward (+1)
  const sprint = normMag >= 0.88 && forward > 0.55;

  return {
    forward,
    right,
    sprint,
    knobX: Number((rx * inv * clampedDist).toFixed(1)),
    knobY: Number((ry * inv * clampedDist).toFixed(1)),
    magnitude: Number(rescaled.toFixed(4)),
  };
}

function pulseVibrate(ms = 14) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignored on unsupported browsers
    }
  }
}

export class TouchControlsOverlay {
  constructor(rootEl, inputManager, { onPause } = {}) {
    this.rootEl = rootEl;
    this.input = inputManager;
    this.onPause = onPause || (() => {});
    this.enabled = detectTouchDevice();
    this.visible = false;
    this.adsToggled = false;

    this._stickPointerId = null;
    this._stickOrigin = { x: 0, y: 0 };
    this._lookPointerId = null;
    this._lookLast = { x: 0, y: 0 };
    this._firePointerId = null;
    this._fireLast = { x: 0, y: 0 };
    this._lookSensitivity = 2.1;

    this.el = null;
    if (this.rootEl && this.enabled) {
      this._mount();
      this._unsubLang = onLangChange(() => this.applyTranslations());
    }
  }

  _mount() {
    const wrap = document.createElement('div');
    wrap.id = 'touch-controls';
    wrap.className = 'touch-controls hidden';
    wrap.innerHTML = `
      <div id="touch-look-zone" class="touch-look-zone" aria-hidden="true"></div>
      <div id="touch-move-zone" class="touch-move-zone">
        <div id="touch-stick-base" class="touch-stick-base">
          <div class="touch-sprint-ring"></div>
          <div id="touch-stick-knob" class="touch-stick-knob"></div>
        </div>
      </div>
      <button type="button" id="touch-btn-pause" class="touch-btn touch-btn-pause" aria-label="Pause">⏸</button>
      <div class="touch-action-cluster">
        <button type="button" id="touch-btn-interact" class="touch-btn touch-btn-interact hidden"><span data-i18n="touch.interact">${t('touch.interact')}</span></button>
        <button type="button" id="touch-btn-ads" class="touch-btn touch-btn-ads"><span data-i18n="touch.ads">${t('touch.ads')}</span></button>
        <button type="button" id="touch-btn-reload" class="touch-btn touch-btn-reload"><span data-i18n="touch.reload">${t('touch.reload')}</span></button>
        <button type="button" id="touch-btn-jump" class="touch-btn touch-btn-jump"><span data-i18n="touch.jump">${t('touch.jump')}</span></button>
        <button type="button" id="touch-btn-crouch" class="touch-btn touch-btn-crouch"><span data-i18n="touch.crouch">${t('touch.crouch')}</span></button>
        <button type="button" id="touch-btn-light" class="touch-btn touch-btn-light"><span data-i18n="touch.light">${t('touch.light')}</span></button>
        <button type="button" id="touch-btn-fire" class="touch-btn touch-btn-fire"><span data-i18n="touch.fire">${t('touch.fire')}</span></button>
      </div>
    `;
    this.rootEl.appendChild(wrap);
    this.el = {
      root: wrap,
      lookZone: wrap.querySelector('#touch-look-zone'),
      moveZone: wrap.querySelector('#touch-move-zone'),
      stickBase: wrap.querySelector('#touch-stick-base'),
      stickKnob: wrap.querySelector('#touch-stick-knob'),
      btnPause: wrap.querySelector('#touch-btn-pause'),
      btnInteract: wrap.querySelector('#touch-btn-interact'),
      btnAds: wrap.querySelector('#touch-btn-ads'),
      btnReload: wrap.querySelector('#touch-btn-reload'),
      btnJump: wrap.querySelector('#touch-btn-jump'),
      btnCrouch: wrap.querySelector('#touch-btn-crouch'),
      btnLight: wrap.querySelector('#touch-btn-light'),
      btnFire: wrap.querySelector('#touch-btn-fire'),
    };
    this._bindEvents();
  }

  applyTranslations() {
    if (!this.el) return;
    this.el.root.querySelectorAll('[data-i18n]').forEach((node) => {
      node.textContent = t(node.dataset.i18n);
    });
  }

  setVisible(show) {
    this.visible = Boolean(show && this.enabled);
    if (!this.el) return;
    this.el.root.classList.toggle('hidden', !this.visible);
    if (!this.visible) this.resetTouchInput();
  }

  syncContext({ interactHint = null, crouched = false, flashlightOn = false, isReloading = false } = {}) {
    if (!this.el || !this.visible) return;
    const canInteract = Boolean(interactHint && !interactHint.locked);
    this.el.btnInteract.classList.toggle('hidden', !canInteract);
    this.el.btnInteract.classList.toggle('pulse', canInteract);
    this.el.btnCrouch.classList.toggle('active', Boolean(crouched));
    this.el.btnLight.classList.toggle('active', Boolean(flashlightOn));
    this.el.btnAds.classList.toggle('active', Boolean(this.adsToggled && !isReloading));
    if (isReloading && this.adsToggled) {
      this.adsToggled = false;
      this.input.setTouchState({ aimHeld: false });
    }
  }

  resetTouchInput() {
    this._stickPointerId = null;
    this._lookPointerId = null;
    this._firePointerId = null;
    this.adsToggled = false;
    if (this.el?.stickKnob) {
      this.el.stickKnob.style.transform = 'translate(-50%, -50%)';
      this.el.stickBase.classList.remove('sprinting');
    }
    this.input?.clearTouchState?.();
  }

  _bindEvents() {
    const { moveZone, stickBase, stickKnob, lookZone, btnFire, btnAds, btnReload, btnJump, btnCrouch, btnLight, btnInteract, btnPause } = this.el;

    // 1. Left Virtual Thumbstick (supports dragging anywhere inside left move zone)
    const updateStick = (clientX, clientY) => {
      const vec = computeVirtualStickVector(clientX - this._stickOrigin.x, clientY - this._stickOrigin.y, 52);
      stickKnob.style.transform = `translate(calc(-50% + ${vec.knobX}px), calc(-50% + ${vec.knobY}px))`;
      stickBase.classList.toggle('sprinting', vec.sprint);
      this.input.setTouchState({ forward: vec.forward, right: vec.right, sprint: vec.sprint });
    };

    moveZone.addEventListener('pointerdown', (e) => {
      if (this._stickPointerId !== null) return;
      e.preventDefault();
      this._stickPointerId = e.pointerId;
      moveZone.setPointerCapture?.(e.pointerId);
      const rect = stickBase.getBoundingClientRect();
      this._stickOrigin = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      updateStick(e.clientX, e.clientY);
    });
    moveZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._stickPointerId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });
    const endStick = (e) => {
      if (e.pointerId !== this._stickPointerId) return;
      this._stickPointerId = null;
      stickKnob.style.transform = 'translate(-50%, -50%)';
      stickBase.classList.remove('sprinting');
      this.input.setTouchState({ forward: 0, right: 0, sprint: false });
    };
    moveZone.addEventListener('pointerup', endStick);
    moveZone.addEventListener('pointercancel', endStick);

    // 2. Right-half Touch-Look Drag Zone
    lookZone.addEventListener('pointerdown', (e) => {
      if (this._lookPointerId !== null) return;
      e.preventDefault();
      this._lookPointerId = e.pointerId;
      this._lookLast = { x: e.clientX, y: e.clientY };
      lookZone.setPointerCapture?.(e.pointerId);
    });
    lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._lookPointerId) return;
      e.preventDefault();
      const dx = (e.clientX - this._lookLast.x) * this._lookSensitivity;
      const dy = (e.clientY - this._lookLast.y) * this._lookSensitivity;
      this._lookLast = { x: e.clientX, y: e.clientY };
      this.input.pushTouchLook(dx, dy);
    });
    const endLook = (e) => {
      if (e.pointerId !== this._lookPointerId) return;
      this._lookPointerId = null;
    };
    lookZone.addEventListener('pointerup', endLook);
    lookZone.addEventListener('pointercancel', endLook);

    // 3. Fire Button (supports hold-to-fire + dragging finger to track enemies while shooting!)
    btnFire.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._firePointerId = e.pointerId;
      this._fireLast = { x: e.clientX, y: e.clientY };
      btnFire.setPointerCapture?.(e.pointerId);
      btnFire.classList.add('active');
      pulseVibrate(14);
      this.input.setTouchState({ fireHeld: true });
      this.input.pushTouchEdge('firePress');
    });
    btnFire.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._firePointerId) return;
      e.preventDefault();
      const dx = (e.clientX - this._fireLast.x) * this._lookSensitivity * 0.85;
      const dy = (e.clientY - this._fireLast.y) * this._lookSensitivity * 0.85;
      this._fireLast = { x: e.clientX, y: e.clientY };
      this.input.pushTouchLook(dx, dy);
    });
    const endFire = (e) => {
      if (e.pointerId !== this._firePointerId) return;
      this._firePointerId = null;
      btnFire.classList.remove('active');
      this.input.setTouchState({ fireHeld: false });
    };
    btnFire.addEventListener('pointerup', endFire);
    btnFire.addEventListener('pointercancel', endFire);

    // 4. Interact Button (supports both tap E and 1.5s hold E for breaker cut!)
    btnInteract.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      btnInteract.classList.add('active');
      pulseVibrate(16);
      this.input.setTouchState({ interactHeld: true });
      this.input.pushTouchEdge('interactPress');
    });
    const endInteract = () => {
      btnInteract.classList.remove('active');
      this.input.setTouchState({ interactHeld: false });
    };
    btnInteract.addEventListener('pointerup', endInteract);
    btnInteract.addEventListener('pointercancel', endInteract);

    // 5. ADS Toggle, Reload, Jump, Crouch, Flashlight, Pause
    btnAds.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.adsToggled = !this.adsToggled;
      btnAds.classList.toggle('active', this.adsToggled);
      pulseVibrate(10);
      this.input.setTouchState({ aimHeld: this.adsToggled });
    });
    btnReload.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pulseVibrate(12);
      this.input.pushTouchEdge('reload');
    });
    btnJump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pulseVibrate(10);
      this.input.pushTouchEdge('jump');
    });
    btnCrouch.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pulseVibrate(10);
      this.input.pushTouchEdge('crouchToggle');
    });
    btnLight.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pulseVibrate(10);
      this.input.pushTouchEdge('flashlightToggle');
    });
    btnPause.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onPause();
    });
  }
}
