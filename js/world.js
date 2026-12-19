window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  let seed = 72341;
  function rand() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }

  // Отдельный генератор для новогоднего декора
  let nySeed = 202612;
  function randNY() { nySeed = (Math.imul(nySeed, 1664525) + 1013904223) >>> 0; return nySeed / 4294967296; }

  // Отдельный генератор для города и его текстур
  let townSeed = 918273;
  function randTown() { townSeed = (Math.imul(townSeed, 1664525) + 1013904223) >>> 0; return townSeed / 4294967296; }

  const smooth = THREE.MathUtils.smoothstep;
  const clamp = THREE.MathUtils.clamp;
  const tau = Math.PI * 2;

  function getQuality() {
    return (PVO.profile && PVO.profile.settings && PVO.profile.settings.quality) || 'high';
  }

  // ------------------------------------------------------------------
  // ГЕОГРАФИЯ КАРТЫ: река, дорога из пригорода в город, мост, улицы
  // ------------------------------------------------------------------
  const WATER_Y = 2.2;
  const BRIDGE_X = 12.0;
  const BRIDGE_Z0 = -88.0;   // южный устой (со стороны позиции)
  const BRIDGE_Z1 = -138.0;  // северный устой (со стороны города)
  const BRIDGE_BASE_Y = 7.25;
  const BRIDGE_HALF_ROAD_WIDTH = 3.8;
  const BRIDGE_ARCH_PEAK = 1.25;

  function bridgeDeckHeight(z) {
    const t = (BRIDGE_Z0 - z) / (BRIDGE_Z0 - BRIDGE_Z1);
    return BRIDGE_BASE_Y + Math.sin(t * Math.PI) * BRIDGE_ARCH_PEAK + 0.08;
  }

  function riverCenterZ(x) {
    return -124.0 + 14.0 * Math.sin(x * 0.0082 + 0.25) + 6.5 * Math.cos(x * 0.019 - 0.5);
  }

  function riverHalfWidth(x) {
    return 14.5 + 2.5 * Math.sin(x * 0.013 + 0.8);
  }

  function isInRiver(x, z, margin = 0) {
    return Math.abs(z - riverCenterZ(x)) < riverHalfWidth(x) + margin;
  }

  PVO.isVehicleInWater = function (x, z) {
    const onBridge = z <= BRIDGE_Z0 + 4 && z >= BRIDGE_Z1 - 4 &&
      Math.abs(x - BRIDGE_X) <= BRIDGE_HALF_ROAD_WIDTH + 2.8;
    return !onBridge && isInRiver(x, z, 3);
  };

  // Главная дорога: от стартовой позиции (0, -10) вниз к мосту (x=12) и сквозь городок;
  // также короткая загородная дорога позади позиции (z > 10)
  function mainRoadX(z) {
    if (z >= -10.0) {
      if (z <= 10.0) return 0.0;
      const d = z - 10.0;
      return Math.sin(d * 0.020) * 14.0 * smooth(d, 0.0, 50.0);
    }
    const d = -10.0 - z;
    const toBridge = smooth(d, 0.0, 74.0); // выходит на x = BRIDGE_X к z = -84
    const sway = Math.sin(d * 0.060) * 4.0 * smooth(d, 4.0, 26.0) * (1.0 - smooth(d, 50.0, 74.0));
    const tail = Math.sin((d - 340.0) * 0.014) * 12.0 * smooth(d, 340.0, 440.0);
    return BRIDGE_X * toBridge + sway + tail;
  }

  // Уличная сетка городка (на северном берегу реки)
  const TOWN_STREETS = [
    { axis: 'x', fixed: -168.0, from: -130.0, to: 152.0, hw: 2.7 }, // Набережная
    { axis: 'x', fixed: -234.0, from: -160.0, to: 174.0, hw: 3.1 }, // Центральная ул.
    { axis: 'x', fixed: -302.0, from: -146.0, to: 162.0, hw: 2.7 }, // Северный бульвар
    { axis: 'z', fixed: -76.0,  from: -302.0, to: -168.0, hw: 2.5 }, // Западная ул.
    { axis: 'z', fixed:  96.0,  from: -302.0, to: -168.0, hw: 2.5 }  // Восточная ул.
  ];

  function getRoadDistance(x, z) {
    let best = 999.0;
    if (z < -8.0 && z > -400.0) {
      best = Math.min(best, Math.abs(x - mainRoadX(z)));
    } else if (z > 8.0 && z < 165.0) {
      best = Math.min(best, Math.abs(x - mainRoadX(z)));
    }
    if (z < -150.0 && z > -325.0 && x > -175.0 && x < 185.0) {
      for (let i = 0; i < TOWN_STREETS.length; i++) {
        const s = TOWN_STREETS[i];
        if (s.axis === 'x') {
          if (x >= s.from - 4 && x <= s.to + 4) {
            best = Math.min(best, Math.abs(z - s.fixed));
          }
        } else {
          if (z >= s.from - 4 && z <= s.to + 4) {
            best = Math.min(best, Math.abs(x - s.fixed));
          }
        }
      }
    }
    return best;
  }

  function isOnTownSquare(x, z, pad = 0) {
    return x > 21 - pad && x < 55 + pad && z > -226 - pad && z < -198 + pad;
  }

  function relief(x, z, d) {
    if (d < 24) return 0;
    const a = x + 4 * Math.sin(0.13 * z);
    const b = z + 3 * Math.cos(0.16 * x);
    const wave = Math.sin(a * 0.26) * Math.cos(b * 0.23);
    const dips = Math.max(0, Math.cos(0.39 * a + 0.12 * b) * Math.sin(0.44 * b));
    const detail = 1 - smooth(d, 48, 125);
    const rd = getRoadDistance(x, z);
    const roadSuppress = 0.12 + 0.88 * smooth(rd, 3.5, 11.0);
    const strength = smooth(d, 24, 40) * roadSuppress;
    return strength * (
      2.4 * Math.sin(a * 0.061) * Math.cos(b * 0.084) +
      detail * (0.95 * wave - 0.85 * dips * dips + 0.12 * Math.sin(0.87 * x) * Math.cos(0.75 * z))
    );
  }

  PVO.getTerrainHeight = function (x, z) {
    const dist = Math.hypot(x, z);
    const hillBase =
      Math.sin(x * 0.0062) * Math.cos(z * 0.0062) * 12.5 +
      Math.sin(x * 0.016 + 1.4) * Math.sin(z * 0.014 - 0.8) * 4.5 +
      Math.cos((x + z) * 0.0034) * 9.5 +
      6.8;

    // Дальние холмы за городком и по флангам создают естественную долину
    const backdrop =
      smooth(-z, 350, 620) * 26.0 +
      smooth(Math.abs(x), 235, 560) * 15.0;

    const outpostRidge = 20.0 * (1 - smooth(dist, 13, 88));
    const valleyFlatten = smooth(dist, 52, 94);

    let h = outpostRidge + (hillBase + backdrop) * valleyFlatten + relief(x, z, dist);

    // Плавное плато городка за рекой (лёгкий подъём к северу для красивой панорамы)
    const townXMask = 1 - smooth(Math.abs(x - 10), 178, 250);
    const townZMask = smooth(-z, 125, 146) * (1 - smooth(-z, 345, 415));
    const townMask = townXMask * townZMask;
    const townTargetY = 7.2 + 0.008 * clamp(-z - 150, 0, 220) + 0.65 * Math.sin(x * 0.014) * Math.cos(z * 0.014);
    h = THREE.MathUtils.lerp(h, townTargetY, townMask * 0.90);

    // Выравниваем оба подъезда к мосту на отметку ~7.2 м
    const abutS = (1 - smooth(Math.abs(x - BRIDGE_X), 8, 32)) * (1 - smooth(Math.abs(z - BRIDGE_Z0), 6, 24));
    const abutN = (1 - smooth(Math.abs(x - BRIDGE_X), 8, 32)) * (1 - smooth(Math.abs(z - BRIDGE_Z1), 6, 24));
    const abut = Math.max(abutS, abutN);
    h = THREE.MathUtils.lerp(h, 7.2, abut * 0.92);

    // Пологие берега и русло реки
    const rZ = riverCenterZ(x);
    const rHW = riverHalfWidth(x);
    const rDist = Math.abs(z - rZ);
    const bankZone = 1 - smooth(rDist, rHW + 4, rHW + 32);
    const bankTarget = 7.1 + 1.4 * smooth(Math.abs(x), 185, 420);
    h = THREE.MathUtils.lerp(h, bankTarget, bankZone * 0.72);

    const channelMask = 1 - smooth(rDist, rHW * 0.60, rHW + 7.5);
    h = THREE.MathUtils.lerp(h, WATER_Y - 3.2, channelMask);

    // Плоская огневая площадка на холме ровно на высоте 20.0
    const padLock = 1 - smooth(dist, 12.5, 16.5);
    h = THREE.MathUtils.lerp(h, 20.0, padLock);

    return h;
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
    tex.anisotropy = PVO.isTouchDevice ? 2 : 4;
    return tex;
  }

  // ------------------------------------------------------------------
  // ПРОЦЕДУРНЫЕ ТЕКСТУРЫ ЗДАНИЙ, КРЫШ И ГОРОДСКИХ ЭЛЕМЕНТОВ
  // ------------------------------------------------------------------
  function createTownTextures() {
    const res = (PVO.isTouchDevice || getQuality() === 'low') ? 256 : 512;

    function drawWindow(ctx, wx, wy, ww, wh, litChance, frameCol, darkTop, darkBot, shutters) {
      if (shutters) {
        ctx.fillStyle = shutters;
        const sw = Math.max(3, ww * 0.24);
        ctx.fillRect(wx - sw - 2, wy, sw, wh);
        ctx.fillRect(wx + ww + 2, wy, sw, wh);
      }
      ctx.fillStyle = frameCol;
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      if (randTown() < litChance) {
        const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, '#fff3bf');
        g.addColorStop(0.65, '#f2bc5a');
        g.addColorStop(1, '#c97e2a');
        ctx.fillStyle = g;
      } else {
        const g = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        g.addColorStop(0, darkTop);
        g.addColorStop(1, darkBot);
        ctx.fillStyle = g;
      }
      ctx.fillRect(wx, wy, ww, wh);

      // Лёгкий блик стекла
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh * 0.78);
      ctx.lineTo(wx, wy);
      ctx.lineTo(wx + ww * 0.65, wy);
      ctx.closePath();
      ctx.fill();

      // Переплёт рамы
      ctx.fillStyle = frameCol;
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      ctx.fillRect(wx, wy + wh * 0.42, ww, 2);

      // Снежок на подоконнике
      ctx.fillStyle = '#dde6f0';
      ctx.fillRect(wx - 3, wy + wh + 1, ww + 6, Math.max(2, wh * 0.09));
    }

    function drawSnowPlinth(ctx, w, h, plinthRatio) {
      const py = Math.round(h * (1 - plinthRatio));
      ctx.fillStyle = '#575c63';
      ctx.fillRect(0, py, w, h - py);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, py, w, 3);
      // Лёгкий сугроб вдоль земли
      const sg = ctx.createLinearGradient(0, h - h * 0.07, 0, h);
      sg.addColorStop(0, 'rgba(218, 228, 240, 0)');
      sg.addColorStop(1, 'rgba(218, 228, 240, 0.78)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, h - h * 0.07, w, h * 0.07);
    }

    // 1. Частный кирпичный дом (коттедж)
    const cottageBrick = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#9e5c46';
      ctx.fillRect(0, 0, w, h);

      // Кирпичная кладка
      const rows = 28;
      const cols = 10;
      const bh = h / rows;
      const bw = w / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const shade = (randTown() - 0.5) * 26;
          ctx.fillStyle = `rgb(${clamp(162 + shade, 110, 200) | 0}, ${clamp(92 + shade * 0.7, 62, 130) | 0}, ${clamp(70 + shade * 0.6, 46, 102) | 0})`;
          ctx.fillRect(c * bw + off + 1, r * bh + 1, bw - 2, bh - 2);
        }
      }

      // Светлые угловые русты
      ctx.fillStyle = 'rgba(232, 226, 214, 0.72)';
      const cornerW = w * 0.055;
      for (let r = 0; r < 14; r += 2) {
        ctx.fillRect(0, (r / 14) * h, cornerW, h / 14);
        ctx.fillRect(w - cornerW, (r / 14) * h, cornerW, h / 14);
      }

      drawSnowPlinth(ctx, w, h, 0.14);

      // Два этажа уютных окон со ставнями
      for (let floor = 0; floor < 2; floor++) {
        const wy = h * (floor === 0 ? 0.16 : 0.53);
        const wh = h * 0.21;
        for (let i = 0; i < 3; i++) {
          const wx = w * (0.14 + i * 0.29);
          const ww = w * 0.15;
          drawWindow(ctx, wx, wy, ww, wh, 0.42, '#e8e4dc', '#4a6882', '#1d2d3b', '#415548');
        }
      }
    }, 1, 1);

    // 2. Деревянный / оштукатуренный загородный дом
    const cottageWood = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#d4cab8';
      ctx.fillRect(0, 0, w, h);

      // Горизонтальная обшивка доской / вагонкой
      const planks = 24;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(65,50,35,0.06)';
        ctx.fillRect(0, y, w, ph);
        ctx.fillStyle = 'rgba(55, 42, 28, 0.22)';
        ctx.fillRect(0, y + ph - 1.5, w, 1.5);
      }

      // Деревянные угловые столбы и карниз
      ctx.fillStyle = '#5a4330';
      ctx.fillRect(0, 0, w * 0.05, h);
      ctx.fillRect(w * 0.95, 0, w * 0.05, h);
      ctx.fillRect(0, 0, w, h * 0.045);

      drawSnowPlinth(ctx, w, h, 0.15);

      // Окна 2 этажей + дверь внизу посередине
      for (let i = 0; i < 3; i++) {
        drawWindow(ctx, w * (0.14 + i * 0.28), h * 0.16, w * 0.16, h * 0.22, 0.48, '#f0ece2', '#476a85', '#1d2f3e', '#5d4230');
      }
      drawWindow(ctx, w * 0.14, h * 0.52, w * 0.16, h * 0.22, 0.55, '#f0ece2', '#476a85', '#1d2f3e', '#5d4230');
      drawWindow(ctx, w * 0.70, h * 0.52, w * 0.16, h * 0.22, 0.55, '#f0ece2', '#476a85', '#1d2f3e', '#5d4230');

      // Входная дверь
      ctx.fillStyle = '#4e3726';
      ctx.fillRect(w * 0.42, h * 0.54, w * 0.16, h * 0.32);
      ctx.strokeStyle = '#d9cfc0';
      ctx.lineWidth = Math.max(1.5, w * 0.008);
      ctx.strokeRect(w * 0.42, h * 0.54, w * 0.16, h * 0.32);
    }, 1, 1);

    // 3. Панельная 5-этажка (типовой жилой дом)
    const panelBlock = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#c4cbd2';
      ctx.fillRect(0, 0, w, h);

      const cols = 6;
      const rows = 5;
      const cw = w / cols;
      const ch = (h * 0.90) / rows;

      // Швы плит и лёгкая вариация оттенка панелей
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = 188 + Math.floor((randTown() - 0.5) * 18);
          ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
          ctx.fillRect(c * cw + 1.5, r * ch + 1.5, cw - 3, ch - 3);
        }
      }
      ctx.strokeStyle = 'rgba(70, 78, 88, 0.45)';
      ctx.lineWidth = Math.max(1, w / 256);
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, h * 0.90); ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath(); ctx.moveTo(0, r * ch); ctx.lineTo(w, r * ch); ctx.stroke();
      }

      drawSnowPlinth(ctx, w, h, 0.10);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isBalcony = (c === 1 || c === 4) && r < rows - 1;
          const wx = c * cw + cw * 0.16;
          const wy = r * ch + ch * 0.18;
          const ww = cw * 0.68;
          const wh = ch * 0.54;
          drawWindow(ctx, wx, wy, ww, wh, 0.28, '#e3e8ee', '#456078', '#1e2c38', null);

          if (isBalcony) {
            // Балконное ограждение
            const by = r * ch + ch * 0.56;
            const bh = ch * 0.34;
            ctx.fillStyle = '#9aa6b2';
            ctx.fillRect(c * cw + cw * 0.08, by, cw * 0.84, bh);
            ctx.fillStyle = 'rgba(40, 50, 62, 0.25)';
            ctx.fillRect(c * cw + cw * 0.08, by + bh - 3, cw * 0.84, 3);
            ctx.fillStyle = '#dfe7f0';
            ctx.fillRect(c * cw + cw * 0.08, by, cw * 0.84, 3);
          }
        }
      }
    }, 1, 1);

    // 4. Кирпичный 4–5 этажный дом (тёплая «сталинка / хрущёвка»)
    const brickApt = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#b98d68';
      ctx.fillRect(0, 0, w, h);

      // Лёгкая фактура кирпича
      for (let i = 0; i < 650; i++) {
        const a = randTown() > 0.5 ? 'rgba(255,245,228,0.08)' : 'rgba(80,45,25,0.10)';
        ctx.fillStyle = a;
        ctx.fillRect(randTown() * w, randTown() * h, w * 0.04, h * 0.015);
      }

      const cols = 6;
      const rows = 5;
      const cw = w / cols;
      const ch = (h * 0.88) / rows;

      // Каменные межэтажные пояски и карниз
      ctx.fillStyle = '#e5dccb';
      ctx.fillRect(0, 0, w, h * 0.032);
      ctx.fillRect(0, h * 0.72, w, h * 0.022);

      // Рустованный первый этаж
      ctx.fillStyle = '#8b7e70';
      ctx.fillRect(0, h * 0.74, w, h * 0.26);
      drawSnowPlinth(ctx, w, h, 0.08);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = c * cw + cw * 0.22;
          const wy = r * ch + ch * 0.22;
          const ww = cw * 0.56;
          const wh = ch * 0.58;
          drawWindow(ctx, wx, wy, ww, wh, 0.30, '#ede6d8', '#46647d', '#202e3a', null);
        }
      }
    }, 1, 1);

    // 5. Магазин / кафе / городской коммерческий дом
    const shopFront = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#d9d2c5';
      ctx.fillRect(0, 0, w, h);

      // Верхний жилой/офисный этаж
      for (let c = 0; c < 4; c++) {
        drawWindow(ctx, w * (0.08 + c * 0.23), h * 0.14, w * 0.15, h * 0.25, 0.36, '#f2eee6', '#4a6b88', '#1e3142', null);
      }

      // Вывеска и полосатый козырёк над витринами
      ctx.fillStyle = '#2d4559';
      ctx.fillRect(w * 0.04, h * 0.48, w * 0.92, h * 0.09);
      // Абстрактная световая полоса вывески
      ctx.fillStyle = '#f5d278';
      ctx.fillRect(w * 0.14, h * 0.51, w * 0.48, h * 0.032);
      ctx.fillStyle = '#6ec6ff';
      ctx.fillRect(w * 0.68, h * 0.51, w * 0.18, h * 0.032);

      // Маркиза (полосатый козырёк)
      const stripes = 14;
      const sw = (w * 0.94) / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#a83632' : '#ebe6dc';
        ctx.fillRect(w * 0.03 + i * sw, h * 0.57, sw, h * 0.065);
      }

      // Большие светящиеся витрины первого этажа
      ctx.fillStyle = '#3b424a';
      ctx.fillRect(0, h * 0.635, w, h * 0.365);
      for (let c = 0; c < 3; c++) {
        const vx = w * (0.05 + c * 0.315);
        const vw = w * 0.27;
        const vy = h * 0.66;
        const vh = h * 0.26;
        const wg = ctx.createLinearGradient(vx, vy, vx, vy + vh);
        wg.addColorStop(0, '#fff4ca');
        wg.addColorStop(1, '#dca34f');
        ctx.fillStyle = wg;
        ctx.fillRect(vx, vy, vw, vh);
        ctx.strokeStyle = '#272c32';
        ctx.lineWidth = Math.max(2, w * 0.008);
        ctx.strokeRect(vx, vy, vw, vh);
      }
      drawSnowPlinth(ctx, w, h, 0.06);
    }, 1, 1);

    // 6. Ратуша / администрация / дом культуры (светлый камень и пилястры)
    const civicStone = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#dfd8ca';
      ctx.fillRect(0, 0, w, h);

      // Карниз и пилястры
      ctx.fillStyle = '#f2ede2';
      ctx.fillRect(0, 0, w, h * 0.06);
      ctx.fillRect(0, h * 0.46, w, h * 0.035);
      for (let i = 0; i <= 4; i++) {
        const px = i * (w / 4) - w * 0.025;
        ctx.fillStyle = '#ebe4d6';
        ctx.fillRect(px, 0, w * 0.05, h);
        ctx.fillStyle = 'rgba(0,0,0,0.10)';
        ctx.fillRect(px + w * 0.05, 0, 2, h);
      }

      drawSnowPlinth(ctx, w, h, 0.12);

      // Высокие парадные окна
      for (let r = 0; r < 2; r++) {
        const wy = h * (r === 0 ? 0.12 : 0.54);
        const wh = h * 0.28;
        for (let c = 0; c < 4; c++) {
          const wx = c * (w / 4) + w * 0.065;
          const ww = w * 0.12;
          drawWindow(ctx, wx, wy, ww, wh, 0.58, '#f5f0e4', '#4b6c88', '#203344', null);
        }
      }
    }, 1, 1);

    // 7. Промышленный склад / ангар (профлист + ворота)
    const industrialMetal = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#6c7782';
      ctx.fillRect(0, 0, w, h);

      // Вертикальные рёбра профлиста
      const ribs = 48;
      const rw = w / ribs;
      for (let i = 0; i < ribs; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,28,36,0.14)';
        ctx.fillRect(i * rw, 0, rw, h);
      }

      // Сигнальная полоса
      ctx.fillStyle = '#b65b36';
      ctx.fillRect(0, h * 0.28, w, h * 0.045);

      // Верхний ряд узких промышленных окон
      for (let i = 0; i < 6; i++) {
        drawWindow(ctx, w * (0.05 + i * 0.158), h * 0.10, w * 0.11, h * 0.11, 0.25, '#414952', '#395266', '#1b2630', null);
      }

      // Подъёмные ворота ангара
      for (let g = 0; g < 2; g++) {
        const gx = w * (0.12 + g * 0.44);
        const gw = w * 0.32;
        const gy = h * 0.46;
        const gh = h * 0.50;
        ctx.fillStyle = '#474f58';
        ctx.fillRect(gx, gy, gw, gh);
        ctx.strokeStyle = '#2d3339';
        ctx.lineWidth = Math.max(1.5, w * 0.006);
        for (let s = 1; s < 6; s++) {
          ctx.beginPath();
          ctx.moveTo(gx, gy + (s / 6) * gh);
          ctx.lineTo(gx + gw, gy + (s / 6) * gh);
          ctx.stroke();
        }
        ctx.strokeRect(gx, gy, gw, gh);
      }

      drawSnowPlinth(ctx, w, h, 0.07);
    }, 1, 1);

    // 8. Современные городские многоэтажки (для горизонта)
    function makeTowerFacade(baseCol, glassTop, glassBot, mullionCol, cols, rows, litChance) {
      return makeWorldTex(res, res, (ctx, w, h) => {
        ctx.fillStyle = baseCol;
        ctx.fillRect(0, 0, w, h);

        const padX = Math.round(w * 0.04);
        const padY = Math.round(h * 0.04);
        const cellW = (w - padX * 2) / cols;
        const cellH = (h - padY * 2) / rows;

        for (let c = 0; c <= cols; c++) {
          const px = padX + c * cellW;
          ctx.fillStyle = mullionCol;
          ctx.fillRect(px - 2, 0, 4, h);
        }
        for (let r = 0; r < rows; r++) {
          const sy = padY + r * cellH;
          ctx.fillStyle = mullionCol;
          ctx.fillRect(0, sy - 2, w, 4);

          for (let c = 0; c < cols; c++) {
            const wx = padX + c * cellW + 4;
            const wy = sy + 4;
            const ww = Math.max(4, cellW - 8);
            const wh = Math.max(5, cellH - 8);

            if (randTown() < litChance) {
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

            ctx.fillStyle = 'rgba(255,255,255,0.20)';
            ctx.beginPath();
            ctx.moveTo(wx, wy + wh);
            ctx.lineTo(wx, wy);
            ctx.lineTo(wx + ww * 0.7, wy);
            ctx.closePath();
            ctx.fill();
          }
        }
      }, 1, 2);
    }

    // 9. Текстура скатной крыши (нейтральная база под instanceColor + снег)
    const pitchedRoofTex = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, w, h);

      const rows = 18;
      const cols = 14;
      const rh = h / rows;
      const cw = w / cols;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = 182 + Math.floor((randTown() - 0.5) * 32);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
        }
        ctx.fillStyle = 'rgba(20, 22, 28, 0.25)';
        ctx.fillRect(0, (r + 1) * rh - 2, w, 2);
      }

      // Пятна снега на скатах
      for (let i = 0; i < 24; i++) {
        const sx = randTown() * w;
        const sy = randTown() * h;
        const sr = w * (0.08 + randTown() * 0.16);
        const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
        sg.addColorStop(0, 'rgba(235, 242, 250, 0.62)');
        sg.addColorStop(1, 'rgba(235, 242, 250, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, tau);
        ctx.fill();
      }
    }, 2, 2);

    // 10. Плоская крыша с вентшахтами и снегом
    const flatRoofTex = makeWorldTex(res, res, (ctx, w, h) => {
      ctx.fillStyle = '#535861';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 12; i++) {
        const p = (i / 12) * w;
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
      }
      for (let i = 0; i < 14; i++) {
        const bx = w * 0.08 + randTown() * w * 0.72;
        const by = h * 0.08 + randTown() * h * 0.72;
        const bw = w * (0.05 + randTown() * 0.09);
        const bh = h * (0.05 + randTown() * 0.09);
        ctx.fillStyle = '#3a3e45';
        ctx.fillRect(bx + 3, by + 3, bw, bh);
        ctx.fillStyle = '#757d88';
        ctx.fillRect(bx, by, bw, bh);
      }
      for (let i = 0; i < 34; i++) {
        const sx = randTown() * w;
        const sy = randTown() * h;
        const sr = w * (0.06 + randTown() * 0.14);
        const sg = ctx.createRadialGradient(sx, sy, 3, sx, sy, sr);
        sg.addColorStop(0, 'rgba(222, 232, 242, 0.75)');
        sg.addColorStop(1, 'rgba(222, 232, 242, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, tau);
        ctx.fill();
      }
    }, 1, 1);

    // 11. Светящийся циферблат для часовой башни ратуши
    const clockFaceTex = makeWorldTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#3d4147';
      ctx.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.5, r = w * 0.43;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, '#fff9db');
      g.addColorStop(0.85, '#f2d080');
      g.addColorStop(1, '#c89e4c');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, tau); ctx.fill();

      ctx.strokeStyle = '#2d2822';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, tau); ctx.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
        ctx.lineTo(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93);
        ctx.lineWidth = i % 3 === 0 ? 3.5 : 2;
        ctx.stroke();
      }
      // Стрелки (10:10)
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - r * 0.45, cy - r * 0.30); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.56, cy - r * 0.38); ctx.stroke();
    }, 1, 1);

    return {
      cottageBrick,
      cottageWood,
      panelBlock,
      brickApt,
      shopFront,
      civicStone,
      industrialMetal,
      towerA: makeTowerFacade('#8fa4b8', '#4f7ea6', '#243a4d', '#d8e2eb', 8, 12, 0.22),
      towerB: makeTowerFacade('#b8b0a4', '#4d6b82', '#263440', '#e6e1d8', 7, 10, 0.26),
      towerC: makeTowerFacade('#7c8e9e', '#3b6487', '#1c2e3d', '#c5d2de', 9, 13, 0.18),
      pitchedRoofTex,
      highriseRoofTex: flatRoofTex,
      clockFaceTex
    };
  }

  function createRoadTexture() {
    return makeWorldTex(256, 256, (ctx, w, h) => {
      // Обочины
      ctx.fillStyle = '#756650';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,220,0.08)' : 'rgba(35,28,20,0.12)';
        ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2 + rand() * 3);
      }

      const roadLeft = Math.round(w * 0.14);
      const roadW = Math.round(w * 0.72);
      const roadRight = roadLeft + roadW;
      ctx.fillStyle = '#363a40';
      ctx.fillRect(roadLeft, 0, roadW, h);

      for (let i = 0; i < 1200; i++) {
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

      // Присыпанные снегом обочины
      for (let i = 0; i < 85; i++) {
        const isLeft = i % 2 === 0;
        const sx = isLeft ? rand() * (roadLeft + 24) : roadRight - 24 + rand() * (w - roadRight + 24);
        const sy = rand() * h;
        const rx = 12 + rand() * 24;
        const ry = 10 + rand() * 26;
        ctx.fillStyle = `rgba(218, 228, 240, ${0.28 + rand() * 0.42})`;
        for (const dy of [0, sy < ry ? h : sy > h - ry ? -h : 0]) {
          ctx.beginPath();
          ctx.ellipse(sx, sy + dy, rx, ry, (rand() - 0.5) * 0.4, 0, tau);
          ctx.fill();
          if (sy >= ry && sy <= h - ry) break;
        }
      }
      for (let i = 0; i < 20; i++) {
        const sx = roadLeft + 20 + rand() * (roadW - 40);
        const sy = rand() * h;
        ctx.fillStyle = 'rgba(214, 226, 240, 0.13)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 8 + rand() * 20, 6 + rand() * 14, rand() * Math.PI, 0, tau);
        ctx.fill();
      }
    }, 1, 1);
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
      for (let i = 0; i < 1600; i++) {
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
        ctx.ellipse(x, y, r, r * 0.55, rand() * Math.PI, 0, tau);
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
        ctx.arc(rand() * w, rand() * h, 3 + rand() * 6, 0, tau);
        ctx.fill();
      }
    }, 2, 2);

    const rockDiff = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#5e5d58';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 380; i++) {
        const v = 65 + Math.floor(rand() * 55);
        ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.45)`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 4 + rand() * 18, 0, tau);
        ctx.fill();
      }
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = 'rgba(72, 92, 48, 0.35)';
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 6 + rand() * 14, 0, tau);
        ctx.fill();
      }
    }, 1, 1);

    const burlapDiff = makeWorldTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8b7b5b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(55, 45, 30, 0.25)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 5) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      for (let x = 0; x < w; x += 5) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let i = 0; i < 750; i++) {
        const v = 90 + Math.floor(rand() * 60);
        ctx.fillStyle = `rgba(${v},${v - 10},${v - 25},0.18)`;
        ctx.fillRect(rand() * w, rand() * h, 3, 3);
      }
    }, 1, 1);

    const townTex = createTownTextures();
    const roadTex = createRoadTexture();

    return { barkDiff, barkBump, foliageDiff, foliageBump, rockDiff, burlapDiff, ...townTex, roadTex };
  }

  function meadow() {
    const low = PVO.isTouchDevice || getQuality() === 'low';
    const n = low ? 512 : 1024;
    const strokes = low ? 42000 : 76000;
    return makeWorldTex(n, n, (ctx) => {
      ctx.scale(n / 1024, n / 1024);
      ctx.fillStyle = '#d2d6dc';
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < strokes; i++) {
        const x = rand() * 1024, y = rand() * 1024, t = rand() * tau, r = i < 1400 ? 12 + rand() * 35 : 1 + rand() * 9;
        ctx.fillStyle = rand() < 0.42 ? 'rgba(56,60,64,.20)' : 'rgba(244,248,255,.48)';
        for (const dx of [0, x < r ? 1024 : x > 1024 - r ? -1024 : 0]) {
          for (const dy of [0, y < r ? 1024 : y > 1024 - r ? -1024 : 0]) {
            ctx.beginPath();
            ctx.ellipse(x + dx, y + dy, r, i < 1400 ? r * 0.55 : 0.45 + rand() * 0.8, t, 0, tau);
            ctx.fill();
            if (y >= r && y <= 1024 - r) break;
          }
          if (x >= r && x <= 1024 - r) break;
        }
      }
    }, 150, 150);
  }

  // ------------------------------------------------------------------
  // ИНИЦИАЛИЗАЦИЯ МИРА
  // ------------------------------------------------------------------
  PVO.initWorld = function () {
    seed = 72341;
    nySeed = 202612;
    townSeed = 918273;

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
    renderer.toneMappingExposure = 1.03;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xcadbe6, 0.00172);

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
          gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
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
    skyDome.frustumCulled = false;
    skyDome.renderOrder = 100;
    scene.add(skyDome);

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
      const preset = presets[getQuality()] || presets.high;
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

    // Рельеф местности (слегка облегчённая сетка без потери детализации у позиции и реки)
    const grid = (PVO.isTouchDevice || getQuality() === 'low') ? 240 : 384;
    const terrainGeo = new THREE.PlaneGeometry(1800, 1800, grid, grid);
    const stretch = v => v * 0.105 + 805.5 * Math.pow(v / 900, 5);
    terrainGeo.rotateX(-Math.PI / 2);

    const tPos = terrainGeo.attributes.position;
    const tColors = new Float32Array(tPos.count * 3);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < tPos.count; i++) {
      const x = stretch(tPos.getX(i));
      const z = stretch(tPos.getZ(i));
      tPos.setX(i, x);
      tPos.setZ(i, z);
      const y = PVO.getTerrainHeight(x, z);
      tPos.setY(i, y);

      const dist = Math.hypot(x, z);
      const padFactor = 1.0 - smooth(dist, 5.5, 13.5);
      const rd = getRoadDistance(x, z);
      const roadFactor = (1.0 - smooth(rd, 2.2, 5.4)) * (1.0 - smooth(dist, 390, 460));
      const dirtMix = Math.min(1.0, Math.max(padFactor * 0.92, roadFactor * 0.85));

      const elev = clamp((y + 10) / 30, 0, 1);
      const dry = 0.42 * elev + 0.28 + 0.18 * Math.sin(x * 0.29 + Math.sin(z * 0.4)) * Math.cos(z * 0.32) + 0.12 * Math.sin(0.8 * x + 0.7 * z);
      const grassR = 0.085 + 0.19 * dry, grassG = 0.155 + 0.16 * dry, grassB = 0.055 + 0.048 * dry;
      const dirtR = 0.35, dirtG = 0.27, dirtB = 0.18;
      let baseR = THREE.MathUtils.lerp(grassR, dirtR, dirtMix);
      let baseG = THREE.MathUtils.lerp(grassG, dirtG, dirtMix);
      let baseB = THREE.MathUtils.lerp(grassB, dirtB, dirtMix);

      // Сырые каменисто-песчаные берега и дно речки
      const rDist = Math.abs(z - riverCenterZ(x));
      const rHW = riverHalfWidth(x);
      const bankMix = 1.0 - smooth(rDist, rHW * 0.85, rHW + 9.0);
      const bedMix = 1.0 - smooth(y, WATER_Y - 1.2, WATER_Y + 0.9);
      const shoreMix = Math.max(bankMix * 0.65, bedMix);
      baseR = THREE.MathUtils.lerp(baseR, 0.24, shoreMix);
      baseG = THREE.MathUtils.lerp(baseG, 0.25, shoreMix);
      baseB = THREE.MathUtils.lerp(baseB, 0.26, shoreMix);

      // Снежный покров с проталинами
      const driftA = Math.sin(x * 0.095 + Math.cos(z * 0.07) * 1.4) * Math.cos(z * 0.085 - Math.sin(x * 0.06));
      const driftB = Math.sin(x * 0.27 + z * 0.21) * Math.cos(z * 0.24 - x * 0.18) * 0.5 + 0.5;
      const driftC = Math.sin(x * 0.72 - z * 0.58) * 0.5 + 0.5;
      const snowPatch = clamp(
        driftA * 0.52 + 0.52 + (driftB - 0.5) * 0.48 + (driftC - 0.5) * 0.18 + elev * 0.12,
        0, 1
      );
      let snowFactor = smooth(snowPatch, 0.25, 0.72) * 0.88;
      const padClear = 1.0 - smooth(dist, 4.5, 11.5);
      const roadClear = 1.0 - smooth(rd, 2.0, 4.8);
      const waterClear = 1.0 - smooth(y, WATER_Y - 0.2, WATER_Y + 1.3);
      snowFactor *= (1.0 - Math.max(padClear * 0.46, roadClear * 0.74, waterClear * 0.92));

      tmpCol.setRGB(
        THREE.MathUtils.lerp(baseR, 0.66, snowFactor),
        THREE.MathUtils.lerp(baseG, 0.71, snowFactor),
        THREE.MathUtils.lerp(baseB, 0.79, snowFactor)
      );
      tColors[i * 3] = tmpCol.r;
      tColors[i * 3 + 1] = tmpCol.g;
      tColors[i * 3 + 2] = tmpCol.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
    terrainGeo.computeVertexNormals();

    const turf = meadow();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: turf,
      bumpMap: turf,
      bumpScale: 0.045,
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
          fraction: clamp((value - min) / (max - min), 0, 1)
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

      const terrainHeight = u + v <= 1
        ? heightAt(a) * (1 - u - v) + heightAt(b) * v + heightAt(d) * u
        : heightAt(b) * (1 - u) + heightAt(c) * (u + v - 1) + heightAt(d) * (1 - v);
      if (x >= BRIDGE_X - BRIDGE_HALF_ROAD_WIDTH &&
          x <= BRIDGE_X + BRIDGE_HALF_ROAD_WIDTH &&
          z <= BRIDGE_Z0 && z >= BRIDGE_Z1) {
        return bridgeDeckHeight(z);
      }
      return terrainHeight;
    };

    PVO.windUniform = { value: 0 };

    createRiver(scene, sunDir);
    createRoadNetwork(scene, wTex);
    createBridge(scene, wTex);
    createTown(scene, wTex);
    createFiringPosition(scene, wTex, textures);
    createGrassAndBushes(scene, wTex);
    createRocks(scene, wTex);
    createForest(scene, wTex);
    createNewYearDecor(scene, wTex);
    createSnowfall(scene, renderer);
  };

  // ------------------------------------------------------------------
  // РЕЧКА (1 draw call, анимированная рябь + ледяная кромка у берегов)
  // ------------------------------------------------------------------
  function createRiver(scene, sunDir) {
    const segs = 96;
    const xStart = -660;
    const xEnd = 660;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = xStart + (xEnd - xStart) * t;
      const cz = riverCenterZ(x);
      const hw = riverHalfWidth(x) + 5.5; // уходит под берег без щелей

      positions.push(x, WATER_Y, cz - hw, x, WATER_Y, cz + hw);
      uvs.push(t * 24.0, 0.0, t * 24.0, 1.0);

      if (i < segs) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: PVO.windUniform,
        uSunDir: { value: sunDir },
        uFogColor: { value: scene.fog.color },
        uFogDensity: { value: scene.fog.density }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vFogDepth;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vec4 mv = viewMatrix * wp;
          vFogDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vFogDepth;

        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec2 p = vWorldPos.xz * 0.16;

          // Лёгкая процедурная рябь течения
          float w1 = sin(p.x * 1.9 + uTime * 1.25 + cos(p.y * 1.6) * 1.2);
          float w2 = cos(p.y * 2.7 - p.x * 1.1 + uTime * 0.92);
          float w3 = sin((p.x + p.y) * 4.2 - uTime * 1.6);
          vec3 N = normalize(vec3((w1 + w3 * 0.45) * 0.055, 1.0, (w2 - w3 * 0.45) * 0.055));

          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
          vec3 deepCol = vec3(0.08, 0.19, 0.28);
          vec3 skyRefl = vec3(0.56, 0.72, 0.85);
          vec3 col = mix(deepCol, skyRefl, clamp(0.18 + fresnel * 0.72, 0.0, 0.92));

          // Блики зимнего солнца на воде
          vec3 H = normalize(normalize(uSunDir) + V);
          float spec = pow(max(dot(N, H), 0.0), 96.0);
          col += vec3(1.0, 0.92, 0.78) * spec * 0.85;

          // Ледяная закраина и снег вдоль берегов
          float shore = abs(vUv.y - 0.5) * 2.0;
          float iceNoise = sin(vWorldPos.x * 0.24) * 0.06 + cos(vWorldPos.x * 0.67 + vWorldPos.z * 0.4) * 0.04;
          float iceMask = smoothstep(0.68, 0.89, shore + iceNoise);
          vec3 iceCol = vec3(0.76, 0.84, 0.91);
          col = mix(col, iceCol, iceMask * 0.85);

          // Согласование с экспоненциальным туманом сцены
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const riverMesh = new THREE.Mesh(geo, waterMat);
    scene.add(riverMesh);
  }

  // ------------------------------------------------------------------
  // ДОРОЖНАЯ СЕТЬ (единая склеенная геометрия — 1 draw call)
  // ------------------------------------------------------------------
  function createRoadNetwork(scene, wTex) {
    const positions = [];
    const uvs = [];
    const indices = [];

    function appendCurveStrip(segs, halfW, pointFn, yOffset = 0.08, uvPerMeter = 0.095) {
      const baseVertex = positions.length / 3;
      let distAcc = 0;
      let prevX = 0, prevZ = 0;

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = pointFn(t);
        const ptNext = pointFn(Math.min(1, t + 1 / Math.max(segs, 1)));
        const ptPrev = pointFn(Math.max(0, t - 1 / Math.max(segs, 1)));
        const dx = ptNext.x - ptPrev.x;
        const dz = ptNext.z - ptPrev.z;
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len;
        const nz = dx / len;

        if (i > 0) distAcc += Math.hypot(pt.x - prevX, pt.z - prevZ);
        prevX = pt.x;
        prevZ = pt.z;

        const lx = pt.x - nx * halfW;
        const lz = pt.z - nz * halfW;
        const rx = pt.x + nx * halfW;
        const rz = pt.z + nz * halfW;

        const ly = PVO.getTerrainHeight(lx, lz) + yOffset;
        const ry = PVO.getTerrainHeight(rx, rz) + yOffset;

        positions.push(lx, ly, lz, rx, ry, rz);
        uvs.push(0, distAcc * uvPerMeter, 1, distAcc * uvPerMeter);

        if (i < segs) {
          const b = baseVertex + i * 2;
          indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
    }

    // 1. Спуск от позиции до южного устоя моста
    appendCurveStrip(46, 3.6, (t) => {
      const z = THREE.MathUtils.lerp(-10.5, BRIDGE_Z0, t);
      return { x: mainRoadX(z), z };
    }, 0.09);

    // 2. Главная улица города от северного устоя моста на север
    appendCurveStrip(72, 3.8, (t) => {
      const z = THREE.MathUtils.lerp(BRIDGE_Z1, -382.0, t);
      return { x: mainRoadX(z), z };
    }, 0.09);

    // 3. Короткая загородная дорога позади позиции (уходит в холмы)
    appendCurveStrip(38, 3.3, (t) => {
      const z = THREE.MathUtils.lerp(10.5, 152.0, t);
      return { x: mainRoadX(z), z };
    }, 0.08);

    // 4. Поперечные и боковые улицы городка
    TOWN_STREETS.forEach((s) => {
      const length = Math.abs(s.to - s.from);
      const segs = Math.max(12, Math.round(length / 7));
      appendCurveStrip(segs, s.hw, (t) => {
        const v = THREE.MathUtils.lerp(s.from, s.to, t);
        return s.axis === 'x' ? { x: v, z: s.fixed } : { x: s.fixed, z: v };
      }, 0.075);
    });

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

    const roadMesh = new THREE.Mesh(geo, mat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const dirtMat = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.burlapDiff,
      roughness: 0.96,
      metalness: 0.01,
      side: THREE.DoubleSide
    }), 0.58, 0.36, 0.5);

    function appendEarthRunout(pointFn, halfWidth, direction, length = 14) {
      const positions = [];
      const uvs = [];
      const indices = [];
      const end = pointFn(direction > 0 ? 1 : 0);
      const nearEnd = pointFn(direction > 0 ? 0.98 : 0.02);
      let tangentX = end.x - nearEnd.x;
      let tangentZ = end.z - nearEnd.z;
      const tangentLength = Math.hypot(tangentX, tangentZ) || 1;
      tangentX /= tangentLength;
      tangentZ /= tangentLength;
      const normalX = -tangentZ;
      const normalZ = tangentX;
      const segments = 14;

      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const centerX = end.x + tangentX * length * t;
        const centerZ = end.z + tangentZ * length * t;
        const width = halfWidth * (1 - smooth(t, 0, 1));
        const leftX = centerX - normalX * width;
        const leftZ = centerZ - normalZ * width;
        const rightX = centerX + normalX * width;
        const rightZ = centerZ + normalZ * width;
        const heightOffset = THREE.MathUtils.lerp(0.09, 0.045, t);
        positions.push(
          leftX, PVO.getTerrainHeight(leftX, leftZ) + heightOffset, leftZ,
          rightX, PVO.getTerrainHeight(rightX, rightZ) + heightOffset, rightZ
        );
        uvs.push(0, t * length * 0.12, 1, t * length * 0.12);
        if (i < segments) {
          const base = i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }

      const runoutGeo = new THREE.BufferGeometry();
      runoutGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      runoutGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      runoutGeo.setIndex(indices);
      runoutGeo.computeVertexNormals();
      const runout = new THREE.Mesh(runoutGeo, dirtMat);
      runout.receiveShadow = true;
      scene.add(runout);
    }

    const northRoad = t => {
      const z = THREE.MathUtils.lerp(BRIDGE_Z1, -382.0, t);
      return { x: mainRoadX(z), z };
    };
    appendEarthRunout(northRoad, 3.8, 1);
    const countryRoad = t => {
      const z = THREE.MathUtils.lerp(10.5, 152.0, t);
      return { x: mainRoadX(z), z };
    };
    appendEarthRunout(countryRoad, 3.3, 1);
    TOWN_STREETS.forEach(street => {
      const pointAt = t => {
        const value = THREE.MathUtils.lerp(street.from, street.to, t);
        return street.axis === 'x'
          ? { x: value, z: street.fixed }
          : { x: street.fixed, z: value };
      };
      appendEarthRunout(pointAt, street.hw, -1);
      appendEarthRunout(pointAt, street.hw, 1);
    });
  }

  // ------------------------------------------------------------------
  // МОСТ ЧЕРЕЗ РЕКУ (бетонные опоры, арочный настил, стальные фермы)
  // ------------------------------------------------------------------
  function createBridge(scene, wTex) {
    const length = Math.abs(BRIDGE_Z1 - BRIDGE_Z0); // 50 м
    const segs = 16;
    const halfRoadW = BRIDGE_HALF_ROAD_WIDTH;
    const archPeak = BRIDGE_ARCH_PEAK;

    function bridgeY(t) {
      return BRIDGE_BASE_Y + Math.sin(t * Math.PI) * archPeak;
    }

    // 1. Асфальтовое полотно моста
    const rPos = [], rUv = [], rIdx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = THREE.MathUtils.lerp(BRIDGE_Z0, BRIDGE_Z1, t);
      const y = bridgeDeckHeight(z);
      rPos.push(BRIDGE_X - halfRoadW, y, z, BRIDGE_X + halfRoadW, y, z);
      rUv.push(0, t * length * 0.095, 1, t * length * 0.095);
      if (i < segs) {
        const b = i * 2;
        rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const deckRoadGeo = new THREE.BufferGeometry();
    deckRoadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    deckRoadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
    deckRoadGeo.setIndex(rIdx);
    deckRoadGeo.computeVertexNormals();

    const deckRoad = new THREE.Mesh(deckRoadGeo, new THREE.MeshStandardMaterial({
      map: wTex.roadTex,
      roughness: 0.86,
      metalness: 0.05
    }));
    scene.add(deckRoad);

    // 2. Бетонные конструкции моста (плита, тротуары, устои, быки в реке) — один InstancedMesh
    const concreteMat = addSnowDust(new THREE.MeshStandardMaterial({
      color: 0x7c828a,
      roughness: 0.90,
      metalness: 0.06
    }), 0.62, 0.44, 0.35);

    const concreteParts = [];
    // Пролётные плиты и бордюры
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const tm = (t0 + t1) * 0.5;
      const z0 = THREE.MathUtils.lerp(BRIDGE_Z0, BRIDGE_Z1, t0);
      const z1 = THREE.MathUtils.lerp(BRIDGE_Z0, BRIDGE_Z1, t1);
      const y0 = bridgeY(t0);
      const y1 = bridgeY(t1);
      const dz = z1 - z0;
      const dy = y1 - y0;
      const segLen = Math.hypot(dz, dy) + 0.12;
      const pitch = Math.atan2(dy, -dz);

      // Несущая плита
      concreteParts.push({
        pos: [BRIDGE_X, (y0 + y1) * 0.5 - 0.36, (z0 + z1) * 0.5],
        scale: [9.8, 0.72, segLen],
        rot: [pitch, 0, 0]
      });
      // Боковые тротуарные бордюры
      for (const side of [-1, 1]) {
        concreteParts.push({
          pos: [BRIDGE_X + side * 4.35, (y0 + y1) * 0.5 + 0.16, (z0 + z1) * 0.5],
          scale: [1.1, 0.38, segLen],
          rot: [pitch, 0, 0]
        });
      }
    }

    // 3 пары опор-быков, уходящих в дно реки
    [0.24, 0.50, 0.76].forEach((t) => {
      const z = THREE.MathUtils.lerp(BRIDGE_Z0, BRIDGE_Z1, t);
      const topY = bridgeY(t) - 0.5;
      const botY = WATER_Y - 4.2;
      const h = topY - botY;
      for (const side of [-1, 1]) {
        concreteParts.push({
          pos: [BRIDGE_X + side * 3.6, botY + h * 0.5, z],
          scale: [1.35, h, 2.2],
          rot: [0, 0, 0]
        });
      }
      // Ригель между опорами
      concreteParts.push({
        pos: [BRIDGE_X, topY - 0.55, z],
        scale: [9.2, 0.85, 1.6],
        rot: [0, 0, 0]
      });
    });

    // Береговые устои
    for (const endZ of [BRIDGE_Z0 + 0.8, BRIDGE_Z1 - 0.8]) {
      concreteParts.push({
        pos: [BRIDGE_X, BRIDGE_BASE_Y - 2.3, endZ],
        scale: [10.6, 4.6, 3.0],
        rot: [0, 0, 0]
      });
    }

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const concreteInst = new THREE.InstancedMesh(unitBox, concreteMat, concreteParts.length);
    const dummy = new THREE.Object3D();
    concreteParts.forEach((p, i) => {
      dummy.position.set(p.pos[0], p.pos[1], p.pos[2]);
      dummy.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      dummy.scale.set(p.scale[0], p.scale[1], p.scale[2]);
      dummy.updateMatrix();
      concreteInst.setMatrixAt(i, dummy.matrix);
    });
    concreteInst.instanceMatrix.needsUpdate = true;
    scene.add(concreteInst);

    // 3. Стальные перила и арочные боковые фермы моста (1 InstancedMesh)
    const steelMat = addSnowDust(new THREE.MeshStandardMaterial({
      color: 0x3b4856,
      roughness: 0.55,
      metalness: 0.62
    }), 0.45, 0.50, 0.5);

    const steelParts = [];
    const trussCount = 10;
    for (const side of [-1, 1]) {
      const sx = BRIDGE_X + side * 4.72;
      for (let i = 0; i <= trussCount; i++) {
        const t = i / trussCount;
        const z = THREE.MathUtils.lerp(BRIDGE_Z0, BRIDGE_Z1, t);
        const y = bridgeY(t) + 0.30;
        const archH = 1.25 + Math.sin(t * Math.PI) * 2.55;
        // Вертикальная стойка
        steelParts.push({
          pos: [sx, y + archH * 0.5, z],
          scale: [0.18, archH, 0.18],
          rot: [0, 0, 0]
        });

        if (i < trussCount) {
          const tNext = (i + 1) / trussCount;
          const zNext = THREE.MathUtils.lerp(BRIDGE_Z0, BRIDGE_Z1, tNext);
          const yNext = bridgeY(tNext) + 0.30;
          const archHNext = 1.25 + Math.sin(tNext * Math.PI) * 2.55;
          const dz = zNext - z;

          // Верхний пояс арки
          const topDy = (yNext + archHNext) - (y + archH);
          steelParts.push({
            pos: [sx, (y + archH + yNext + archHNext) * 0.5, (z + zNext) * 0.5],
            scale: [0.22, 0.22, Math.hypot(dz, topDy) + 0.1],
            rot: [Math.atan2(topDy, -dz), 0, 0]
          });
          // Перила
          const railDy = yNext - y;
          steelParts.push({
            pos: [sx, (y + yNext) * 0.5 + 1.08, (z + zNext) * 0.5],
            scale: [0.12, 0.10, Math.hypot(dz, railDy) + 0.05],
            rot: [Math.atan2(railDy, -dz), 0, 0]
          });
          // Диагональный раскос
          const diagDy = (i % 2 === 0) ? (yNext + archHNext) - y : yNext - (y + archH);
          const diagMidY = (i % 2 === 0) ? (y + yNext + archHNext) * 0.5 : (y + archH + yNext) * 0.5;
          steelParts.push({
            pos: [sx, diagMidY, (z + zNext) * 0.5],
            scale: [0.12, 0.12, Math.hypot(dz, diagDy)],
            rot: [Math.atan2(diagDy, -dz), 0, 0]
          });
        }
      }
    }

    const steelInst = new THREE.InstancedMesh(unitBox, steelMat, steelParts.length);
    steelParts.forEach((p, i) => {
      dummy.position.set(p.pos[0], p.pos[1], p.pos[2]);
      dummy.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      dummy.scale.set(p.scale[0], p.scale[1], p.scale[2]);
      dummy.updateMatrix();
      steelInst.setMatrixAt(i, dummy.matrix);
    });
    steelInst.instanceMatrix.needsUpdate = true;
    scene.add(steelInst);

  }

  // ------------------------------------------------------------------
  // ХИТБОКСЫ И ЗАЗОРЫ СТРОЕНИЙ (совместимо с PVO.getHighriseImpactPoint)
  // ------------------------------------------------------------------
  const highriseClearances = [];
  const highriseHitboxes = [];
  const townBounds = {
    minX: Infinity, maxX: -Infinity,
    minY: Infinity, maxY: -Infinity,
    minZ: Infinity, maxZ: -Infinity
  };

  function registerBuildingBounds(x, z, baseY, halfWidth, halfDepth, height, rot, clearanceRadius) {
    const r = Math.hypot(halfWidth, halfDepth);
    highriseClearances.push({ x, z, r: clearanceRadius === undefined ? r + 1.5 : clearanceRadius });
    highriseHitboxes.push({
      x, z, baseY, halfWidth, halfDepth, height,
      cos: Math.cos(rot),
      sin: Math.sin(rot)
    });
    townBounds.minX = Math.min(townBounds.minX, x - r);
    townBounds.maxX = Math.max(townBounds.maxX, x + r);
    townBounds.minY = Math.min(townBounds.minY, baseY);
    townBounds.maxY = Math.max(townBounds.maxY, baseY + height);
    townBounds.minZ = Math.min(townBounds.minZ, z - r);
    townBounds.maxZ = Math.max(townBounds.maxZ, z + r);
  }

  function isClearOfHighrises(x, z, pad = 6) {
    if (isOnTownSquare(x, z, pad * 0.5)) return false;
    for (let i = 0; i < highriseClearances.length; i++) {
      const b = highriseClearances[i];
      const dx = x - b.x;
      const dz = z - b.z;
      const lim = b.r + pad;
      if (dx * dx + dz * dz < lim * lim) return false;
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
      if (near > far) { const swap = near; near = far; far = swap; }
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
      if (near > far) { const swap = near; near = far; far = swap; }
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
      if (near > far) { const swap = near; near = far; far = swap; }
      entry = Math.max(entry, near);
      exit = Math.min(exit, far);
      if (entry > exit) return null;
    }

    return entry <= 1 && exit >= 0 ? entry : null;
  }

  function segmentRoundedAabbEntry(startX, startY, startZ, endX, endY, endZ, minX, maxX, minY, maxY, minZ, maxZ, radius) {
    function distanceSquaredAt(t) {
      const x = THREE.MathUtils.clamp(startX + (endX - startX) * t, minX, maxX);
      const y = THREE.MathUtils.clamp(startY + (endY - startY) * t, minY, maxY);
      const z = THREE.MathUtils.clamp(startZ + (endZ - startZ) * t, minZ, maxZ);
      const dx = startX + (endX - startX) * t - x;
      const dy = startY + (endY - startY) * t - y;
      const dz = startZ + (endZ - startZ) * t - z;
      return dx * dx + dy * dy + dz * dz;
    }

    const radiusSquared = radius * radius;
    if (distanceSquaredAt(0) <= radiusSquared) return 0;

    let low = 0;
    let high = 1;
    for (let i = 0; i < 24; i++) {
      const left = (2 * low + high) / 3;
      const right = (low + 2 * high) / 3;
      if (distanceSquaredAt(left) <= distanceSquaredAt(right)) high = right;
      else low = left;
    }

    const closestT = (low + high) * 0.5;
    if (distanceSquaredAt(closestT) > radiusSquared) return null;

    low = 0;
    high = closestT;
    for (let i = 0; i < 20; i++) {
      const middle = (low + high) * 0.5;
      if (distanceSquaredAt(middle) <= radiusSquared) high = middle;
      else low = middle;
    }
    return high;
  }

  PVO.getHighriseImpactPoint = function (start, end, radius = 1.8) {
    if (!highriseHitboxes.length) return null;

    // Быстрая отсечка по общему габариту всех строений (экономит CPU на каждом кадре)
    if (
      segmentAabbEntry(
        start.x, start.y, start.z, end.x, end.y, end.z,
        townBounds.minX - radius, townBounds.maxX + radius,
        townBounds.minY - radius, townBounds.maxY + radius,
        townBounds.minZ - radius, townBounds.maxZ + radius
      ) === null
    ) {
      return null;
    }

    let earliestHit = Infinity;
    for (let i = 0; i < highriseHitboxes.length; i++) {
      const building = highriseHitboxes[i];
      const startX = start.x - building.x;
      const startZ = start.z - building.z;
      const endX = end.x - building.x;
      const endZ = end.z - building.z;
      const localStartX = startX * building.cos - startZ * building.sin;
      const localStartZ = startX * building.sin + startZ * building.cos;
      const localEndX = endX * building.cos - endZ * building.sin;
      const localEndZ = endX * building.sin + endZ * building.cos;
      const broadEntry = segmentAabbEntry(
        localStartX, start.y - building.baseY, localStartZ,
        localEndX, end.y - building.baseY, localEndZ,
        -building.halfWidth - radius, building.halfWidth + radius,
        -radius, building.height + radius,
        -building.halfDepth - radius, building.halfDepth + radius
      );
      if (broadEntry === null || broadEntry >= earliestHit) continue;

      const entry = segmentRoundedAabbEntry(
        localStartX, start.y - building.baseY, localStartZ,
        localEndX, end.y - building.baseY, localEndZ,
        -building.halfWidth, building.halfWidth,
        0, building.height,
        -building.halfDepth, building.halfDepth,
        radius
      );
      if (entry !== null && entry < earliestHit) earliestHit = entry;
    }

    return Number.isFinite(earliestHit) ? start.clone().lerp(end, earliestHit) : null;
  };

  PVO.getPickupBuildingImpactPoint = function (
    start,
    end,
    heading,
    halfLength = 2.9,
    halfWidth = 1.15,
    halfHeight = 1.2
  ) {
    if (!highriseHitboxes.length) return null;

    const broadRadius = Math.hypot(halfLength, halfWidth);
    if (
      segmentAabbEntry(
        start.x, start.y, start.z, end.x, end.y, end.z,
        townBounds.minX - broadRadius, townBounds.maxX + broadRadius,
        townBounds.minY - halfHeight, townBounds.maxY + halfHeight,
        townBounds.minZ - broadRadius, townBounds.maxZ + broadRadius
      ) === null
    ) {
      return null;
    }

    let earliestHit = Infinity;
    for (let i = 0; i < highriseHitboxes.length; i++) {
      const building = highriseHitboxes[i];
      const relativeHeading = heading - Math.atan2(building.sin, building.cos);
      const sinHeading = Math.abs(Math.sin(relativeHeading));
      const cosHeading = Math.abs(Math.cos(relativeHeading));
      const extentX = halfLength * sinHeading + halfWidth * cosHeading;
      const extentZ = halfLength * cosHeading + halfWidth * sinHeading;
      const startX = start.x - building.x;
      const startZ = start.z - building.z;
      const endX = end.x - building.x;
      const endZ = end.z - building.z;
      const entry = segmentAabbEntry(
        startX * building.cos - startZ * building.sin,
        start.y - building.baseY,
        startX * building.sin + startZ * building.cos,
        endX * building.cos - endZ * building.sin,
        end.y - building.baseY,
        endX * building.sin + endZ * building.cos,
        -building.halfWidth - extentX,
        building.halfWidth + extentX,
        -halfHeight,
        building.height + halfHeight,
        -building.halfDepth - extentZ,
        building.halfDepth + extentZ
      );
      if (entry !== null && entry < earliestHit) earliestHit = entry;
    }

    return Number.isFinite(earliestHit) ? start.clone().lerp(end, earliestHit) : null;
  };

  // ------------------------------------------------------------------
  // ЧЕТЫРЁХСКАТНАЯ ВАЛЬМОВАЯ КРЫША (единичный меш для инстансинга)
  // ------------------------------------------------------------------
  function createHipRoofGeometry() {
    const fl = [-0.55, 0,  0.55];
    const fr = [ 0.55, 0,  0.55];
    const br = [ 0.55, 0, -0.55];
    const bl = [-0.55, 0, -0.55];
    const rl = [-0.27, 1,  0.00];
    const rr = [ 0.27, 1,  0.00];

    const pos = [];
    const uv = [];
    function tri(a, b, c, ua, ub, uc) {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    }

    // Передний скат (+Z)
    tri(fl, fr, rr, [0, 0], [1, 0], [0.76, 1]);
    tri(fl, rr, rl, [0, 0], [0.76, 1], [0.24, 1]);
    // Задний скат (-Z)
    tri(br, bl, rl, [0, 0], [1, 0], [0.76, 1]);
    tri(br, rl, rr, [0, 0], [0.76, 1], [0.24, 1]);
    // Правый скат (+X)
    tri(fr, br, rr, [0, 0], [1, 0], [0.5, 1]);
    // Левый скат (-X)
    tri(bl, fl, rl, [0, 0], [1, 0], [0.5, 1]);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  // ------------------------------------------------------------------
  // НЕБОЛЬШОЙ ГОРОДОК + ПРИГОРОДНЫЕ ДОМИКИ + ОРИЕНТИРЫ
  // ------------------------------------------------------------------
  function createTown(scene, wTex) {
    highriseClearances.length = 0;
    highriseHitboxes.length = 0;
    townBounds.minX = townBounds.minY = townBounds.minZ = Infinity;
    townBounds.maxX = townBounds.maxY = townBounds.maxZ = -Infinity;

    // Бакеты по типу текстуры фасада (по 1 InstancedMesh на тип)
    const wallBuckets = {
      cottageBrick: [],
      cottageWood: [],
      panelBlock: [],
      brickApt: [],
      shopFront: [],
      civicStone: [],
      industrialMetal: [],
      towerA: [],
      towerB: [],
      towerC: []
    };
    const hipRoofs = [];
    const flatRoofs = [];
    const plinths = [];
    const chimneys = [];

    const roofColors = [
      new THREE.Color(0x8a3f33), // терракота
      new THREE.Color(0x46525e), // графитовый сланец
      new THREE.Color(0x3a5443), // хвойный металл
      new THREE.Color(0x6e4f3d), // тёплый шоколад
      new THREE.Color(0x5b616a)  // серый шифер
    ];

    function addBuilding(cfg) {
      const {
        x, z, w, h, d, type,
        rot = 0,
        roof = 'flat',
        roofH = 3.2,
        tint = 0xffffff,
        roofTint = null,
        chimney = false
      } = cfg;

      const groundY = PVO.getTerrainHeight(x, z);
      const sink = 2.6;
      const baseY = groundY - sink;
      const totalWallH = h + sink;

      wallBuckets[type].push({
        x, y: baseY + totalWallH * 0.5, z,
        w, h: totalWallH, d, rot,
        col: new THREE.Color(tint)
      });

      // Небольшой фундамент/цоколь
      plinths.push({
        x, y: groundY - 0.8, z,
        w: w + 0.9, h: 2.2, d: d + 0.9, rot,
        col: new THREE.Color(0x525760)
      });

      let fullH = h;
      if (roof === 'hip') {
        const rCol = roofTint ? new THREE.Color(roofTint) : roofColors[Math.floor(randTown() * roofColors.length)];
        hipRoofs.push({
          x, y: groundY + h - 0.05, z,
          w, h: roofH, d, rot,
          col: rCol
        });
        fullH += roofH;

        if (chimney) {
          const ox = w * 0.24 * Math.cos(rot) - d * 0.16 * Math.sin(rot);
          const oz = -w * 0.24 * Math.sin(rot) - d * 0.16 * Math.cos(rot);
          chimneys.push({
            x: x + ox, y: groundY + h + roofH * 0.62, z: z + oz,
            w: 0.95, h: roofH * 0.72 + 0.8, d: 0.95, rot,
            col: new THREE.Color(0x7d4c3e)
          });
        }
      } else {
        const rH = h > 25 ? 1.8 : 1.0;
        flatRoofs.push({
          x, y: groundY + h + rH * 0.5 - 0.05, z,
          w: w + 0.35, h: rH, d: d + 0.35, rot,
          col: new THREE.Color(0xdbe2ea)
        });
        fullH += rH;
      }

      registerBuildingBounds(x, z, groundY, w * 0.5, d * 0.5, fullH, rot);
    }

    // --- 1. ЗАГОРОДНЫЙ ПРИГОРОД (южный берег реки, до моста — создаёт плавный переход «за городом») ---
    const outskirts = [
      { x: -34, z: -64, w: 10, h: 5.5, d: 8,  type: 'cottageWood',  rot:  0.18, roof: 'hip', roofH: 3.1, tint: 0xf0e4d2, chimney: true },
      { x: -52, z: -76, w: 11, h: 6.0, d: 9,  type: 'cottageBrick', rot: -0.14, roof: 'hip', roofH: 3.3, tint: 0xeedcd4, chimney: true },
      { x: -24, z: -84, w: 9,  h: 5.2, d: 8,  type: 'cottageWood',  rot:  0.08, roof: 'hip', roofH: 2.8, tint: 0xdbe6dc, chimney: true },
      { x: -72, z: -72, w: 10, h: 5.4, d: 8,  type: 'cottageBrick', rot:  0.26, roof: 'hip', roofH: 3.0, tint: 0xf5e8da, chimney: true },
      { x:  44, z: -62, w: 11, h: 5.8, d: 9,  type: 'cottageBrick', rot: -0.22, roof: 'hip', roofH: 3.2, tint: 0xf4e4d6, chimney: true },
      { x:  64, z: -76, w: 10, h: 5.4, d: 8,  type: 'cottageWood',  rot:  0.12, roof: 'hip', roofH: 2.9, tint: 0xe9dfc8, chimney: true },
      { x:  38, z: -80, w: 9,  h: 5.0, d: 7,  type: 'cottageWood',  rot: -0.06, roof: 'hip', roofH: 2.7, tint: 0xf2ebe0, chimney: true },
      { x:  86, z: -70, w: 12, h: 5.5, d: 9,  type: 'industrialMetal', rot: -0.18, roof: 'hip', roofH: 2.4, tint: 0xdce4ec }
    ];
    outskirts.forEach(addBuilding);

    // --- 2. НАБЕРЕЖНАЯ И ПЕРВАЯ ЛИНИЯ ГОРОДКА (z = -178..-224) ---
    const row1 = [
      // Западная набережная (уютные домики)
      { x: -120, z: -184, w: 11, h: 6.2, d: 9,  type: 'cottageBrick', rot:  0.05, roof: 'hip', roofH: 3.2, tint: 0xf4e4d8, chimney: true },
      { x: -100, z: -186, w: 10, h: 5.8, d: 9,  type: 'cottageWood',  rot: -0.04, roof: 'hip', roofH: 3.0, tint: 0xe8e2d2, chimney: true },
      { x: -118, z: -208, w: 12, h: 6.5, d: 10, type: 'cottageWood',  rot:  0.08, roof: 'hip', roofH: 3.3, tint: 0xdde5e0, chimney: true },
      { x:  -96, z: -212, w: 13, h: 8.5, d: 10, type: 'cottageBrick', rot: -0.03, roof: 'hip', roofH: 3.4, tint: 0xf0dcd0, chimney: true },

      // Внутренний западный квартал (таунхаусы, магазины вдоль главной улицы)
      { x: -58, z: -184, w: 14, h: 8.0,  d: 10, type: 'cottageBrick', rot: 0.0,  roof: 'hip', roofH: 3.4, tint: 0xf2e4d8, chimney: true },
      { x: -36, z: -184, w: 15, h: 9.0,  d: 10, type: 'shopFront',    rot: 0.0,  roof: 'hip', roofH: 3.2, tint: 0xf8f3ea },
      { x:  -6, z: -184, w: 14, h: 9.5,  d: 11, type: 'shopFront',    rot: 0.0,  roof: 'hip', roofH: 3.3, tint: 0xf2ece2 },
      { x: -56, z: -214, w: 18, h: 12.5, d: 12, type: 'brickApt',     rot: 0.0,  roof: 'hip', roofH: 3.6, tint: 0xf0e0d0 },

      // Внутренний восточный квартал (за центральной площадью)
      { x:  32, z: -184, w: 14, h: 8.8,  d: 10, type: 'shopFront',    rot: 0.0,  roof: 'hip', roofH: 3.1, tint: 0xf6efe4 },
      { x:  58, z: -184, w: 13, h: 7.5,  d: 10, type: 'cottageBrick', rot: 0.04, roof: 'hip', roofH: 3.2, tint: 0xeee0d2, chimney: true },
      { x:  78, z: -186, w: 12, h: 6.8,  d: 9,  type: 'cottageWood',  rot: -0.05, roof: 'hip', roofH: 3.0, tint: 0xe6e4d8, chimney: true },
      { x:  72, z: -212, w: 18, h: 11.5, d: 13, type: 'shopFront',    rot: Math.PI * 0.5, roof: 'flat', tint: 0xeee8dc },

      // Восточная окраина набережной
      { x: 112, z: -184, w: 11, h: 6.2, d: 9,  type: 'cottageWood',  rot:  0.06, roof: 'hip', roofH: 3.0, tint: 0xebe2d0, chimney: true },
      { x: 144, z: -186, w: 12, h: 6.5, d: 9,  type: 'cottageBrick', rot: -0.08, roof: 'hip', roofH: 3.2, tint: 0xf0dcd0, chimney: true },
      { x: 118, z: -214, w: 15, h: 8.0, d: 11, type: 'cottageBrick', rot:  0.02, roof: 'hip', roofH: 3.1, tint: 0xe8ded4 },
      { x: 152, z: -214, w: 20, h: 9.0, d: 14, type: 'industrialMetal', rot: 0.0, roof: 'hip', roofH: 2.8, tint: 0xd4dde6 }
    ];
    row1.forEach(addBuilding);

    // --- 3. СРЕДНИЙ КВАРТАЛ ГОРОДА: 4–5 этажные дома, ДК, магазины, промзона (z = -246..-292) ---
    const row2 = [
      // Западный массив
      { x: -134, z: -254, w: 18, h: 15.0, d: 12, type: 'panelBlock', rot:  0.02, roof: 'flat', tint: 0xe6edf2 },
      { x: -102, z: -256, w: 20, h: 16.5, d: 12, type: 'brickApt',   rot:  0.0,  roof: 'flat', tint: 0xf5e5d4 },
      { x: -124, z: -282, w: 22, h: 17.5, d: 13, type: 'panelBlock', rot: -0.03, roof: 'flat', tint: 0xf0eadc },
      { x:  -96, z: -284, w: 16, h: 14.0, d: 12, type: 'brickApt',   rot:  0.0,  roof: 'hip',  roofH: 3.4, tint: 0xecd8c8 },

      // Центрально-западный квартал
      { x: -54, z: -252, w: 22, h: 17.0, d: 13, type: 'brickApt',   rot: 0.0, roof: 'flat', tint: 0xf4e4d6 },
      { x: -14, z: -250, w: 20, h: 11.5, d: 13, type: 'shopFront',  rot: 0.0, roof: 'flat', tint: 0xf8f3eb },
      { x: -50, z: -282, w: 24, h: 19.0, d: 13, type: 'panelBlock', rot: 0.0, roof: 'flat', tint: 0xe4edf4 },
      { x: -14, z: -280, w: 22, h: 18.0, d: 13, type: 'brickApt',   rot: 0.0, roof: 'flat', tint: 0xf2dfc8 },

      // Центрально-восточный квартал
      { x:  36, z: -252, w: 22, h: 13.5, d: 14, type: 'civicStone', rot: 0.0, roof: 'hip',  roofH: 4.2, tint: 0xf8f2e6, roofTint: 0x3b5446 },
      { x:  72, z: -252, w: 20, h: 16.5, d: 13, type: 'brickApt',   rot: 0.0, roof: 'flat', tint: 0xf0ded0 },
      { x:  38, z: -282, w: 24, h: 19.5, d: 13, type: 'panelBlock', rot: 0.0, roof: 'flat', tint: 0xedf0e6 },
      { x:  74, z: -282, w: 20, h: 18.0, d: 13, type: 'panelBlock', rot: 0.0, roof: 'flat', tint: 0xe4ecf2 },

      // Восточная промзона / депо
      { x: 124, z: -254, w: 24, h: 9.5,  d: 15, type: 'industrialMetal', rot: 0.0,  roof: 'hip', roofH: 3.0, tint: 0xd0dae2 },
      { x: 158, z: -256, w: 22, h: 10.5, d: 16, type: 'industrialMetal', rot: -0.05, roof: 'hip', roofH: 3.2, tint: 0xdce2e8 },
      { x: 132, z: -282, w: 26, h: 11.0, d: 14, type: 'industrialMetal', rot: 0.02, roof: 'flat', tint: 0xcbd5de }
    ];
    row2.forEach(addBuilding);

    // --- 4. СЕВЕРНЫЙ КВАРТАЛ И ГОРИЗОНТ ГОРОДА: современные многоэтажки (z = -316..-368) ---
    const skyline = [
      // Западное крыло
      { x: -124, z: -322, w: 22, h: 24, d: 14, type: 'panelBlock', rot:  0.04, roof: 'flat', tint: 0xe5ecf2 },
      { x:  -92, z: -332, w: 22, h: 36, d: 18, type: 'towerB',     rot:  0.06, roof: 'flat', tint: 0xf4eee6 },
      { x:  -56, z: -324, w: 24, h: 32, d: 18, type: 'towerA',     rot:  0.02, roof: 'flat', tint: 0xebf2f8 },
      { x:  -70, z: -358, w: 26, h: 48, d: 22, type: 'towerC',     rot:  0.08, roof: 'flat', tint: 0xe2eaf2 },

      // Центральная группа (обрамляет главную улицу на горизонте)
      { x: -20, z: -326, w: 22, h: 42, d: 19, type: 'towerB', rot:  0.0,  roof: 'flat', tint: 0xf6f0e6 },
      { x: -34, z: -360, w: 26, h: 58, d: 22, type: 'towerA', rot:  0.05, roof: 'flat', tint: 0xeef4fa },
      { x:  42, z: -326, w: 24, h: 44, d: 20, type: 'towerA', rot:  0.0,  roof: 'flat', tint: 0xeaf2f8 },
      { x:  58, z: -360, w: 28, h: 64, d: 24, type: 'towerB', rot: -0.05, roof: 'flat', tint: 0xf5efe6 },
      { x:  14, z: -368, w: 24, h: 52, d: 20, type: 'towerC', rot:  0.0,  roof: 'flat', tint: 0xe4ecf4 },

      // Восточное крыло (плавный спуск к лесистым холмам)
      { x:  88, z: -324, w: 22, h: 34, d: 18, type: 'towerC',     rot: -0.04, roof: 'flat', tint: 0xe6edf4 },
      { x: 106, z: -354, w: 24, h: 46, d: 20, type: 'towerA',     rot: -0.08, roof: 'flat', tint: 0xeef4fa },
      { x: 128, z: -324, w: 22, h: 25, d: 14, type: 'panelBlock', rot: -0.04, roof: 'flat', tint: 0xedeae2 },
      { x: 152, z: -342, w: 20, h: 30, d: 16, type: 'towerB',     rot: -0.10, roof: 'flat', tint: 0xf0eae0 }
    ];
    skyline.forEach(addBuilding);

    // Сборка всех стен по типам в InstancedMesh (1 draw call на тип текстуры)
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const dummy = new THREE.Object3D();

    Object.keys(wallBuckets).forEach((type) => {
      const items = wallBuckets[type];
      if (!items.length) return;
      const isGlass = type === 'towerA' || type === 'towerB' || type === 'towerC';
      const mat = new THREE.MeshStandardMaterial({
        map: wTex[type],
        color: 0xffffff,
        roughness: isGlass ? 0.56 : 0.86,
        metalness: isGlass ? 0.22 : (type === 'industrialMetal' ? 0.35 : 0.05)
      });
      const inst = new THREE.InstancedMesh(unitBox, mat, items.length);
      items.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rot, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, b.col);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      scene.add(inst);
    });

    // Сборка скатных крыш (1 draw call)
    if (hipRoofs.length) {
      const hipGeo = createHipRoofGeometry();
      const hipMat = addSnowDust(new THREE.MeshStandardMaterial({
        map: wTex.pitchedRoofTex,
        color: 0xffffff,
        roughness: 0.84,
        metalness: 0.08
      }), 0.72, 0.30, 0.22);
      const inst = new THREE.InstancedMesh(hipGeo, hipMat, hipRoofs.length);
      hipRoofs.forEach((r, i) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0, r.rot, 0);
        dummy.scale.set(r.w, r.h, r.d);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, r.col);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      scene.add(inst);
    }

    // Сборка плоских крыш (1 draw call)
    if (flatRoofs.length) {
      const flatMat = addSnowDust(new THREE.MeshStandardMaterial({
        map: wTex.highriseRoofTex,
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.10
      }), 0.76, 0.42, 0.14);
      const inst = new THREE.InstancedMesh(unitBox, flatMat, flatRoofs.length);
      flatRoofs.forEach((r, i) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0, r.rot, 0);
        dummy.scale.set(r.w, r.h, r.d);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, r.col);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      scene.add(inst);
    }

    // Цоколи и дымоходы (2 draw calls)
    function addBoxBatch(list, mat) {
      if (!list.length) return;
      const inst = new THREE.InstancedMesh(unitBox, mat, list.length);
      list.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rot, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, b.col);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      scene.add(inst);
    }

    addBoxBatch(plinths, addSnowDust(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), 0.55, 0.45, 0.25));
    addBoxBatch(chimneys, addSnowDust(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), 0.70, 0.45, 0.6));

    // --- 5. ЗНАКОВЫЕ ОРИЕНТИРЫ ГОРОДКА ---
    createTownLandmarks(scene, wTex);
  }

  function createTownLandmarks(scene, wTex) {
    // A. Ратуша с часовой башней у главного перекрёстка (-16, -214)
    {
      const tx = -16, tz = -214;
      const gy = PVO.getTerrainHeight(tx, tz);
      const grp = new THREE.Group();
      grp.position.set(tx, gy, tz);

      const stoneMat = new THREE.MeshStandardMaterial({ map: wTex.civicStone, roughness: 0.84, metalness: 0.05 });
      const spireMat = addSnowDust(new THREE.MeshStandardMaterial({ color: 0x344c44, roughness: 0.62, metalness: 0.35 }), 0.62, 0.36, 0.35);

      const structure = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stoneMat, 2);
      const structureTransform = new THREE.Object3D();
      [
        { position: [0, 5.0, 0], scale: [20, 12.5, 13] },
        { position: [0, 11.5, 0.8], scale: [6.2, 23.0, 6.2] }
      ].forEach((part, index) => {
        structureTransform.position.set(...part.position);
        structureTransform.scale.set(...part.scale);
        structureTransform.updateMatrix();
        structure.setMatrixAt(index, structureTransform.matrix);
      });
      structure.instanceMatrix.needsUpdate = true;
      grp.add(structure);

      const hallRoof = new THREE.Mesh(createHipRoofGeometry(), spireMat);
      hallRoof.scale.set(20, 3.6, 13);
      hallRoof.position.y = 11.2;
      grp.add(hallRoof);

      // Светящиеся циферблаты на 4 стороны башни
      const clockMat = new THREE.MeshBasicMaterial({ map: wTex.clockFaceTex });
      const clockGeo = new THREE.PlaneGeometry(3.4, 3.4);
      const clockFaces = new THREE.InstancedMesh(clockGeo, clockMat, 4);
      const clockTransform = new THREE.Object3D();
      [
        [0, 0, 3.16, 0],
        [0, 0, -3.16, Math.PI],
        [3.16, 0, 0, Math.PI * 0.5],
        [-3.16, 0, 0, -Math.PI * 0.5]
      ].forEach(([ox, oy, oz, ry], index) => {
        clockTransform.position.set(ox, 19.2 + oy, 0.8 + oz);
        clockTransform.rotation.y = ry;
        clockTransform.updateMatrix();
        clockFaces.setMatrixAt(index, clockTransform.matrix);
      });
      clockFaces.instanceMatrix.needsUpdate = true;
      grp.add(clockFaces);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(4.3, 10.5, 4), spireMat);
      spire.position.set(0, 28.2, 0.8);
      spire.rotation.y = Math.PI * 0.25;
      grp.add(spire);

      scene.add(grp);
      registerBuildingBounds(tx, tz, gy - 1.5, 10.5, 7.2, 34.5, 0);
    }

    // B. Центральная площадь с городской новогодней ёлкой (38, -212)
    {
      const sx = 38, sz = -212;
      const gy = PVO.getTerrainHeight(sx, sz);

      const plaza = new THREE.Mesh(
        new THREE.BoxGeometry(30, 0.7, 24),
        addSnowDust(new THREE.MeshStandardMaterial({ color: 0x8e949c, roughness: 0.90 }), 0.52, 0.45, 0.20)
      );
      plaza.position.set(sx, gy - 0.12, sz);
      scene.add(plaza);

      // Городская ёлка
      const treeGrp = new THREE.Group();
      treeGrp.position.set(sx, gy + 0.15, sz);
      const needles = addSnowDust(new THREE.MeshLambertMaterial({
        map: wTex.foliageDiff, side: THREE.DoubleSide, vertexColors: true
      }), 0.65, 0.28, 0.35);
      const treeCrown = new THREE.Mesh(spruce(false, randTown), needles);
      treeCrown.scale.setScalar(1.25);
      treeGrp.add(treeCrown);

      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe078 })
      );
      star.position.y = 17.8;
      treeGrp.add(star);

      // Золотые светящиеся кольца гирлянд вокруг городской ёлки (дёшево и заметно издалека)
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd16e });
      [4.5, 7.6, 10.6, 13.4].forEach((ry, idx) => {
        const rad = 3.4 - idx * 0.72;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.11, 5, 16), ringMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = ry;
        treeGrp.add(ring);
      });
      scene.add(treeGrp);

    }

    // C. Старая водонапорная башня на восточной окраине (126, -194)
    {
      const wx = 126, wz = -194;
      const gy = PVO.getTerrainHeight(wx, wz);
      const grp = new THREE.Group();
      grp.position.set(wx, gy, wz);

      const brickMat = new THREE.MeshStandardMaterial({ map: wTex.cottageBrick, roughness: 0.88 });
      const tankMat = addSnowDust(new THREE.MeshStandardMaterial({ color: 0x5c6873, roughness: 0.72, metalness: 0.25 }), 0.45, 0.45, 0.4);
      const capMat = addSnowDust(new THREE.MeshStandardMaterial({ color: 0x454e56, roughness: 0.78 }), 0.75, 0.30, 0.35);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.1, 16.5, 8), brickMat);
      shaft.position.y = 7.2;
      grp.add(shaft);

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.4, 6.2, 10), tankMat);
      tank.position.y = 18.0;
      grp.add(tank);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.6, 10), capMat);
      roof.position.y = 22.8;
      grp.add(roof);

      scene.add(grp);
      registerBuildingBounds(wx, wz, gy - 1.5, 4.2, 4.2, 25.0, 0);
    }

    // D. Пригородная автобусная остановка и знак въезда перед мостом (20.2, -74)
    {
      const bx = 19.6, bz = -74.0;
      const gy = PVO.getTerrainHeight(bx, bz);
      const grp = new THREE.Group();
      grp.position.set(bx, gy, bz);

      const metalMat = addSnowDust(new THREE.MeshStandardMaterial({ color: 0x3b5870, roughness: 0.65, metalness: 0.4 }), 0.68, 0.40, 0.7);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 4.6), metalMat);
      backWall.position.set(1.1, 1.25, 0);
      grp.add(backWall);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 5.0), metalMat);
      roof.position.set(0.2, 2.55, 0);
      grp.add(roof);

      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.14, 3.6),
        new THREE.MeshStandardMaterial({ color: 0x7a5638, roughness: 0.9 })
      );
      bench.position.set(0.6, 0.55, 0);
      grp.add(bench);

      // Въездной указатель рядом с остановкой
      const signX = bx - 1.6;
      const signZ = bz - 3.5;
      const signBaseY = PVO.getTerrainHeight(signX, signZ) - gy;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 6), metalMat);
      post.position.set(-1.6, signBaseY + 1.55, -3.5);
      grp.add(post);

      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.72, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.6 })
      );
      signBoard.position.set(-1.6, signBaseY + 2.75, -3.5);
      grp.add(signBoard);

      scene.add(grp);
      registerBuildingBounds(
        bx, bz, gy - 0.2, 2.8, 4.7,
        Math.max(3.5, signBaseY + 3.4), 0, 5.5
      );
    }

    // E. Телевышка / радиомачта на восточной окраине (192, -242)
    {
      const tx = 192, tz = -242;
      const ty = PVO.getTerrainHeight(tx, tz);
      const towerGroup = new THREE.Group();
      towerGroup.position.set(tx, ty, tz);

      const towerMat = new THREE.MeshStandardMaterial({ color: 0x5c6064, roughness: 0.6, metalness: 0.7 });
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.92, 42, 4), towerMat);
      mast.position.y = 21;
      towerGroup.add(mast);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff2a1a })
      );
      beacon.position.y = 42.5;
      towerGroup.add(beacon);
      scene.add(towerGroup);
      registerBuildingBounds(tx, tz, ty - 1.5, 1.1, 1.1, 44.5, 0, 6);
    }
  }

  // ------------------------------------------------------------------
  // ОГНЕВАЯ ПОЗИЦИЯ НА ХОЛМЕ ЗА ГОРОДОМ
  // ------------------------------------------------------------------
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
    bagInst.castShadow = false;
    bagInst.receiveShadow = false;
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
    const crateInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      crateMat,
      cratePositions.length
    );
    crateInst.castShadow = false;
    crateInst.receiveShadow = false;
    cratePositions.forEach((c, index) => {
      const y = PVO.getTerrainHeight(c.x, c.z) + c.h * 0.5 + (c.yOff || 0);
      dummy.position.set(c.x, y, c.z);
      dummy.rotation.set(0, c.ry, 0);
      dummy.scale.set(c.w, c.h, c.d);
      dummy.updateMatrix();
      crateInst.setMatrixAt(index, dummy.matrix);
    });
    crateInst.instanceMatrix.needsUpdate = true;
    scene.add(crateInst);

    const drumMat = addSnowDust(new THREE.MeshStandardMaterial({
      color: 0x35452e, roughness: 0.55, metalness: 0.45
    }), 0.58, 0.45, 1.2);
    const drumGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16);
    const drumInst = new THREE.InstancedMesh(drumGeo, drumMat, 2);
    drumInst.castShadow = false;
    drumInst.receiveShadow = false;
    [[5.9, -3.1], [6.55, -3.25]].forEach(([dx, dz], index) => {
      dummy.position.set(dx, PVO.getTerrainHeight(dx, dz) + 0.44, dz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      drumInst.setMatrixAt(index, dummy.matrix);
    });
    drumInst.instanceMatrix.needsUpdate = true;
    scene.add(drumInst);
  }

  // ------------------------------------------------------------------
  // ТРАВА, КУСТЫ, КАМНИ И ЛЕС (с обходом реки, дорог и городка)
  // ------------------------------------------------------------------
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

    const grassTex = makeWorldTex(512, 512, (ctx) => {
      for (let i = 0; i < 70; i++) {
        const x = 72 + rand() * 368, h = 125 + rand() * 345, bend = (rand() - 0.5) * 132, w = 3 + rand() * 6;
        const grad = ctx.createLinearGradient(0, 512, 0, 512 - h);
        grad.addColorStop(0, '#1b2318');
        grad.addColorStop(0.62, '#5d6e48');
        grad.addColorStop(1, i % 4 === 0 ? '#d6e2ec' : i % 7 ? '#bcc9b0' : '#d9cdb2');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x - w, 512);
        ctx.quadraticCurveTo(x - w, 512 - h * 0.72, x + bend, 512 - h);
        ctx.quadraticCurveTo(x + w, 512 - h * 0.66, x + w, 512);
        ctx.fill();
        if (i % 9 === 0) {
          ctx.beginPath();
          ctx.ellipse(x + bend, 512 - h, 4, 18, bend * 0.006, 0, tau);
          ctx.fill();
        }
      }
    });
    grassTex.wrapS = grassTex.wrapT = THREE.ClampToEdgeWrapping;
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

    const count = (PVO.isTouchDevice || getQuality() === 'low') ? 4400 : 12000;
    const grassMesh = new THREE.InstancedMesh(mergedGrassGeo, grassMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let placed = 0;

    for (let i = 0; i < count * 2.6 && placed < count; i++) {
      const r = 8 + Math.pow(rand(), 1.64) * 108;
      const a = rand() * tau;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;

      if (getRoadDistance(x, z) < 4.5) continue;
      if (isInRiver(x, z, 3.5)) continue;
      if (!isClearOfHighrises(x, z, 2.5)) continue;

      const y = PVO.getTerrainHeight(x, z);
      if (y < WATER_Y + 0.6) continue;
      dummy.position.set(x, y - 0.06, z);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      const s = 0.52 + rand() * 0.82;
      dummy.scale.set(s, s * (0.53 + rand() * 0.47), s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(placed, dummy.matrix);
      col.setRGB(0.66 + rand() * 0.30, 0.75 + rand() * 0.22, 0.70 + rand() * 0.26);
      grassMesh.setColorAt(placed, col);
      placed++;
    }
    grassMesh.count = placed;
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    grassMesh.receiveShadow = false;
    scene.add(grassMesh);

    const bushGeo = new THREE.DodecahedronGeometry(1.15, 1);
    const bushMat = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.foliageDiff,
      bumpMap: wTex.foliageBump,
      bumpScale: 0.08,
      roughness: 0.90
    }), 0.68, 0.34, 0.55);

    const bushCount = 155;
    const bushMesh = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    bushMesh.castShadow = false;
    bushMesh.receiveShadow = false;
    let bPlaced = 0;

    for (let i = 0; i < bushCount * 3 && bPlaced < bushCount; i++) {
      const r = 19 + Math.pow(rand(), 1.32) * 215;
      const a = rand() * tau;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (getRoadDistance(x, z) < 5.5) continue;
      if (isInRiver(x, z, 3.0)) continue;
      if (!isClearOfHighrises(x, z, 3.5)) continue;
      const y = PVO.getTerrainHeight(x, z);
      if (y < WATER_Y + 0.8) continue;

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

  function batch(scene, geo, mat, items, shadow = true, receiveShadow = true) {
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    const o = new THREE.Object3D();
    items.forEach(([x, y, z, sx, sy, sz, angle, color, tilt = 0], i) => {
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.rotation.set(0, angle, tilt, 'YXZ');
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.receiveShadow = receiveShadow;
    mesh.castShadow = shadow;
    scene.add(mesh);
  }

  function roughen(g, amp) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const f = 1 + amp * (Math.sin(x * 7 + y * 2) * Math.cos(z * 5 - y * 4) + 0.58 * Math.sin(z * 11 + x * 5));
      p.setXYZ(i, x * f, y * f, z * f);
    }
    g.computeVertexNormals();
    return g;
  }

  function createRocks(scene, wTex) {
    const groups = [[], [], []];
    const mat = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.rockDiff, bumpMap: wTex.rockDiff, bumpScale: 0.18, roughness: 0.96
    }), 0.70, 0.38, 0.48);

    function stone(x, z, r) {
      if (Math.hypot(x, z) < 6 || getRoadDistance(x, z) < 5.0) return;
      if (isInRiver(x, z, -1.5)) return; // разрешаем отдельные валуны прямо у кромки берега
      if (!isClearOfHighrises(x, z, 3.5)) return;
      const c = new THREE.Color().setHSL(0.07 + rand() * 0.17, 0.04 + rand() * 0.14, 0.50 + rand() * 0.42);
      groups[r < 0.26 ? 0 : r < 1 ? 1 : 2].push([
        x, PVO.getTerrainHeight(x, z) - r * 0.12, z,
        r * (1 + rand() * 0.72), r * (0.5 + rand() * 0.62), r * (0.65 + rand() * 0.6),
        rand() * tau, c, (rand() - 0.5) * 0.53
      ]);
    }

    for (let i = 0; i < 185; i++) {
      const a = rand() * tau, r = 11 + Math.pow(rand(), 1.45) * 310, x = r * Math.cos(a), z = r * Math.sin(a);
      const size = (0.37 + rand() * 2.15) * (0.39 + 0.61 * smooth(r, 11, 42));
      stone(x, z, size);
      for (let k = 0; k < 6; k++) {
        const b = rand() * tau, d = size * (1 + rand() * 2.6);
        stone(x + Math.cos(b) * d, z + Math.sin(b) * d, size * (0.06 + rand() ** 3 * 0.47));
      }
    }

    // Несколько живописных прибрежных валунов вдоль реки
    for (let i = 0; i < 42; i++) {
      const x = -220 + rand() * 440;
      if (Math.abs(x - BRIDGE_X) < 12) continue;
      const side = rand() > 0.5 ? 1 : -1;
      const z = riverCenterZ(x) + side * (riverHalfWidth(x) + 1.5 + rand() * 4.5);
      stone(x, z, 0.55 + rand() * 1.15);
    }

    groups.forEach((items, i) => batch(scene, roughen(new THREE.IcosahedronGeometry(1, i), 0.17), mat, items, i !== 0));
  }

  function spruce(detail, rng = rand) {
    const pos = [], uv = [], colors = [], idx = [];
    const layers = detail ? 10 : 6, n = detail ? 32 : 16;
    for (let l = 0; l < layers; l++) {
      const f = l / layers, r = (3.05 - 2.59 * f) * (1 + rng() * 0.12), y = 2.25 + f * 10.9, base = pos.length / 3;
      const turn = l * 2.399;
      for (let j = 0; j < 3; j++) for (let k = 0; k <= n; k++) {
        const a = (k % n) * tau / n + turn, tip = k % 2 === 0;
        const length = r * (j === 0 ? 0.01 : j === 1 ? 0.56 : tip ? 1.12 : 0.72) * (1 + 0.085 * Math.cos(5 * a));
        const height = y + (j === 0 ? 3.15 - f * 1.0 : j === 1 ? 1.13 : tip ? -0.42 : 0.22) + 0.19 * Math.cos(3 * a);
        pos.push(Math.cos(a) * length, height, Math.sin(a) * length);
        uv.push(k / n * 2, 1 - j * 0.5);
        const light = (j === 0 ? 0.38 : j === 1 ? 0.77 : 1.03) * (0.81 + 0.29 * f) * (tip ? 1 : 0.82);
        colors.push(light * 0.76, light, light * 0.90);
        if (k < n && j < 2) {
          const t = base + j * (n + 1) + k;
          idx.push(t, t + 1, t + n + 1, t + 1, t + n + 2, t + n + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setIndex(idx);
    for (const [name, data, size] of [['position', pos, 3], ['uv', uv, 2], ['color', colors, 3]]) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    }
    g.computeVertexNormals();
    return g;
  }

  function createForest(scene, wTex) {
    const bark = addSnowDust(new THREE.MeshStandardMaterial({
      map: wTex.barkDiff, bumpMap: wTex.barkBump, bumpScale: 0.09, roughness: 1
    }), 0.26, 0.58, 0.6);

    const leaves = addSnowDust(new THREE.MeshLambertMaterial({
      map: wTex.foliageDiff
    }), 0.62, 0.36, 0.45);

    const needles = addSnowDust(new THREE.MeshLambertMaterial({
      map: wTex.foliageDiff, side: THREE.DoubleSide, vertexColors: true
    }), 0.68, 0.28, 0.42);

    const trunks = [], arms = [], crowns = [[], []], firs = [[], []];
    const small = PVO.isTouchDevice || getQuality() === 'low';
    const occupied = new Set();

    function placeTree(x, z, r, forcePine) {
      const key = Math.floor(x / 6) + ',' + Math.floor(z / 6);
      if (occupied.has(key)) return;
      if (getRoadDistance(x, z) < 7.2) return;
      if (isInRiver(x, z, 5.2)) return;
      if (!isClearOfHighrises(x, z, 5.5)) return;
      // Не заслоняем прямой вид с холма на мост и центр городка
      if (z < -18 && z > -100 && Math.abs(x - mainRoadX(z)) < 16) return;

      const y = PVO.getTerrainHeight(x, z) - 0.48;
      if (y < WATER_Y + 0.9) return;
      occupied.add(key);

      const rot = rand() * tau;
      const pine = forcePine !== undefined ? forcePine : (rand() < 0.59 + 0.24 * Math.sin(x * 0.033) * Math.cos(z * 0.052));
      const s = (0.64 + rand() * 0.98) * (0.74 + 0.26 * smooth(r, 26, 59));
      const near = r < (small ? 72 : 138) ? 1 : 0;
      const wood = new THREE.Color().setRGB(0.95, 0.83, 0.73);

      trunks.push([x, y, z, s, pine ? 1.85 * s : s, s, rot, wood]);
      if (pine) {
        const tint = new THREE.Color().setRGB(0.55 + rand() * 0.30, 0.64 + rand() * 0.30, 0.72 + rand() * 0.36);
        firs[near].push([x, y, z, s, s * (0.88 + rand() * 0.28), s, rot, tint]);
      } else {
        const c = new THREE.Color().setRGB(0.70 + rand() * 0.38, 0.73 + rand() * 0.32, 0.50 + rand() * 0.36);
        crowns[near].push([x, y + 8 * s, z, s * 3.36, s * 3.15, s * 3.12, rot, c]);
        for (let k = 0; k < (near ? 5 : 3); k++) {
          const b = rot + k * 2.4, d = (1.53 + rand() * 1.28) * s, h = 5.55 + rand() * 1.95;
          const dx = Math.cos(b) * d, dz = -Math.sin(b) * d, t = (1.59 + rand() * 0.86) * s;
          crowns[near].push([x + dx, y + h * s, z + dz, t * 1.15, t, t * 0.95, b, c, (rand() - 0.5) * 0.8]);
          if (near) arms.push([x + dx * 0.5, y + (h + 3) * s * 0.5, z + dz * 0.5, s, Math.hypot(d, (h - 3) * s), s, b, wood, -Math.atan2(d, (h - 3) * s)]);
        }
      }
    }

    // Основной лес вокруг пригорода и за городком
    const total = small ? 270 : 440;
    for (let i = 0; i < total; i++) {
      const a = rand() * tau, r = 46 + Math.pow(rand(), 0.92) * 520;
      placeTree(r * Math.cos(a), r * Math.sin(a), r);
    }

    // Небольшие группы деревьев вдоль набережной и в дворах городка для уюта
    for (let i = 0; i < (small ? 26 : 44); i++) {
      const x = -175 + rand() * 355;
      if (Math.abs(x - BRIDGE_X) < 15) continue;
      const side = rand() > 0.45 ? -1 : 1;
      const z = riverCenterZ(x) + side * (riverHalfWidth(x) + 8.5 + rand() * 11.0);
      placeTree(x, z, Math.hypot(x, z), rand() < 0.65);
    }

    const trunk = new THREE.CylinderGeometry(0.18, 0.46, 6.2, 8);
    trunk.translate(0, 3.1, 0);
    batch(scene, trunk, bark, trunks, true);
    batch(scene, new THREE.CylinderGeometry(0.08, 0.22, 1, 6), bark, arms, false, false);
    for (let j = 0; j < 2; j++) {
      batch(scene, spruce(j), needles, firs[j], !!j, false);
      batch(scene, roughen(new THREE.IcosahedronGeometry(1, j ? 2 : 0), 0.18), leaves, crowns[j], !!j, false);
    }
  }

  // ------------------------------------------------------------------
  // НОВОГОДНИЙ ДЕКОР НА ПОЗИЦИИ И ПОДАРКИ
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
      color: 0xdce4ee, roughness: 0.9, metalness: 0.02
    });

    const giftPalettes = [
      { wrap: 0xb8272c, ribbon: 0xe6be4c },
      { wrap: 0x1e6b43, ribbon: 0xd93838 },
      { wrap: 0x25518c, ribbon: 0xe2e8f0 },
      { wrap: 0xc9962b, ribbon: 0xb32626 },
      { wrap: 0x6e2e5e, ribbon: 0xecd078 },
      { wrap: 0xd5dce6, ribbon: 0xba282c }
    ];
    const wrapMats = giftPalettes.map(p => new THREE.MeshStandardMaterial({ color: p.wrap, roughness: 0.48, metalness: 0.08 }));
    const ribbonMats = giftPalettes.map(p => new THREE.MeshStandardMaterial({ color: p.ribbon, roughness: 0.32, metalness: 0.55 }));

    function createGiftBox(x, z, w, h, d, ry, paletteIdx) {
      const idx = paletteIdx % giftPalettes.length;
      const g = new THREE.Group();
      const groundY = PVO.getTerrainHeight(x, z);
      g.position.set(x, groundY + h * 0.5 - 0.015, z);
      g.rotation.y = ry;

      const wrapMat = wrapMats[idx];
      const ribMat = ribbonMats[idx];

      const body = new THREE.Mesh(unitBox, wrapMat);
      body.scale.set(w, h, d);
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);

      const lidH = Math.max(0.06, h * 0.22);
      const lid = new THREE.Mesh(unitBox, wrapMat);
      lid.position.y = h * 0.5 - lidH * 0.32;
      lid.scale.set(w * 1.07, lidH, d * 1.07);
      lid.castShadow = true;
      lid.receiveShadow = true;
      g.add(lid);

      const rw = Math.min(w, d) * 0.19;
      const ribX = new THREE.Mesh(unitBox, ribMat);
      ribX.scale.set(w * 1.09, h + lidH * 0.42, rw);
      ribX.position.y = lidH * 0.10;
      g.add(ribX);

      const ribZ = new THREE.Mesh(unitBox, ribMat);
      ribZ.scale.set(rw, h + lidH * 0.42, d * 1.09);
      ribZ.position.y = lidH * 0.10;
      g.add(ribZ);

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

      const cap = new THREE.Mesh(snowCapGeo, snowCapMat);
      cap.scale.set(w * 0.58, 0.065, d * 0.52);
      cap.position.set((randNY() - 0.5) * w * 0.28, h * 0.5 + lidH * 0.18, (randNY() - 0.5) * d * 0.28);
      g.add(cap);

      scene.add(g);
    }

    const bulbPoints = [];
    const bulbPalette = [
      new THREE.Color(0xffd27a),
      new THREE.Color(0xff5252),
      new THREE.Color(0x52e59f),
      new THREE.Color(0x63c5ff)
    ];

    // Наряженная ёлка сбоку от позиции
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
    treeGrp.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 64, 0.014, 5, false),
      wireMat
    ));

    const starMesh = new THREE.Mesh(
      createStarGeometry(0.32, 0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xffd666 })
    );
    starMesh.position.set(0, 14.32 * treeScale + 0.10, 0);
    treeGrp.add(starMesh);

    const treeLight = new THREE.PointLight(0xffcf82, 1.35, 16, 1.8);
    treeLight.position.set(treeX, treeGroundY + 2.4, treeZ);
    scene.add(treeLight);

    // Гирлянды по дугам из мешков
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
        const v = new THREE.Vector3(x, PVO.getTerrainHeight(x, z) + swag, z);
        pts.push(v);
        bulbPoints.push({
          pos: v,
          col: bulbPalette[(i + aIdx) % bulbPalette.length],
          phase: i * 0.75 + aIdx * 2.1
        });
      }
      scene.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 4, false),
        wireMat
      ));
    });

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

    // Подарки под ёлкой и у ящиков
    [
      { ox:  0.85, oz:  0.65, w: 0.56, h: 0.40, d: 0.52, ry:  0.42, p: 0 },
      { ox: -0.78, oz:  0.88, w: 0.46, h: 0.36, d: 0.44, ry: -0.58, p: 2 },
      { ox:  0.22, oz:  1.16, w: 0.38, h: 0.28, d: 0.36, ry:  0.15, p: 3 },
      { ox: -1.05, oz: -0.45, w: 0.50, h: 0.34, d: 0.48, ry:  1.12, p: 1 }
    ].forEach(tg => createGiftBox(treeX + tg.ox, treeZ + tg.oz, tg.w, tg.h, tg.d, tg.ry, tg.p));

    createGiftBox(5.42, -1.78, 0.52, 0.36, 0.46,  0.35, 0);
    createGiftBox(6.02, -0.92, 0.40, 0.30, 0.38, -0.48, 3);
    createGiftBox(4.98, -2.42, 0.36, 0.26, 0.34,  0.82, 2);

    // Редкие подарки на холмах и у пригорода (с обходом реки, дорог и домов)
    let placedRare = 0;
    for (let attempt = 0; attempt < 110 && placedRare < 10; attempt++) {
      const a = randNY() * tau;
      const r = 22 + Math.pow(randNY(), 0.85) * 92;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getRoadDistance(x, z) < 5.5) continue;
      if (isInRiver(x, z, 5.0)) continue;
      if (!isClearOfHighrises(x, z, 5.0)) continue;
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

  // ------------------------------------------------------------------
  // ЛЁГКИЙ ФОНОВЫЙ СНЕГОПАД
  // ------------------------------------------------------------------
  function createSnowfall(scene, renderer) {
    const small = PVO.isTouchDevice || getQuality() === 'low';
    const count = small ? 260 : 580;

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
    const meta = new Float32Array(count * 3);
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