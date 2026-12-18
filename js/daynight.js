window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  const CONFIG = {
    cycleDuration: 300,
    startTime: 0.36,
    paused: false,
    enabled: true
  };

  const KEYFRAMES = [
    { t: 0.00, name: 'Ночь', zenith: '#060e22', midSky: '#0e1e40', horizon: '#1b2d4d', ground: '#0b1220', cloudLit: '#4f6a94', cloudShadow: '#121c33', sunGlow: '#243a61', fog: '#14233c', fogDensity: 0.00232, hemiSky: '#3f5d91', hemiGround: '#1d283d', hemiInt: 0.60, keyCol: '#a8c8ff', keyInt: 0.66, rimCol: '#4c70ad', rimInt: 0.28, exposure: 0.99, stars: 1.00, aurora: 0.85, treeLight: 3.1 },
    { t: 0.14, name: 'Предрассвет', zenith: '#13234c', midSky: '#2e4173', horizon: '#80607c', ground: '#1f2030', cloudLit: '#cc8a90', cloudShadow: '#2b3456', sunGlow: '#d97a7e', fog: '#56506e', fogDensity: 0.00225, hemiSky: '#7282ad', hemiGround: '#3b3747', hemiInt: 0.74, keyCol: '#9cb8eb', keyInt: 0.42, rimCol: '#856da3', rimInt: 0.26, exposure: 0.99, stars: 0.55, aurora: 0.20, treeLight: 2.3 },
    { t: 0.25, name: 'Рассвет', zenith: '#234a82', midSky: '#737fad', horizon: '#f7ac7c', ground: '#4a3d3f', cloudLit: '#ffd8ae', cloudShadow: '#705f7d', sunGlow: '#ff9552', fog: '#d1a394', fogDensity: 0.00215, hemiSky: '#f5c7ab', hemiGround: '#706068', hemiInt: 0.96, keyCol: '#ffae70', keyInt: 1.38, rimCol: '#9cb2e3', rimInt: 0.34, exposure: 1.00, stars: 0.04, aurora: 0.00, treeLight: 1.25 },
    { t: 0.36, name: 'Утро', zenith: '#2861aa', midSky: '#6ea8e0', horizon: '#dbe7ef', ground: '#525a64', cloudLit: '#fff8ef', cloudShadow: '#9cb2cc', sunGlow: '#ffdfb3', fog: '#cddce8', fogDensity: 0.00205, hemiSky: '#e0ecff', hemiGround: '#a0aab8', hemiInt: 1.12, keyCol: '#ffe8c9', keyInt: 1.88, rimCol: '#a8cef5', rimInt: 0.34, exposure: 1.02, stars: 0.00, aurora: 0.00, treeLight: 0.45 },
    { t: 0.50, name: 'Полдень', zenith: '#2865b5', midSky: '#75b2e6', horizon: '#d1e0eb', ground: '#555c66', cloudLit: '#ffffff', cloudShadow: '#99b3cf', sunGlow: '#ffe5bd', fog: '#cadbe6', fogDensity: 0.00195, hemiSky: '#dcebff', hemiGround: '#aab4bf', hemiInt: 1.16, keyCol: '#fff2dc', keyInt: 2.02, rimCol: '#aad0f5', rimInt: 0.34, exposure: 1.02, stars: 0.00, aurora: 0.00, treeLight: 0.25 },
    { t: 0.65, name: 'Золотой час', zenith: '#265394', midSky: '#7c8eb8', horizon: '#f5c18a', ground: '#4e453e', cloudLit: '#ffe0ae', cloudShadow: '#7a7a96', sunGlow: '#ffb766', fog: '#d6b89e', fogDensity: 0.00210, hemiSky: '#ffdcb8', hemiGround: '#8a796b', hemiInt: 1.05, keyCol: '#ffc985', keyInt: 1.86, rimCol: '#8daee0', rimInt: 0.32, exposure: 1.02, stars: 0.00, aurora: 0.00, treeLight: 0.85 },
    { t: 0.75, name: 'Закат', zenith: '#1d2b63', midSky: '#75486e', horizon: '#ff7d52', ground: '#38262d', cloudLit: '#ffa270', cloudShadow: '#4d3257', sunGlow: '#ff6933', fog: '#b86c66', fogDensity: 0.00224, hemiSky: '#ed927d', hemiGround: '#4f3c4b', hemiInt: 0.90, keyCol: '#ff7a45', keyInt: 1.32, rimCol: '#7b78bf', rimInt: 0.32, exposure: 0.99, stars: 0.06, aurora: 0.00, treeLight: 1.95 },
    { t: 0.87, name: 'Сумерки', zenith: '#0b163a', midSky: '#1d2e63', horizon: '#523e6b', ground: '#15192e', cloudLit: '#917094', cloudShadow: '#1e2747', sunGlow: '#8c4b75', fog: '#293052', fogDensity: 0.00234, hemiSky: '#4e63a1', hemiGround: '#252b42', hemiInt: 0.66, keyCol: '#89aaf0', keyInt: 0.44, rimCol: '#5d6fad', rimInt: 0.28, exposure: 0.99, stars: 0.72, aurora: 0.42, treeLight: 2.65 }
  ];

  const COLOR_KEYS = ['zenith', 'midSky', 'horizon', 'ground', 'cloudLit', 'cloudShadow', 'sunGlow', 'fog', 'hemiSky', 'hemiGround', 'keyCol', 'rimCol'];
  const NUM_KEYS = ['fogDensity', 'hemiInt', 'keyInt', 'rimInt', 'exposure', 'stars', 'aurora', 'treeLight'];
  const frames = KEYFRAMES.map(kf => {
    const frame = { t: kf.t, name: kf.name };
    COLOR_KEYS.forEach(key => { frame[key] = new THREE.Color(kf[key]); });
    NUM_KEYS.forEach(key => { frame[key] = kf[key]; });
    return frame;
  });

  const axisUp = new THREE.Vector3(-0.22, 0.60, -0.77).normalize();
  const axisRight = new THREE.Vector3(-0.96, 0.0, 0.28);
  axisRight.addScaledVector(axisUp, -axisRight.dot(axisUp)).normalize();
  const sunDir = new THREE.Vector3();
  const moonDir = new THREE.Vector3();

  const state = {
    cycleTime: CONFIG.startTime,
    animTime: 0,
    cycleDuration: CONFIG.cycleDuration,
    paused: CONFIG.paused,
    enabled: CONFIG.enabled,
    scene: null,
    skyMesh: null,
    skyUniforms: null,
    hemiLight: null,
    sunLight: null,
    rimLight: null,
    treeLight: null,
    rafId: 0,
    lastMs: 0,
    lastManualMs: -1e9,
    currentPhase: 'Утро'
  };

  function createSkyMaterial(sharedTime) {
    const uniforms = {
      uSunDir: { value: sunDir.clone() },
      uMoonDir: { value: moonDir.clone() },
      uTime: sharedTime || { value: 0 },
      uCycleTime: { value: 0 },
      uZenithCol: { value: new THREE.Color('#2865b5') },
      uMidSkyCol: { value: new THREE.Color('#75b2e6') },
      uHorizonCol: { value: new THREE.Color('#d1e0eb') },
      uGroundCol: { value: new THREE.Color('#555c66') },
      uCloudLit: { value: new THREE.Color('#ffffff') },
      uCloudShadow: { value: new THREE.Color('#99b3cf') },
      uSunGlowCol: { value: new THREE.Color('#ffe5bd') },
      uStars: { value: 0 },
      uAurora: { value: 0 },
      uSunVis: { value: 1 },
      uMoonVis: { value: 0 }
    };

    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform float uTime;
        uniform float uCycleTime;
        uniform vec3 uZenithCol;
        uniform vec3 uMidSkyCol;
        uniform vec3 uHorizonCol;
        uniform vec3 uGroundCol;
        uniform vec3 uCloudLit;
        uniform vec3 uCloudShadow;
        uniform vec3 uSunGlowCol;
        uniform float uStars;
        uniform float uAurora;
        uniform float uSunVis;
        uniform float uMoonVis;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 5; i++) {
            v += a * noise(p);
            p = rot * p * 2.03;
            a *= 0.5;
          }
          return v;
        }
        vec3 starLayer(vec2 uv, float scale, float threshold, float seed) {
          vec2 g = uv * scale + vec2(seed * 17.3, seed * 31.1);
          vec2 id = floor(g);
          vec2 f = fract(g) - 0.5;
          float h = hash(id);
          if (h < threshold) return vec3(0.0);
          vec2 off = (vec2(hash(id + vec2(13.7, 4.1)), hash(id + vec2(29.3, 9.8))) - 0.5) * 0.62;
          float dist = length(f - off);
          float core = smoothstep(0.14, 0.015, dist);
          float twinkle = 0.62 + 0.38 * sin(uCycleTime * (1.2 + h * 2.4) + seed);
          float tint = hash(id + vec2(19.2, 41.5));
          vec3 sCol = mix(vec3(1.0, 0.89, 0.76), vec3(0.76, 0.88, 1.0), tint);
          return sCol * core * twinkle * (0.55 + 0.65 * h);
        }
        void main() {
          vec3 d = normalize(vDir);
          vec3 sunD = normalize(uSunDir);
          vec3 moonD = normalize(uMoonDir);
          float h = clamp(d.y, 0.0, 1.0);
          float cloudT = uTime + uCycleTime;
          vec3 col = mix(uHorizonCol, uMidSkyCol, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenithCol, smoothstep(0.20, 0.84, h));

          vec2 dFlat = normalize(vec2(d.x, d.z));
          vec2 sFlat = normalize(vec2(sunD.x, sunD.z));
          float sunAz = max(dot(dFlat, sFlat), 0.0);
          float horizonBand = 1.0 - smoothstep(0.0, 0.42, h);
          float lowSunBoost = smoothstep(-0.24, 0.04, sunD.y) * (1.0 - smoothstep(0.18, 0.60, sunD.y));
          col += uSunGlowCol * pow(sunAz, 2.6) * horizonBand * (0.28 + 0.65 * lowSunBoost) * uSunVis;

          if (d.y < 0.0) {
            col = mix(uHorizonCol * 0.82, uGroundCol, smoothstep(0.0, 0.22, -d.y));
          }

          float sunDot = max(dot(d, sunD), 0.0);
          float moonDot = max(dot(d, moonD), 0.0);

          if (uStars > 0.005 && d.y > 0.01) {
            vec3 ad = abs(d);
            vec2 uv;
            float faceId;
            if (ad.x >= ad.y && ad.x >= ad.z) {
              uv = d.yz / max(ad.x, 0.001); faceId = d.x > 0.0 ? 0.0 : 1.0;
            } else if (ad.y >= ad.x && ad.y >= ad.z) {
              uv = d.xz / max(ad.y, 0.001); faceId = d.y > 0.0 ? 2.0 : 3.0;
            } else {
              uv = d.xy / max(ad.z, 0.001); faceId = d.z > 0.0 ? 4.0 : 5.0;
            }
            vec3 stars = starLayer(uv, 46.0, 0.942, faceId + 1.0) * 1.15;
            stars += starLayer(uv, 88.0, 0.962, faceId + 9.0) * 0.68;
            col += stars * uStars * smoothstep(0.02, 0.20, d.y);
          }

          if (uAurora > 0.01 && d.y > 0.04) {
            vec2 aUV = d.xz / (d.y + 0.25);
            float wave = sin(aUV.x * 1.35 + sin(aUV.y * 1.15 + uCycleTime * 0.14) * 1.05 + uCycleTime * 0.09);
            float band = exp(-pow(abs(aUV.y + 1.35 + wave * 0.36), 1.65) * 2.5);
            float curtain = fbm(vec2(aUV.x * 3.4 + uCycleTime * 0.035, uCycleTime * 0.045));
            float rays = 0.56 + 0.44 * sin(aUV.x * 20.0 + curtain * 5.0 - uCycleTime * 0.38);
            float northMask = smoothstep(-0.06, -0.34, d.z);
            float hMask = smoothstep(0.05, 0.24, d.y) * smoothstep(0.80, 0.28, d.y);
            vec3 aCol = mix(vec3(0.18, 0.92, 0.64), vec3(0.46, 0.56, 1.0), smoothstep(0.16, 0.50, d.y));
            col += aCol * band * curtain * rays * northMask * hMask * uAurora * 0.38;
          }

          if (uSunVis > 0.005) {
            float sFade = smoothstep(-0.04, 0.03, d.y) * uSunVis;
            float sunHalo = pow(sunDot, 6.0) * 0.28 + pow(sunDot, 36.0) * 0.44 + pow(sunDot, 220.0) * 0.65;
            col += uSunGlowCol * sunHalo * sFade;
            col += vec3(1.0, 0.97, 0.88) * smoothstep(0.99945, 0.99972, sunDot) * 1.55 * sFade;
          }

          if (uMoonVis > 0.005) {
            float mFade = smoothstep(-0.04, 0.04, d.y) * uMoonVis;
            col += vec3(0.55, 0.72, 0.98) * (pow(moonDot, 16.0) * 0.20 + pow(moonDot, 120.0) * 0.32) * mFade;
            float moonMask = smoothstep(0.99885, 0.99920, moonDot);
            if (moonMask > 0.001) col = mix(col, vec3(0.83, 0.88, 1.0), moonMask * mFade);
          }

          if (d.y > 0.015) {
            vec2 baseUV = d.xz / (d.y + 0.20);
            vec2 cloudUV = baseUV * 1.18 + vec2(cloudT * 0.009, cloudT * 0.003);
            float c = fbm(cloudUV);
            float cLitSample = fbm(cloudUV + (uSunVis > 0.1 ? sunD.xz : moonD.xz) * 0.08);
            float cloudMask = smoothstep(0.50, 0.69, c) * smoothstep(0.015, 0.16, d.y);
            float edgeLight = clamp((c - cLitSample) * 2.4 + 0.5, 0.0, 1.0);
            vec3 cloudCol = mix(uCloudShadow, uCloudLit, smoothstep(0.22, 0.88, edgeLight));
            cloudCol += uSunGlowCol * pow(sunDot, 3.0) * 0.36 * uSunVis;
            cloudCol += vec3(0.45, 0.62, 0.90) * pow(moonDot, 4.0) * 0.20 * uMoonVis;
            col = mix(col, cloudCol, cloudMask * mix(0.68, 0.90, clamp(uSunVis + 0.15, 0.0, 1.0)));
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    return { material, uniforms };
  }

  function mixNumber(a, b, frameA, frameB) {
    return frameA[a] + (frameB[a] - frameA[a]) * b;
  }

  function applyAtmosphere() {
    if (!state.enabled || !state.scene) return;
    const t = ((state.cycleTime % 1) + 1) % 1;
    let index = 0;
    for (let i = 0; i < frames.length; i++) {
      if (t >= frames[i].t) index = i;
    }
    const a = frames[index];
    const nextIndex = (index + 1) % frames.length;
    const b = frames[nextIndex];
    const end = nextIndex === 0 ? 1.0 : b.t;
    const raw = (t - a.t) / Math.max(end - a.t, 0.0001);
    const f = 0.5 - 0.5 * Math.cos(Math.min(Math.max(raw, 0), 1) * Math.PI);
    state.currentPhase = f < 0.5 ? a.name : b.name;

    const theta = (t - 0.5) * Math.PI * 2;
    sunDir.set(0, 0, 0).addScaledVector(axisRight, Math.sin(theta)).addScaledVector(axisUp, Math.cos(theta)).normalize();
    moonDir.copy(sunDir).negate();
    const sunVis = THREE.MathUtils.smoothstep(sunDir.y, -0.14, 0.08);
    const moonVis = THREE.MathUtils.smoothstep(moonDir.y, -0.10, 0.12);

    if (state.skyUniforms) {
      const u = state.skyUniforms;
      u.uSunDir.value.copy(sunDir);
      u.uMoonDir.value.copy(moonDir);
      u.uCycleTime.value = state.animTime;
      u.uZenithCol.value.lerpColors(a.zenith, b.zenith, f);
      u.uMidSkyCol.value.lerpColors(a.midSky, b.midSky, f);
      u.uHorizonCol.value.lerpColors(a.horizon, b.horizon, f);
      u.uGroundCol.value.lerpColors(a.ground, b.ground, f);
      u.uCloudLit.value.lerpColors(a.cloudLit, b.cloudLit, f);
      u.uCloudShadow.value.lerpColors(a.cloudShadow, b.cloudShadow, f);
      u.uSunGlowCol.value.lerpColors(a.sunGlow, b.sunGlow, f);
      u.uStars.value = mixNumber('stars', f, a, b);
      u.uAurora.value = mixNumber('aurora', f, a, b);
      u.uSunVis.value = sunVis;
      u.uMoonVis.value = moonVis;
    }

    if (PVO.skyUniforms && PVO.skyUniforms.uSunDir) PVO.skyUniforms.uSunDir.value.copy(sunDir);
    if (state.scene.fog) {
      state.scene.fog.color.lerpColors(a.fog, b.fog, f);
      if ('density' in state.scene.fog) state.scene.fog.density = mixNumber('fogDensity', f, a, b);
    }
    if (state.hemiLight) {
      state.hemiLight.color.lerpColors(a.hemiSky, b.hemiSky, f);
      state.hemiLight.groundColor.lerpColors(a.hemiGround, b.hemiGround, f);
      state.hemiLight.intensity = mixNumber('hemiInt', f, a, b);
    }
    if (state.rimLight) {
      state.rimLight.color.lerpColors(a.rimCol, b.rimCol, f);
      state.rimLight.intensity = mixNumber('rimInt', f, a, b);
    }
    if (state.sunLight) {
      state.sunLight.color.lerpColors(a.keyCol, b.keyCol, f);
      if (sunDir.y >= 0) {
        state.sunLight.position.copy(sunDir).multiplyScalar(380);
        state.sunLight.intensity = mixNumber('keyInt', f, a, b) * THREE.MathUtils.smoothstep(sunDir.y, 0.0, 0.085);
      } else {
        state.sunLight.position.copy(moonDir).multiplyScalar(380);
        state.sunLight.intensity = mixNumber('keyInt', f, a, b) * THREE.MathUtils.smoothstep(moonDir.y, 0.0, 0.085);
      }
    }
    if (PVO.renderer) PVO.renderer.toneMappingExposure = mixNumber('exposure', f, a, b);
    if (state.treeLight) {
      const pulse = 0.94 + 0.06 * Math.sin(state.animTime * 2.6);
      state.treeLight.intensity = mixNumber('treeLight', f, a, b) * pulse;
    }
  }

  function advance(dt) {
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    state.animTime += step;
    if (!state.paused && state.cycleDuration > 0) {
      state.cycleTime = (state.cycleTime + step / state.cycleDuration) % 1;
    }
    applyAtmosphere();
  }

  function autoTick(nowMs) {
    state.rafId = requestAnimationFrame(autoTick);
    if (!state.scene || state.scene !== PVO.scene) return;
    if (nowMs - state.lastManualMs < 500) {
      state.lastMs = nowMs;
      return;
    }
    const dt = state.lastMs ? (nowMs - state.lastMs) / 1000 : 0.016;
    state.lastMs = nowMs;
    advance(dt);
  }

  function init() {
    const scene = PVO.scene;
    if (!scene) return false;
    if (state.scene === scene) return true;

    state.scene = scene;
    state.skyMesh = null;
    state.skyUniforms = null;
    state.hemiLight = null;
    state.sunLight = null;
    state.rimLight = null;
    state.treeLight = null;

    scene.traverse(obj => {
      if (obj.isHemisphereLight && !state.hemiLight) {
        state.hemiLight = obj;
      } else if (obj.isDirectionalLight) {
        if (obj.castShadow && !state.sunLight) state.sunLight = obj;
        else if (!obj.castShadow && !state.rimLight) state.rimLight = obj;
      } else if (obj.isPointLight && Math.hypot(obj.position.x + 9.6, obj.position.z + 4.2) < 1.8) {
        state.treeLight = obj;
      } else if (obj.isMesh && obj.material && obj.material.isShaderMaterial &&
                 obj.material.uniforms && obj.material.uniforms.uSunDir && !state.skyMesh) {
        state.skyMesh = obj;
      }
    });

    if (state.skyMesh) {
      const oldMaterial = state.skyMesh.material;
      const oldTime = PVO.skyUniforms && PVO.skyUniforms.uTime
        ? PVO.skyUniforms.uTime
        : oldMaterial.uniforms.uTime;
      const sky = createSkyMaterial(oldTime);
      state.skyMesh.material = sky.material;
      state.skyUniforms = sky.uniforms;
      PVO.skyUniforms = sky.uniforms;
      if (oldMaterial && typeof oldMaterial.dispose === 'function') oldMaterial.dispose();
    }

    applyAtmosphere();
    if (!state.rafId) {
      state.lastMs = performance.now();
      state.rafId = requestAnimationFrame(autoTick);
    }
    return true;
  }

  PVO.dayNight = {
    init,
    update(dt) {
      state.lastManualMs = performance.now();
      advance(dt);
    },
    setDuration(seconds) {
      if (seconds > 0) state.cycleDuration = seconds;
    },
    setTime(normalized01) {
      state.cycleTime = ((normalized01 % 1) + 1) % 1;
      applyAtmosphere();
    },
    setPaused(paused) {
      state.paused = !!paused;
    },
    setEnabled(enabled) {
      state.enabled = !!enabled;
      if (enabled) applyAtmosphere();
    },
    getTime() {
      return state.cycleTime;
    },
    getPhase() {
      return state.currentPhase;
    }
  };
  PVO.initDayNight = init;

  if (typeof PVO.initWorld === 'function') {
    const originalInitWorld = PVO.initWorld;
    PVO.initWorld = function () {
      const result = originalInitWorld.apply(this, arguments);
      init();
      return result;
    };
  }
  if (PVO.scene) init();
})(window.PVO);
