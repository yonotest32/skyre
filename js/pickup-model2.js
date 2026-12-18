window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  function getOrCreatePickupModel2Textures() {
    if (PVO._pickupModel2Textures) {
      return PVO._pickupModel2Textures;
    }

    const SIZE_4K = 4096;
    const TEXTURE_SIZE = PVO.isTouchDevice ? 512 : 1024;
    const TEXTURE_SCALE = TEXTURE_SIZE / SIZE_4K;
    const detailScale = PVO.isTouchDevice ? 0.25 : 1;
    const TILE = 128;

    function createTextureCanvas() {
      const canvas = document.createElement('canvas');
      canvas.width = TEXTURE_SIZE;
      canvas.height = TEXTURE_SIZE;
      const context = canvas.getContext('2d');
      context.scale(TEXTURE_SCALE, TEXTURE_SCALE);
      return { canvas, context };
    }

    function configureTex(canvas, repeatX, repeatY, isSRGB) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
      tex.anisotropy = PVO.isTouchDevice ? 1 : 4;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      if (isSRGB && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      tex.needsUpdate = true;
      return tex;
    }

    let seed = 369201;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    // 1. Тактическая матовая краска кузова (Raptor / CARC)
    const { canvas: paintDiffCanvas, context: pCtx } = createTextureCanvas();
    const { canvas: paintBumpCanvas, context: pbCtx } = createTextureCanvas();
    const { canvas: paintRoughCanvas, context: prCtx } = createTextureCanvas();

    pCtx.fillStyle = '#475046';
    pCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    pbCtx.fillStyle = '#808080';
    pbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    prCtx.fillStyle = '#b4b4b4';
    prCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let i = 0; i < 180; i++) {
      const cx = rand() * SIZE_4K;
      const cy = rand() * SIZE_4K;
      const rad = 160 + rand() * 560;
      const g = pCtx.createRadialGradient(cx, cy, rad * 0.06, cx, cy, rad);
      const isLight = rand() > 0.48;
      g.addColorStop(0, isLight ? 'rgba(104, 114, 98, 0.14)' : 'rgba(34, 39, 34, 0.16)');
      g.addColorStop(1, 'rgba(71, 80, 70, 0)');
      pCtx.fillStyle = g;
      pCtx.beginPath();
      pCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      pCtx.fill();

      const rg = prCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      rg.addColorStop(0, rand() > 0.5 ? 'rgba(215,215,215,0.14)' : 'rgba(120,120,120,0.12)');
      rg.addColorStop(1, 'rgba(180,180,180,0)');
      prCtx.fillStyle = rg;
      prCtx.beginPath();
      prCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      prCtx.fill();
    }

    const grainTile = document.createElement('canvas');
    grainTile.width = TILE;
    grainTile.height = TILE;
    const gCtx = grainTile.getContext('2d');
    const gImg = gCtx.createImageData(TILE, TILE);
    for (let i = 0; i < gImg.data.length; i += 4) {
      const flake = rand() > 0.94 ? (rand() > 0.5 ? 72 : -58) : (rand() - 0.5) * 44;
      const v = Math.max(0, Math.min(255, 128 + Math.floor(flake)));
      gImg.data[i] = v;
      gImg.data[i + 1] = v;
      gImg.data[i + 2] = v;
      gImg.data[i + 3] = 56;
    }
    gCtx.putImageData(gImg, 0, 0);
    const grainPattern = pCtx.createPattern(grainTile, 'repeat');
    pCtx.fillStyle = grainPattern;
    pCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    pbCtx.fillStyle = grainPattern;
    pbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    // Мелкие тактические царапины и потертости
    for (let i = 0; i < 420 * detailScale; i++) {
      const sx = rand() * SIZE_4K;
      const sy = rand() * SIZE_4K;
      const len = 25 + rand() * 140;
      const ang = (rand() - 0.5) * 0.7;
      pCtx.strokeStyle = rand() > 0.5 ? 'rgba(155, 162, 150, 0.14)' : 'rgba(20, 24, 20, 0.18)';
      pCtx.lineWidth = 2 + rand() * 3;
      pCtx.beginPath();
      pCtx.moveTo(sx, sy);
      pCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      pCtx.stroke();
    }

    // 2. Текстура катаной бронестали (RHA) с шероховатостью и потёртостями
    const { canvas: armorDiffCanvas, context: adCtx } = createTextureCanvas();
    const { canvas: armorBumpCanvas, context: abCtx } = createTextureCanvas();
    const { canvas: armorRoughCanvas, context: arCtx } = createTextureCanvas();

    adCtx.fillStyle = '#2f3530';
    adCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    abCtx.fillStyle = '#808080';
    abCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    arCtx.fillStyle = '#a0a0a0';
    arCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let i = 0; i < 200; i++) {
      const cx = rand() * SIZE_4K;
      const cy = rand() * SIZE_4K;
      const rad = 120 + rand() * 440;
      const g = adCtx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
      const lighter = rand() > 0.45;
      g.addColorStop(0, lighter ? 'rgba(84, 92, 86, 0.18)' : 'rgba(18, 22, 20, 0.22)');
      g.addColorStop(1, 'rgba(47, 53, 48, 0)');
      adCtx.fillStyle = g;
      adCtx.beginPath();
      adCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      adCtx.fill();

      const rg = arCtx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
      rg.addColorStop(0, lighter ? 'rgba(120,120,120,0.22)' : 'rgba(210,210,210,0.20)');
      rg.addColorStop(1, 'rgba(160,160,160,0)');
      arCtx.fillStyle = rg;
      arCtx.beginPath();
      arCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      arCtx.fill();
    }

    adCtx.fillStyle = grainPattern;
    adCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    abCtx.fillStyle = grainPattern;
    abCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    // Прокатные штрихи и сколы металла на бронеплитах
    for (let i = 0; i < 900 * detailScale; i++) {
      const x = rand() * SIZE_4K;
      const y = rand() * SIZE_4K;
      const w = 40 + rand() * 240;
      const h = 2 + rand() * 4;
      const bright = rand() > 0.65;
      adCtx.fillStyle = bright ? 'rgba(148, 156, 152, 0.09)' : 'rgba(12, 15, 14, 0.12)';
      adCtx.fillRect(x, y, w, h);
      abCtx.fillStyle = bright ? 'rgba(215, 215, 215, 0.14)' : 'rgba(40, 40, 40, 0.16)';
      abCtx.fillRect(x, y, w, h);
    }

    // 3. Внедорожный протектор шин (Mud-Terrain)
    const { canvas: tireDiffCanvas, context: tdCtx } = createTextureCanvas();
    const { canvas: tireBumpCanvas, context: tbCtx } = createTextureCanvas();

    tdCtx.fillStyle = '#0e1012';
    tdCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    tbCtx.fillStyle = '#181818';
    tbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    [820, 1520, 2570, 3270].forEach((gx) => {
      tdCtx.fillStyle = '#060708';
      tdCtx.fillRect(gx - 46, 0, 92, SIZE_4K);
      tbCtx.fillStyle = '#0a0a0a';
      tbCtx.fillRect(gx - 50, 0, 100, SIZE_4K);
    });

    const rows = 42;
    const rowH = SIZE_4K / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const shift = (r % 2) * 38;

      [
        { x: 110, w: 670 },
        { x: 865, w: 615 },
        { x: 1565, w: 965 },
        { x: 2615, w: 615 },
        { x: 3315, w: 670 }
      ].forEach((rib) => {
        tdCtx.fillStyle = '#1c1f24';
        tbCtx.fillStyle = '#f4f4f4';
        tdCtx.fillRect(rib.x, y + 7 + shift * 0.16, rib.w, rowH - 14);
        tbCtx.fillRect(rib.x, y + 7 + shift * 0.16, rib.w, rowH - 14);

        tbCtx.strokeStyle = '#202020';
        tbCtx.lineWidth = 6;
        tbCtx.beginPath();
        tbCtx.moveTo(rib.x + 20, y + rowH * 0.5);
        tbCtx.lineTo(rib.x + rib.w - 20, y + rowH * 0.5);
        tbCtx.stroke();
      });
    }

    for (let i = 0; i < 6500 * detailScale; i++) {
      const rx = rand() * SIZE_4K;
      const ry = rand() * SIZE_4K;
      const rw = 6 + rand() * 26;
      const rh = 3 + rand() * 10;
      tdCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.07)';
      tdCtx.fillRect(rx, ry, rw, rh);
      tbCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
      tbCtx.fillRect(rx, ry, rw, rh);
    }

    // 4. Стальной диск
    const { canvas: steelWheelDiffCanvas, context: swdCtx } = createTextureCanvas();
    const { canvas: steelWheelBumpCanvas, context: swbCtx } = createTextureCanvas();

    swdCtx.fillStyle = '#383e42';
    swdCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    swbCtx.fillStyle = '#808080';
    swbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let i = 0; i < 3600 * detailScale; i++) {
      const y = rand() * SIZE_4K;
      const x = rand() * SIZE_4K;
      const w = 140 + rand() * 780;
      const light = rand() > 0.5;
      swdCtx.fillStyle = light ? 'rgba(255,255,255,0.045)' : 'rgba(12,16,20,0.08)';
      swdCtx.fillRect(x, y, w, 2 + rand() * 2);
      swbCtx.fillStyle = light ? 'rgba(220,220,220,0.09)' : 'rgba(45,45,45,0.09)';
      swbCtx.fillRect(x, y, w, 2);
    }

    // 5. Рифлёное покрытие кузова
    const { canvas: bedDiffCanvas, context: bdCtx } = createTextureCanvas();
    const { canvas: bedBumpCanvas, context: bbCtx } = createTextureCanvas();

    bdCtx.fillStyle = '#171a1d';
    bdCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    bbCtx.fillStyle = '#606060';
    bbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let x = 128; x < SIZE_4K; x += 256) {
      bdCtx.fillStyle = '#252a30';
      bdCtx.fillRect(x - 42, 0, 84, SIZE_4K);
      bbCtx.fillStyle = '#e0e0e0';
      bbCtx.fillRect(x - 42, 0, 84, SIZE_4K);
    }

    for (let i = 0; i < 12000 * detailScale; i++) {
      const gx = rand() * SIZE_4K;
      const gy = rand() * SIZE_4K;
      const gs = 2 + rand() * 5;
      const bright = rand() > 0.5;
      bdCtx.fillStyle = bright ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
      bdCtx.fillRect(gx, gy, gs, gs);
      bbCtx.fillStyle = bright ? 'rgba(255,255,255,0.16)' : 'rgba(15,15,15,0.16)';
      bbCtx.fillRect(gx, gy, gs, gs);
    }

    // 6. Обивка сидений
    const { canvas: seatDiffCanvas, context: sdCtx } = createTextureCanvas();
    const { canvas: seatBumpCanvas, context: sbCtx } = createTextureCanvas();

    sdCtx.fillStyle = '#202428';
    sdCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    sbCtx.fillStyle = '#787878';
    sbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    const weaveStep = 16;
    for (let y = 0; y < SIZE_4K; y += weaveStep) {
      for (let x = 0; x < SIZE_4K; x += weaveStep) {
        const alt = ((x + y) / weaveStep) % 2 === 0;
        sdCtx.fillStyle = alt ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
        sdCtx.fillRect(x, y, weaveStep * 0.5, weaveStep * 0.5);
        sbCtx.fillStyle = alt ? '#9a9a9a' : '#585858';
        sbCtx.fillRect(x, y, weaveStep * 0.5, weaveStep * 0.5);
      }
    }

    // 7. Декаль и номер
    const decalCanvas = document.createElement('canvas');
    decalCanvas.width = 64;
    decalCanvas.height = 64;
    const dcCtx = decalCanvas.getContext('2d');
    dcCtx.clearRect(0, 0, decalCanvas.width, decalCanvas.height);

    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = 2048;
    plateCanvas.height = 512;
    const plCtx = plateCanvas.getContext('2d');
    plCtx.fillStyle = '#1c2023';
    plCtx.fillRect(0, 0, plateCanvas.width, plateCanvas.height);
    plCtx.strokeStyle = '#c8d0d6';
    plCtx.lineWidth = 14;
    plCtx.strokeRect(20, 20, plateCanvas.width - 40, plateCanvas.height - 40);
    plCtx.fillStyle = '#252a2e';
    plCtx.fillRect(46, 46, plateCanvas.width - 92, plateCanvas.height - 92);

    // 8. Поверхность земли (резервная)
    const { canvas: groundDiffCanvas, context: grCtx } = createTextureCanvas();
    const { canvas: groundBumpCanvas, context: gbCtx } = createTextureCanvas();

    grCtx.fillStyle = '#4e4944';
    grCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    gbCtx.fillStyle = '#242424';
    gbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    const stoneRows = 32;
    const stoneCols = 16;
    const sw = SIZE_4K / stoneCols;
    const sh = SIZE_4K / stoneRows;
    for (let r = 0; r < stoneRows; r++) {
      const rowOffset = (r % 2) * (sw * 0.5);
      for (let c = -1; c <= stoneCols; c++) {
        const sx = c * sw + rowOffset + 4;
        const sy = r * sh + 4;
        const tone = 105 + Math.floor((rand() - 0.5) * 34);
        grCtx.fillStyle = `rgb(${tone + 10}, ${tone + 4}, ${tone - 2})`;
        grCtx.fillRect(sx, sy, sw - 8, sh - 8);
        gbCtx.fillStyle = `rgb(${195 + Math.floor((rand() - 0.5) * 40)}, ${195}, ${195})`;
        gbCtx.fillRect(sx, sy, sw - 8, sh - 8);
      }
    }

    PVO._pickupModel2Textures = {
      paintDiff: configureTex(paintDiffCanvas, 0.5, 0.5, true),
      paintBump: configureTex(paintBumpCanvas, 0.5, 0.5, false),
      paintRough: configureTex(paintRoughCanvas, 0.5, 0.5, false),
      armorDiff: configureTex(armorDiffCanvas, 0.8, 0.8, true),
      armorBump: configureTex(armorBumpCanvas, 0.8, 0.8, false),
      armorRough: configureTex(armorRoughCanvas, 0.8, 0.8, false),
      tireDiff: configureTex(tireDiffCanvas, 1, 2, true),
      tireBump: configureTex(tireBumpCanvas, 1, 2, false),
      steelWheelDiff: configureTex(steelWheelDiffCanvas, 1, 1, true),
      steelWheelBump: configureTex(steelWheelBumpCanvas, 1, 1, false),
      bedDiff: configureTex(bedDiffCanvas, 2, 2, true),
      bedBump: configureTex(bedBumpCanvas, 2, 2, false),
      seatDiff: configureTex(seatDiffCanvas, 6, 6, true),
      seatBump: configureTex(seatBumpCanvas, 6, 6, false),
      decalTex: configureTex(decalCanvas, 1, 1, true),
      plateTex: configureTex(plateCanvas, 1, 1, true),
      groundDiff: configureTex(groundDiffCanvas, 8, 8, true),
      groundBump: configureTex(groundBumpCanvas, 8, 8, false)
    };

    return PVO._pickupModel2Textures;
  }

  function applyBoxProjectedUVs(geometry, scale) {
    if (!geometry || !geometry.attributes || !geometry.attributes.position) return geometry;
    const s = scale || 1.0;
    const pos = geometry.attributes.position;
    const norm = geometry.attributes.normal;
    const uv = new Float32Array(pos.count * 2);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      let nx = 0, ny = 1, nz = 0;
      if (norm) {
        nx = Math.abs(norm.getX(i));
        ny = Math.abs(norm.getY(i));
        nz = Math.abs(norm.getZ(i));
      }

      let u = 0, v = 0;
      if (nx >= ny && nx >= nz) {
        u = z * s;
        v = y * s;
      } else if (ny >= nx && ny >= nz) {
        u = x * s;
        v = z * s;
      } else {
        u = x * s;
        v = y * s;
      }
      uv[i * 2] = u;
      uv[i * 2 + 1] = v;
    }

    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.attributes.uv.needsUpdate = true;
    return geometry;
  }

  PVO.createPickupModel2 = function (options) {
    const {
      scene,
      baseHeight = 0,
      pickupTextures: pTex = {}
    } = options || {};

    const textures = getOrCreatePickupModel2Textures();
    const shadowSize = new THREE.Vector3();

    function finalizeMesh(mesh, uvScale) {
      if (mesh && mesh.geometry) {
        applyBoxProjectedUVs(mesh.geometry, uvScale || 0.75);
      }
      if (mesh) {
        if (mesh.geometry && !mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const bounds = mesh.geometry && mesh.geometry.boundingBox;
        if (bounds) {
          bounds.getSize(shadowSize);
          const { x, y, z } = shadowSize;
          mesh.castShadow = Math.max(x, y, z) >= 0.3 &&
            x * y + x * z + y * z >= 0.24;
        } else {
          mesh.castShadow = false;
        }
        mesh.receiveShadow = mesh.castShadow;
      }
      return mesh;
    }

    const addBox = options && options.addBox
      ? options.addBox
      : function (parent, w, h, d, mat, x, y, z, rx, ry, rz) {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          mesh.position.set(x || 0, y || 0, z || 0);
          if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
          finalizeMesh(mesh, 0.8);
          parent.add(mesh);
          return mesh;
        };

    const addCyl = options && options.addCyl
      ? options.addCyl
      : function (parent, rt, rb, h, segs, mat, x, y, z, rx, ry, rz) {
          const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs || 16), mat);
          mesh.position.set(x || 0, y || 0, z || 0);
          if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
          finalizeMesh(mesh, 1.0);
          parent.add(mesh);
          return mesh;
        };

    function addRoundedBox(parent, w, h, d, radius, mat, x, y, z, rx, ry, rz, bevelSegs) {
      const r = Math.min(radius, w * 0.42, h * 0.42, d * 0.42);
      const iw = Math.max(0.002, w - 2 * r);
      const ih = Math.max(0.002, h - 2 * r);
      const id = Math.max(0.002, d - 2 * r);

      const shape = new THREE.Shape();
      const hw = iw * 0.5;
      const hh = ih * 0.5;
      shape.moveTo(-hw, -hh);
      shape.lineTo(hw, -hh);
      shape.lineTo(hw, hh);
      shape.lineTo(-hw, hh);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: id,
        bevelEnabled: true,
        bevelThickness: r,
        bevelSize: r,
        bevelSegments: bevelSegs || 4
      });
      geo.center();

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      finalizeMesh(mesh, 0.8);
      parent.add(mesh);
      return mesh;
    }

    // Скошенная (фасонная) бронеплита для реалистичного индустриального вида
    function addBeveledArmorPlate(parent, w, h, d, mat, x, y, z, rx, ry, rz) {
      return addRoundedBox(parent, w, h, d, Math.min(0.008, w * 0.22, h * 0.22, d * 0.35), mat, x, y, z, rx, ry, rz, 1);
    }

    // Пакетная расстановка 3D шестигранных болтов (1 draw call на контейнер)
    function createBoltBatch(parent, mat) {
      const items = [];
      return {
        add(x, y, z, rx, ry, rz, scale) {
          items.push({
            x,
            y,
            z,
            rx: rx || 0,
            ry: ry || 0,
            rz: rz || 0,
            s: scale || 1
          });
        },
        addLine(x0, y0, z0, x1, y1, z1, count, rx, ry, rz, scale) {
          const n = Math.max(2, count);
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1);
            items.push({
              x: x0 + (x1 - x0) * t,
              y: y0 + (y1 - y0) * t,
              z: z0 + (z1 - z0) * t,
              rx: rx || 0,
              ry: ry || 0,
              rz: rz || 0,
              s: scale || 1
            });
          }
        },
        build() {
          if (!items.length) return null;
          const geo = new THREE.CylinderGeometry(0.011, 0.012, 0.011, 6);
          const inst = new THREE.InstancedMesh(geo, mat, items.length);
          const dummy = new THREE.Object3D();
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            dummy.position.set(it.x, it.y, it.z);
            dummy.rotation.set(it.rx, it.ry, it.rz);
            dummy.scale.setScalar(it.s);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
          inst.castShadow = false;
          inst.receiveShadow = true;
          parent.add(inst);
          return inst;
        }
      };
    }

    function addBentTube(parent, pts, radius, mat, tubularSegs, capEnds) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, tubularSegs || 24, radius, 12, false);
      const mesh = new THREE.Mesh(geo, mat);
      finalizeMesh(mesh, 1.2);
      parent.add(mesh);

      if (capEnds) {
        const capGeo = new THREE.SphereGeometry(radius, 10, 8);
        [pts[0], pts[pts.length - 1]].forEach((p) => {
          const cap = new THREE.Mesh(capGeo, mat);
          cap.position.copy(p);
          parent.add(cap);
        });
      }
      return mesh;
    }

    function createSculptedSidePanel(cfg) {
      const {
        zStart,
        zEnd,
        yBottom,
        yTopFront,
        yTopRear,
        archZ,
        archY,
        archR,
        thickness,
        bevelSize = 0.022,
        bevelThickness = 0.026,
        roundFrontNose = false,
        roundRearCorner = false,
        mat
      } = cfg;

      const shape = new THREE.Shape();
      const frontR = roundFrontNose ? 0.12 : 0.03;
      const rearR = roundRearCorner ? 0.09 : 0.03;

      shape.moveTo(zStart + frontR, yBottom);

      const aLeft = archZ - archR;
      const aRight = archZ + archR;

      if (aLeft > zStart + frontR) {
        shape.lineTo(aLeft, yBottom);
      }

      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const ang = Math.PI - (i / steps) * Math.PI;
        const pz = archZ + Math.cos(ang) * archR;
        const py = archY + Math.sin(ang) * archR;
        if (py >= yBottom) {
          shape.lineTo(pz, py);
        }
      }

      if (aRight < zEnd - rearR) {
        shape.lineTo(aRight, yBottom);
      }

      shape.lineTo(zEnd - rearR, yBottom);
      shape.quadraticCurveTo(zEnd, yBottom, zEnd, yBottom + rearR);
      shape.lineTo(zEnd, yTopRear - rearR);
      shape.quadraticCurveTo(zEnd, yTopRear, zEnd - rearR, yTopRear);

      const zMid = (zStart + zEnd) * 0.5;
      const yTopMid = (yTopFront + yTopRear) * 0.5 + 0.016;
      shape.quadraticCurveTo(zMid, yTopMid, zStart + frontR, yTopFront);

      if (roundFrontNose) {
        shape.quadraticCurveTo(zStart, yTopFront, zStart, yTopFront - frontR * 1.5);
        shape.lineTo(zStart, yBottom + frontR);
        shape.quadraticCurveTo(zStart, yBottom, zStart + frontR, yBottom);
      } else {
        shape.lineTo(zStart, yBottom);
      }
      shape.closePath();

      const coreDepth = Math.max(0.01, thickness - bevelThickness * 1.2);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: coreDepth,
        bevelEnabled: true,
        bevelThickness: bevelThickness,
        bevelSize: bevelSize,
        bevelSegments: 4
      });
      geo.rotateY(-Math.PI / 2);
      geo.translate(coreDepth * 0.5, 0, 0);

      const mesh = new THREE.Mesh(geo, mat);
      finalizeMesh(mesh, 0.65);
      return mesh;
    }

    // Усиленное военное колесо с бедлоком и защитой ступицы
    function createTacticalBeadlockWheel(
      tireMat,
      sidewallMat,
      steelRimMat,
      darkMetalMat,
      boltMat,
      isLeftSide
    ) {
      const g = new THREE.Group();
      const R = 0.415;
      const W = 0.27;

      const tireGeo = new THREE.CylinderGeometry(R, R, W, 44, 1, true);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      finalizeMesh(tire, 1.5);
      g.add(tire);

      const sidewallTor = new THREE.TorusGeometry(R * 0.76, 0.098, 20, 44);
      sidewallTor.rotateY(Math.PI / 2);
      [-W * 0.24, W * 0.24].forEach((xOff) => {
        const sw = new THREE.Mesh(sidewallTor, sidewallMat);
        sw.position.x = xOff;
        sw.scale.set(0.64, 1.0, 1.0);
        finalizeMesh(sw, 1.4);
        g.add(sw);
      });

      const rimRadius = R * 0.54;
      const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, W * 0.86, 36, 1, true);
      barrelGeo.rotateZ(Math.PI / 2);
      const barrel = new THREE.Mesh(barrelGeo, darkMetalMat);
      finalizeMesh(barrel, 1.6);
      g.add(barrel);

      // Массивное внешнее бедлочное кольцо
      const beadlockRing = new THREE.Mesh(new THREE.TorusGeometry(rimRadius * 0.96, 0.022, 12, 36), steelRimMat);
      beadlockRing.rotation.y = Math.PI / 2;
      beadlockRing.position.x = W * 0.42;
      finalizeMesh(beadlockRing, 1.8);
      g.add(beadlockRing);

      // Заглублённый бронедиск
      const faceDiscGeo = new THREE.CylinderGeometry(rimRadius * 0.90, rimRadius * 0.78, 0.036, 32);
      faceDiscGeo.rotateZ(Math.PI / 2);
      const faceDisc = new THREE.Mesh(faceDiscGeo, steelRimMat);
      faceDisc.position.x = W * 0.31;
      finalizeMesh(faceDisc, 1.8);
      g.add(faceDisc);

      // Вентиляционные отверстия диска
      const ventCount = 8;
      for (let i = 0; i < ventCount; i++) {
        const ang = (i / ventCount) * Math.PI * 2;
        addRoundedBox(
          g,
          0.026,
          0.034,
          0.052,
          0.006,
          darkMetalMat,
          W * 0.335,
          Math.cos(ang) * (rimRadius * 0.64),
          Math.sin(ang) * (rimRadius * 0.64),
          -ang,
          0,
          0,
          2
        );
      }

      // Болты бедлока и ступицы (InstancedMesh)
      const wheelBolts = createBoltBatch(g, boltMat);
      const beadlockCount = 16;
      for (let i = 0; i < beadlockCount; i++) {
        const ang = (i / beadlockCount) * Math.PI * 2;
        wheelBolts.add(
          W * 0.44,
          Math.cos(ang) * (rimRadius * 0.95),
          Math.sin(ang) * (rimRadius * 0.95),
          0,
          0,
          Math.PI / 2,
          0.85
        );
      }
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        wheelBolts.add(
          W * 0.355,
          Math.cos(ang) * 0.082,
          Math.sin(ang) * 0.082,
          0,
          0,
          Math.PI / 2,
          1.1
        );
      }
      wheelBolts.build();

      // Усиленный колпак ступицы (хаб)
      const capGeo = new THREE.CylinderGeometry(0.054, 0.068, 0.068, 12);
      capGeo.rotateZ(Math.PI / 2);
      const cap = new THREE.Mesh(capGeo, darkMetalMat);
      cap.position.x = W * 0.37;
      finalizeMesh(cap, 2.0);
      g.add(cap);

      if (isLeftSide) {
        g.rotation.y = Math.PI;
      }

      return g;
    }

    function createSteeringWheel(rimMat, spokeMat, hubMat, chromeMat) {
      const swGroup = new THREE.Group();

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.019, 18, 40), rimMat);
      finalizeMesh(ring, 1.5);
      swGroup.add(ring);

      [-0.17, 0.17].forEach((gx) => {
        addRoundedBox(swGroup, 0.026, 0.072, 0.026, 0.008, rimMat, gx, 0.01, 0, 0, 0, 0, 3);
      });

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.032, 24), hubMat);
      pad.rotation.x = Math.PI / 2;
      swGroup.add(pad);

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.005, 10, 28), chromeMat);
      bezel.position.z = 0.014;
      swGroup.add(bezel);

      [-0.095, 0.095].forEach((bx) => {
        addRoundedBox(swGroup, 0.034, 0.018, 0.014, 0.004, chromeMat, bx, -0.005, 0.009, 0, 0, 0, 2);
        addRoundedBox(swGroup, 0.024, 0.014, 0.014, 0.004, hubMat, bx * 0.85, -0.025, 0.009, 0, 0, 0, 2);
      });

      addRoundedBox(swGroup, 0.135, 0.024, 0.015, 0.005, spokeMat, -0.09, -0.015, 0, 0, 0, 0.14, 2);
      addRoundedBox(swGroup, 0.135, 0.024, 0.015, 0.005, spokeMat, 0.09, -0.015, 0, 0, 0, -0.14, 2);
      addRoundedBox(swGroup, 0.032, 0.13, 0.015, 0.005, spokeMat, 0, -0.09, 0, 0, 0, 0, 2);

      addRoundedBox(swGroup, 0.096, 0.086, 0.24, 0.022, hubMat, 0, -0.028, -0.12, 0, 0, 0, 3);
      addRoundedBox(swGroup, 0.084, 0.024, 0.22, 0.008, spokeMat, 0, -0.068, -0.12, 0, 0, 0, 2);

      addBentTube(
        swGroup,
        [
          new THREE.Vector3(-0.042, -0.012, -0.055),
          new THREE.Vector3(-0.115, -0.018, -0.045),
          new THREE.Vector3(-0.155, -0.024, -0.012)
        ],
        0.006,
        hubMat,
        12,
        true
      );
      addBentTube(
        swGroup,
        [
          new THREE.Vector3(0.042, -0.012, -0.055),
          new THREE.Vector3(0.115, -0.018, -0.045),
          new THREE.Vector3(0.155, -0.024, -0.012)
        ],
        0.006,
        hubMat,
        12,
        true
      );

      addCyl(swGroup, 0.014, 0.014, 0.026, 16, chromeMat, 0.062, -0.016, -0.055, Math.PI / 2, 0, 0);

      return swGroup;
    }

    function createDetailedSeat(fabricMat, bolsterMat, frameMat, chromeMat) {
      const seatGroup = new THREE.Group();
      addBox(seatGroup, 0.035, 0.04, 0.42, frameMat, -0.16, 0.02, 0);
      addBox(seatGroup, 0.035, 0.04, 0.42, frameMat, 0.16, 0.02, 0);

      addRoundedBox(seatGroup, 0.43, 0.084, 0.43, 0.024, bolsterMat, 0, 0.082, 0.01, 0, 0, 0, 3);
      addRoundedBox(seatGroup, 0.30, 0.044, 0.39, 0.016, fabricMat, 0, 0.11, 0.01, 0, 0, 0, 3);
      [-0.075, 0.075].forEach((vx) => {
        addRoundedBox(seatGroup, 0.064, 0.016, 0.36, 0.007, fabricMat, vx, 0.134, 0.01, 0, 0, 0, 2);
      });
      addRoundedBox(seatGroup, 0.068, 0.105, 0.42, 0.022, bolsterMat, -0.195, 0.11, 0.01, 0, 0, 0, 3);
      addRoundedBox(seatGroup, 0.068, 0.105, 0.42, 0.022, bolsterMat, 0.195, 0.11, 0.01, 0, 0, 0, 3);

      if (chromeMat) {
        addCyl(seatGroup, 0.022, 0.022, 0.018, 16, chromeMat, -0.235, 0.095, 0.16, 0, 0, Math.PI / 2);
      }

      const backGroup = new THREE.Group();
      backGroup.position.set(0, 0.12, 0.20);
      backGroup.rotation.x = 0.18;
      seatGroup.add(backGroup);

      addRoundedBox(backGroup, 0.42, 0.48, 0.076, 0.024, bolsterMat, 0, 0.24, 0, 0, 0, 0, 3);
      addRoundedBox(backGroup, 0.28, 0.42, 0.042, 0.014, fabricMat, 0, 0.24, -0.024, 0, 0, 0, 3);
      [-0.07, 0.07].forEach((vx) => {
        addRoundedBox(backGroup, 0.062, 0.39, 0.016, 0.007, fabricMat, vx, 0.24, -0.044, 0, 0, 0, 2);
      });
      addRoundedBox(backGroup, 0.068, 0.46, 0.095, 0.022, bolsterMat, -0.19, 0.24, -0.014, 0, 0, 0, 3);
      addRoundedBox(backGroup, 0.068, 0.46, 0.095, 0.022, bolsterMat, 0.19, 0.24, -0.014, 0, 0, 0, 3);

      addCyl(backGroup, 0.009, 0.009, 0.11, 10, frameMat, -0.088, 0.51, 0);
      addCyl(backGroup, 0.009, 0.009, 0.11, 10, frameMat, 0.088, 0.51, 0);
      addRoundedBox(backGroup, 0.24, 0.145, 0.074, 0.026, bolsterMat, 0, 0.60, -0.008, 0, 0, 0, 3);

      return seatGroup;
    }

    // Бронированная дверь с накладной стальной плитой, внешними петлями и бронерамкой стекла
    function createArmoredDoor(
      outerMat,
      armorMat,
      boltMat,
      innerMat,
      trimMat,
      glassMat,
      handleMat,
      mirrorGlassMat,
      turnSignalMat,
      chromeMat,
      sideSign
    ) {
      const door = new THREE.Group();
      const w = 0.078;
      const hLower = 0.69;
      const zFront = -0.62;
      const zBack = 0.62;
      const d = zBack - zFront;
      const doorBolts = createBoltBatch(door, boltMat);
      const boltRz = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;

      // Основной корпус двери
      addRoundedBox(door, w, hLower, d, 0.020, outerMat, 0, hLower * 0.5, 0, 0, 0, 0, 4);

      // Накладная бронеплита двери (верхняя + нижняя секции с зазором)
      addBeveledArmorPlate(door, 0.024, 0.34, d * 0.90, armorMat, sideSign * (w * 0.54), 0.47, 0.0, 0, 0, 0);
      addBeveledArmorPlate(door, 0.028, 0.22, d * 0.88, armorMat, sideSign * (w * 0.56), 0.16, 0.0, 0, 0, 0);

      // Болты крепления бронеплит двери
      const bxOuter = sideSign * (w * 0.54 + 0.014);
      doorBolts.addLine(bxOuter, 0.61, -0.50, bxOuter, 0.61, 0.50, 7, 0, 0, boltRz, 0.95);
      doorBolts.addLine(bxOuter, 0.33, -0.50, bxOuter, 0.33, 0.50, 7, 0, 0, boltRz, 0.95);
      const bxLow = sideSign * (w * 0.56 + 0.015);
      doorBolts.addLine(bxLow, 0.24, -0.48, bxLow, 0.24, 0.48, 6, 0, 0, boltRz, 0.95);
      doorBolts.addLine(bxLow, 0.08, -0.48, bxLow, 0.08, 0.48, 6, 0, 0, boltRz, 0.95);

      // Массивные внешние усиленные петли бронированной двери
      [0.20, 0.54].forEach((hy) => {
        addBeveledArmorPlate(door, 0.042, 0.068, 0.092, trimMat, sideSign * (w * 0.62), hy, zFront + 0.055, 0, 0, 0);
        addCyl(door, 0.016, 0.016, 0.078, 10, boltMat, sideSign * (w * 0.78), hy, zFront + 0.02, 0, 0, 0);
      });

      // Внутренняя обшивка и подлокотник
      addRoundedBox(door, 0.024, hLower * 0.90, d * 0.92, 0.008, innerMat, -sideSign * (w * 0.48), hLower * 0.5, 0, 0, 0, 0, 2);
      addRoundedBox(door, 0.062, 0.058, d * 0.54, 0.018, trimMat, -sideSign * (w * 0.68), 0.44, 0.04, 0, 0, 0, 3);
      addRoundedBox(door, 0.024, 0.016, 0.12, 0.004, chromeMat, -sideSign * (w * 0.72), 0.472, 0.06, 0, 0, 0, 2);
      addRoundedBox(door, 0.018, 0.036, 0.11, 0.006, chromeMat, -sideSign * (w * 0.62), 0.55, 0.30, 0, 0, 0, 2);
      addCyl(door, 0.065, 0.065, 0.014, 20, trimMat, -sideSign * (w * 0.60), 0.20, 0.24, 0, 0, Math.PI / 2);
      addRoundedBox(door, 0.024, 0.14, 0.34, 0.008, trimMat, -sideSign * (w * 0.60), 0.17, -0.18, 0, 0, 0, 2);

      // Усиленная тактическая ручка двери с защитной скобой
      addBeveledArmorPlate(door, 0.026, 0.078, 0.19, trimMat, sideSign * (w * 0.68), 0.55, 0.34, 0, 0, 0);
      addRoundedBox(door, 0.034, 0.026, 0.14, 0.007, handleMat, sideSign * (w * 0.86), 0.55, 0.34, 0, 0, 0, 2);

      // Усиленная подоконная бронепланка
      addBeveledArmorPlate(door, w * 1.18, 0.036, d * 0.96, armorMat, sideSign * 0.008, hLower + 0.005, 0, 0, 0, 0);

      // Верхняя бронерамка окна
      const yTop = 1.30;
      const zFrontTop = -0.22;
      const dz = zFrontTop - zFront;
      const dy = yTop - hLower;
      const slantLen = Math.hypot(dz, dy);
      const slantAng = Math.atan2(dz, dy);

      addBeveledArmorPlate(
        door,
        w * 0.92,
        slantLen,
        0.074,
        armorMat,
        sideSign * 0.006,
        (hLower + yTop) * 0.5,
        (zFront + zFrontTop) * 0.5,
        slantAng,
        0,
        0
      );
      addBeveledArmorPlate(door, w * 0.92, dy, 0.088, armorMat, sideSign * 0.006, (hLower + yTop) * 0.5, zBack - 0.04, 0, 0, 0);
      const topLen = zBack - zFrontTop;
      addBeveledArmorPlate(door, w * 0.92, 0.068, topLen, armorMat, sideSign * 0.006, yTop - 0.028, (zFrontTop + zBack) * 0.5, 0, 0, 0);

      // Нижняя бронерамка бойницы (уменьшает открытую площадь стекла как в реальной бронекапсуле)
      addBeveledArmorPlate(door, w * 0.88, 0.085, d * 0.88, armorMat, sideSign * 0.006, hLower + 0.055, 0.02, 0, 0, 0);

      // Болты на рамке окна
      const bxWin = sideSign * (w * 0.46 + 0.01);
      doorBolts.addLine(bxWin, yTop - 0.028, zFrontTop + 0.04, bxWin, yTop - 0.028, zBack - 0.04, 5, 0, 0, boltRz, 0.8);
      doorBolts.addLine(bxWin, hLower + 0.055, zFront + 0.08, bxWin, hLower + 0.055, zBack - 0.06, 6, 0, 0, boltRz, 0.8);
      doorBolts.addLine(bxWin, hLower + 0.14, zBack - 0.04, bxWin, yTop - 0.09, zBack - 0.04, 4, 0, 0, boltRz, 0.8);

      // Толстое многослойное бронестекло двери
      const glassShape = new THREE.Shape();
      glassShape.moveTo(zFront + 0.08, hLower + 0.08);
      glassShape.lineTo(zBack - 0.07, hLower + 0.08);
      glassShape.lineTo(zBack - 0.07, yTop - 0.055);
      glassShape.lineTo(zFrontTop + 0.045, yTop - 0.055);
      glassShape.closePath();

      const glassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 0.032, bevelEnabled: false });
      glassGeo.rotateY(-Math.PI / 2);
      glassGeo.translate(0.016, 0, 0);
      const pane = new THREE.Mesh(glassGeo, glassMat);
      door.add(pane);

      // Бронированное зеркало заднего вида на двойном кронштейне
      addBentTube(
        door,
        [
          new THREE.Vector3(sideSign * 0.04, hLower + 0.045, zFront + 0.10),
          new THREE.Vector3(sideSign * 0.13, hLower + 0.055, zFront + 0.10),
          new THREE.Vector3(sideSign * 0.21, hLower + 0.065, zFront + 0.10)
        ],
        0.014,
        trimMat,
        8,
        false
      );
      addBentTube(
        door,
        [
          new THREE.Vector3(sideSign * 0.04, hLower + 0.155, zFront + 0.14),
          new THREE.Vector3(sideSign * 0.13, hLower + 0.155, zFront + 0.12),
          new THREE.Vector3(sideSign * 0.21, hLower + 0.145, zFront + 0.10)
        ],
        0.012,
        trimMat,
        8,
        false
      );
      addBeveledArmorPlate(door, 0.16, 0.16, 0.09, armorMat, sideSign * 0.225, hLower + 0.105, zFront + 0.10, 0, 0, 0);
      addRoundedBox(door, 0.018, 0.020, 0.082, 0.005, turnSignalMat, sideSign * 0.308, hLower + 0.095, zFront + 0.102, 0, 0, 0, 2);
      addRoundedBox(door, 0.128, 0.126, 0.010, 0.004, mirrorGlassMat, sideSign * 0.225, hLower + 0.105, zFront + 0.146, 0, 0, 0, 2);

      doorBolts.build();
      return door;
    }

    // Бронированная решётка радиатора с наклонными бронежалюзи
    function createArmoredGrille(armorMat, darkMeshMat, boltMat) {
      const grille = new THREE.Group();
      const wTop = 1.08;
      const wBot = 0.92;
      const h = 0.44;
      const gBolts = createBoltBatch(grille, boltMat);

      const shape = new THREE.Shape();
      shape.moveTo(-wTop * 0.5, h * 0.5);
      shape.lineTo(wTop * 0.5, h * 0.5);
      shape.lineTo(wBot * 0.52, -h * 0.5);
      shape.lineTo(-wBot * 0.52, -h * 0.5);
      shape.closePath();

      const frameGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.014,
        bevelSegments: 2
      });
      frameGeo.center();
      const bgMesh = new THREE.Mesh(frameGeo, darkMeshMat);
      finalizeMesh(bgMesh, 1.2);
      grille.add(bgMesh);

      // Массивная внешняя рамка бронерешётки
      addBeveledArmorPlate(grille, wTop + 0.08, 0.048, 0.075, armorMat, 0, h * 0.5, -0.02, 0, 0, 0);
      addBeveledArmorPlate(grille, wBot + 0.08, 0.048, 0.075, armorMat, 0, -h * 0.5, -0.02, 0, 0, 0);
      addBeveledArmorPlate(grille, 0.055, h + 0.04, 0.075, armorMat, -wTop * 0.49, 0, -0.02, 0, 0, 0.16);
      addBeveledArmorPlate(grille, 0.055, h + 0.04, 0.075, armorMat, wTop * 0.49, 0, -0.02, 0, 0, -0.16);

      // Наклонные бронежалюзи (защита радиатора от осколков)
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const y = h * 0.36 - t * (h * 0.72);
        const wRow = (wTop * (1 - t) + wBot * t) * 0.90;
        addBeveledArmorPlate(grille, wRow, 0.048, 0.016, armorMat, 0, y, -0.042, 0.52, 0, 0);
      }

      // Центральные и боковые вертикальные рёбра жёсткости
      [-0.24, 0, 0.24].forEach((vx) => {
        addBeveledArmorPlate(grille, 0.028, h * 0.94, 0.058, armorMat, vx, 0, -0.032, 0, 0, 0);
      });

      gBolts.addLine(-wTop * 0.44, h * 0.5, -0.06, wTop * 0.44, h * 0.5, -0.06, 6, Math.PI / 2, 0, 0, 0.85);
      gBolts.addLine(-wBot * 0.42, -h * 0.5, -0.06, wBot * 0.42, -h * 0.5, -0.06, 5, Math.PI / 2, 0, 0, 0.85);
      gBolts.build();

      return grille;
    }

    function createPickupCollisionSystem(pickupGrp, turretYawGrp) {
      const raycastMat = new THREE.MeshBasicMaterial({ visible: false });

      const localBoxes = [
        { name: 'chassis_underbody', min: new THREE.Vector3(-0.96, 0.32, -2.84), max: new THREE.Vector3(0.96, 0.74, 2.52) },
        { name: 'front_bumper_bullbar', min: new THREE.Vector3(-0.98, 0.52, -2.98), max: new THREE.Vector3(0.98, 1.32, -2.54) },
        { name: 'front_hood_engine', min: new THREE.Vector3(-0.95, 0.72, -2.56), max: new THREE.Vector3(0.95, 1.46, -1.46) },
        { name: 'cabin_compartment', min: new THREE.Vector3(-0.94, 0.72, -1.46), max: new THREE.Vector3(0.94, 2.18, -0.16) },
        { name: 'bed_floor', min: new THREE.Vector3(-0.88, 0.72, -0.16), max: new THREE.Vector3(0.88, 0.86, 2.38) },
        { name: 'bed_wall_left', min: new THREE.Vector3(-0.96, 0.72, -0.16), max: new THREE.Vector3(-0.80, 1.44, 2.38) },
        { name: 'bed_wall_right', min: new THREE.Vector3(0.80, 0.72, -0.16), max: new THREE.Vector3(0.96, 1.44, 2.38) },
        { name: 'bed_tailgate', min: new THREE.Vector3(-0.92, 0.72, 2.28), max: new THREE.Vector3(0.92, 1.44, 2.44) },
        { name: 'rear_bumper', min: new THREE.Vector3(-0.98, 0.50, 2.36), max: new THREE.Vector3(0.98, 0.76, 2.58) },
        { name: 'turret_pedestal', min: new THREE.Vector3(-0.24, 0.84, 0.48), max: new THREE.Vector3(0.24, 1.72, 0.96) }
      ];

      const localWheels = [
        { name: 'wheel_fl', center: new THREE.Vector3(-0.84, 0.415, -1.72), radius: 0.425, width: 0.28 },
        { name: 'wheel_fr', center: new THREE.Vector3(0.84, 0.415, -1.72), radius: 0.425, width: 0.28 },
        { name: 'wheel_rl', center: new THREE.Vector3(-0.84, 0.415, 1.42), radius: 0.425, width: 0.28 },
        { name: 'wheel_rr', center: new THREE.Vector3(0.84, 0.415, 1.42), radius: 0.425, width: 0.28 }
      ];

      const colliderMeshes = [];
      const colliders = [];

      localBoxes.forEach((def) => {
        const size = new THREE.Vector3().subVectors(def.max, def.min);
        const center = new THREE.Vector3().addVectors(def.min, def.max).multiplyScalar(0.5);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), raycastMat);
        mesh.position.copy(center);
        mesh.name = 'collider_' + def.name;
        mesh.userData = { isCollider: true, colliderPart: def.name, rootGroup: pickupGrp };
        pickupGrp.add(mesh);
        colliderMeshes.push(mesh);

        colliders.push({
          name: def.name,
          type: 'obb',
          localMin: def.min.clone(),
          localMax: def.max.clone(),
          worldBox: new THREE.Box3(),
          mesh
        });
      });

      localWheels.forEach((wDef) => {
        const cylGeo = new THREE.CylinderGeometry(wDef.radius, wDef.radius, wDef.width, 16);
        cylGeo.rotateZ(Math.PI / 2);
        const mesh = new THREE.Mesh(cylGeo, raycastMat);
        mesh.position.copy(wDef.center);
        mesh.name = 'collider_' + wDef.name;
        mesh.userData = { isCollider: true, colliderPart: wDef.name, rootGroup: pickupGrp };
        pickupGrp.add(mesh);
        colliderMeshes.push(mesh);

        const half = new THREE.Vector3(wDef.width * 0.5, wDef.radius, wDef.radius);
        colliders.push({
          name: wDef.name,
          type: 'wheel',
          localCenter: wDef.center.clone(),
          radius: wDef.radius,
          localMin: wDef.center.clone().sub(half),
          localMax: wDef.center.clone().add(half),
          worldBox: new THREE.Box3(),
          mesh
        });
      });

      if (turretYawGrp) {
        const gunColMesh = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 1.85), raycastMat);
        gunColMesh.position.set(0, 0.22, -0.55);
        gunColMesh.name = 'collider_turret_gun';
        gunColMesh.userData = { isCollider: true, colliderPart: 'turret_gun', rootGroup: pickupGrp };
        turretYawGrp.add(gunColMesh);
        colliderMeshes.push(gunColMesh);
      }

      const overallWorldBox = new THREE.Box3();
      const tmpLocal = new THREE.Vector3();
      const tmpClosest = new THREE.Vector3();
      const tmpDelta = new THREE.Vector3();
      const tmpNormal = new THREE.Vector3();
      const worldQuat = new THREE.Quaternion();

      function update() {
        pickupGrp.updateMatrixWorld(true);
        overallWorldBox.makeEmpty();
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          c.worldBox.setFromObject(c.mesh);
          overallWorldBox.union(c.worldBox);
        }
      }

      function checkSphere(worldCenter, radius) {
        pickupGrp.updateMatrixWorld(true);
        tmpLocal.copy(worldCenter);
        pickupGrp.worldToLocal(tmpLocal);

        let deepestHit = null;

        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          tmpClosest.set(
            Math.max(c.localMin.x, Math.min(tmpLocal.x, c.localMax.x)),
            Math.max(c.localMin.y, Math.min(tmpLocal.y, c.localMax.y)),
            Math.max(c.localMin.z, Math.min(tmpLocal.z, c.localMax.z))
          );

          tmpDelta.subVectors(tmpLocal, tmpClosest);
          const distSq = tmpDelta.lengthSq();

          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            let penetration = radius - dist;

            if (dist > 1e-6) {
              tmpNormal.copy(tmpDelta).divideScalar(dist);
            } else {
              const dxMin = Math.abs(tmpLocal.x - c.localMin.x);
              const dxMax = Math.abs(c.localMax.x - tmpLocal.x);
              const dyMin = Math.abs(tmpLocal.y - c.localMin.y);
              const dyMax = Math.abs(c.localMax.y - tmpLocal.y);
              const dzMin = Math.abs(tmpLocal.z - c.localMin.z);
              const dzMax = Math.abs(c.localMax.z - tmpLocal.z);
              const minFace = Math.min(dxMin, dxMax, dyMin, dyMax, dzMin, dzMax);

              if (minFace === dxMin) tmpNormal.set(-1, 0, 0);
              else if (minFace === dxMax) tmpNormal.set(1, 0, 0);
              else if (minFace === dyMin) tmpNormal.set(0, -1, 0);
              else if (minFace === dyMax) tmpNormal.set(0, 1, 0);
              else if (minFace === dzMin) tmpNormal.set(0, 0, -1);
              else tmpNormal.set(0, 0, 1);

              penetration = radius + minFace;
            }

            if (!deepestHit || penetration > deepestHit.penetration) {
              pickupGrp.getWorldQuaternion(worldQuat);
              const worldNormal = tmpNormal.clone().applyQuaternion(worldQuat).normalize();
              deepestHit = {
                hit: true,
                part: c.name,
                penetration,
                normal: worldNormal
              };
            }
          }
        }

        return deepestHit || { hit: false, part: null, penetration: 0, normal: new THREE.Vector3() };
      }

      function checkBox(worldBox3) {
        update();
        if (!overallWorldBox.intersectsBox(worldBox3)) {
          return { hit: false, part: null };
        }
        for (let i = 0; i < colliders.length; i++) {
          if (colliders[i].worldBox.intersectsBox(worldBox3)) {
            return { hit: true, part: colliders[i].name };
          }
        }
        return { hit: false, part: null };
      }

      function resolveSphere(worldPosition, radius) {
        const res = checkSphere(worldPosition, radius);
        if (res.hit) {
          worldPosition.addScaledVector(res.normal, res.penetration);
        }
        return res;
      }

      update();

      return {
        colliders,
        meshes: colliderMeshes,
        update,
        checkSphere,
        checkBox,
        resolveSphere,
        getWorldBoundingBox: () => {
          update();
          return overallWorldBox.clone();
        }
      };
    }

    const pickupGroup = new THREE.Group();
    pickupGroup.name = 'pvo_pickup_truck';
    pickupGroup.position.set(0, baseHeight, 0);
    if (scene) {
      scene.add(pickupGroup);
    }

    // === МАТЕРИАЛЫ ===
    const camoMat = new THREE.MeshStandardMaterial({
      map: pTex.bodyMap || textures.paintDiff,
      bumpMap: pTex.bodyBump || textures.paintBump,
      bumpScale: 0.016,
      roughnessMap: textures.paintRough,
      color: 0xaeb6aa,
      roughness: 0.72,
      metalness: 0.34
    });

    const armorPlateMat = new THREE.MeshStandardMaterial({
      map: textures.armorDiff,
      bumpMap: textures.armorBump,
      bumpScale: 0.024,
      roughnessMap: textures.armorRough,
      color: 0xb6beb8,
      roughness: 0.58,
      metalness: 0.74
    });

    const darkMetalMat = new THREE.MeshStandardMaterial({
      map: textures.bedDiff,
      bumpMap: textures.bedBump,
      bumpScale: 0.012,
      color: 0x20252a,
      roughness: 0.48,
      metalness: 0.78
    });

    const chassisSteelMat = new THREE.MeshStandardMaterial({
      map: textures.bedBump,
      bumpMap: textures.bedBump,
      bumpScale: 0.012,
      color: 0x181c20,
      roughness: 0.56,
      metalness: 0.76
    });

    const boltSteelMat = new THREE.MeshStandardMaterial({
      color: 0x767f86,
      roughness: 0.34,
      metalness: 0.90
    });

    const alloyRimMat = new THREE.MeshStandardMaterial({
      map: pTex.rimMap || textures.steelWheelDiff,
      bumpMap: pTex.rimBump || textures.steelWheelBump,
      bumpScale: 0.020,
      color: 0x7a8288,
      roughness: 0.42,
      metalness: 0.82
    });

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd8e0e6,
      roughness: 0.18,
      metalness: 0.94
    });

    const shackleMat = new THREE.MeshStandardMaterial({
      color: 0x9b2d24,
      roughness: 0.45,
      metalness: 0.65
    });

    const ammoCrateMat = new THREE.MeshStandardMaterial({
      map: textures.armorDiff,
      bumpMap: textures.armorBump,
      bumpScale: 0.014,
      color: 0x6f7b5d,
      roughness: 0.68,
      metalness: 0.38
    });

    const tireTreadMat = new THREE.MeshStandardMaterial({
      map: pTex.tireMap || textures.tireDiff,
      bumpMap: pTex.tireBump || textures.tireBump,
      bumpScale: 0.048,
      color: 0x16191d,
      roughness: 0.82,
      metalness: 0.08
    });

    const rubberMat = new THREE.MeshStandardMaterial({
      map: textures.tireBump,
      bumpMap: textures.tireBump,
      bumpScale: 0.014,
      color: 0x111417,
      roughness: 0.80,
      metalness: 0.08
    });

    const interiorDarkMat = new THREE.MeshStandardMaterial({
      map: textures.seatDiff,
      bumpMap: textures.seatBump,
      bumpScale: 0.012,
      color: 0x1e2227,
      roughness: 0.78,
      metalness: 0.14
    });

    const seatFabricMat = new THREE.MeshStandardMaterial({
      map: pTex.seatMap || textures.seatDiff,
      bumpMap: pTex.seatBump || textures.seatBump,
      bumpScale: 0.024,
      color: 0x32383e,
      roughness: 0.86,
      metalness: 0.06
    });

    const dashGaugeMat = pTex.dashGaugeTex
      ? new THREE.MeshStandardMaterial({
          map: pTex.dashGaugeTex,
          emissiveMap: pTex.dashGaugeTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.4,
          roughness: 0.25,
          metalness: 0.1
        })
      : new THREE.MeshStandardMaterial({
          color: 0x142228,
          emissive: 0x45c488,
          emissiveIntensity: 0.32,
          roughness: 0.22
        });

    const bedLinerMat = new THREE.MeshStandardMaterial({
      map: pTex.bedMap || textures.bedDiff,
      bumpMap: pTex.bedBump || textures.bedBump,
      bumpScale: 0.032,
      color: 0x22272c,
      roughness: 0.76,
      metalness: 0.26
    });

    // Толстое бронестекло (характерный бутылочно-зелёный оттенок многослойного триплекса)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1c352d,
      roughness: 0.06,
      metalness: 0.22,
      reflectivity: 0.96,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide
    });

    const mirrorGlassMat = new THREE.MeshStandardMaterial({
      color: 0xdbe7ee,
      roughness: 0.05,
      metalness: 0.96
    });

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xeef7ff,
      emissive: 0xcbe6ff,
      emissiveIntensity: 1.15,
      roughness: 0.10
    });

    const lightbarLedMat = new THREE.MeshStandardMaterial({
      color: 0xe6f4ff,
      emissive: 0xd4eeff,
      emissiveIntensity: 0.95,
      roughness: 0.12
    });

    const turnSignalMat = new THREE.MeshStandardMaterial({
      color: 0xffa62b,
      emissive: 0xff8c00,
      emissiveIntensity: 1.05,
      roughness: 0.14
    });

    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xc91e16,
      emissive: 0xff2e1c,
      emissiveIntensity: 0.48,
      roughness: 0.20
    });

    const decalMat = new THREE.MeshStandardMaterial({
      map: pTex.decalTex || textures.decalTex,
      transparent: true,
      roughness: 0.38,
      metalness: 0.18,
      depthWrite: false
    });

    const plateMat = new THREE.MeshStandardMaterial({
      map: pTex.plateTex || textures.plateTex,
      roughness: 0.36,
      metalness: 0.24
    });

    const bodyBolts = createBoltBatch(pickupGroup, boltSteelMat);

    // === УСИЛЕННАЯ РАМА, МОСТЫ И СИЛОВЫЕ ПОРОГИ ===
    addRoundedBox(pickupGroup, 0.10, 0.13, 4.92, 0.015, chassisSteelMat, -0.40, 0.50, -0.18, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.10, 0.13, 4.92, 0.015, chassisSteelMat, 0.40, 0.50, -0.18, 0, 0, 0, 2);
    [-2.40, -1.50, -0.35, 0.85, 2.04].forEach((zCross) => {
      addRoundedBox(pickupGroup, 0.78, 0.11, 0.10, 0.012, chassisSteelMat, 0, 0.50, zCross, 0, 0, 0, 2);
    });

    addCyl(pickupGroup, 0.050, 0.050, 1.64, 16, chassisSteelMat, 0, 0.415, -1.72, 0, 0, Math.PI / 2);
    addCyl(pickupGroup, 0.054, 0.054, 1.64, 16, chassisSteelMat, 0, 0.415, 1.42, 0, 0, Math.PI / 2);
    addCyl(pickupGroup, 0.036, 0.036, 3.10, 14, chassisSteelMat, 0, 0.45, -0.15, Math.PI / 2, 0, 0);

    // Дифференциалы мостов
    const frontDiff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), chassisSteelMat);
    frontDiff.position.set(0.14, 0.415, -1.72);
    pickupGroup.add(frontDiff);
    const rearDiff = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), chassisSteelMat);
    rearDiff.position.set(0, 0.415, 1.42);
    pickupGroup.add(rearDiff);

    // Передняя наклонная бронезащита днища / картера (skid plate)
    addBeveledArmorPlate(pickupGroup, 1.24, 0.032, 0.72, armorPlateMat, 0, 0.49, -2.42, 0.34, 0, 0);
    [-0.42, 0, 0.42].forEach((rx) => {
      addBox(pickupGroup, 0.024, 0.036, 0.62, darkMetalMat, rx, 0.47, -2.42, 0.34, 0, 0);
    });
    bodyBolts.addLine(-0.52, 0.56, -2.68, 0.52, 0.56, -2.68, 5, Math.PI / 2 - 0.34, 0, 0, 1.0);

    // Силовые стальные пороги (Rock Sliders) с трубами защиты
    [-1, 1].forEach((sideSign) => {
      addBeveledArmorPlate(pickupGroup, 0.14, 0.065, 1.38, darkMetalMat, sideSign * 0.94, 0.62, -0.82, 0, 0, 0);
      addBentTube(
        pickupGroup,
        [
          new THREE.Vector3(sideSign * 0.90, 0.61, -1.46),
          new THREE.Vector3(sideSign * 1.03, 0.61, -1.34),
          new THREE.Vector3(sideSign * 1.03, 0.61, -0.30),
          new THREE.Vector3(sideSign * 0.90, 0.61, -0.18)
        ],
        0.026,
        armorPlateMat,
        16,
        false
      );
      [-1.18, -0.48].forEach((bz) => {
        addBox(pickupGroup, 0.44, 0.045, 0.055, chassisSteelMat, sideSign * 0.68, 0.56, bz);
      });
    });

    // Выхлопная труба (усиленная)
    addBentTube(
      pickupGroup,
      [
        new THREE.Vector3(0.46, 0.46, 1.40),
        new THREE.Vector3(0.54, 0.48, 2.02),
        new THREE.Vector3(0.62, 0.46, 2.48)
      ],
      0.032,
      chassisSteelMat,
      14,
      false
    );

    // === КОЛЁСА И БРОНИРОВАННЫЕ РАСШИРИТЕЛИ АРОК ===
    const wheelGroups = [];
    const wheelSpecs = [
      { x: -0.84, y: 0.415, z: -1.72, left: true },
      { x: 0.84, y: 0.415, z: -1.72, left: false },
      { x: -0.84, y: 0.415, z: 1.42, left: true },
      { x: 0.84, y: 0.415, z: 1.42, left: false }
    ];

    wheelSpecs.forEach(({ x, y, z, left }) => {
      const wheel = createTacticalBeadlockWheel(
        tireTreadMat,
        rubberMat,
        alloyRimMat,
        darkMetalMat,
        boltSteelMat,
        left
      );
      wheel.position.set(x, y, z);
      wheel.userData.suspension = {
        localX: x,
        localZ: z,
        restY: y,
        restSteeringY: wheel.rotation.y,
        radius: 0.415,
        front: z < 0,
        left: x < 0
      };
      pickupGroup.add(wheel);
      wheelGroups.push(wheel);

      const sideSign = left ? -1 : 1;

      // Массивные болтовые расширители колёсных арок из бронестали
      const archBody = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.042, 8, 24, Math.PI), armorPlateMat);
      archBody.rotation.y = Math.PI / 2;
      archBody.scale.set(1.0, 1.0, 1.15);
      archBody.position.set(sideSign * 0.925, y + 0.015, z);
      finalizeMesh(archBody, 1.0);
      pickupGroup.add(archBody);

      const archLip = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.018, 8, 24, Math.PI), darkMetalMat);
      archLip.rotation.y = Math.PI / 2;
      archLip.scale.set(1.0, 1.0, 1.15);
      archLip.position.set(sideSign * 0.96, y + 0.015, z);
      finalizeMesh(archLip, 1.0);
      pickupGroup.add(archLip);

      // Болты на расширителе арки
      const boltRz = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;
      for (let i = 1; i <= 7; i++) {
        const ang = (i / 8) * Math.PI;
        bodyBolts.add(
          sideSign * 0.962,
          y + 0.015 + Math.sin(ang) * 0.505,
          z + Math.cos(ang) * 0.505 * 1.15,
          0,
          0,
          boltRz,
          0.9
        );
      }

      const linerGeo = new THREE.CylinderGeometry(0.485, 0.485, 0.34, 24, 1, true, 0, Math.PI);
      linerGeo.rotateZ(Math.PI / 2);
      const liner = new THREE.Mesh(linerGeo, rubberMat);
      liner.position.set(sideSign * 0.74, y + 0.01, z);
      finalizeMesh(liner, 1.0);
      pickupGroup.add(liner);

      if (z > 0) {
        addRoundedBox(pickupGroup, 0.26, 0.24, 0.020, 0.008, rubberMat, sideSign * 0.85, 0.34, z + 0.49, 0, 0, 0, 2);
      }
    });

    // === БРОНИРОВАННЫЙ ГРУЗОВОЙ КУЗОВ ===
    addRoundedBox(pickupGroup, 1.70, 0.06, 2.44, 0.014, bedLinerMat, 0, 0.80, 1.12, 0, 0, 0, 2);

    const leftBedSide = createSculptedSidePanel({
      zStart: -0.12,
      zEnd: 2.38,
      yBottom: 0.70,
      yTopFront: 1.40,
      yTopRear: 1.40,
      archZ: 1.42,
      archY: 0.42,
      archR: 0.505,
      thickness: 0.074,
      bevelSize: 0.022,
      bevelThickness: 0.026,
      roundRearCorner: true,
      mat: camoMat
    });
    leftBedSide.position.x = -0.885;
    pickupGroup.add(leftBedSide);

    const rightBedSide = createSculptedSidePanel({
      zStart: -0.12,
      zEnd: 2.38,
      yBottom: 0.70,
      yTopFront: 1.40,
      yTopRear: 1.40,
      archZ: 1.42,
      archY: 0.42,
      archR: 0.505,
      thickness: 0.074,
      bevelSize: 0.022,
      bevelThickness: 0.026,
      roundRearCorner: true,
      mat: camoMat
    });
    rightBedSide.position.x = 0.885;
    pickupGroup.add(rightBedSide);

    // Внешние бронеплиты бортов кузова + рёбра жёсткости + верхние бронерейлинги
    [-1, 1].forEach((sideSign) => {
      const boltRz = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;
      const ax = sideSign * 0.935;

      // Передняя бронеплита борта (до задней арки)
      addBeveledArmorPlate(pickupGroup, 0.028, 0.54, 0.92, armorPlateMat, ax, 1.07, 0.38, 0, 0, 0);
      // Верхняя бронеплита над задней аркой
      addBeveledArmorPlate(pickupGroup, 0.028, 0.34, 1.12, armorPlateMat, ax, 1.18, 1.42, 0, 0, 0);
      // Задняя бронеплита борта (после арки)
      addBeveledArmorPlate(pickupGroup, 0.028, 0.54, 0.34, armorPlateMat, ax, 1.07, 2.16, 0, 0, 0);

      // Верхняя стальная накладка борта
      addBeveledArmorPlate(pickupGroup, 0.11, 0.036, 2.46, darkMetalMat, sideSign * 0.89, 1.42, 1.12, 0, 0, 0);

      // Болты крепления брони бортов
      const bx = sideSign * 0.952;
      bodyBolts.addLine(bx, 1.31, -0.02, bx, 1.31, 0.78, 6, 0, 0, boltRz, 0.95);
      bodyBolts.addLine(bx, 0.84, -0.02, bx, 0.84, 0.78, 6, 0, 0, boltRz, 0.95);
      bodyBolts.addLine(bx, 1.31, 0.92, bx, 1.31, 1.92, 6, 0, 0, boltRz, 0.95);
      bodyBolts.addLine(bx, 1.31, 2.02, bx, 1.31, 2.28, 3, 0, 0, boltRz, 0.95);
      bodyBolts.addLine(bx, 0.84, 2.02, bx, 0.84, 2.28, 3, 0, 0, boltRz, 0.95);
    });

    // Внутренняя бронеобшивка кузова
    addRoundedBox(pickupGroup, 0.026, 0.56, 2.38, 0.008, bedLinerMat, -0.842, 1.12, 1.12, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.026, 0.56, 2.38, 0.008, bedLinerMat, 0.842, 1.12, 1.12, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 1.72, 0.60, 0.055, 0.015, camoMat, 0, 1.10, -0.09, 0, 0, 0, 2);

    // Тактические ящики с боеприпасами/ЗИП в передних углах кузова (зона турели по центру свободна)
    [-0.63, 0.63].forEach((cx) => {
      addBeveledArmorPlate(pickupGroup, 0.34, 0.28, 0.44, ammoCrateMat, cx, 0.97, 0.18, 0, 0, 0);
      addBeveledArmorPlate(pickupGroup, 0.36, 0.04, 0.46, darkMetalMat, cx, 1.11, 0.18, 0, 0, 0);
      addBox(pickupGroup, 0.06, 0.05, 0.02, boltSteelMat, cx, 1.07, 0.405);
    });

    // Мощная силовая дуга безопасности в кузове (Rollbar / Headache Rack) за кабиной
    addBentTube(
      pickupGroup,
      [
        new THREE.Vector3(-0.84, 1.40, -0.04),
        new THREE.Vector3(-0.78, 2.04, -0.04),
        new THREE.Vector3(-0.66, 2.13, -0.04),
        new THREE.Vector3(0.66, 2.13, -0.04),
        new THREE.Vector3(0.78, 2.04, -0.04),
        new THREE.Vector3(0.84, 1.40, -0.04)
      ],
      0.036,
      darkMetalMat,
      28,
      false
    );
    // Диагональные задние упоры дуги на борта кузова
    [-1, 1].forEach((sideSign) => {
      addBentTube(
        pickupGroup,
        [
          new THREE.Vector3(sideSign * 0.77, 2.02, -0.02),
          new THREE.Vector3(sideSign * 0.83, 1.72, 0.42),
          new THREE.Vector3(sideSign * 0.86, 1.42, 0.82)
        ],
        0.028,
        darkMetalMat,
        14,
        false
      );
      // Бронированная косынка-усилитель дуги
      addBeveledArmorPlate(pickupGroup, 0.024, 0.20, 0.36, armorPlateMat, sideSign * 0.85, 1.50, 0.18, 0, 0, 0);
    });

    // Задний откидной борт с накладной бронеплитой
    addRoundedBox(pickupGroup, 1.74, 0.64, 0.072, 0.020, camoMat, 0, 1.08, 2.35, 0, 0, 0, 3);
    addBeveledArmorPlate(pickupGroup, 1.52, 0.52, 0.028, armorPlateMat, 0, 1.09, 2.395, 0, 0, 0);
    bodyBolts.addLine(-0.70, 1.31, 2.412, 0.70, 1.31, 2.412, 8, Math.PI / 2, 0, 0, 0.95);
    bodyBolts.addLine(-0.70, 0.87, 2.412, 0.70, 0.87, 2.412, 8, Math.PI / 2, 0, 0, 0.95);

    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.105), plateMat);
    rearPlate.position.set(0, 0.96, 2.414);
    pickupGroup.add(rearPlate);

    // Задние фонари с защитными металлическими решётками
    [-0.84, 0.84].forEach((lx) => {
      addRoundedBox(pickupGroup, 0.13, 0.45, 0.062, 0.018, darkMetalMat, lx, 1.18, 2.365, 0, 0, 0, 3);
      const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.39), taillightMat);
      tl.position.set(lx, 1.18, 2.398);
      pickupGroup.add(tl);
      // Прутья защиты фонаря
      for (let i = -2; i <= 2; i++) {
        addBox(pickupGroup, 0.135, 0.012, 0.014, armorPlateMat, lx, 1.18 + i * 0.082, 2.412);
      }
      addBox(pickupGroup, 0.014, 0.44, 0.014, armorPlateMat, lx - 0.058, 1.18, 2.412);
      addBox(pickupGroup, 0.014, 0.44, 0.014, armorPlateMat, lx + 0.058, 1.18, 2.412);
    });

    // Силовой стальной задний бампер с буксировочными серьгами
    addBeveledArmorPlate(pickupGroup, 1.92, 0.17, 0.19, armorPlateMat, 0, 0.64, 2.45, 0, 0, 0);
    addBeveledArmorPlate(pickupGroup, 0.88, 0.04, 0.16, darkMetalMat, 0, 0.73, 2.46, 0, 0, 0);
    [-0.56, 0.56].forEach((sx) => {
      addBeveledArmorPlate(pickupGroup, 0.06, 0.09, 0.09, darkMetalMat, sx, 0.63, 2.55, 0, 0, 0);
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 16), shackleMat);
      shackle.position.set(sx, 0.60, 2.58);
      shackle.rotation.y = Math.PI / 2;
      pickupGroup.add(shackle);
    });

    // Две тактические антенны связи на пружинных основаниях по углам кузова
    [-0.86, 0.86].forEach((ax, idx) => {
      addCyl(pickupGroup, 0.022, 0.028, 0.09, 10, darkMetalMat, ax, 1.48, 2.26);
      addCyl(pickupGroup, 0.005, 0.011, idx === 0 ? 1.38 : 1.05, 8, darkMetalMat, ax, idx === 0 ? 2.18 : 2.02, 2.30, 0.06, 0, 0);
    });

    // === САЛОН И ИНТЕРЬЕР ===
    addBox(pickupGroup, 1.68, 0.06, 1.34, interiorDarkMat, 0, 0.72, -0.82);
    [-0.43, 0.43].forEach((fx) => {
      addRoundedBox(pickupGroup, 0.52, 0.014, 0.56, 0.005, rubberMat, fx, 0.755, -1.04, 0, 0, 0, 2);
    });

    addRoundedBox(pickupGroup, 0.075, 0.014, 0.055, 0.004, chromeMat, -0.46, 0.79, -1.32, 0.35, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.042, 0.014, 0.11, 0.004, rubberMat, -0.37, 0.80, -1.31, 0.25, 0, 0, 2);

    addBox(pickupGroup, 1.68, 0.68, 0.06, interiorDarkMat, 0, 1.06, -1.48);
    addRoundedBox(pickupGroup, 1.74, 0.70, 0.06, 0.018, camoMat, 0, 1.05, -0.18, 0, 0, 0, 3);

    const driverSeat = createDetailedSeat(seatFabricMat, interiorDarkMat, chassisSteelMat, chromeMat);
    driverSeat.position.set(-0.43, 0.75, -0.64);
    pickupGroup.add(driverSeat);

    const passSeat = createDetailedSeat(seatFabricMat, interiorDarkMat, chassisSteelMat, chromeMat);
    passSeat.position.set(0.43, 0.75, -0.64);
    pickupGroup.add(passSeat);

    addRoundedBox(pickupGroup, 1.56, 0.11, 0.44, 0.024, interiorDarkMat, 0, 0.80, -0.26, 0, 0, 0, 3);
    addRoundedBox(pickupGroup, 1.48, 0.05, 0.40, 0.014, seatFabricMat, 0, 0.85, -0.26, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 1.56, 0.34, 0.09, 0.022, interiorDarkMat, 0, 0.98, -0.13, 0.12, 0, 0, 3);
    [-0.45, 0.45].forEach((hrx) => {
      addRoundedBox(pickupGroup, 0.20, 0.11, 0.06, 0.020, interiorDarkMat, hrx, 1.18, -0.14, 0, 0, 0, 2);
    });

    addRoundedBox(pickupGroup, 0.24, 0.20, 0.94, 0.024, interiorDarkMat, 0, 0.85, -0.84, 0, 0, 0, 3);
    addRoundedBox(pickupGroup, 0.22, 0.055, 0.28, 0.018, seatFabricMat, 0, 0.97, -0.52, 0, 0, 0, 3);

    addCyl(pickupGroup, 0.032, 0.054, 0.075, 16, rubberMat, 0, 0.97, -0.96, 0, 0, 0);
    addCyl(pickupGroup, 0.012, 0.014, 0.11, 12, chromeMat, 0, 1.03, -0.96, -0.12, 0, 0);
    addRoundedBox(pickupGroup, 0.046, 0.062, 0.056, 0.016, interiorDarkMat, 0, 1.09, -0.955, 0, 0, 0, 3);

    addBentTube(
      pickupGroup,
      [
        new THREE.Vector3(-0.14, 0.94, -0.78),
        new THREE.Vector3(-0.15, 0.99, -0.66),
        new THREE.Vector3(-0.16, 1.03, -0.54)
      ],
      0.014,
      rubberMat,
      10,
      true
    );

    addRoundedBox(pickupGroup, 1.66, 0.28, 0.34, 0.032, interiorDarkMat, 0, 1.22, -1.34, 0, 0, 0, 4);
    addRoundedBox(pickupGroup, 0.44, 0.08, 0.18, 0.020, interiorDarkMat, -0.43, 1.37, -1.24, 0.12, 0, 0, 3);

    addRoundedBox(pickupGroup, 0.28, 0.24, 0.14, 0.018, darkMetalMat, 0, 1.18, -1.22, -0.14, 0, 0, 3);
    addRoundedBox(pickupGroup, 0.22, 0.11, 0.016, 0.005, dashGaugeMat, 0, 1.23, -1.155, -0.14, 0, 0, 2);
    [-0.075, 0.075].forEach((kx) => {
      addCyl(pickupGroup, 0.018, 0.018, 0.022, 16, chromeMat, kx, 1.12, -1.165, Math.PI / 2 - 0.14, 0, 0);
    });

    [-0.68, -0.18, 0.18, 0.68].forEach((vx) => {
      addRoundedBox(pickupGroup, 0.10, 0.046, 0.024, 0.008, darkMetalMat, vx, 1.31, -1.21, -0.12, 0, 0, 2);
    });

    const gaugePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.13), dashGaugeMat);
    gaugePlane.position.set(-0.43, 1.33, -1.175);
    gaugePlane.rotation.x = -0.18;
    pickupGroup.add(gaugePlane);

    const steeringWheel = createSteeringWheel(rubberMat, interiorDarkMat, darkMetalMat, chromeMat);
    steeringWheel.position.set(-0.43, 1.25, -1.04);
    steeringWheel.rotation.x = 0.34;
    pickupGroup.add(steeringWheel);

    addRoundedBox(pickupGroup, 0.20, 0.052, 0.032, 0.012, interiorDarkMat, 0, 1.91, -1.16, 0.15, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.022, 0.022, 0.07, 0.006, interiorDarkMat, 0, 1.96, -1.14, 0, 0, 0, 2);
    [-0.42, 0.42].forEach((vx) => {
      addRoundedBox(pickupGroup, 0.36, 0.014, 0.13, 0.005, interiorDarkMat, vx, 1.97, -1.06, 0.06, 0, 0, 2);
    });

    // === БРОНИРОВАННАЯ КРЫША, ЭКСПЕДИЦИОННЫЙ БАГАЖНИК И LED-БАЛКА ===
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 2.02, -0.66);
    pickupGroup.add(roofGroup);

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.50, -0.015);
    roofShape.lineTo(0.48, -0.015);
    roofShape.quadraticCurveTo(0.54, 0.025, 0.42, 0.042);
    roofShape.quadraticCurveTo(0.0, 0.068, -0.44, 0.036);
    roofShape.quadraticCurveTo(-0.55, 0.012, -0.50, -0.015);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.48,
      bevelEnabled: true,
      bevelThickness: 0.066,
      bevelSize: 0.052,
      bevelSegments: 5
    });
    roofGeo.rotateY(-Math.PI / 2);
    roofGeo.center();
    const roofMesh = new THREE.Mesh(roofGeo, camoMat);
    finalizeMesh(roofMesh, 0.65);
    roofGroup.add(roofMesh);

    // Накладная бронеплита крыши
    addBeveledArmorPlate(pickupGroup, 1.38, 0.026, 0.90, armorPlateMat, 0, 2.092, -0.66, 0, 0, 0);
    bodyBolts.addLine(-0.62, 2.108, -1.06, 0.62, 2.108, -1.06, 6, 0, 0, 0, 0.9);
    bodyBolts.addLine(-0.62, 2.108, -0.26, 0.62, 2.108, -0.26, 6, 0, 0, 0, 0.9);

    // Рейлинги крыши + тактическая LED-балка с защитной дугой
    [-0.68, 0.68].forEach((rx) => {
      addBeveledArmorPlate(pickupGroup, 0.036, 0.055, 0.96, darkMetalMat, rx, 2.12, -0.66, 0, 0, 0);
    });
    addBeveledArmorPlate(pickupGroup, 1.18, 0.072, 0.088, darkMetalMat, 0, 2.14, -1.10, 0, 0, 0);
    const ledStrip = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.042), lightbarLedMat);
    ledStrip.rotation.y = Math.PI;
    ledStrip.position.set(0, 2.14, -1.146);
    pickupGroup.add(ledStrip);
    addBentTube(
      pickupGroup,
      [
        new THREE.Vector3(-0.64, 2.10, -1.12),
        new THREE.Vector3(-0.60, 2.19, -1.16),
        new THREE.Vector3(0.60, 2.19, -1.16),
        new THREE.Vector3(0.64, 2.10, -1.12)
      ],
      0.014,
      armorPlateMat,
      16,
      false
    );

    addRoundedBox(pickupGroup, 1.44, 0.022, 1.24, 0.008, seatFabricMat, 0, 1.985, -0.68, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.16, 0.024, 0.12, 0.008, interiorDarkMat, 0, 1.972, -0.86, 0, 0, 0, 2);

    // === БРОНИРОВАННОЕ ЛОБОВОЕ СТЕКЛО И СТОЙКИ ===
    const wsY0 = 1.40,
      wsZ0 = -1.50;
    const wsY1 = 2.01,
      wsZ1 = -1.14;
    const wsDz = wsZ1 - wsZ0;
    const wsDy = wsY1 - wsY0;
    const wsLen = Math.hypot(wsDz, wsDy);
    const wsAng = Math.atan2(wsDz, wsDy);
    const wsMidY = (wsY0 + wsY1) * 0.5;
    const wsMidZ = (wsZ0 + wsZ1) * 0.5;

    // Усиленные передние (A) и задние (B) стойки с броненакладками
    [-0.81, 0.81].forEach((px) => {
      addBeveledArmorPlate(pickupGroup, 0.088, wsLen + 0.04, 0.092, armorPlateMat, px, wsMidY, wsMidZ, wsAng, 0, 0);
      addBeveledArmorPlate(pickupGroup, 0.094, 0.64, 0.112, armorPlateMat, px, 1.71, -0.18, 0, 0, 0);
    });

    addBeveledArmorPlate(pickupGroup, 1.66, 0.068, 0.092, armorPlateMat, 0, wsY1, wsZ1, 0, 0, 0);
    addBeveledArmorPlate(pickupGroup, 1.66, 0.068, 0.092, armorPlateMat, 0, wsY1, -0.18, 0, 0, 0);

    // Единый узел бронированного лобового стекла (раздельная бронерама + центральная стойка + козырёк)
    const wsGroup = new THREE.Group();
    wsGroup.position.set(0, wsMidY, wsMidZ);
    wsGroup.rotation.x = wsAng;
    pickupGroup.add(wsGroup);

    const wsBolts = createBoltBatch(wsGroup, boltSteelMat);

    // Толстый бронетриплекс
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, wsLen - 0.06, 0.036), glassMat);
    wsGroup.add(windshield);

    // Внешняя болтовая бронерама (верх, низ, лево, право + центральный бронеразделитель)
    addBeveledArmorPlate(wsGroup, 1.62, 0.095, 0.042, armorPlateMat, 0, wsLen * 0.5 - 0.04, -0.018, 0, 0, 0);
    addBeveledArmorPlate(wsGroup, 1.62, 0.095, 0.042, armorPlateMat, 0, -wsLen * 0.5 + 0.04, -0.018, 0, 0, 0);
    addBeveledArmorPlate(wsGroup, 0.095, wsLen, 0.042, armorPlateMat, -0.76, 0, -0.018, 0, 0, 0);
    addBeveledArmorPlate(wsGroup, 0.095, wsLen, 0.042, armorPlateMat, 0.76, 0, -0.018, 0, 0, 0);
    addBeveledArmorPlate(wsGroup, 0.088, wsLen - 0.04, 0.046, armorPlateMat, 0, 0, -0.020, 0, 0, 0);

    // Верхний откидной бронекозырёк над лобовым стеклом
    addBeveledArmorPlate(wsGroup, 1.60, 0.14, 0.024, armorPlateMat, 0, wsLen * 0.5 + 0.01, -0.085, 0.78, 0, 0);

    // Болты по периметру бронерамы лобового стекла
    wsBolts.addLine(-0.72, wsLen * 0.5 - 0.04, -0.041, 0.72, wsLen * 0.5 - 0.04, -0.041, 9, Math.PI / 2, 0, 0, 0.85);
    wsBolts.addLine(-0.72, -wsLen * 0.5 + 0.04, -0.041, 0.72, -wsLen * 0.5 + 0.04, -0.041, 9, Math.PI / 2, 0, 0, 0.85);
    wsBolts.addLine(0, -wsLen * 0.38, -0.045, 0, wsLen * 0.38, -0.045, 5, Math.PI / 2, 0, 0, 0.85);
    wsBolts.build();

    [-0.28, 0.24].forEach((wx) => {
      const wiper = addBox(pickupGroup, 0.40, 0.014, 0.014, rubberMat, wx + 0.1, 1.45, -1.535, 0, 0, 0.10);
      wiper.castShadow = false;
    });

    // Заднее окно кабины + бронерешётка защиты от осколков и гильз
    const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.46, 0.028), glassMat);
    rearWindow.position.set(0, 1.71, -0.175);
    pickupGroup.add(rearWindow);

    addBeveledArmorPlate(pickupGroup, 1.50, 0.06, 0.045, armorPlateMat, 0, 1.94, -0.15, 0, 0, 0);
    addBeveledArmorPlate(pickupGroup, 1.50, 0.06, 0.045, armorPlateMat, 0, 1.48, -0.15, 0, 0, 0);
    for (let i = -3; i <= 3; i++) {
      addBox(pickupGroup, 0.020, 0.44, 0.018, darkMetalMat, i * 0.20, 1.71, -0.135);
    }
    [-0.12, 0, 0.12].forEach((ry) => {
      addBox(pickupGroup, 1.44, 0.018, 0.016, darkMetalMat, 0, 1.71 + ry, -0.135);
    });

    // Шноркель (правая сторона, от крыла вдоль передней стойки до крыши)
    addBentTube(
      pickupGroup,
      [
        new THREE.Vector3(0.92, 1.26, -1.68),
        new THREE.Vector3(0.95, 1.32, -1.54),
        new THREE.Vector3(0.92, 1.46, -1.48),
        new THREE.Vector3(0.89, 1.98, -1.16),
        new THREE.Vector3(0.88, 2.08, -1.12)
      ],
      0.042,
      rubberMat,
      20,
      false
    );
    addBeveledArmorPlate(pickupGroup, 0.11, 0.10, 0.14, darkMetalMat, 0.88, 2.12, -1.12, 0, 0, 0);

    // Бронированные двери
    const leftDoor = createArmoredDoor(
      camoMat,
      armorPlateMat,
      boltSteelMat,
      interiorDarkMat,
      darkMetalMat,
      glassMat,
      darkMetalMat,
      mirrorGlassMat,
      turnSignalMat,
      chromeMat,
      -1
    );
    leftDoor.position.set(-0.865, 0.72, -0.84);
    pickupGroup.add(leftDoor);

    const rightDoor = createArmoredDoor(
      camoMat,
      armorPlateMat,
      boltSteelMat,
      interiorDarkMat,
      darkMetalMat,
      glassMat,
      darkMetalMat,
      mirrorGlassMat,
      turnSignalMat,
      chromeMat,
      1
    );
    rightDoor.position.set(0.865, 0.72, -0.84);
    pickupGroup.add(rightDoor);

    // === БРОНИРОВАННЫЕ ПЕРЕДНИЕ КРЫЛЬЯ, КАПОТ И СИЛОВАЯ ПЕРЕДНЯЯ ЧАСТЬ ===
    const leftFender = createSculptedSidePanel({
      zStart: -2.56,
      zEnd: -1.46,
      yBottom: 0.72,
      yTopFront: 1.28,
      yTopRear: 1.38,
      archZ: -1.72,
      archY: 0.42,
      archR: 0.505,
      thickness: 0.076,
      bevelSize: 0.022,
      bevelThickness: 0.026,
      roundFrontNose: true,
      mat: camoMat
    });
    leftFender.position.x = -0.885;
    pickupGroup.add(leftFender);

    const rightFender = createSculptedSidePanel({
      zStart: -2.56,
      zEnd: -1.46,
      yBottom: 0.72,
      yTopFront: 1.28,
      yTopRear: 1.38,
      archZ: -1.72,
      archY: 0.42,
      archR: 0.505,
      thickness: 0.076,
      bevelSize: 0.022,
      bevelThickness: 0.026,
      roundFrontNose: true,
      mat: camoMat
    });
    rightFender.position.x = 0.885;
    pickupGroup.add(rightFender);

    // Боковые броненакладки передних крыльев (защита моторного отсека)
    [-1, 1].forEach((sideSign) => {
      const boltRz = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;
      addBeveledArmorPlate(pickupGroup, 0.028, 0.30, 0.98, armorPlateMat, sideSign * 0.935, 1.15, -2.00, 0.07, 0, 0);
      bodyBolts.addLine(sideSign * 0.952, 1.25, -2.44, sideSign * 0.952, 1.31, -1.56, 6, 0, 0, boltRz, 0.9);
      bodyBolts.addLine(sideSign * 0.952, 1.04, -2.44, sideSign * 0.952, 1.07, -2.26, 2, 0, 0, boltRz, 0.9);
    });

    // Базовый капот
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-2.54, 1.24);
    hoodShape.quadraticCurveTo(-2.58, 1.30, -2.44, 1.33);
    hoodShape.bezierCurveTo(-2.12, 1.38, -1.76, 1.40, -1.46, 1.40);
    hoodShape.lineTo(-1.46, 1.32);
    hoodShape.lineTo(-2.54, 1.22);
    hoodShape.closePath();

    const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
      depth: 1.56,
      bevelEnabled: true,
      bevelThickness: 0.062,
      bevelSize: 0.048,
      bevelSegments: 5
    });
    hoodGeo.rotateY(-Math.PI / 2);
    hoodGeo.translate(0.78, 0, 0);
    const hoodMesh = new THREE.Mesh(hoodGeo, camoMat);
    finalizeMesh(hoodMesh, 0.65);
    pickupGroup.add(hoodMesh);

    // Накладная бронеплита капота с вентиляционными бронежалюзи и замками
    addBeveledArmorPlate(pickupGroup, 1.34, 0.028, 0.88, armorPlateMat, 0, 1.425, -1.96, 0.085, 0, 0);
    // Вентиляционные щели (жалюзи) на капоте
    for (let i = 0; i < 4; i++) {
      const lz = -2.14 + i * 0.11;
      const ly = 1.432 + i * 0.009;
      addBeveledArmorPlate(pickupGroup, 0.34, 0.018, 0.055, darkMetalMat, -0.34, ly, lz, 0.24, 0, 0);
      addBeveledArmorPlate(pickupGroup, 0.34, 0.018, 0.055, darkMetalMat, 0.34, ly, lz, 0.24, 0, 0);
    }
    // Внешние усиленные замки капота
    [-0.58, 0.58].forEach((lx) => {
      addBeveledArmorPlate(pickupGroup, 0.045, 0.032, 0.095, darkMetalMat, lx, 1.375, -2.44, 0.16, 0, 0);
      addCyl(pickupGroup, 0.010, 0.010, 0.03, 8, boltSteelMat, lx, 1.39, -2.44);
    });
    bodyBolts.addLine(-0.62, 1.404, -2.36, 0.62, 1.404, -2.36, 7, 0.085, 0, 0, 0.9);
    bodyBolts.addLine(-0.62, 1.478, -1.56, 0.62, 1.478, -1.56, 7, 0.085, 0, 0, 0.9);

    // Передняя панель + бронированная решётка радиатора
    addBeveledArmorPlate(pickupGroup, 1.76, 0.54, 0.09, armorPlateMat, 0, 1.04, -2.54, 0, 0, 0);

    const grille = createArmoredGrille(armorPlateMat, darkMetalMat, boltSteelMat);
    grille.position.set(0, 1.08, -2.59);
    pickupGroup.add(grille);

    // Фары с защитными стальными решётками и противотуманками
    [-0.70, 0.70].forEach((hx) => {
      addBeveledArmorPlate(pickupGroup, 0.34, 0.155, 0.085, darkMetalMat, hx, 1.16, -2.56, 0, 0, 0);
      const hlPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.105), headlightMat);
      hlPlane.rotation.y = Math.PI;
      hlPlane.position.set(hx, 1.16, -2.604);
      pickupGroup.add(hlPlane);

      // Защитная решётка фары
      [-0.032, 0, 0.032].forEach((gy) => {
        addBox(pickupGroup, 0.34, 0.012, 0.014, armorPlateMat, hx, 1.16 + gy, -2.625);
      });
      [-0.14, 0, 0.14].forEach((gx) => {
        addBox(pickupGroup, 0.012, 0.15, 0.014, armorPlateMat, hx + gx, 1.16, -2.625);
      });

      // Светодиодные габариты/поворотники в силовом бампере
      addBeveledArmorPlate(pickupGroup, 0.16, 0.068, 0.05, darkMetalMat, hx * 1.14, 0.78, -2.68, 0, 0, 0);
      const fog = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.036), turnSignalMat);
      fog.rotation.y = Math.PI;
      fog.position.set(hx * 1.14, 0.78, -2.708);
      pickupGroup.add(fog);
    });

    // === МАССИВНЫЙ СИЛОВОЙ БАМПЕР С ЛЕБЁДКОЙ И КЕНГУРЯТНИКОМ ===
    // Центральная гранёная секция силового бампера
    addBeveledArmorPlate(pickupGroup, 1.12, 0.28, 0.28, armorPlateMat, 0, 0.69, -2.72, 0, 0, 0);
    // Скошенные боковые крылья бампера (увеличенный угол въезда)
    [-1, 1].forEach((sideSign) => {
      addBeveledArmorPlate(pickupGroup, 0.48, 0.24, 0.24, armorPlateMat, sideSign * 0.74, 0.72, -2.66, 0, sideSign * 0.24, 0);
      // Буксировочные проушины и красные серьги (D-rings)
      addBeveledArmorPlate(pickupGroup, 0.06, 0.10, 0.11, darkMetalMat, sideSign * 0.44, 0.66, -2.87, 0, 0, 0);
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.013, 8, 16), shackleMat);
      shackle.position.set(sideSign * 0.44, 0.63, -2.91);
      shackle.rotation.y = Math.PI / 2;
      pickupGroup.add(shackle);
    });

    // Окно лебёдки + барабан с тросом + роликовый клюз (fairlead)
    addBox(pickupGroup, 0.42, 0.11, 0.16, chassisSteelMat, 0, 0.71, -2.81);
    addCyl(pickupGroup, 0.044, 0.044, 0.34, 14, boltSteelMat, 0, 0.71, -2.80, 0, 0, Math.PI / 2);
    addBeveledArmorPlate(pickupGroup, 0.36, 0.075, 0.028, darkMetalMat, 0, 0.71, -2.872, 0, 0, 0);
    addCyl(pickupGroup, 0.012, 0.012, 0.28, 8, chromeMat, 0, 0.735, -2.885, 0, 0, Math.PI / 2);
    addCyl(pickupGroup, 0.012, 0.012, 0.28, 8, chromeMat, 0, 0.685, -2.885, 0, 0, Math.PI / 2);

    // Мощный силовой кенгурятник (Bullbar) с защитой фар и радиатора
    addBentTube(
      pickupGroup,
      [
        new THREE.Vector3(-0.56, 0.80, -2.80),
        new THREE.Vector3(-0.52, 1.24, -2.84),
        new THREE.Vector3(-0.42, 1.32, -2.82),
        new THREE.Vector3(0.42, 1.32, -2.82),
        new THREE.Vector3(0.52, 1.24, -2.84),
        new THREE.Vector3(0.56, 0.80, -2.80)
      ],
      0.032,
      darkMetalMat,
      24,
      false
    );
    // Боковые дуги защиты фар
    [-1, 1].forEach((sideSign) => {
      addBentTube(
        pickupGroup,
        [
          new THREE.Vector3(sideSign * 0.52, 1.24, -2.83),
          new THREE.Vector3(sideSign * 0.88, 1.24, -2.76),
          new THREE.Vector3(sideSign * 0.93, 1.12, -2.68),
          new THREE.Vector3(sideSign * 0.91, 0.82, -2.65)
        ],
        0.024,
        darkMetalMat,
        16,
        false
      );
      // Вертикальные бронестойки-клыки кенгурятника
      addBeveledArmorPlate(pickupGroup, 0.048, 0.44, 0.14, armorPlateMat, sideSign * 0.34, 1.02, -2.82, -0.08, 0, 0);
    });
    // Горизонтальная перемычка кенгурятника
    addCyl(pickupGroup, 0.024, 0.024, 1.04, 12, darkMetalMat, 0, 1.05, -2.85, 0, 0, Math.PI / 2);

    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.098), plateMat);
    frontPlate.rotation.y = Math.PI;
    frontPlate.position.set(0, 0.59, -2.866);
    pickupGroup.add(frontPlate);

    // Финализируем все болты кузова одним InstancedMesh
    bodyBolts.build();

    // Бортовые декали (вынесены поверх бронеплит)
    const rightDecal = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 0.66), decalMat);
    rightDecal.position.set(0.955, 1.06, 0.98);
    rightDecal.rotation.y = Math.PI / 2;
    pickupGroup.add(rightDecal);

    const leftDecal = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 0.66), decalMat);
    leftDecal.position.set(-0.955, 1.06, 0.98);
    leftDecal.rotation.y = -Math.PI / 2;
    pickupGroup.add(leftDecal);

    const model = {
      group: pickupGroup,
      wheelGroups,
      suspensionAxes: { pitch: 'x', roll: 'z' },
      materials: {
        camoMat,
        armorPlateMat,
        darkMetalMat,
        rubberMat,
        alloyRimMat,
        glassMat
      }
    };

    model.attachMachineGun = function (machineGun) {
      if (model.turret) return model;

      const turret = {
        base: machineGun.turretBase,
        yaw: machineGun.turretYaw,
        pitch: machineGun.turretPitch,
        muzzle: machineGun.muzzleFlashMeshes[0],
        setAim(yawRad, pitchRad) {
          if (typeof yawRad === 'number') {
            turret.yaw.rotation.y = yawRad;
          }
          if (typeof pitchRad === 'number') {
            turret.pitch.rotation.x = Math.max(-0.26, Math.min(1.14, pitchRad));
          }
        }
      };
      const collisionSystem = createPickupCollisionSystem(pickupGroup, turret.yaw);

      pickupGroup.userData.turret = turret;
      pickupGroup.userData.colliders = collisionSystem.colliders;
      pickupGroup.userData.colliderMeshes = collisionSystem.meshes;
      pickupGroup.userData.updateColliders = collisionSystem.update;
      pickupGroup.userData.checkSphereCollision = collisionSystem.checkSphere;
      pickupGroup.userData.checkBoxCollision = collisionSystem.checkBox;
      pickupGroup.userData.resolveCollision = collisionSystem.resolveSphere;

      model.turret = turret;
      model.colliders = collisionSystem.colliders;
      model.colliderMeshes = collisionSystem.meshes;
      model.updateColliders = collisionSystem.update;
      model.checkSphereCollision = collisionSystem.checkSphere;
      model.checkBoxCollision = collisionSystem.checkBox;
      model.resolveCollision = collisionSystem.resolveSphere;
      model.getWorldBoundingBox = collisionSystem.getWorldBoundingBox;
      return model;
    };

    return model;
  };
})(window.PVO);