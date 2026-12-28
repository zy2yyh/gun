// 3D Rendering Performance Optimizer & Adaptive Frame-Pacing Module
// Pure deterministic controllers (zero WebGL calls) for:
// - 4 Quality Profiles ('perf' | 'low' | 'medium' | 'high')
// - Temporal Planar Reflection Throttling & Indoor Auto-Skip
// - Static Directional Shadow Map Cadence Throttling
// - EMA Frame-Time Adaptive Dynamic Resolution Scaling
// - Static Scene-Graph Matrix Freeze (cuts per-frame CPU traversal overhead)

export const BUNDLE_MAX_BYTES = 100 * 1024 * 1024; // 100 MB ceiling

export const QUALITY_PROFILES = {
  perf: {
    id: 'perf',
    dprCap: 1.0,
    maxResScale: 0.78,
    minResScale: 0.55,
    shadows: false,
    shadowRefreshEvery: 0,
    planarReflections: false,
    reflectionEvery: 0,
    reflectionFar: 56,
    ssao: false,
    bloom: true,
    bloomScale: 0.25,
    fxaa: false,
    fogStrength: 0.65,
    rainDensityScale: 0.35,
  },
  low: {
    id: 'low',
    dprCap: 1.25,
    maxResScale: 0.86,
    minResScale: 0.60,
    shadows: false,
    shadowRefreshEvery: 0,
    planarReflections: false,
    reflectionEvery: 0,
    reflectionFar: 64,
    ssao: false,
    bloom: true,
    bloomScale: 0.25,
    fxaa: false,
    fogStrength: 0.75,
    rainDensityScale: 0.55,
  },
  medium: {
    id: 'medium',
    dprCap: 1.5,
    maxResScale: 1.0,
    minResScale: 0.65,
    shadows: true,
    shadowRefreshEvery: 3, // ~20Hz shadow refresh cuts static shadow GPU work by 66%!
    planarReflections: true,
    reflectionEvery: 2, // 30Hz planar puddle reflections cut reflection GPU cost by 50%!
    reflectionFar: 74,
    ssao: true,
    bloom: true,
    bloomScale: 0.5,
    fxaa: true,
    fogStrength: 1.0,
    rainDensityScale: 0.85,
  },
  high: {
    id: 'high',
    dprCap: 2.0,
    maxResScale: 1.0,
    minResScale: 0.72,
    shadows: true,
    shadowRefreshEvery: 2, // ~30Hz crisp shadow updates
    planarReflections: true,
    reflectionEvery: 1, // Full-rate reflections on High
    reflectionFar: 96,
    ssao: true,
    bloom: true,
    bloomScale: 0.5,
    fxaa: true,
    fogStrength: 1.0,
    rainDensityScale: 1.0,
  },
};

export function getQualityProfile(quality = 'medium') {
  return QUALITY_PROFILES[quality] || QUALITY_PROFILES.medium;
}

// Decides whether the expensive Planar Reflection RenderTarget needs a fresh render this frame.
// Automatically skips indoors (tunnel/control room/covered pump bay) where zero open puddles are visible,
// and caches reflection frames on medium quality unless camera moves/rotates rapidly or deck planeY changes.
export class PlanarReflectionScheduler {
  constructor() {
    this._framesSinceRender = 0;
    this._lastPlaneY = null;
    this._lastCamX = 0;
    this._lastCamY = 0;
    this._lastCamZ = 0;
    this._lastFwdX = 0;
    this._lastFwdZ = -1;
    this._hasRenderedOnce = false;
    this.skippedFrames = 0;
    this.renderedFrames = 0;
  }

  reset() {
    this._framesSinceRender = 0;
    this._hasRenderedOnce = false;
    this._lastPlaneY = null;
  }

  shouldRender({
    enabled = true,
    interval = 1,
    isIndoors = false,
    planeY = 0,
    camPos = null,
    camForward = null,
    force = false,
  } = {}) {
    if (!enabled || interval <= 0) {
      this.skippedFrames += 1;
      return false;
    }
    if (isIndoors) {
      this.skippedFrames += 1;
      return false;
    }
    this._framesSinceRender += 1;

    const planeChanged = this._lastPlaneY === null || Math.abs(planeY - this._lastPlaneY) > 0.05;
    let rapidMotion = false;
    if (camPos && this._hasRenderedOnce) {
      const moveDist = Math.hypot(
        camPos.x - this._lastCamX,
        camPos.y - this._lastCamY,
        camPos.z - this._lastCamZ
      );
      if (moveDist > 0.35) rapidMotion = true;
    }
    if (camForward && this._hasRenderedOnce) {
      const rotDelta = Math.hypot(camForward.x - this._lastFwdX, camForward.z - this._lastFwdZ);
      if (rotDelta > 0.12) rapidMotion = true;
    }

    const due = !this._hasRenderedOnce || force || planeChanged || rapidMotion || this._framesSinceRender >= interval;
    if (!due) {
      this.skippedFrames += 1;
      return false;
    }

    this._hasRenderedOnce = true;
    this._framesSinceRender = 0;
    this._lastPlaneY = planeY;
    if (camPos) {
      this._lastCamX = camPos.x;
      this._lastCamY = camPos.y;
      this._lastCamZ = camPos.z;
    }
    if (camForward) {
      this._lastFwdX = camForward.x;
      this._lastFwdZ = camForward.z;
    }
    this.renderedFrames += 1;
    return true;
  }
}

// Throttles static directional shadow map refreshes (66%+ reduction in shadow pass GPU draw calls!).
export class ShadowRefreshScheduler {
  constructor() {
    this._frame = 0;
    this._dirty = true;
  }

  markDirty() {
    this._dirty = true;
  }

  shouldUpdate(enabled = true, interval = 3) {
    if (!enabled || interval <= 0) return false;
    this._frame += 1;
    if (this._dirty || interval <= 1 || this._frame % interval === 0) {
      this._dirty = false;
      return true;
    }
    return false;
  }
}

// Smooth EMA frame-time controller with hysteresis for jitter-free Dynamic Resolution Scaling.
export class AdaptiveResController {
  constructor({ targetMs = 16.7, minScale = 0.60, maxScale = 1.0 } = {}) {
    this.targetMs = targetMs;
    this.minScale = minScale;
    this.maxScale = maxScale;
    this.scale = maxScale;
    this.emaFrameMs = 16.6;
    this._adjustTimer = 0;
  }

  configure({ minScale, maxScale } = {}) {
    if (typeof minScale === 'number') this.minScale = minScale;
    if (typeof maxScale === 'number') this.maxScale = maxScale;
    this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale));
  }

  update(dtSeconds, dynamicEnabled = true) {
    const frameMs = Math.max(2, Math.min(100, (Number(dtSeconds) || 0.0166) * 1000));
    this.emaFrameMs = this.emaFrameMs * 0.90 + frameMs * 0.10;
    if (!dynamicEnabled) return { changed: false, scale: this.scale, emaFrameMs: this.emaFrameMs };

    this._adjustTimer += Math.max(0, Number(dtSeconds) || 0);
    if (this._adjustTimer < 0.75) {
      return { changed: false, scale: this.scale, emaFrameMs: this.emaFrameMs };
    }
    this._adjustTimer = 0;

    const prev = this.scale;
    // Hysteresis deadband: scale down smoothly above 19.5ms (<51 FPS), scale up slowly below 14.8ms (>67 FPS headroom)
    if (this.emaFrameMs > 23.0) {
      this.scale = Math.max(this.minScale, Number((this.scale - 0.08).toFixed(3)));
    } else if (this.emaFrameMs > 19.5) {
      this.scale = Math.max(this.minScale, Number((this.scale - 0.04).toFixed(3)));
    } else if (this.emaFrameMs < 14.8) {
      this.scale = Math.min(this.maxScale, Number((this.scale + 0.03).toFixed(3)));
    }

    return {
      changed: Math.abs(this.scale - prev) > 0.005,
      scale: this.scale,
      emaFrameMs: Number(this.emaFrameMs.toFixed(1)),
    };
  }
}

// Freezes matrixAutoUpdate on purely static level meshes to eliminate per-frame CPU matrix recomputation.
export function freezeStaticSceneMatrices(root, dynamicObjects = []) {
  if (!root || typeof root.traverse !== 'function') return 0;
  const dynamicSet = new Set();
  const markDynamicSubtree = (obj) => {
    if (!obj) return;
    dynamicSet.add(obj);
    if (typeof obj.traverse === 'function') {
      obj.traverse((child) => dynamicSet.add(child));
    }
  };
  for (const d of dynamicObjects) markDynamicSubtree(d);

  // Also never freeze ancestors of dynamic objects
  const ancestorSet = new Set();
  for (const d of dynamicSet) {
    let p = d.parent;
    while (p) {
      ancestorSet.add(p);
      p = p.parent;
    }
  }

  root.updateMatrixWorld?.(true);
  let frozenCount = 0;
  root.traverse((obj) => {
    if (obj === root || dynamicSet.has(obj) || ancestorSet.has(obj)) return;
    if (obj.userData?.dynamic || obj.userData?.noFreeze) return;
    if (obj.isMesh || obj.isInstancedMesh) {
      obj.updateMatrix?.();
      obj.matrixAutoUpdate = false;
      frozenCount += 1;
    }
  });
  return frozenCount;
}
