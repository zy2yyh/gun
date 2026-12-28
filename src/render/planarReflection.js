// Low-resolution real-time local Planar Reflection Pass (1/3 scale, < 1ms).
// Reflects real surrounding buildings, emissive signs, dynamic warm/alarm lights, AND moving enemies
// directly into wet concrete puddles and the central spillway water plane!

import * as THREE from 'three';

const TEX_BIAS = new THREE.Matrix4().set(
  0.5, 0, 0, 0.5,
  0, 0.5, 0, 0.5,
  0, 0, 0.5, 0.5,
  0, 0, 0, 1
);

export class PlanarReflectionPass {
  constructor(width = 640, height = 360) {
    this.scale = 0.34;
    this.enabled = true;
    this.planeY = 0.0;

    this.renderTarget = new THREE.WebGLRenderTarget(
      Math.max(256, Math.round(width * this.scale)),
      Math.max(144, Math.round(height * this.scale)),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.HalfFloatType,
        depthBuffer: true,
        stencilBuffer: false,
      }
    );

    this.reflectCamera = new THREE.PerspectiveCamera();
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._clipNormal = new THREE.Vector3(0, 1, 0);
    this.maxFar = 74;

    this._lookTarget = new THREE.Vector3();
    this._forward = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._reflMatrix = new THREE.Matrix4();
    this._visBackup = [];

    // Shared uniforms consumed by wet concrete puddle shaders & spillway water shaders!
    this.sharedUniforms = {
      uReflectionMap: { value: this.renderTarget.texture },
      uReflectionMatrix: { value: this._reflMatrix },
      uReflectionPlaneY: { value: 0.0 },
      uReflectionStrength: { value: 1.0 },
    };
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.sharedUniforms.uReflectionStrength.value = this.enabled ? 1.0 : 0.0;
  }

  setSize(width, height) {
    const rw = Math.max(256, Math.round(width * this.scale));
    const rh = Math.max(144, Math.round(height * this.scale));
    if (this.renderTarget.width !== rw || this.renderTarget.height !== rh) {
      this.renderTarget.setSize(rw, rh);
    }
  }

  // Chooses the dominant local reflective water/puddle deck height near the player or menu camera.
  chooseReflectionPlaneY(phase, playerPos) {
    if (phase === 'menu') {
      return -2.1; // Spillway water basin plane directly in front of Menu vista!
    }
    if (!playerPos) return 0.0;
    const y = playerPos.y;
    if (y >= 8.2) return 10.0; // Dam Crest
    if (y >= 2.2) return 4.0; // Zone A / Courtyard / Control Room / West Trestle top
    if (y <= -1.2) return -1.94; // East Drainage Channel water
    return 0.0; // South Plaza / Zone B
  }

  render(renderer, scene, mainCamera, planeY, hiddenDuringPass = []) {
    if (!this.enabled) return 0;

    this.planeY = planeY;
    this.sharedUniforms.uReflectionPlaneY.value = planeY;

    // Mirror camera position & orientation across horizontal plane y = planeY
    mainCamera.updateMatrixWorld(true);
    this.reflectCamera.fov = mainCamera.fov;
    this.reflectCamera.aspect = mainCamera.aspect;
    this.reflectCamera.near = mainCamera.near;
    this.reflectCamera.far = Math.min(this.maxFar || 74, mainCamera.far);
    this.reflectCamera.updateProjectionMatrix();

    this.reflectCamera.position.set(
      mainCamera.position.x,
      2 * planeY - mainCamera.position.y,
      mainCamera.position.z
    );

    mainCamera.getWorldDirection(this._forward);
    this._forward.y = -this._forward.y;
    this._lookTarget.copy(this.reflectCamera.position).add(this._forward);

    // Keep reflection camera upright (det=+1, zero roll gimbal issues, exact frustum alignment)
    this._up.set(0, 1, 0);
    this.reflectCamera.up.copy(this._up);
    this.reflectCamera.lookAt(this._lookTarget);
    this.reflectCamera.updateMatrixWorld(true);
    this.reflectCamera.matrixWorldInverse.copy(this.reflectCamera.matrixWorld).invert();

    // Texture projection matrix mapping worldPos -> reflection RT UV
    this._reflMatrix
      .copy(TEX_BIAS)
      .multiply(this.reflectCamera.projectionMatrix)
      .multiply(this.reflectCamera.matrixWorldInverse);

    // Clip everything strictly below reflection plane (zero per-frame Vector3 allocation!)
    this.clipPlane.set(this._clipNormal, -(planeY - 0.03));

    const prevTarget = renderer.getRenderTarget();
    const prevShadows = renderer.shadowMap.enabled;
    const prevClipping = renderer.clippingPlanes;
    const prevLocalClip = renderer.localClippingEnabled;
    const prevTone = renderer.toneMapping;

    const visBackup = this._visBackup;
    visBackup.length = 0;
    for (let i = 0; i < hiddenDuringPass.length; i += 1) {
      const obj = hiddenDuringPass[i];
      if (!obj || !obj.visible) continue;
      visBackup.push(obj);
      obj.visible = false;
    }

    renderer.shadowMap.enabled = false;
    renderer.localClippingEnabled = true;
    renderer.clippingPlanes = [this.clipPlane];
    renderer.toneMapping = THREE.NoToneMapping;

    renderer.setRenderTarget(this.renderTarget);
    renderer.clear();
    renderer.render(scene, this.reflectCamera);
    const calls = renderer.info.render.calls;

    renderer.setRenderTarget(prevTarget);
    renderer.shadowMap.enabled = prevShadows;
    renderer.clippingPlanes = prevClipping;
    renderer.localClippingEnabled = prevLocalClip;
    renderer.toneMapping = prevTone;

    for (let i = 0; i < visBackup.length; i += 1) {
      visBackup[i].visible = true;
    }

    return calls;
  }

  dispose() {
    this.renderTarget.dispose();
  }
}
