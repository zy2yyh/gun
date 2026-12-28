// Input manager: keyboard, mouse, pointer lock, and focus-loss state clearing.

export class InputManager {
  constructor(targetElement, callbacks = {}) {
    this.targetElement = targetElement;
    this.onPauseRequested = callbacks.onPauseRequested || (() => {});
    this.onPointerLockChange = callbacks.onPointerLockChange || (() => {});
    this.onEnterPressed = callbacks.onEnterPressed || (() => {});

    this.keys = new Set();
    this.mouseButtons = new Set();
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.pointerLocked = false;
    this.touchMode = Boolean(callbacks.touchMode);
    this._touchState = {
      forward: 0,
      right: 0,
      sprint: false,
      fireHeld: false,
      aimHeld: false,
      interactHeld: false,
    };

    this._edgeQueue = {
      jump: false,
      crouchToggle: false,
      reload: false,
      interactPress: false,
      firePress: false,
      flashlightToggle: false,
      inspect: false,
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onContextMenu = (e) => e.preventDefault();
    this._onBlur = this._onBlur.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._onPointerLockChange = this._onPointerLockChange.bind(this);

    this._attached = false;
  }

  attach() {
    if (this._attached || typeof window === 'undefined') return;
    this._attached = true;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('contextmenu', this._onContextMenu);
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
  }

  detach() {
    if (!this._attached || typeof window === 'undefined') return;
    this._attached = false;
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('contextmenu', this._onContextMenu);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
  }

  clearAll() {
    this.keys.clear();
    this.mouseButtons.clear();
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this._edgeQueue.jump = false;
    this._edgeQueue.crouchToggle = false;
    this._edgeQueue.reload = false;
    this._edgeQueue.interactPress = false;
    this._edgeQueue.firePress = false;
    this._edgeQueue.flashlightToggle = false;
    this._edgeQueue.inspect = false;
    this.clearTouchState();
  }

  clearTouchState() {
    this._touchState.forward = 0;
    this._touchState.right = 0;
    this._touchState.sprint = false;
    this._touchState.fireHeld = false;
    this._touchState.aimHeld = false;
    this._touchState.interactHeld = false;
  }

  setTouchState(patch) {
    if (!patch) return;
    Object.assign(this._touchState, patch);
  }

  pushTouchLook(dx = 0, dy = 0) {
    const mx = Math.max(-180, Math.min(180, Number(dx) || 0));
    const my = Math.max(-180, Math.min(180, Number(dy) || 0));
    this.lookDeltaX += mx;
    this.lookDeltaY += my;
  }

  pushTouchEdge(actionName) {
    if (actionName && Object.prototype.hasOwnProperty.call(this._edgeQueue, actionName)) {
      this._edgeQueue[actionName] = true;
    }
  }

  requestPointerLock() {
    if (this.touchMode) return;
    if (!this.targetElement || typeof this.targetElement.requestPointerLock !== 'function') {
      return;
    }
    try {
      const result = this.targetElement.requestPointerLock();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    } catch {
      // Ignored in automated/unsupported contexts.
    }
  }

  exitPointerLock() {
    if (typeof document !== 'undefined' && document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignored.
      }
    }
  }

  consumeLookDelta() {
    const dx = this.lookDeltaX;
    const dy = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return { dx, dy };
  }

  consumeFrameState() {
    const kbForward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const kbRight = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const forward = Math.max(-1, Math.min(1, kbForward + this._touchState.forward));
    const right = Math.max(-1, Math.min(1, kbRight + this._touchState.right));
    const look = this.consumeLookDelta();

    const arrowYaw = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
    const arrowPitch = (this.keys.has('ArrowDown') ? 1 : 0) - (this.keys.has('ArrowUp') ? 1 : 0);

    const state = {
      forward,
      right,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this._touchState.sprint,
      interactHeld: this.keys.has('KeyE') || this._touchState.interactHeld,
      fireHeld: this.mouseButtons.has(0) || this.keys.has('KeyF') || this._touchState.fireHeld,
      aimHeld: this.mouseButtons.has(2) || this._touchState.aimHeld,
      jumpPressed: this._edgeQueue.jump,
      crouchToggled: this._edgeQueue.crouchToggle,
      reloadPressed: this._edgeQueue.reload,
      interactPressed: this._edgeQueue.interactPress,
      firePressed: this._edgeQueue.firePress,
      flashlightToggled: this._edgeQueue.flashlightToggle,
      inspectPressed: this._edgeQueue.inspect,
      lookDeltaX: look.dx + arrowYaw * 14,
      lookDeltaY: look.dy + arrowPitch * 10,
    };

    this._edgeQueue.jump = false;
    this._edgeQueue.crouchToggle = false;
    this._edgeQueue.reload = false;
    this._edgeQueue.interactPress = false;
    this._edgeQueue.firePress = false;
    this._edgeQueue.flashlightToggle = false;
    this._edgeQueue.inspect = false;

    return state;
  }

  _onKeyDown(event) {
    const code = event.code;
    if (code === 'Escape') {
      this.clearAll();
      this.onPauseRequested('escape');
      return;
    }
    if (code === 'Enter') {
      this.onEnterPressed();
    }

    if (
      this.pointerLocked &&
      ['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyR', 'KeyC', 'KeyT', 'KeyV', 'ShiftLeft', 'ShiftRight'].includes(code)
    ) {
      event.preventDefault();
    }

    if (!this.keys.has(code)) {
      if (code === 'Space') this._edgeQueue.jump = true;
      if (code === 'KeyC') this._edgeQueue.crouchToggle = true;
      if (code === 'KeyR') this._edgeQueue.reload = true;
      if (code === 'KeyE') this._edgeQueue.interactPress = true;
      if (code === 'KeyF') this._edgeQueue.firePress = true;
      if (code === 'KeyT') this._edgeQueue.flashlightToggle = true;
      if (code === 'KeyV') this._edgeQueue.inspect = true;
    }
    this.keys.add(code);
  }

  _onKeyUp(event) {
    this.keys.delete(event.code);
  }

  _onMouseDown(event) {
    if (!this.pointerLocked) return;
    if (event.button === 0 && !this.mouseButtons.has(0)) {
      this._edgeQueue.firePress = true;
    }
    this.mouseButtons.add(event.button);
  }

  _onMouseUp(event) {
    this.mouseButtons.delete(event.button);
  }

  _onMouseMove(event) {
    if (!this.pointerLocked) return;
    // Clamp extreme synthetic movement spikes.
    const mx = Math.max(-180, Math.min(180, event.movementX || 0));
    const my = Math.max(-180, Math.min(180, event.movementY || 0));
    this.lookDeltaX += mx;
    this.lookDeltaY += my;
  }

  _onBlur() {
    this.clearAll();
    this.onPauseRequested('blur');
  }

  _onVisibilityChange() {
    if (typeof document !== 'undefined' && document.hidden) {
      this.clearAll();
      this.onPauseRequested('hidden');
    }
  }

  _onPointerLockChange() {
    const locked = typeof document !== 'undefined' && document.pointerLockElement === this.targetElement;
    const wasLocked = this.pointerLocked;
    this.pointerLocked = locked;
    if (wasLocked && !locked) {
      this.clearAll();
      this.onPauseRequested('pointerlock');
    }
    this.onPointerLockChange(locked);
  }
}
