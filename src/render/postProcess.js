// Custom zero-bloat WebGL 2 Cinema Post-Processing Pipeline:
// 1. HDR HalfFloat World RenderTarget with hardware DepthTexture
// 2. Half-Res 12-tap Interleaved-Noise SSAO + 4-step Screen-Space Contact Shadows + Depth-Aware Bilateral Blur
// 3. World Atmosphere Pass: applies SSAO + Contact Shadows + Multi-Layer World Volumetric Height Fog -> Linear HDR Work RT
// 4. First-Person Viewmodel Pass: depth-cleared directly into HDR Work RT (zero wall clipping, zero world-fog/SSAO bleed, full HDR Bloom!)
// 5. Half-Res Soft-Knee HDR Bloom (Bright Extract + Separable 9-tap Gaussian H/V)
// 6. ToneMap Pass: Auto-Exposure + ACES Filmic Tone Mapping -> sRGB LDR RT with luma in alpha
// 7. Final Output Pass: FXAA 3.11 Anti-Aliasing + Subtle Optical Lens Vignette + Delicate Film Grain

import * as THREE from 'three';

const FULLSCREEN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export class CinemaPostProcess {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = Math.max(2, Math.round(width));
    this.height = Math.max(2, Math.round(height));

    this.enableSSAO = true;
    this.enableBloom = true;
    this.enableFXAA = true;
    this.exposure = 1.08;
    this._targetExposure = 1.08;

    this._fsScene = new THREE.Scene();
    this._fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._fsGeo = new THREE.PlaneGeometry(2, 2);
    this._fsQuad = new THREE.Mesh(this._fsGeo, null);
    this._fsQuad.frustumCulled = false;
    this._fsScene.add(this._fsQuad);

    this._lightDirTemp = new THREE.Vector3();

    this._createTargets();
    this._createMaterials();
  }

  _createTargets() {
    const w = this.width;
    const h = this.height;
    const hw = Math.max(2, Math.floor(w * 0.5));
    const hh = Math.max(2, Math.floor(h * 0.5));

    const depthTex = new THREE.DepthTexture(w, h);
    depthTex.type = THREE.UnsignedIntType;
    depthTex.format = THREE.DepthFormat;

    // World HDR scene + full-precision hardware depth
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: true,
      depthTexture: depthTex,
    });

    // Linear HDR composite target where SSAO + Volumetric Fog are baked before Viewmodel overlays cleanly
    this.hdrWorkRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: true,
    });

    this.ssaoRT = new THREE.WebGLRenderTarget(hw, hh, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
    });

    this.ssaoBlurRT = new THREE.WebGLRenderTarget(hw, hh, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
    });

    this.bloomRT1 = new THREE.WebGLRenderTarget(hw, hh, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });

    this.bloomRT2 = new THREE.WebGLRenderTarget(hw, hh, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });

    // LDR sRGB-encoded target fed into FXAA 3.11 + Vignette + Film Grain output pass
    this.ldrRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
    });
  }

  _createMaterials() {
    // 1. Half-res 12-tap spiral SSAO + 4-step Screen-Space Contact Shadow pass
    this.ssaoMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDepth: { value: this.sceneRT.depthTexture },
        uResolution: { value: new THREE.Vector2(Math.floor(this.width * 0.5), Math.floor(this.height * 0.5)) },
        uInvProj: { value: new THREE.Matrix4() },
        uProj: { value: new THREE.Matrix4() },
        uLightDirView: { value: new THREE.Vector3(-0.35, 0.72, 0.58) },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        uniform sampler2D tDepth;
        uniform vec2 uResolution;
        uniform mat4 uInvProj;
        uniform mat4 uProj;
        uniform vec3 uLightDirView;
        varying vec2 vUv;

        vec3 getViewPos(vec2 uv) {
          float d = texture2D(tDepth, uv).r;
          vec4 ndc = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
          vec4 vp = uInvProj * ndc;
          return vp.xyz / vp.w;
        }

        float ign(vec2 p) {
          return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
        }

        void main() {
          float rawD = texture2D(tDepth, vUv).r;
          if (rawD >= 0.99998) {
            gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0);
            return;
          }

          vec3 P = getViewPos(vUv);
          float dist = -P.z;
          if (dist < 0.4 || dist > 95.0) {
            gl_FragColor = vec4(1.0, rawD, 0.0, 1.0);
            return;
          }

          vec2 px = 1.0 / uResolution;
          // Choose closer finite difference neighbor to prevent black normal edges across silhouettes
          vec3 P_r = getViewPos(vUv + vec2(px.x, 0.0));
          vec3 P_l = getViewPos(vUv - vec2(px.x, 0.0));
          vec3 P_u = getViewPos(vUv + vec2(0.0, px.y));
          vec3 P_d = getViewPos(vUv - vec2(0.0, px.y));
          vec3 dX = abs(P_r.z - P.z) < abs(P.z - P_l.z) ? (P_r - P) : (P - P_l);
          vec3 dY = abs(P_u.z - P.z) < abs(P.z - P_d.z) ? (P_u - P) : (P - P_d);
          vec3 N = normalize(cross(dX, dY));

          float radius = clamp(0.48 + dist * 0.024, 0.48, 1.45);
          float angle0 = ign(gl_FragCoord.xy) * 6.2831853;
          float occ = 0.0;

          for (int i = 0; i < 12; i++) {
            float fi = float(i) + 0.5;
            float r = (fi / 12.0) * radius;
            float a = angle0 + fi * 2.3999632;
            vec3 sampleView = P + vec3(cos(a) * r, sin(a) * r, 0.0);
            vec4 sp = uProj * vec4(sampleView, 1.0);
            vec2 suv = (sp.xy / sp.w) * 0.5 + 0.5;
            if (suv.x < 0.002 || suv.x > 0.998 || suv.y < 0.002 || suv.y > 0.998) continue;

            vec3 S = getViewPos(suv);
            vec3 diff = S - P;
            float dLen = length(diff);
            if (dLen > 0.015 && dLen < radius * 1.45) {
              float nd = max(0.0, dot(N, diff / dLen) - 0.12);
              float atten = 1.0 - smoothstep(radius * 0.3, radius * 1.4, dLen);
              occ += nd * atten;
            }
          }
          float ao = clamp(1.0 - (occ / 12.0) * 2.65, 0.24, 1.0);

          // 4-step micro Screen-Space Contact Shadow toward moonlight!
          float contactShadow = 1.0;
          vec3 rayStep = normalize(uLightDirView) * clamp(0.075 + dist * 0.0045, 0.075, 0.2);
          for (int s = 1; s <= 4; s++) {
            vec3 marchP = P + rayStep * float(s);
            vec4 mp = uProj * vec4(marchP, 1.0);
            vec2 muv = (mp.xy / mp.w) * 0.5 + 0.5;
            if (muv.x < 0.002 || muv.x > 0.998 || muv.y < 0.002 || muv.y > 0.998) break;
            vec3 hitP = getViewPos(muv);
            float deltaZ = hitP.z - marchP.z;
            if (deltaZ > 0.025 && deltaZ < 0.42) {
              contactShadow = 0.62;
              break;
            }
          }

          float distFade = 1.0 - smoothstep(68.0, 95.0, dist);
          float combinedAO = mix(1.0, ao * contactShadow, distFade);
          gl_FragColor = vec4(combinedAO, rawD, 0.0, 1.0);
        }
      `,
    });

    // 2. Depth-aware bilateral blur for silky noise-free SSAO
    this.ssaoBlurMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tAO: { value: this.ssaoRT.texture },
        uTexel: { value: new THREE.Vector2(2.0 / this.width, 2.0 / this.height) },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        uniform sampler2D tAO;
        uniform vec2 uTexel;
        varying vec2 vUv;

        void main() {
          vec2 center = texture2D(tAO, vUv).rg;
          float sum = center.r * 0.24;
          float wSum = 0.24;
          for (int x = -1; x <= 1; x++) {
            for (int y = -1; y <= 1; y++) {
              if (x == 0 && y == 0) continue;
              vec2 tap = texture2D(tAO, vUv + vec2(float(x), float(y)) * uTexel * 1.4).rg;
              float depthDiff = abs(tap.g - center.g);
              float w = exp(-depthDiff * 260.0) * 0.095;
              sum += tap.r * w;
              wSum += w;
            }
          }
          float ao = sum / max(0.001, wSum);
          gl_FragColor = vec4(ao, ao, ao, 1.0);
        }
      `,
    });

    // 3. World Atmosphere Pass: combines Linear HDR World + SSAO + Multi-Layer Volumetric Height Fog -> hdrWorkRT
    this.worldAtmosMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tDepth: { value: this.sceneRT.depthTexture },
        tAO: { value: this.ssaoBlurRT.texture },
        uInvViewProj: { value: new THREE.Matrix4() },
        uCameraPos: { value: new THREE.Vector3() },
        uAOStrength: { value: 0.92 },
        uFogStrength: { value: 1.0 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tDepth;
        uniform sampler2D tAO;
        uniform mat4 uInvViewProj;
        uniform vec3 uCameraPos;
        uniform float uAOStrength;
        uniform float uFogStrength;
        varying vec2 vUv;

        void main() {
          vec3 hdr = texture2D(tScene, vUv).rgb;
          float rawD = texture2D(tDepth, vUv).r;

          if (rawD < 0.99998) {
            // Apply SSAO + Screen-Space Contact Shadows, preserving bright emissive lights/signs
            if (uAOStrength > 0.01) {
              float ao = texture2D(tAO, vUv).r;
              float luma = dot(hdr, vec3(0.2126, 0.7152, 0.0722));
              float emissivePreserve = smoothstep(0.65, 1.55, luma);
              float finalAO = mix(mix(1.0, ao, uAOStrength), 1.0, emissivePreserve * 0.88);
              hdr *= finalAO;
            }

            // World-space multi-layer volumetric height fog & aerial perspective
            if (uFogStrength > 0.01) {
              vec4 ndc = vec4(vUv * 2.0 - 1.0, rawD * 2.0 - 1.0, 1.0);
              vec4 wp = uInvViewProj * ndc;
              vec3 worldPos = wp.xyz / wp.w;
              vec3 viewVec = worldPos - uCameraPos;
              float dist = length(viewVec);

              if (dist > 1.5) {
                // Smoothly hand off distant mountain aerial perspective (> 80m) to mountainTerrain's layered valley mist
                // so far alpine peaks keep crisp 3D strata & rock relief without double-fogging into a flat grey blob!
                float facilityFogMask = 1.0 - smoothstep(76.0, 128.0, dist);
                // Layer 1: Dense low canyon/spillway valley mist pooling below Y = 4.5m
                float lowHeightFactor = exp(-max(worldPos.y + 2.4, 0.0) * 0.26);
                float valleyFog = (1.0 - exp(-max(dist - 4.0, 0.0) * 0.0155)) * lowHeightFactor * 0.46;
                // Layer 2: Cool-blue aerial depth perspective for facility & dam structures
                float aerialFog = (1.0 - exp(-max(dist - 18.0, 0.0) * 0.0082)) * 0.36;

                float fogAmount = clamp((valleyFog + aerialFog) * uFogStrength * facilityFogMask, 0.0, 0.70);
                vec3 rayDir = viewVec / dist;
                vec3 moonDir = normalize(vec3(-0.32, 0.42, -0.85));
                float scatter = pow(max(dot(rayDir, moonDir), 0.0), 5.0);
                vec3 fogColor = mix(vec3(0.036, 0.074, 0.128), vec3(0.115, 0.198, 0.302), scatter * 0.78);
                hdr = mix(hdr, fogColor, fogAmount);
              }
            }
          }

          gl_FragColor = vec4(hdr, 1.0);
        }
      `,
    });

    // 4. Soft-knee HDR Bloom Bright Extract (reads hdrWorkRT so both world lights AND weapon muzzle/optics bloom!)
    this.bloomExtractMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.hdrWorkRT.texture },
        uThreshold: { value: 0.86 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform float uThreshold;
        varying vec2 vUv;

        void main() {
          vec3 col = texture2D(tScene, vUv).rgb;
          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float soft = clamp((luma - uThreshold + 0.24) / 0.48, 0.0, 1.0);
          float contrib = max(luma - uThreshold, 0.0) + soft * soft * 0.14;
          vec3 bright = col * (contrib / max(luma, 0.001));
          gl_FragColor = vec4(min(bright, vec3(3.4)), 1.0);
        }
      `,
    });

    // 5. Separable 9-tap Gaussian Bloom Blur
    this.bloomBlurMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        uniform sampler2D tInput;
        uniform vec2 uDirection;
        varying vec2 vUv;

        void main() {
          vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
          sum += texture2D(tInput, vUv + uDirection * 1.384615).rgb * 0.316216;
          sum += texture2D(tInput, vUv - uDirection * 1.384615).rgb * 0.316216;
          sum += texture2D(tInput, vUv + uDirection * 3.230769).rgb * 0.070270;
          sum += texture2D(tInput, vUv - uDirection * 3.230769).rgb * 0.070270;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });

    // 6. ToneMap Pass: HDR Work + Bloom -> Auto-Exposure -> ACES Filmic -> sRGB + Luma in Alpha
    this.toneMapMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.hdrWorkRT.texture },
        tBloom: { value: this.bloomRT1.texture },
        uExposure: { value: 1.08 },
        uBloomStrength: { value: 0.40 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform float uExposure;
        uniform float uBloomStrength;
        varying vec2 vUv;

        // Narkowicz ACES Filmic Tone Mapping Curve
        vec3 acesFilm(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        void main() {
          vec3 hdr = texture2D(tScene, vUv).rgb;
          if (uBloomStrength > 0.001) {
            hdr += texture2D(tBloom, vUv).rgb * uBloomStrength;
          }

          vec3 mapped = acesFilm(hdr * uExposure);
          vec3 srgb = pow(mapped, vec3(1.0 / 2.2));
          float luma = dot(srgb, vec3(0.299, 0.587, 0.114));
          gl_FragColor = vec4(srgb, luma);
        }
      `,
    });

    // 7. Final Screen Output Pass: FXAA 3.11 + Subtle Lens Vignette + Subtle Film Grain
    this.fxaaOutputMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: this.ldrRT.texture },
        uInvRes: { value: new THREE.Vector2(1.0 / this.width, 1.0 / this.height) },
        uEnableFXAA: { value: 1.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        uniform sampler2D tInput;
        uniform vec2 uInvRes;
        uniform float uEnableFXAA;
        uniform float uTime;
        varying vec2 vUv;

        float grainHash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          vec4 rgbaM = texture2D(tInput, vUv);
          vec3 col = rgbaM.rgb;

          if (uEnableFXAA > 0.5) {
            float lumaM = rgbaM.a;
            float lumaNW = texture2D(tInput, vUv + vec2(-1.0, -1.0) * uInvRes).a;
            float lumaNE = texture2D(tInput, vUv + vec2(1.0, -1.0) * uInvRes).a;
            float lumaSW = texture2D(tInput, vUv + vec2(-1.0, 1.0) * uInvRes).a;
            float lumaSE = texture2D(tInput, vUv + vec2(1.0, 1.0) * uInvRes).a;

            float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
            float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));
            float range = lumaMax - lumaMin;

            if (range >= max(0.04, lumaMax * 0.12)) {
              vec2 dir;
              dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
              dir.y =  ((lumaNW + lumaSW) - (lumaNE + lumaSE));

              float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
              float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
              dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * uInvRes;

              vec3 rgbA = 0.5 * (
                texture2D(tInput, vUv + dir * (1.0 / 3.0 - 0.5)).rgb +
                texture2D(tInput, vUv + dir * (2.0 / 3.0 - 0.5)).rgb
              );
              vec3 rgbB = rgbA * 0.5 + 0.25 * (
                texture2D(tInput, vUv + dir * -0.5).rgb +
                texture2D(tInput, vUv + dir * 0.5).rgb
              );
              float lumaB = dot(rgbB, vec3(0.299, 0.587, 0.114));
              col = (lumaB < lumaMin || lumaB > lumaMax) ? rgbA : rgbB;
            }
          }

          // Subtle cinematic optical lens vignette
          vec2 cen = vUv - 0.5;
          float vig = 1.0 - dot(cen, cen) * 0.34;
          col *= clamp(vig, 0.70, 1.0);

          // Delicate film grain reducing synthetic digital cleanliness
          float g = (grainHash(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * 0.018;
          col = clamp(col + vec3(g), 0.0, 1.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  setQuality(quality, profile = null) {
    const isPerf = quality === 'perf';
    const isLow = quality === 'low' || isPerf;
    this.enableSSAO = profile ? Boolean(profile.ssao) : !isLow;
    this.enableBloom = profile ? Boolean(profile.bloom) : true;
    this.enableFXAA = profile ? Boolean(profile.fxaa) : !isLow;
    this._bloomScale = profile?.bloomScale ?? (isLow ? 0.25 : 0.5);
    this.worldAtmosMat.uniforms.uAOStrength.value = this.enableSSAO ? 0.92 : 0.0;
    this.worldAtmosMat.uniforms.uFogStrength.value = profile?.fogStrength ?? (isPerf ? 0.65 : isLow ? 0.75 : 1.0);
    this.toneMapMat.uniforms.uBloomStrength.value = isLow ? 0.22 : 0.40;
    this.fxaaOutputMat.uniforms.uEnableFXAA.value = this.enableFXAA ? 1.0 : 0.0;
    this._resizeBloomTargets();
  }

  _resizeBloomTargets() {
    const scale = this._bloomScale || 0.5;
    const bw = Math.max(2, Math.floor(this.width * scale));
    const bh = Math.max(2, Math.floor(this.height * scale));
    if (this.bloomRT1.width !== bw || this.bloomRT1.height !== bh) {
      this.bloomRT1.setSize(bw, bh);
      this.bloomRT2.setSize(bw, bh);
    }
  }

  setSize(width, height) {
    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    const hw = Math.max(2, Math.floor(w * 0.5));
    const hh = Math.max(2, Math.floor(h * 0.5));

    this.sceneRT.setSize(w, h);
    this.hdrWorkRT.setSize(w, h);
    this.ldrRT.setSize(w, h);
    this.ssaoRT.setSize(hw, hh);
    this.ssaoBlurRT.setSize(hw, hh);
    this._resizeBloomTargets();

    this.ssaoMat.uniforms.uResolution.value.set(hw, hh);
    this.ssaoBlurMat.uniforms.uTexel.value.set(1.0 / hw, 1.0 / hh);
    this.fxaaOutputMat.uniforms.uInvRes.value.set(1.0 / w, 1.0 / h);
  }

  // Smooth eye-adaptation auto-exposure (adapts when exiting dark Spawn Tunnel / Control Room into outdoor rain!)
  updateAutoExposure(dt, playerPos, isMenu = false) {
    let target = 1.08;
    if (!isMenu && playerPos) {
      const inDarkTunnel = playerPos.x > -7.2 && playerPos.x < 7.2 && playerPos.z > 45.2;
      const inControlRoom = playerPos.x > -10.2 && playerPos.x < 10.2 && playerPos.z > -22.2 && playerPos.z < -10.0;
      const inDrainage = playerPos.x > 38.0 && playerPos.x < 50.5 && playerPos.z > 14.0 && playerPos.z < 33.0;
      if (inDarkTunnel) target = 1.28;
      else if (inDrainage) target = 1.20;
      else if (inControlRoom) target = 1.02;
      else target = 1.08;
    } else if (isMenu) {
      target = 1.10;
    }
    this._targetExposure = target;
    const step = Math.min(1, Math.max(0.02, dt * 1.65));
    this.exposure += (this._targetExposure - this.exposure) * step;
    this.toneMapMat.uniforms.uExposure.value = this.exposure;
  }

  render(scene, camera, viewmodelScene, viewmodelCamera, timeSeconds, moonLightDirWorld) {
    const r = this.renderer;
    let totalCalls = 0;
    let totalTris = 0;

    const prevTone = r.toneMapping;
    r.toneMapping = THREE.NoToneMapping;

    // 1. Render main 3D HDR world into sceneRT (linear HDR + hardware depthTexture)
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(scene, camera);
    totalCalls += r.info.render.calls;
    totalTris += r.info.render.triangles;

    // 2. Half-Res SSAO + Screen-Space Contact Shadows + Depth-Aware Bilateral Blur
    if (this.enableSSAO) {
      camera.updateMatrixWorld(true);
      this.ssaoMat.uniforms.uProj.value.copy(camera.projectionMatrix);
      this.ssaoMat.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse);
      if (moonLightDirWorld) {
        this._lightDirTemp
          .copy(moonLightDirWorld)
          .transformDirection(camera.matrixWorldInverse)
          .normalize();
        this.ssaoMat.uniforms.uLightDirView.value.copy(this._lightDirTemp);
      }

      this._fsQuad.material = this.ssaoMat;
      r.setRenderTarget(this.ssaoRT);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;

      this._fsQuad.material = this.ssaoBlurMat;
      r.setRenderTarget(this.ssaoBlurRT);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;
    }

    // 3. World Atmosphere Pass: SSAO + Multi-Layer Volumetric Height Fog -> Linear HDR Work RT
    const invVP = this.worldAtmosMat.uniforms.uInvViewProj.value;
    invVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
    this.worldAtmosMat.uniforms.uCameraPos.value.copy(camera.position);

    this._fsQuad.material = this.worldAtmosMat;
    r.setRenderTarget(this.hdrWorkRT);
    r.render(this._fsScene, this._fsCamera);
    totalCalls += 1;

    // 4. First-Person Viewmodel Pass directly into Linear HDR Work RT (depth-cleared; shares HDR Bloom + ACES + FXAA!)
    if (viewmodelScene && viewmodelCamera && viewmodelScene.userData.weaponVisible !== false) {
      r.setRenderTarget(this.hdrWorkRT);
      r.clearDepth();
      r.render(viewmodelScene, viewmodelCamera);
      totalCalls += r.info.render.calls;
      totalTris += r.info.render.triangles;
    }

    // 5. Half-Res Soft-Knee HDR Bloom (Bright Extract + Separable 9-tap Gaussian H/V)
    if (this.enableBloom) {
      this._fsQuad.material = this.bloomExtractMat;
      r.setRenderTarget(this.bloomRT1);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;

      const hw = this.bloomRT1.width;
      const hh = this.bloomRT1.height;

      this.bloomBlurMat.uniforms.tInput.value = this.bloomRT1.texture;
      this.bloomBlurMat.uniforms.uDirection.value.set(1.45 / hw, 0);
      this._fsQuad.material = this.bloomBlurMat;
      r.setRenderTarget(this.bloomRT2);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;

      this.bloomBlurMat.uniforms.tInput.value = this.bloomRT2.texture;
      this.bloomBlurMat.uniforms.uDirection.value.set(0, 1.45 / hh);
      this._fsQuad.material = this.bloomBlurMat;
      r.setRenderTarget(this.bloomRT1);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;
    }

    // 6 & 7. When FXAA is disabled (Low/Perf mode), output ToneMap directly to screen, bypassing extra full-screen RT pass!
    if (!this.enableFXAA) {
      this._fsQuad.material = this.toneMapMat;
      r.setRenderTarget(null);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;
    } else {
      // 6. Auto-Exposure + ACES Filmic ToneMap -> sRGB LDR RT (with luma in alpha for FXAA)
      this._fsQuad.material = this.toneMapMat;
      r.setRenderTarget(this.ldrRT);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;

      // 7. Final Output Pass: FXAA 3.11 + Optical Lens Vignette + Delicate Film Grain -> Screen
      this.fxaaOutputMat.uniforms.uTime.value = timeSeconds;
      this._fsQuad.material = this.fxaaOutputMat;
      r.setRenderTarget(null);
      r.render(this._fsScene, this._fsCamera);
      totalCalls += 1;
    }

    r.toneMapping = prevTone;
    return { drawCalls: totalCalls, triangles: totalTris };
  }

  dispose() {
    this.sceneRT.depthTexture?.dispose();
    this.sceneRT.dispose();
    this.hdrWorkRT.dispose();
    this.ssaoRT.dispose();
    this.ssaoBlurRT.dispose();
    this.bloomRT1.dispose();
    this.bloomRT2.dispose();
    this.ldrRT.dispose();
    this._fsGeo.dispose();
    this.ssaoMat.dispose();
    this.ssaoBlurMat.dispose();
    this.worldAtmosMat.dispose();
    this.bloomExtractMat.dispose();
    this.bloomBlurMat.dispose();
    this.toneMapMat.dispose();
    this.fxaaOutputMat.dispose();
  }
}
