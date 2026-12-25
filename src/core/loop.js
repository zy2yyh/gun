// Fixed-timestep simulation loop with clamped delta to prevent physics spikes.

export class FixedTimestepLoop {
  constructor({
    fixedStep = 1 / 60,
    maxFrameDelta = 0.1,
    maxSubSteps = 6,
    onFixedUpdate,
    onRender,
  }) {
    this.fixedStep = fixedStep;
    this.maxFrameDelta = maxFrameDelta;
    this.maxSubSteps = maxSubSteps;
    this.onFixedUpdate = onFixedUpdate;
    this.onRender = onRender;

    this.running = false;
    this.paused = false;
    this.accumulator = 0;
    this.lastTime = 0;
    this.rafId = null;

    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      // Discard any accumulated time while paused so simulation resumes cleanly.
      this.accumulator = 0;
      this.lastTime = performance.now();
    }
  }

  // Headless-testable deterministic step helper.
  advance(deltaSeconds) {
    const clamped = Math.min(Math.max(deltaSeconds, 0), this.maxFrameDelta);
    if (!this.paused) {
      this.accumulator += clamped;
      let steps = 0;
      while (this.accumulator >= this.fixedStep && steps < this.maxSubSteps) {
        if (this.onFixedUpdate) {
          this.onFixedUpdate(this.fixedStep);
        }
        this.accumulator -= this.fixedStep;
        steps += 1;
      }
      if (steps >= this.maxSubSteps && this.accumulator > this.fixedStep) {
        this.accumulator = 0;
      }
    }
    const alpha = this.paused ? 0 : this.accumulator / this.fixedStep;
    if (this.onRender) {
      this.onRender(clamped, alpha);
    }
  }

  _tick(now) {
    if (!this.running) return;
    const rawDelta = (now - this.lastTime) / 1000;
    this.lastTime = now;

    this._fpsFrames += 1;
    this._fpsTimer += Math.min(Math.max(rawDelta, 0), 0.5);
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }

    this.advance(rawDelta);
    this.rafId = requestAnimationFrame(this._tick);
  }
}
