window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  let seed = 72341;
  function rand(){ seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }

  // Отдельный генератор для новогоднего декора, чтобы не сдвигать основную карту
  let nySeed = 202612;
  function randNY(){ nySeed = (Math.imul(nySeed,1664525)+1013904223)>>>0; return nySeed/4294967296; }

  const smooth = THREE.MathUtils.smoothstep;
  const tau = Math.PI*2;
  function road(x,z){return Math.abs(x-10*Math.sin(z*.018));}
  function relief(x,z,d){
    if(d<26) return 0;
    const a=x+4*Math.sin(.13*z), b=z+3*Math.cos(.16*x);
    const wave=Math.sin(a*.26)*Math.cos(b*.23);
    const dips=Math.max(0,Math.cos(.39*a+.12*b)*Math.sin(.44*b));
    const detail=1-smooth(d,48,125);
    const strength=smooth(d,26,42)*(z>3 ? .18+.82*smooth(road(x,z),3,9):1);
    return strength*(3.1*Math.sin(a*.061)*Math.cos(b*.084)+detail*(1.25*wave-1.15*dips*dips+.16*Math.sin(.87*x)*Math.cos(.75*z)));
  }
  PVO.getTerrainHeight = function (x, z) {
    const dist = Math.hypot(x, z);
    const hill =
      Math.sin(x * 0.0065) * Math.cos(z * 0.0065) * 14 +
      Math.sin(x * 0.017 + 1.4) * Math.sin(z * 0.015 - 0.8) * 5.5 +
      Math.cos((x + z) * 0.0035) * 11;
    const ridge = 20 * (1 - THREE.MathUtils.smoothstep(dist, 12, 110));
    const flatten = THREE.MathUtils.smoothstep(dist, 72, 112);
    return ridge + hill * flatten + relief(x,z,dist);
  };

  // Лёгкая присыпка снегом на верхних гранях объектов (работает и для InstancedMesh)
  function addSnowDust(mat, strength = 0.65, threshold = 0.40, patchScale = 0.65) {
    const key = `snowDust_${strength.toFixed(2)}_${threshold.toFixed(2)}_${patchScale.toFixed(2)}`;
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSnowStrength = { value: strength };
      shader.uniforms.uSnowThreshold = { value: threshold };
      shader.uniforms.uSnowPatchScale = { value: patchScale };

      shader.vertexShader =
        'varying vec3 vSnowN;\nvarying vec3 vSnowPos;\n' + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
         vec3 _snowObjN = objectNormal;
         #ifdef USE_INSTANCING
           _snowObjN = mat3(instanceMatrix) * _snowObjN;
         #endif
         vSnowN = normalize(mat3(modelMatrix) * _snowObjN);`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         vec4 _snowWp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           _snowWp = instanceMatrix * _snowWp;
         #endif
         vSnowPos = (modelMatrix * _snowWp).xyz;`
      );

      shader.fragmentShader =
        'uniform float uSnowStrength;\nuniform float uSnowThreshold;\nuniform float uSnowPatchScale;\nvarying vec3 vSnowN;\nvarying vec3 vSnowPos;\n' +
        shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 _faceSnowN = normalize(gl_FrontFacing ? vSnowN : -vSnowN);
         float _sP1 = sin(vSnowPos.x * uSnowPatchScale) * cos(vSnowPos.z * uSnowPatchScale) * 0.5 + 0.5;
         float _sP2 = sin(vSnowPos.x * uSnowPatchScale * 2.9 + vSnowPos.z * uSnowPatchScale * 2.3) * 0.5 + 0.5;
         float _sPatch = mix(_sP1, _sP2, 0.38);
         float _sMask = smoothstep(uSnowThreshold, uSnowThreshold + 0.34, _faceSnowN.y + (_sPatch - 0.5) * 0.28);
         float _sAmt = clamp(_sMask * uSnowStrength, 0.0, 0.90);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.81, 0.88), _sAmt);`
      );
    };
    return mat;
  }

  function makeWorldTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    return tex;
  }

  function createHighriseTextures() {
    function makeTowerFacade(baseCol, glassTop, glassBot, mullionCol, cols, rows, litChance) {
      return makeWorldTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = baseCol;
        ctx.fillRect(0, 0, w, h);

        const padX = Math.round(w * 0.04);
        const padY = Math.round(h * 0.04);
        const gridW = w - padX * 2;
        const gridH = h - padY * 2;
        const cellW = gridW / cols;
        const cellH = gridH / rows;

        for (let c = 0; c <= cols; c++) {
          const px = padX + c * cellW;
          ctx.fillStyle = mullionCol;
          ctx.fillRect(px - 2, 0, 4, h);
          ctx.fillStyle = 'rgba(0,0,0,0.16)';
          ctx.fillRect(px + 2, 0, 2, h);
        }

        for (let r = 0; r < rows; r++) {
          const sy = padY + r * cellH;
          ctx.fillStyle = mullionCol;
          ctx.fillRect(0, sy - 2, w, 4);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(0, sy + 2, w, 2);

          for (let c = 0; c < cols; c++) {
            const wx = padX + c * cellW + 5;
            const wy = sy + 5;
            const ww = Math.max(6, cellW - 10);
            const wh = Math.max(8, cellH - 10);

            if (rand() < litChance) {
              const warm = ctx.createLinearGradient(wx, wy, wx, wy + wh);
              warm.addColorStop(0, '#fff2b2');
              warm.addColorStop(1, '#dfa443');
              ctx.fillStyle = warm;
            } else {
              const glass = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
              glass.addColorStop(0, glassTop);
              glass.addColorStop(1, glassBot);
              ctx.fillStyle = glass;
            }
            ctx.fillRect(wx, wy, ww, wh);

            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.moveTo(wx, wy + wh);
            ctx.lineTo(wx, wy);
            ctx.lineTo(wx + ww * 0.72, wy);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = 'rgba(20, 28, 36, 0.35)';
            ctx.fillRect(wx + ww * 0.5 - 0.5, wy, 1, wh);
          }
        }
      }, 1, 2);
    }

    const highriseRoofTex = makeWorldTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#535861';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 16; i++) {
        const p = (i / 16) * w;
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
      }

      for (let i = 0; i < 18; i++) {
        const bx = 30 + rand() * (w - 110);
        const by = 30 + rand() * (h - 110);
        const bw = 24 + rand() * 52;
        const bh = 24 + rand() * 52;
        ctx.fillStyle = '#3a3e45';
        ctx.fillRect(bx + 4, by + 4, bw, bh);
        ctx.fillStyle = '#737a85';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = '#9aa2ae';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, bw, bh);
      }

      // Лёгкие пятна снега на крышах
      for (let i = 0; i < 42; i++) {
        const sx = rand() * w;
        const sy = rand() * h;
        const sr = 26 + rand() * 68;
        const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr);
        sg.addColorStop(0, 'rgba(222, 232, 242, 0.72)');
        sg.addColorStop(1, 'rgba(222, 232, 242, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 1, 1);

    return {
      towerA: makeTowerFacade('#8fa4b8', '#4f7ea6', '#243a4d', '#d8e2eb', 8, 12, 0.16),
      towerB: makeTowerFacade('#b8b0a4', '#4d6b82', '#263440', '#e6e1d8', 7, 10, 0.20),
      towerC: makeTowerFacade('#7c8e9e', '#3b6487', '#1c2e3d', '#c5d2de', 10, 14, 0.12),
      highriseRoofTex
    };
  }

  function createRoadTexture() {
    return makeWorldTex(256, 256, (ctx, w, h) => {
      // Обочины
      ctx.fillStyle = '#756650';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,220,0.08)' : 'rgba(35,28,20,0.12)';
        ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2 + rand() * 3);
      }

      const roadLeft = Math.round(w * 0.14);
      const roadW = Math.round(w * 0.72);
      const roadRight = roadLeft + roadW;
      ctx.fillStyle = '#363a40';
      ctx.fillRect(roadLeft, 0, roadW, h);

      for (let i = 0; i < 1400; i++) {
        const v = 42 + Math.floor(rand() * 32);
        ctx.fillStyle = `rgba(${v},${v},${v + 3},0.35)`;
        ctx.fillRect(roadLeft + rand() * roadW, rand() * h, 2, 2);
      }

      ctx.fillStyle = 'rgba(232, 236, 240, 0.78)';
      ctx.fillRect(roadLeft + 6, 0, 4, h);
      ctx.fillRect(roadRight - 10, 0, 4, h);

      ctx.fillStyle = 'rgba(245, 214, 118, 0.85)';
      for (let y = 12; y < h; y += 64) {
        ctx.fillRect(w * 0.5 - 2.5, y, 5, 34);
      }

      // Присыпанные снегом обочины и лёгкий налёт по краям асфальта
      for (let i = 0; i < 90; i++) {
        const isLeft = i % 2 === 0;
        const sx = isLeft ? rand() * (roadLeft + 26) : roadRight - 26 + rand() * (w - roadRight + 26);
        const sy = rand() * h;
        const rx = 12 + rand() * 24;
        const ry = 10 + rand() * 28;
        ctx.fillStyle = `rgba(218, 228, 240, ${0.28 + rand() * 0.42})`;
        for (const dy of [0, sy < ry ? h : sy > h - ry ? -h : 0]) {
          ctx.beginPath();
          ctx.ellipse(sx, sy + dy, rx, ry, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
          ctx.fill();
          if (sy >= ry && sy <= h - ry) break;
        }
      }
      // Тонкие редкие островки инея на самом асфальте
      for (let i = 0; i < 22; i++) {
        const sx = roadLeft + 20 + rand() * (roadW - 40);
        const sy = rand() * h;
        ctx.fillStyle = 'rgba(214, 226, 240, 0.14)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 8 + rand() * 20, 6 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 1, 28);
  }

  function createWorldTextures() {
    const barkDiff = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#3b2b1e';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = rand() * w;
        const bw = 2 + rand() * 6;
        ctx.fillStyle = rand() > 0.5 ? '#261b12' : '#4f3a29';
        ctx.fillRect(x, 0, bw, h);
      }
      for (let i = 0; i < 1800; i++) {
        const g = rand() > 0.5 ? 255 : 0;
        ctx.fillStyle = `rgba(${g},${g},${g},0.05)`;
        ctx.fillRect(rand() * w, rand() * h, 2, 6);
      }
    }, 1, 2);

    const barkBump = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = rand() * w;
        const bw = 2 + rand() * 6;
        ctx.fillStyle = rand() > 0.5 ? '#353535' : '#c8c8c8';
        ctx.fillRect(x, 0, bw, h);
      }
    }, 1, 2);

    const foliageDiff = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#364d26';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 3 + rand() * 8;
        const shades = ['#24381c', '#3c5729', '#4f6b32', '#2d4420', '#607838'];
        ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.55, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 2, 2);

    const foliageBump = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#606060';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const g = 70 + Math.floor(rand() * 140);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 3 + rand() * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 2, 2);

    const rockDiff = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#5e5d58';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) {
        const v = 65 + Math.floor(rand() * 55);
        ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.45)`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 4 + rand() * 18, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = 'rgba(72, 92, 48, 0.35)';
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 6 + rand() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 1, 1);

    const burlapDiff = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8b7b5b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(55, 45, 30, 0.25)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 5) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 0; x < w; x += 5) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let i = 0; i < 800; i++) {
        const v = 90 + Math.floor(rand() * 60);
        ctx.fillStyle = `rgba(${v},${v - 10},${v - 25},0.18)`;
        ctx.fillRect(rand() * w, rand() * h, 3, 3);
      }
    }, 1, 1);

    const highriseTex = createHighriseTextures();
    const roadTex = createRoadTexture();

    return { barkDiff, barkBump, foliageDiff, foliageBump, rockDiff, burlapDiff, ...highriseTex, roadTex };
  }

  function meadow(){
    const n=PVO.isTouchDevice?512:1024;
    return makeWorldTex(n,n,(ctx,w,h)=>{
      ctx.scale(n/1024,n/1024);
      ctx.fillStyle='#d2d6dc';ctx.fillRect(0,0,1024,1024);
      for(let i=0;i<85000;i++){
        const x=rand()*1024,y=rand()*1024, t=rand()*tau, r=i<1600?12+rand()*35:1+rand()*9;
        ctx.fillStyle=rand()<.42?'rgba(56,60,64,.20)':'rgba(244,248,255,.48)';
        for(const dx of [0,x<r?1024:x>1024-r?-1024:0]){
          for(const dy of [0,y<r?1024:y>1024-r?-1024:0]){
            ctx.beginPath();ctx.ellipse(x+dx,y+dy,r,i<1600?r*.55:.45+rand()*.8,t,0,tau);ctx.fill();
            if(y>=r && y<=1024-r)break;
          } if(x>=r && x<=1024-r)break;
        }
      }
    },150,150);
  }

  PVO.initWorld = function () {
    seed=72341;
    nySeed=202612;
    const canvas = document.getElementById('game-canvas');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !PVO.isTouchDevice,
      powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PVO.isTouchDevice ? 1 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (!('outputColorSpace' in THREE.WebGLRenderer.prototype) && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xcadbe6, 0.00205);

    const textures = PVO.buildProceduralTextures();
    const wTex = createWorldTextures();
    PVO.textures = textures;
    PVO.worldTextures = wTex;
    PVO.canvas = canvas;
    PVO.renderer = renderer;
    PVO.scene = scene;

    const sunDir = new THREE.Vector3(-280, 205, -240).normalize();
    const skyUniforms = {
      uSunDir: { value: sunDir },
      uTime: { value: 0 }
    };
    PVO.skyUniforms = skyUniforms;

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_Position = (projectionMatrix * vec4(mat3(viewMatrix)*position,1.0)).xyww;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uTime;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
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

        void main() {
          vec3 d = normalize(vDir);
          vec3 sunD = normalize(uSunDir);
          float h = clamp(d.y, 0.0, 1.0);

          vec3 zenithCol  = vec3(0.18, 0.41, 0.72);
          vec3 midSkyCol  = vec3(0.47, 0.71, 0.90);
          vec3 horizonCol = vec3(0.80, 0.87, 0.92);
          vec3 groundCol  = vec3(0.32, 0.34, 0.36);

          vec3 col = mix(horizonCol, midSkyCol, smoothstep(0.0, 0.26, h));
          col = mix(col, zenithCol, smoothstep(0.20, 0.82, h));

          float sunAzimuth = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(sunD.x, 0.0, sunD.z))), 0.0);
          col += vec3(0.20, 0.11, 0.03) * pow(sunAzimuth, 3.0) * (1.0 - smoothstep(0.0, 0.32, h));

          if (d.y < 0.0) {
            col = mix(horizonCol * 0.82, groundCol, smoothstep(0.0, 0.22, -d.y));
          }

          float sunDot = max(dot(d, sunD), 0.0);
          float sunHalo = pow(sunDot, 6.0) * 0.30 + pow(sunDot, 36.0) * 0.46 + pow(sunDot, 220.0) * 0.65;
          float sunDisc = smoothstep(0.99984, 0.99994, sunDot);
          col += vec3(1.0, 0.72, 0.42) * sunHalo;
          col += vec3(1.0, 0.97, 0.88) * sunDisc * 1.55;

          if (d.y > 0.015) {
            vec2 baseUV = d.xz / (d.y + 0.20);

            vec2 cirrusUV = baseUV * 0.65 + vec2(uTime * 0.004, -uTime * 0.002);
            float cirrus = fbm(cirrusUV * vec2(1.8, 0.7));
            float cirrusMask = smoothstep(0.56, 0.82, cirrus) * smoothstep(0.04, 0.22, d.y);
            vec3 cirrusCol = mix(vec3(0.92, 0.88, 0.86), vec3(1.0, 0.82, 0.62), pow(sunDot, 2.0));
            col = mix(col, cirrusCol, cirrusMask * 0.34);

            vec2 cloudUV = baseUV * 1.18 + vec2(uTime * 0.009, uTime * 0.003);
            float c = fbm(cloudUV);
            float cLitSample = fbm(cloudUV + sunD.xz * 0.08);
            float cloudMask = smoothstep(0.50, 0.69, c) * smoothstep(0.015, 0.16, d.y);
            float edgeLight = clamp((c - cLitSample) * 2.4 + 0.5, 0.0, 1.0);
            vec3 cloudLit = mix(vec3(1.0, 0.99, 0.98), vec3(1.0, 0.94, 0.84), pow(sunDot, 2.5));
            vec3 cloudShadow = vec3(0.60, 0.70, 0.82);
            vec3 cloudCol = mix(cloudShadow, cloudLit, smoothstep(0.25, 0.88, edgeLight));
            col = mix(col, cloudCol, cloudMask * 0.9);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 24), skyMat);
    skyDome.frustumCulled=false;
    skyDome.renderOrder=100;
    scene.add(skyDome);

    // Чуть более прохладное зимнее освещение с мягким отражением от снега
    const hemiLight = new THREE.HemisphereLight(0xdcebff, 0xaab4bf, 1.16);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffeed8, 1.98);
    sunLight.position.copy(sunDir).multiplyScalar(380);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 750;
    const dShadow = 58;
    sunLight.shadow.camera.left = -dShadow;
    sunLight.shadow.camera.right = dShadow;
    sunLight.shadow.camera.top = dShadow;
    sunLight.shadow.camera.bottom = -dShadow;
    sunLight.shadow.bias = -0.00045;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xaad0f5, 0.34);
    rimLight.position.set(220, 90, 200);
    scene.add(rimLight);

    PVO.applyGraphicsSettings = function () {
      const presets = {
        low: { pixelRatio: 1, shadows: false, shadowMapSize: 512 },
        medium: { pixelRatio: 1.25, shadows: true, shadowMapSize: 1024 },
        high: { pixelRatio: 2, shadows: true, shadowMapSize: 2048 }
      };
      const preset = presets[PVO.profile.settings.quality] || presets.high;
      const pixelRatioCap = PVO.isTouchDevice ? 1 : preset.pixelRatio;
      const shadowMapSize = PVO.isTouchDevice ? Math.min(preset.shadowMapSize, 512) : preset.shadowMapSize;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio, pixelRatioCap));
      renderer.shadowMap.enabled = preset.shadows;
      if (sunLight.shadow.mapSize.x !== shadowMapSize) {
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
        sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      }
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    PVO.applyGraphicsSettings();

    const grid = PVO.isTouchDevice || PVO.profile.settings.quality==='low' ? 256 : 416;
    const terrainGeo = new THREE.PlaneGeometry(1800,1800,grid,grid);

    const stretch=v=>v*.105+805.5*Math.pow(v/900,5);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    const tColors = new Float32Array(tPos.count * 3);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < tPos.count; i++) {
      const x = stretch(tPos.getX(i));
      const z = stretch(tPos.getZ(i));
      tPos.setX(i,x);tPos.setZ(i,z);
      const y = PVO.getTerrainHeight(x, z);
      tPos.setY(i, y);

      const dist = Math.hypot(x, z);

      const padFactor = 1.0 - THREE.MathUtils.smoothstep(dist, 5.5, 13.5);
      const roadCurveX = Math.sin(z * 0.018) * 10.0;
      const roadDist = Math.abs(x - roadCurveX);
      const roadFactor = z > 3 ? (1.0 - THREE.MathUtils.smoothstep(roadDist, 2.2, 5.2)) * (1.0 - THREE.MathUtils.smoothstep(dist, 220, 320)) : 0;
      const dirtMix = Math.min(1.0, Math.max(padFactor * 0.92, roadFactor * 0.82));

      const elev = THREE.MathUtils.clamp((y + 10) / 30, 0, 1);
      const dry=.42*elev+.28+.18*Math.sin(x*.29+Math.sin(z*.4))*Math.cos(z*.32)+.12*Math.sin(.8*x+.7*z);
      const grassR=.085+.19*dry, grassG=.155+.16*dry, grassB=.055+.048*dry;
      const dirtR=.36, dirtG=.268, dirtB=.172;
      const baseR = THREE.MathUtils.lerp(grassR, dirtR, dirtMix);
      const baseG = THREE.MathUtils.lerp(grassG, dirtG, dirtMix);
      const baseB = THREE.MathUtils.lerp(grassB, dirtB, dirtMix);

      // Пятнистая присыпка снегом (трава и грунт местами проглядывают)
      const driftA = Math.sin(x * 0.095 + Math.cos(z * 0.07) * 1.4) * Math.cos(z * 0.085 - Math.sin(x * 0.06));
      const driftB = Math.sin(x * 0.27 + z * 0.21) * Math.cos(z * 0.24 - x * 0.18) * 0.5 + 0.5;
      const driftC = Math.sin(x * 0.72 - z * 0.58) * 0.5 + 0.5;
      const snowPatch = THREE.MathUtils.clamp(
        driftA * 0.52 + 0.52 + (driftB - 0.5) * 0.48 + (driftC - 0.5) * 0.18 + elev * 0.12,
        0, 1
      );
      let snowFactor = THREE.MathUtils.smoothstep(snowPatch, 0.26, 0.74) * 0.88;
      // На самой площадке и дороге снег чуть утоптан/расчищен
      const padClear = 1.0 - THREE.MathUtils.smoothstep(dist, 4.5, 11.5);
      const roadClear = z > 3 ? (1.0 - THREE.MathUtils.smoothstep(roadDist, 2.0, 4.8)) * (1.0 - THREE.MathUtils.smoothstep(dist, 220, 320)) : 0;
      snowFactor *= (1.0 - Math.max(padClear * 0.46, roadClear * 0.72));

      tmpCol.setRGB(
        THREE.MathUtils.lerp(baseR, 0.65, snowFactor),
        THREE.MathUtils.lerp(baseG, 0.70, snowFactor),
        THREE.MathUtils.lerp(baseB, 0.78, snowFactor)
      );
      tColors[i * 3] = tmpCol.r;
      tColors[i * 3 + 1] = tmpCol.g;
      tColors[i * 3 + 2] = tmpCol.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
    terrainGeo.computeVertexNormals();

    const turf = meadow();
    const terrainMat = new THREE.MeshStandardMaterial({
      map:turf, bumpMap:turf, bumpScale:.045,
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.02
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);
    PVO.terrainMesh = terrain;
    const terrainGridStride = grid + 1;
    PVO.getTerrainSurfaceHeight = function (x, z) {
      function getInterval(value, count, coordinateAt) {
        let low = 0;
        let high = count;
        while (high - low > 1) {
          const middle = Math.floor((low + high) * 0.5);
          if (coordinateAt(middle) <= value) low = middle;
          else high = middle;
        }

        const min = coordinateAt(low);
        const max = coordinateAt(high);
        return {
          index: low,
          fraction: THREE.MathUtils.clamp((value - min) / (max - min), 0, 1)
        };
      }

      const position = terrainGeo.attributes.position;
      const xCell = getInterval(x, grid, ix => position.getX(ix));
      const zCell = getInterval(z, grid, iz => position.getZ(iz * terrainGridStride));
      const ix = xCell.index;
      const iz = zCell.index;
      const u = xCell.fraction;
      const v = zCell.fraction;
      const a = iz * terrainGridStride + ix;
      const b = (iz + 1) * terrainGridStride + ix;
      const c = (iz + 1) * terrainGridStride + ix + 1;
      const d = iz * terrainGridStride + ix + 1;
      const heightAt = index => position.getY(index);

      if (u + v <= 1) {
        return heightAt(a) * (1 - u - v) + heightAt(b) * v + heightAt(d) * u;
      }
      return heightAt(b) * (1 - u) + heightAt(c) * (u + v - 1) + heightAt(d) * (1 - v);
    };

    PVO.windUniform = { value: 0 };

    createRoadStrip(scene, wTex);
    createDistantHighrises(scene, wTex);
    createFiringPosition(scene, wTex, textures);
    createGrassAndBushes(scene, wTex);
    createRocks(scene, wTex);
    createForest(scene, wTex);
    createNewYearDecor(scene, wTex);
    createSnowfall(scene, renderer);
  };

  function createRoadStrip(scene, wTex) {
    const segs = 120;
    const zStart = 8;
    const zEnd = 340;
    const halfWidth = 3.6;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = zStart + (zEnd - zStart) * t;
      const cx = Math.sin(z * 0.018) * 10.0;
      const slopeX = Math.cos(z * 0.018) * 10.0 * 0.018;
      const angle = Math.atan(slopeX);
      const nx = Math.cos(angle);
      const nz = -Math.sin(angle);

      const lx = cx - nx * halfWidth;
      const lz = z - nz * halfWidth;
      const rx = cx + nx * halfWidth;
      const rz = z + nz * halfWidth;

      const ly = PVO.getTerrainHeight(lx, lz) + 0.07;
      const ry = PVO.getTerrainHeight(rx, rz) + 0.07;

      positions.push(lx, ly, lz, rx, ry, rz);
      uvs.push(0, t, 1, t);

      if (i < segs) {
        const base = i * 2;
        indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: wTex.roadTex,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const highriseClearances = [];
  const highriseHitboxes = [];
  function isClearOfHighrises(x, z, pad = 6) {
    for (let i = 0; i < highriseClearances.length; i++) {
      const b = highriseClearances[i];
      if (Math.hypot(x - b.x, z - b.z) < b.r + pad) return false;
    }
    return true;
  }

  function segmentAabbEntry(startX, startY, startZ, endX, endY, endZ, minX, maxX, minY, maxY, minZ, maxZ) {
    let entry = 0;
    let exit = 1;
    let direction = endX - startX;
    if (Math.abs(direction) < 1e-8) {
      if (startX < minX || startX > maxX) return null;
    } else {
      let near = (minX - startX) / direction;
      let far = (maxX - startX) / direction;
      if (near > far) {
        const swap = near;
        near = far;
        far = swap;
      }
      entry = Math.max(entry, near);
      exit = Math.min(exit, far);
      if (entry > exit) return null;
    }

    direction = endY - startY;
    if (Math.abs(direction) < 1e-8) {
      if (startY < minY || startY > maxY) return null;
    } else {
      let near = (minY - startY) / direction;
      let far = (maxY - startY) / direction;
      if (near > far) {
        const swap = near;
        near = far;
        far = swap;
      }
      entry = Math.max(entry, near);
      exit = Math.min(exit, far);
      if (entry > exit) return null;
    }

    direction = endZ - startZ;
    if (Math.abs(direction) < 1e-8) {
      if (startZ < minZ || startZ > maxZ) return null;
    } else {
      let near = (minZ - startZ) / direction;
      let far = (maxZ - startZ) / direction;
      if (near > far) {
        const swap = near;
        near = far;
        far = swap;
      }
      entry = Math.max(entry, near);
      exit = Math.min(exit, far);
      if (entry > exit) return null;
    }

    return entry <= 1 && exit >= 0 ? entry : null;
  }

  PVO.getHighriseImpactPoint = function (start, end, radius = 1.8) {
    let earliestHit = Infinity;

    for (const building of highriseHitboxes) {
      const startX = start.x - building.x;
      const startZ = start.z - building.z;
      const endX = end.x - building.x;
      const endZ = end.z - building.z;
      const localStartX = startX * building.cos - startZ * building.sin;
      const localStartZ = startX * building.sin + startZ * building.cos;
      const localEndX = endX * building.cos - endZ * building.sin;
      const localEndZ = endX * building.sin + endZ * building.cos;
      const entry = segmentAabbEntry(
        localStartX, start.y - building.baseY, localStartZ,
        localEndX, end.y - building.baseY, localEndZ,
        -building.halfWidth - radius, building.halfWidth + radius,
        -radius, building.height + radius,
        -building.halfDepth - radius, building.halfDepth + radius
      );
      if (entry !== null && entry < earliestHit) earliestHit = entry;
    }

    return Number.isFinite(earliestHit) ? start.clone().lerp(end, earliestHit) : null;
  };

  function createDistantHighrises(scene, wTex) {
    highriseClearances.length = 0;
    highriseHitboxes.length = 0;

    const towers = [
      { x: 135, z: -260, w: 28, h: 86, d: 26, tex: wTex.towerA, rot: -0.18 },
      { x: 175, z: -285, w: 34, h: 112, d: 30, tex: wTex.towerB, rot: -0.12 },
      { x: 215, z: -250, w: 26, h: 74, d: 24, tex: wTex.towerC, rot: -0.25 },
      { x: 155, z: -325, w: 32, h: 98, d: 28, tex: wTex.towerC, rot: -0.15 },
      { x: 255, z: -310, w: 30, h: 92, d: 28, tex: wTex.towerA, rot: -0.20 },
      { x: -195, z: -270, w: 30, h: 88, d: 26, tex: wTex.towerB, rot: 0.16 },
      { x: -235, z: -305, w: 36, h: 118, d: 32, tex: wTex.towerA, rot: 0.22 },
      { x: -160, z: -315, w: 26, h: 78, d: 24, tex: wTex.towerC, rot: 0.12 }
    ];

    const roofMat = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.highriseRoofTex,
      roughness: 0.84,
      metalness: 0.12
    }), 0.72, 0.42, 0.14);

    const baseMat = addSnowDust(new THREE.MeshStandardMaterial({
      color: 0x4b5058,
      roughness: 0.9,
      metalness: 0.1
    }), 0.56, 0.46, 0.18);

    towers.forEach((t) => {
      const groundY = PVO.getTerrainHeight(t.x, t.z);
      const group = new THREE.Group();
      group.position.set(t.x, groundY - 2.0, t.z);
      group.rotation.y = t.rot;

      const podiumH = 6.0;
      const podium = new THREE.Mesh(new THREE.BoxGeometry(t.w + 3.0, podiumH, t.d + 3.0), baseMat);
      podium.position.y = podiumH * 0.5;
      group.add(podium);

      const wallMat = new THREE.MeshStandardMaterial({
        map: t.tex,
        roughness: 0.55,
        metalness: 0.2
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), wallMat);
      body.position.y = podiumH + t.h * 0.5;
      group.add(body);

      const roofH = 2.4;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(t.w - 1.2, roofH, t.d - 1.2), roofMat);
      roof.position.y = podiumH + t.h + roofH * 0.5;
      group.add(roof);

      scene.add(group);
      highriseClearances.push({ x: t.x, z: t.z, r: Math.hypot(t.w, t.d) * 0.55 });
      highriseHitboxes.push({
        x: t.x,
        z: t.z,
        baseY: groundY - 2.0,
        halfWidth: (t.w + 3.0) * 0.5,
        halfDepth: (t.d + 3.0) * 0.5,
        height: podiumH + t.h + roofH,
        cos: Math.cos(t.rot),
        sin: Math.sin(t.rot)
      });
    });
  }

  function createFiringPosition(scene, wTex, textures) {
    const bagMat = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.burlapDiff,
      bumpMap: wTex.burlapDiff,
      bumpScale: 0.02,
      roughness: 0.94,
      metalness: 0.02
    }), 0.72, 0.42, 0.9);

    const bagGeo = new THREE.BoxGeometry(0.72, 0.24, 0.38);
    const bags = [];
    const arcs = [
      { start: -Math.PI * 0.72, end: -Math.PI * 0.28, r: 8.4 },
      { start:  Math.PI * 0.28, end:  Math.PI * 0.72, r: 8.6 }
    ];
    arcs.forEach((arc) => {
      for (let row = 0; row < 3; row++) {
        const steps = 12 - row;
        for (let i = 0; i < steps; i++) {
          const t = steps > 1 ? i / (steps - 1) : 0.5;
          const ang = THREE.MathUtils.lerp(arc.start, arc.end, t) + (row % 2) * 0.022;
          const x = Math.cos(ang) * arc.r;
          const z = Math.sin(ang) * arc.r;
          const y = PVO.getTerrainHeight(x, z) + 0.11 + row * 0.21;
          bags.push({ x, y, z, ry: -ang + Math.PI / 2 + (rand() - 0.5) * 0.08 });
        }
      }
    });

    const bagInst = new THREE.InstancedMesh(bagGeo, bagMat, bags.length);
    bagInst.castShadow = true;
    bagInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    bags.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.ry, (rand() - 0.5) * 0.04);
      dummy.scale.set(0.95 + rand() * 0.12, 0.92 + rand() * 0.16, 0.95 + rand() * 0.12);
      dummy.updateMatrix();
      bagInst.setMatrixAt(i, dummy.matrix);
    });
    bagInst.instanceMatrix.needsUpdate = true;
    scene.add(bagInst);

    const crateMat = addSnowDust(new THREE.MeshStandardMaterial({
      map: textures.crateDiff,
      roughness: 0.85,
      metalness: 0.08
    }), 0.65, 0.45, 1.1);

    const cratePositions = [
      { x: 6.4, z: -2.2, w: 0.95, h: 0.48, d: 0.55, ry: 0.32 },
      { x: 6.5, z: -2.15, w: 0.88, h: 0.44, d: 0.50, ry: 0.18, yOff: 0.46 },
      { x: 6.9, z: -1.35, w: 0.78, h: 0.42, d: 0.46, ry: -0.45 }
    ];
    cratePositions.forEach((c) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), crateMat);
      const y = PVO.getTerrainHeight(c.x, c.z) + c.h * 0.5 + (c.yOff || 0);
      m.position.set(c.x, y, c.z);
      m.rotation.y = c.ry;
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    });

    const drumMat = addSnowDust(new THREE.MeshStandardMaterial({
      color: 0x35452e, roughness: 0.55, metalness: 0.45
    }), 0.58, 0.45, 1.2);
    const drumGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16);
    [[5.9, -3.1], [6.55, -3.25]].forEach(([dx, dz]) => {
      const drum = new THREE.Mesh(drumGeo, drumMat);
      drum.position.set(dx, PVO.getTerrainHeight(dx, dz) + 0.44, dz);
      drum.castShadow = true;
      drum.receiveShadow = true;
      scene.add(drum);
    });

    const towerX = 165, towerZ = -195;
    const towerY = PVO.getTerrainHeight(towerX, towerZ);
    const towerGroup = new THREE.Group();
    towerGroup.position.set(towerX, towerY, towerZ);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x5c6064, roughness: 0.6, metalness: 0.7 });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 34, 4), towerMat);
    mast.position.y = 17;
    towerGroup.add(mast);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a })
    );
    beacon.position.y = 34.4;
    towerGroup.add(beacon);
    scene.add(towerGroup);
  }

  function createGrassAndBushes(scene, wTex) {
    const basePlane = new THREE.PlaneGeometry(1.18, 0.88, 1, 2);
    basePlane.translate(0, 0.44, 0);
    const planes = [0, Math.PI / 3, (2 * Math.PI) / 3].map((ang) => {
      const g = basePlane.clone();
      g.rotateY(ang);
      return g;
    });

    const vPerPlane = planes[0].attributes.position.count;
    const iPerPlane = planes[0].index.array.length;
    const posArr = new Float32Array(vPerPlane * 3 * 3);
    const normArr = new Float32Array(vPerPlane * 3 * 3);
    const uvArr = new Float32Array(vPerPlane * 2 * 3);
    const idxArr = new Uint16Array(iPerPlane * 3);

    planes.forEach((g, pIdx) => {
      posArr.set(g.attributes.position.array, pIdx * vPerPlane * 3);
      normArr.set(g.attributes.normal.array, pIdx * vPerPlane * 3);
      uvArr.set(g.attributes.uv.array, pIdx * vPerPlane * 2);
      const srcIdx = g.index.array;
      const vOff = pIdx * vPerPlane;
      for (let i = 0; i < iPerPlane; i++) {
        idxArr[pIdx * iPerPlane + i] = srcIdx[i] + vOff;
      }
    });

    const mergedGrassGeo = new THREE.BufferGeometry();
    mergedGrassGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    mergedGrassGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    mergedGrassGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    mergedGrassGeo.setIndex(new THREE.BufferAttribute(idxArr, 1));

    const grassTex=makeWorldTex(512,512,ctx=>{
      for(let i=0;i<70;i++){
        const x=72+rand()*368, h=125+rand()*345, bend=(rand()-.5)*132, w=3+rand()*6;
        const grad=ctx.createLinearGradient(0,512,0,512-h);
        // Более прохладная примороженная зимняя трава с инеем на кончиках
        grad.addColorStop(0,'#1b2318');
        grad.addColorStop(.62,'#5d6e48');
        grad.addColorStop(1,i%4===0?'#d6e2ec':i%7?'#bcc9b0':'#d9cdb2');
        ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(x-w,512);
        ctx.quadraticCurveTo(x-w,512-h*.72,x+bend,512-h);
        ctx.quadraticCurveTo(x+w,512-h*.66,x+w,512);ctx.fill();
        if(i%9===0){ctx.beginPath();ctx.ellipse(x+bend,512-h,4,18,bend*.006,0,tau);ctx.fill();}
      }
    });
    grassTex.wrapS=grassTex.wrapT=THREE.ClampToEdgeWrapping;
    const grassMat = new THREE.MeshLambertMaterial({ map: grassTex, alphaTest: 0.30, side: THREE.DoubleSide });
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = PVO.windUniform;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float sway = sin(uTime * 2.1 + instanceMatrix[3][0] * 0.18 + instanceMatrix[3][2] * 0.14) * 0.19;
         transformed.x += sway * position.y * position.y;
         transformed.z += sway * 0.5 * position.y * position.y;`
      );
    };

    const count = PVO.isTouchDevice || PVO.profile.settings.quality==='low'?5200:14500;
    const grassMesh = new THREE.InstancedMesh(mergedGrassGeo, grassMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let placed = 0;
    for (let i = 0; i < count * 2.5 && placed < count; i++) {
      const r = 8 + Math.pow(rand(), 1.64) * 116;
      const a = rand() * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;

      if (z > 4 && Math.abs(x - Math.sin(z * 0.018) * 10.0) < 4.3) continue;
      if (!isClearOfHighrises(x, z, 2)) continue;
      const y = PVO.getTerrainHeight(x, z);
      dummy.position.set(x, y - 0.06, z);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      const s = 0.52 + rand() * .82;
      dummy.scale.set(s, s * (0.53 + rand() * 0.47), s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(placed, dummy.matrix);
      col.setRGB(.66+rand()*.30,.75+rand()*.22,.70+rand()*.26);
      grassMesh.setColorAt(placed, col);
      placed++;
    }
    grassMesh.count = placed;
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    grassMesh.receiveShadow=true;
    scene.add(grassMesh);

    const bushGeo = new THREE.DodecahedronGeometry(1.15, 1);
    const bushMat = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.foliageDiff,
      bumpMap: wTex.foliageBump,
      bumpScale: 0.08,
      roughness: 0.90
    }), 0.68, 0.34, 0.55);

    const bushCount = 165;
    const bushMesh = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    bushMesh.castShadow = true;
    bushMesh.receiveShadow = true;
    let bPlaced = 0;
    for (let i = 0; i < bushCount * 2 && bPlaced < bushCount; i++) {
      const r = 20 + Math.pow(rand(),1.32) * 221;
      const a = rand() * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 4 && Math.abs(x - Math.sin(z * 0.018) * 10.0) < 5.2) continue;
      if (!isClearOfHighrises(x, z, 3)) continue;
      const y = PVO.getTerrainHeight(x, z);
      dummy.position.set(x, y + 0.42, z);
      dummy.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
      const sx = 0.8 + rand() * 1.5;
      const sy = 0.55 + rand() * 0.75;
      dummy.scale.set(sx, sy, sx * (0.8 + rand() * 0.4));
      dummy.updateMatrix();
      bushMesh.setMatrixAt(bPlaced, dummy.matrix);
      col.setHSL(0.24 + (rand() - 0.5) * 0.06, 0.18, 0.58 + rand() * 0.22);
      bushMesh.setColorAt(bPlaced, col);
      bPlaced++;
    }
    bushMesh.count = bPlaced;
    bushMesh.instanceMatrix.needsUpdate = true;
    if (bushMesh.instanceColor) bushMesh.instanceColor.needsUpdate = true;
    scene.add(bushMesh);
  }

  function batch(scene,geo,mat,items,shadow=true){
    if(!items.length)return;
    const mesh=new THREE.InstancedMesh(geo,mat,items.length);
    const o=new THREE.Object3D();
    items.forEach(([x,y,z,sx,sy,sz,angle,color,tilt=0],i)=>{
      o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,angle,tilt,'YXZ');o.updateMatrix();
      mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,color);
    });
    mesh.receiveShadow=true;mesh.castShadow=shadow;scene.add(mesh);
  }
  function roughen(g,amp){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const f=1+amp*(Math.sin(x*7+y*2)*Math.cos(z*5-y*4)+.58*Math.sin(z*11+x*5));
      p.setXYZ(i,x*f,y*f,z*f);
    }
    g.computeVertexNormals();return g;
  }
  function createRocks(scene,wTex){
    const groups=[[],[],[]];
    const mat=addSnowDust(new THREE.MeshStandardMaterial({
      map:wTex.rockDiff, bumpMap:wTex.rockDiff, bumpScale:.18, roughness:.96
    }), 0.70, 0.38, 0.48);

    function stone(x,z,r){
      if(Math.hypot(x,z)<6 || (z>3 && road(x,z)<4.8))return;
      if(!isClearOfHighrises(x,z,3))return;
      const c=new THREE.Color().setHSL(.07+rand()*.17,.04+rand()*.14,.50+rand()*.42);
      groups[r<.26?0:r<1?1:2].push([x,PVO.getTerrainHeight(x,z)-r*.12,z,r*(1+rand()*.72),r*(.5+rand()*.62),r*(.65+rand()*.6),rand()*tau,c,(rand()-.5)*.53]);
    }
    for(let i=0;i<195;i++){
      const a=rand()*tau,r=11+Math.pow(rand(),1.45)*310,x=r*Math.cos(a),z=r*Math.sin(a);
      const size=(.37+rand()*2.15)*(.39+.61*smooth(r,11,42));
      stone(x,z,size);
      for(let k=0;k<7;k++){
        const b=rand()*tau,d=size*(1+rand()*2.6);
        stone(x+Math.cos(b)*d,z+Math.sin(b)*d,size*(.06+rand()**3*.47));
      }
    }
    groups.forEach((items,i)=>batch(scene,roughen(new THREE.IcosahedronGeometry(1,i),.17),mat,items,i!==0));
  }

  function spruce(detail, rng = rand){
    const pos=[],uv=[],colors=[],idx=[];
    const layers=detail?10:6, n=detail?32:16;
    for(let l=0;l<layers;l++){
      const f=l/layers,r=(3.05-2.59*f)*(1+rng()*.12),y=2.25+f*10.9,base=pos.length/3;
      const turn=l*2.399;
      for(let j=0;j<3;j++)for(let k=0;k<=n;k++){
        const a=(k%n)*tau/n+turn, tip=k%2===0;
        const length=r*(j===0?.01:j===1?.56:tip?1.12:.72)*(1+.085*Math.cos(5*a));
        const height=y+(j===0?3.15-f*1.0:j===1?1.13:tip?-.42:.22)+.19*Math.cos(3*a);
        pos.push(Math.cos(a)*length,height,Math.sin(a)*length);
        uv.push(k/n*2,1-j*.5);
        const light=(j===0?.38:j===1?.77:1.03)*(.81+.29*f)*(tip?1:.82);
        colors.push(light*.76,light,light*.90);
        if(k<n && j<2){const t=base+j*(n+1)+k;idx.push(t,t+1,t+n+1,t+1,t+n+2,t+n+1);}
      }
    }
    const g=new THREE.BufferGeometry();g.setIndex(idx);
    for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
    g.computeVertexNormals();return g;
  }

  function createForest(scene,wTex){
    const bark=addSnowDust(new THREE.MeshStandardMaterial({
      map:wTex.barkDiff, bumpMap:wTex.barkBump, bumpScale:.09, roughness:1
    }), 0.26, 0.58, 0.6);

    const leaves=addSnowDust(new THREE.MeshLambertMaterial({
      map:wTex.foliageDiff
    }), 0.62, 0.36, 0.45);

    const needles=addSnowDust(new THREE.MeshLambertMaterial({
      map:wTex.foliageDiff, side:THREE.DoubleSide, vertexColors:true
    }), 0.68, 0.28, 0.42);

    const trunks=[],arms=[],crowns=[[],[]],firs=[[],[]];
    const small=PVO.isTouchDevice||PVO.profile.settings.quality==='low';
    const occupied=new Set();
    for(let i=0;i<(small?280:480);i++){
      const a=rand()*tau,r=52+Math.pow(rand(),.92)*536;
      const x=r*Math.cos(a),z=r*Math.sin(a),key=Math.floor(x/6)+','+Math.floor(z/6);
      if(occupied.has(key)||(z>3 && road(x,z)<7.5))continue;
      if(!isClearOfHighrises(x,z,6))continue;
      occupied.add(key);
      const y=PVO.getTerrainHeight(x,z)-.48, rot=rand()*tau;
      const pine=rand()<.59+.24*Math.sin(x*.033)*Math.cos(z*.052);
      const s=(.64+rand()*1.05)*(.74+.26*smooth(r,26,59)),near=r<(small?75:145)?1:0;
      const wood=new THREE.Color().setRGB(.95,.83,.73);
      trunks.push([x,y,z,s,pine?1.85*s:s,s,rot,wood]);
      if(pine){
        const tint=new THREE.Color().setRGB(.55+rand()*.30,.64+rand()*.30,.72+rand()*.36);
        firs[near].push([x,y,z,s,s*(.88+rand()*.28),s,rot,tint]);
      }else{
        const c=new THREE.Color().setRGB(.70+rand()*.38,.73+rand()*.32,.50+rand()*.36);
        crowns[near].push([x,y+8*s,z,s*3.36,s*3.15,s*3.12,rot,c]);
        for(let k=0;k<(near?6:3);k++){
          const b=rot+k*2.4,d=(1.53+rand()*1.28)*s,h=5.55+rand()*1.95;
          const dx=Math.cos(b)*d,dz=-Math.sin(b)*d,t=(1.59+rand()*.86)*s;
          crowns[near].push([x+dx,y+h*s,z+dz,t*1.15,t,t*.95,b,c,(rand()-.5)*.8]);
          if(near)arms.push([x+dx*.5,y+(h+3)*s*.5,z+dz*.5,s,Math.hypot(d,(h-3)*s),s,b,wood,-Math.atan2(d,(h-3)*s)]);
        }
      }
    }
    const trunk=new THREE.CylinderGeometry(.18,.46,6.2,8);trunk.translate(0,3.1,0);
    batch(scene,trunk,bark,trunks);batch(scene,new THREE.CylinderGeometry(.08,.22,1,6),bark,arms);
    for(let j=0;j<2;j++){
      batch(scene,spruce(j),needles,firs[j],!!j);
      batch(scene,roughen(new THREE.IcosahedronGeometry(1,j?2:0),.18),leaves,crowns[j],!!j);
    }
  }

  // ------------------------------------------------------------------
  // НОВОГОДНИЙ ДЕКОР: подарки в редких местах, одна ёлка, гирлянда
  // ------------------------------------------------------------------
  function createStarGeometry(outerR, innerR, depth) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / 10) * tau + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: depth * 0.35,
      bevelSize: depth * 0.25,
      bevelSegments: 1
    });
    geo.center();
    return geo;
  }

  function createNewYearDecor(scene, wTex) {
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const snowCapGeo = new THREE.SphereGeometry(0.5, 8, 6);
    const bowLoopGeo = new THREE.TorusGeometry(0.11, 0.032, 6, 12);
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      roughness: 0.9,
      metalness: 0.02
    });

    const giftPalettes = [
      { wrap: 0xb8272c, ribbon: 0xe6be4c }, // красный + золото
      { wrap: 0x1e6b43, ribbon: 0xd93838 }, // изумрудный + красный
      { wrap: 0x25518c, ribbon: 0xe2e8f0 }, // синий + серебро
      { wrap: 0xc9962b, ribbon: 0xb32626 }, // золотой + красный
      { wrap: 0x6e2e5e, ribbon: 0xecd078 }, // сливовый + золото
      { wrap: 0xd5dce6, ribbon: 0xba282c }  // белый + красный
    ];
    const wrapMats = giftPalettes.map(p => new THREE.MeshStandardMaterial({
      color: p.wrap, roughness: 0.48, metalness: 0.08
    }));
    const ribbonMats = giftPalettes.map(p => new THREE.MeshStandardMaterial({
      color: p.ribbon, roughness: 0.32, metalness: 0.55
    }));

    function createGiftBox(x, z, w, h, d, ry, paletteIdx) {
      const idx = paletteIdx % giftPalettes.length;
      const g = new THREE.Group();
      const groundY = PVO.getTerrainHeight(x, z);
      g.position.set(x, groundY + h * 0.5 - 0.015, z);
      g.rotation.y = ry;

      const wrapMat = wrapMats[idx];
      const ribMat = ribbonMats[idx];

      // Основная коробка
      const body = new THREE.Mesh(unitBox, wrapMat);
      body.scale.set(w, h, d);
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);

      // Выступающая крышка
      const lidH = Math.max(0.06, h * 0.22);
      const lid = new THREE.Mesh(unitBox, wrapMat);
      lid.position.y = h * 0.5 - lidH * 0.32;
      lid.scale.set(w * 1.07, lidH, d * 1.07);
      lid.castShadow = true;
      lid.receiveShadow = true;
      g.add(lid);

      // Перекрёстная лента
      const rw = Math.min(w, d) * 0.19;
      const ribX = new THREE.Mesh(unitBox, ribMat);
      ribX.scale.set(w * 1.09, h + lidH * 0.42, rw);
      ribX.position.y = lidH * 0.10;
      g.add(ribX);

      const ribZ = new THREE.Mesh(unitBox, ribMat);
      ribZ.scale.set(rw, h + lidH * 0.42, d * 1.09);
      ribZ.position.y = lidH * 0.10;
      g.add(ribZ);

      // Бант сверху
      const bowY = h * 0.5 + lidH * 0.28;
      const bowScale = Math.min(w, d) * 1.15;
      [-1, 1].forEach(s => {
        const loop = new THREE.Mesh(bowLoopGeo, ribMat);
        loop.position.set(s * bowScale * 0.09, bowY + bowScale * 0.055, 0);
        loop.rotation.set(0.18, s * 0.35, s * -0.42);
        loop.scale.setScalar(bowScale);
        g.add(loop);
      });
      const knot = new THREE.Mesh(unitBox, ribMat);
      knot.scale.set(rw * 1.05, rw * 0.65, rw * 1.05);
      knot.position.y = bowY + rw * 0.18;
      g.add(knot);

      // Чуть присыпано снегом на краю крышки
      const cap = new THREE.Mesh(snowCapGeo, snowCapMat);
      cap.scale.set(w * 0.58, 0.065, d * 0.52);
      cap.position.set((randNY() - 0.5) * w * 0.28, h * 0.5 + lidH * 0.18, (randNY() - 0.5) * d * 0.28);
      g.add(cap);

      scene.add(g);
    }

    // Мерцающие лампочки гирлянд (один InstancedMesh на всю карту)
    const bulbPoints = [];
    const bulbPalette = [
      new THREE.Color(0xffd27a),
      new THREE.Color(0xff5252),
      new THREE.Color(0x52e59f),
      new THREE.Color(0x63c5ff)
    ];

    // 1. Одна скромная наряженная новогодняя ёлка сбоку от позиции
    const treeX = -9.6, treeZ = -4.2;
    const treeScale = 0.50;
    const treeGroundY = PVO.getTerrainHeight(treeX, treeZ);
    const treeGrp = new THREE.Group();
    treeGrp.position.set(treeX, treeGroundY - 0.22, treeZ);
    scene.add(treeGrp);

    const nyBarkMat = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.barkDiff, bumpMap: wTex.barkBump, bumpScale: 0.08, roughness: 0.96
    }), 0.24, 0.58, 0.6);
    const nyNeedlesMat = addSnowDust(new THREE.MeshLambertMaterial({
      map: wTex.foliageDiff, side: THREE.DoubleSide, vertexColors: true
    }), 0.68, 0.28, 0.42);

    const nyTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.25, 3.6, 8), nyBarkMat);
    nyTrunk.position.y = 1.8;
    nyTrunk.castShadow = true;
    treeGrp.add(nyTrunk);

    const nyCrown = new THREE.Mesh(spruce(true, randNY), nyNeedlesMat);
    nyCrown.scale.setScalar(treeScale);
    nyCrown.castShadow = true;
    nyCrown.receiveShadow = true;
    treeGrp.add(nyCrown);

    // Ёлочные шары
    const baubleGeo = new THREE.SphereGeometry(0.088, 10, 8);
    const baubleMats = [0xd62e2e, 0xebbf3b, 0x2f8be6, 0xe8eef5, 0x9b45b8].map(c =>
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.20, metalness: 0.72 })
    );
    for (let i = 0; i < 28; i++) {
      const f = 0.05 + (i / 28) * 0.78;
      const ang = i * 2.399 + 0.4;
      const r = (3.05 - 2.59 * f) * treeScale * 0.94;
      const y = (2.25 + f * 10.9) * treeScale + 0.08;
      const b = new THREE.Mesh(baubleGeo, baubleMats[i % baubleMats.length]);
      b.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      b.scale.setScalar(0.85 + randNY() * 0.35);
      treeGrp.add(b);
    }

    // Спиральная гирлянда вокруг ёлки
    const spiralPts = [];
    for (let i = 0; i <= 42; i++) {
      const t = i / 42;
      const f = 0.06 + t * 0.78;
      const ang = t * tau * 4.5;
      const r = (3.05 - 2.59 * f) * treeScale * 0.97;
      const y = (2.25 + f * 10.9) * treeScale + 0.14;
      const p = new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r);
      spiralPts.push(p);
      bulbPoints.push({
        pos: p.clone().add(treeGrp.position),
        col: bulbPalette[i % bulbPalette.length],
        phase: i * 0.9 + randNY() * 2.0
      });
    }
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x1c201e });
    const treeWire = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 64, 0.014, 5, false),
      wireMat
    );
    treeGrp.add(treeWire);

    // Золотая звезда на верхушке
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffd666 });
    const starMesh = new THREE.Mesh(createStarGeometry(0.32, 0.14, 0.08), starMat);
    starMesh.position.set(0, 14.32 * treeScale + 0.10, 0);
    treeGrp.add(starMesh);

    // Лёгкий тёплый отблеск под ёлкой
    const treeLight = new THREE.PointLight(0xffcf82, 1.35, 16, 1.8);
    treeLight.position.set(treeX, treeGroundY + 2.4, treeZ);
    scene.add(treeLight);

    // 2. Тонкие гирлянды по верхнему внутреннему краю дуг из мешков с песком
    const bagArcs = [
      { start: -Math.PI * 0.72, end: -Math.PI * 0.28, r: 8.19 },
      { start:  Math.PI * 0.28, end:  Math.PI * 0.72, r: 8.39 }
    ];
    bagArcs.forEach((arc, aIdx) => {
      const pts = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ang = THREE.MathUtils.lerp(arc.start, arc.end, t);
        const x = Math.cos(ang) * arc.r;
        const z = Math.sin(ang) * arc.r;
        const swag = 0.44 + Math.abs(Math.sin(t * Math.PI * 4)) * 0.16;
        const y = PVO.getTerrainHeight(x, z) + swag;
        const v = new THREE.Vector3(x, y, z);
        pts.push(v);
        if (i % 1 === 0) {
          bulbPoints.push({
            pos: v,
            col: bulbPalette[(i + aIdx) % bulbPalette.length],
            phase: i * 0.75 + aIdx * 2.1
          });
        }
      }
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 4, false),
        wireMat
      );
      scene.add(wire);
    });

    // Сборка всех лампочек гирлянд в 1 draw call
    if (bulbPoints.length) {
      const bulbGeo = new THREE.SphereGeometry(0.052, 8, 6);
      const phases = new Float32Array(bulbPoints.length);
      const colors = new Float32Array(bulbPoints.length * 3);
      const bulbMat = new THREE.ShaderMaterial({
        uniforms: { uTime: PVO.windUniform },
        vertexShader: `
          attribute float aPhase;
          attribute vec3 aColor;
          varying vec3 vColor;
          varying float vTwinkle;
          uniform float uTime;
          void main() {
            vColor = aColor;
            vTwinkle = 0.68 + 0.32 * sin(uTime * 3.0 + aPhase);
            vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            gl_FragColor = vec4(vColor * (0.95 + 0.40 * vTwinkle), 1.0);
          }
        `
      });
      const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbPoints.length);
      const dummy = new THREE.Object3D();
      bulbPoints.forEach((bp, i) => {
        dummy.position.copy(bp.pos);
        dummy.scale.setScalar(1.0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bulbs.setMatrixAt(i, dummy.matrix);
        phases[i] = bp.phase;
        colors[i * 3] = bp.col.r;
        colors[i * 3 + 1] = bp.col.g;
        colors[i * 3 + 2] = bp.col.b;
      });
      bulbGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
      bulbGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3));
      bulbs.instanceMatrix.needsUpdate = true;
      scene.add(bulbs);
    }

    // 3. Подарки под ёлкой (4 шт.)
    const treeGifts = [
      { ox:  0.85, oz:  0.65, w: 0.56, h: 0.40, d: 0.52, ry:  0.42, p: 0 },
      { ox: -0.78, oz:  0.88, w: 0.46, h: 0.36, d: 0.44, ry: -0.58, p: 2 },
      { ox:  0.22, oz:  1.16, w: 0.38, h: 0.28, d: 0.36, ry:  0.15, p: 3 },
      { ox: -1.05, oz: -0.45, w: 0.50, h: 0.34, d: 0.48, ry:  1.12, p: 1 }
    ];
    treeGifts.forEach(tg => createGiftBox(treeX + tg.ox, treeZ + tg.oz, tg.w, tg.h, tg.d, tg.ry, tg.p));

    // 4. Несколько подарков рядом с ящиками на позиции (3 шт.)
    createGiftBox(5.42, -1.78, 0.52, 0.36, 0.46,  0.35, 0);
    createGiftBox(6.02, -0.92, 0.40, 0.30, 0.38, -0.48, 3);
    createGiftBox(4.98, -2.42, 0.36, 0.26, 0.34,  0.82, 2);

    // 5. Редкие подарки, разбросанные по карте (10 шт.)
    let placedRare = 0;
    for (let attempt = 0; attempt < 90 && placedRare < 10; attempt++) {
      const a = randNY() * tau;
      const r = 22 + Math.pow(randNY(), 0.85) * 98;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (z > 4 && road(x, z) < 5.0) continue;
      if (!isClearOfHighrises(x, z, 5)) continue;
      const s = 0.48 + randNY() * 0.42;
      createGiftBox(
        x, z,
        s * (0.9 + randNY() * 0.35),
        s * (0.65 + randNY() * 0.35),
        s * (0.9 + randNY() * 0.35),
        randNY() * tau,
        placedRare % giftPalettes.length
      );
      placedRare++;
    }
  }

  // Лёгкий фоновый снегопад вокруг позиции (двигается от PVO.windUniform)
  function createSnowfall(scene, renderer) {
    const small = PVO.isTouchDevice || PVO.profile.settings.quality === 'low';
    const count = small ? 280 : 620;

    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.45, 'rgba(236, 244, 255, 0.72)');
    g.addColorStop(1.0, 'rgba(220, 232, 250, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const flakeTex = new THREE.CanvasTexture(c);

    const pos = new Float32Array(count * 3);
    const meta = new Float32Array(count * 3); // speed, size, phase
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (randNY() - 0.5) * 130;
      pos[i * 3 + 1] = randNY() * 44;
      pos[i * 3 + 2] = (randNY() - 0.5) * 130;
      meta[i * 3]     = 1.15 + randNY() * 1.45;
      meta[i * 3 + 1] = 2.0 + randNY() * 2.4;
      meta[i * 3 + 2] = randNY() * tau;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: PVO.windUniform,
        uMap: { value: flakeTex },
        uPixelRatio: { value: renderer.getPixelRatio() }
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec3 aMeta;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float t = uTime;
          p.y = mod(p.y - t * aMeta.x, 44.0);
          p.x += sin(t * 0.55 + aMeta.z) * 1.4 + mod(t * 0.65, 130.0) - 65.0;
          p.x = mod(p.x + 65.0, 130.0) - 65.0;
          p.z += cos(t * 0.42 + aMeta.z * 1.3) * 1.2;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          float dist = max(-mvPos.z, 1.0);
          gl_PointSize = clamp(aMeta.y * uPixelRatio * (260.0 / dist), 1.2, 8.5);
          vAlpha = smoothstep(0.0, 3.0, p.y) * smoothstep(44.0, 38.0, p.y) * (0.48 + 0.30 * smoothstep(65.0, 8.0, dist));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          if (tex.a < 0.05) discard;
          gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
        }
      `
    });

    const snow = new THREE.Points(geo, mat);
    snow.frustumCulled = false;
    scene.add(snow);
  }
})(window.PVO);