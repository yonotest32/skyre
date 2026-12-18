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

    const { canvas: paintDiffCanvas, context: pCtx } = createTextureCanvas();
    const { canvas: paintBumpCanvas, context: pbCtx } = createTextureCanvas();
    const { canvas: paintRoughCanvas, context: prCtx } = createTextureCanvas();

    pCtx.fillStyle = '#5f656d';
    pCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    pbCtx.fillStyle = '#808080';
    pbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    prCtx.fillStyle = '#525252';
    prCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let i = 0; i < 160; i++) {
      const cx = rand() * SIZE_4K;
      const cy = rand() * SIZE_4K;
      const rad = 180 + rand() * 540;
      const g = pCtx.createRadialGradient(cx, cy, rad * 0.06, cx, cy, rad);
      const isLight = rand() > 0.45;
      g.addColorStop(0, isLight ? 'rgba(156, 164, 174, 0.11)' : 'rgba(54, 59, 66, 0.11)');
      g.addColorStop(1, 'rgba(95, 101, 109, 0)');
      pCtx.fillStyle = g;
      pCtx.beginPath();
      pCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      pCtx.fill();

      const rg = prCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      rg.addColorStop(0, rand() > 0.5 ? 'rgba(130,130,130,0.08)' : 'rgba(65,65,65,0.08)');
      rg.addColorStop(1, 'rgba(82,82,82,0)');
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
      const flake = rand() > 0.965 ? (rand() > 0.5 ? 65 : -45) : (rand() - 0.5) * 34;
      const v = Math.max(0, Math.min(255, 128 + Math.floor(flake)));
      gImg.data[i] = v;
      gImg.data[i + 1] = v;
      gImg.data[i + 2] = Math.min(255, v + 4);
      gImg.data[i + 3] = 44;
    }
    gCtx.putImageData(gImg, 0, 0);
    const grainPattern = pCtx.createPattern(grainTile, 'repeat');
    pCtx.fillStyle = grainPattern;
    pCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    pbCtx.fillStyle = grainPattern;
    pbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    const { canvas: tireDiffCanvas, context: tdCtx } = createTextureCanvas();
    const { canvas: tireBumpCanvas, context: tbCtx } = createTextureCanvas();

    tdCtx.fillStyle = '#101215';
    tdCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    tbCtx.fillStyle = '#1c1c1c';
    tbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    [820, 1520, 2570, 3270].forEach((gx) => {
      tdCtx.fillStyle = '#07080a';
      tdCtx.fillRect(gx - 40, 0, 80, SIZE_4K);
      tbCtx.fillStyle = '#0e0e0e';
      tbCtx.fillRect(gx - 44, 0, 88, SIZE_4K);
    });

    const rows = 48;
    const rowH = SIZE_4K / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const shift = (r % 2) * 34;

      [
        { x: 130, w: 650 },
        { x: 865, w: 615 },
        { x: 1565, w: 965 },
        { x: 2615, w: 615 },
        { x: 3315, w: 650 }
      ].forEach((rib) => {
        tdCtx.fillStyle = '#1b1e23';
        tbCtx.fillStyle = '#f2f2f2';
        tdCtx.fillRect(rib.x, y + 6 + shift * 0.16, rib.w, rowH - 12);
        tbCtx.fillRect(rib.x, y + 6 + shift * 0.16, rib.w, rowH - 12);

        tbCtx.strokeStyle = '#252525';
        tbCtx.lineWidth = 5;
        tbCtx.beginPath();
        tbCtx.moveTo(rib.x + 22, y + rowH * 0.5);
        tbCtx.lineTo(rib.x + rib.w - 22, y + rowH * 0.5);
        tbCtx.stroke();
      });
    }

    for (let i = 0; i < 6500 * detailScale; i++) {
      const rx = rand() * SIZE_4K;
      const ry = rand() * SIZE_4K;
      const rw = 6 + rand() * 26;
      const rh = 3 + rand() * 10;
      tdCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
      tdCtx.fillRect(rx, ry, rw, rh);
      tbCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      tbCtx.fillRect(rx, ry, rw, rh);
    }

    const { canvas: steelWheelDiffCanvas, context: swdCtx } = createTextureCanvas();
    const { canvas: steelWheelBumpCanvas, context: swbCtx } = createTextureCanvas();

    swdCtx.fillStyle = '#bcc2c8';
    swdCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    swbCtx.fillStyle = '#808080';
    swbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let i = 0; i < 3600 * detailScale; i++) {
      const y = rand() * SIZE_4K;
      const x = rand() * SIZE_4K;
      const w = 140 + rand() * 780;
      const light = rand() > 0.5;
      swdCtx.fillStyle = light ? 'rgba(255,255,255,0.055)' : 'rgba(32,37,44,0.065)';
      swdCtx.fillRect(x, y, w, 2 + rand() * 2);
      swbCtx.fillStyle = light ? 'rgba(220,220,220,0.09)' : 'rgba(45,45,45,0.09)';
      swbCtx.fillRect(x, y, w, 2);
    }

    const { canvas: bedDiffCanvas, context: bdCtx } = createTextureCanvas();
    const { canvas: bedBumpCanvas, context: bbCtx } = createTextureCanvas();

    bdCtx.fillStyle = '#191c20';
    bdCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    bbCtx.fillStyle = '#606060';
    bbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let x = 128; x < SIZE_4K; x += 256) {
      bdCtx.fillStyle = '#272c33';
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

    const { canvas: seatDiffCanvas, context: sdCtx } = createTextureCanvas();
    const { canvas: seatBumpCanvas, context: sbCtx } = createTextureCanvas();

    sdCtx.fillStyle = '#22262b';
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

    const decalCanvas = document.createElement('canvas');
    decalCanvas.width = 64;
    decalCanvas.height = 64;
    const dcCtx = decalCanvas.getContext('2d');
    dcCtx.clearRect(0, 0, decalCanvas.width, decalCanvas.height);

    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = 2048;
    plateCanvas.height = 512;
    const plCtx = plateCanvas.getContext('2d');
    plCtx.fillStyle = '#e7ebef';
    plCtx.fillRect(0, 0, plateCanvas.width, plateCanvas.height);
    plCtx.strokeStyle = '#1c2126';
    plCtx.lineWidth = 14;
    plCtx.strokeRect(20, 20, plateCanvas.width - 40, plateCanvas.height - 40);
    plCtx.fillStyle = '#cfd6de';
    plCtx.fillRect(46, 46, plateCanvas.width - 92, plateCanvas.height - 92);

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

    function finalizeMesh(mesh, uvScale) {
      if (mesh && mesh.geometry) {
        applyBoxProjectedUVs(mesh.geometry, uvScale || 0.75);
      }
      if (mesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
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
        bevelSegments: bevelSegs || 5
      });
      geo.center();

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      finalizeMesh(mesh, 0.8);
      parent.add(mesh);
      return mesh;
    }

    function addBentTube(parent, pts, radius, mat, tubularSegs, capEnds) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, tubularSegs || 28, radius, 14, false);
      const mesh = new THREE.Mesh(geo, mat);
      finalizeMesh(mesh, 1.2);
      parent.add(mesh);

      if (capEnds) {
        const capGeo = new THREE.SphereGeometry(radius, 12, 10);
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
        bevelSize = 0.026,
        bevelThickness = 0.030,
        roundFrontNose = false,
        roundRearCorner = false,
        mat
      } = cfg;

      const shape = new THREE.Shape();
      const frontR = roundFrontNose ? 0.14 : 0.03;
      const rearR = roundRearCorner ? 0.11 : 0.03;

      shape.moveTo(zStart + frontR, yBottom);

      const aLeft = archZ - archR;
      const aRight = archZ + archR;

      if (aLeft > zStart + frontR) {
        shape.lineTo(aLeft, yBottom);
      }

      const steps = 44;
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
      const yTopMid = (yTopFront + yTopRear) * 0.5 + 0.018;
      shape.quadraticCurveTo(zMid, yTopMid, zStart + frontR, yTopFront);

      if (roundFrontNose) {
        shape.quadraticCurveTo(zStart, yTopFront, zStart, yTopFront - frontR * 1.6);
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
        bevelSegments: 6
      });
      geo.rotateY(-Math.PI / 2);
      geo.translate(coreDepth * 0.5, 0, 0);

      const mesh = new THREE.Mesh(geo, mat);
      finalizeMesh(mesh, 0.65);
      return mesh;
    }

    function createMussoSteelWheel(
      tireMat,
      sidewallMat,
      steelRimMat,
      darkMetalMat,
      chromeMat,
      isLeftSide
    ) {
      const g = new THREE.Group();
      const R = 0.41;
      const W = 0.255;

      const tireGeo = new THREE.CylinderGeometry(R, R, W, 44, 1, true);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      finalizeMesh(tire, 1.5);
      g.add(tire);

      const sidewallTor = new THREE.TorusGeometry(R * 0.77, 0.094, 20, 44);
      sidewallTor.rotateY(Math.PI / 2);
      [-W * 0.24, W * 0.24].forEach((xOff) => {
        const sw = new THREE.Mesh(sidewallTor, sidewallMat);
        sw.position.x = xOff;
        sw.scale.set(0.62, 1.0, 1.0);
        finalizeMesh(sw, 1.4);
        g.add(sw);
      });

      const rimRadius = R * 0.55;
      const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, W * 0.84, 36, 1, true);
      barrelGeo.rotateZ(Math.PI / 2);
      const barrel = new THREE.Mesh(barrelGeo, steelRimMat);
      finalizeMesh(barrel, 1.6);
      g.add(barrel);

      const lipGeo = new THREE.TorusGeometry(rimRadius, 0.016, 14, 40);
      lipGeo.rotateY(Math.PI / 2);
      const outerLip = new THREE.Mesh(lipGeo, steelRimMat);
      outerLip.position.x = W * 0.42;
      finalizeMesh(outerLip, 1.8);
      g.add(outerLip);

      const faceDiscGeo = new THREE.CylinderGeometry(rimRadius * 0.96, rimRadius * 0.84, 0.032, 36);
      faceDiscGeo.rotateZ(Math.PI / 2);
      const faceDisc = new THREE.Mesh(faceDiscGeo, steelRimMat);
      faceDisc.position.x = W * 0.34;
      finalizeMesh(faceDisc, 1.8);
      g.add(faceDisc);

      const recessTor = new THREE.TorusGeometry(rimRadius * 0.54, 0.014, 12, 32);
      recessTor.rotateY(Math.PI / 2);
      const recess = new THREE.Mesh(recessTor, darkMetalMat);
      recess.position.x = W * 0.365;
      g.add(recess);

      const ventCount = 12;
      for (let i = 0; i < ventCount; i++) {
        const ang = (i / ventCount) * Math.PI * 2;
        addRoundedBox(
          g,
          0.022,
          0.028,
          0.044,
          0.006,
          darkMetalMat,
          W * 0.36,
          Math.cos(ang) * (rimRadius * 0.72),
          Math.sin(ang) * (rimRadius * 0.72),
          -ang,
          0,
          0,
          2
        );
      }

      const capGeo = new THREE.CylinderGeometry(0.056, 0.068, 0.048, 24);
      capGeo.rotateZ(Math.PI / 2);
      const cap = new THREE.Mesh(capGeo, steelRimMat);
      cap.position.x = W * 0.38;
      finalizeMesh(cap, 2.0);
      g.add(cap);

      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.052, 18), chromeMat);
      badge.rotation.x = Math.PI / 2;
      badge.rotation.z = Math.PI / 2;
      badge.position.x = W * 0.385;
      g.add(badge);

      const lugNutGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.022, 6);
      lugNutGeo.rotateZ(Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const nut = new THREE.Mesh(lugNutGeo, darkMetalMat);
        nut.position.set(W * 0.37, Math.cos(ang) * 0.082, Math.sin(ang) * 0.082);
        g.add(nut);
      }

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

    function createMussoDoor(outerMat, innerMat, trimMat, glassMat, handleMat, mirrorGlassMat, turnSignalMat, chromeMat, sideSign) {
      const door = new THREE.Group();
      const w = 0.072;
      const hLower = 0.69;
      const zFront = -0.62;
      const zBack = 0.62;
      const d = zBack - zFront;

      addRoundedBox(door, w, hLower, d, 0.024, outerMat, 0, hLower * 0.5, 0, 0, 0, 0, 5);

      addRoundedBox(door, 0.016, 0.044, d * 0.88, 0.008, outerMat, sideSign * (w * 0.52), 0.36, 0, 0, 0, 0, 3);

      addRoundedBox(door, 0.024, hLower * 0.90, d * 0.92, 0.008, innerMat, -sideSign * (w * 0.48), hLower * 0.5, 0, 0, 0, 0, 2);
      addRoundedBox(door, 0.062, 0.058, d * 0.54, 0.018, trimMat, -sideSign * (w * 0.68), 0.44, 0.04, 0, 0, 0, 3);
      addRoundedBox(door, 0.024, 0.016, 0.12, 0.004, chromeMat, -sideSign * (w * 0.72), 0.472, 0.06, 0, 0, 0, 2);
      addRoundedBox(door, 0.018, 0.036, 0.11, 0.006, chromeMat, -sideSign * (w * 0.62), 0.55, 0.30, 0, 0, 0, 2);
      addCyl(door, 0.065, 0.065, 0.014, 20, trimMat, -sideSign * (w * 0.60), 0.20, 0.24, 0, 0, Math.PI / 2);
      addRoundedBox(door, 0.024, 0.14, 0.34, 0.008, trimMat, -sideSign * (w * 0.60), 0.17, -0.18, 0, 0, 0, 2);

      addRoundedBox(door, 0.028, 0.028, 0.14, 0.009, handleMat, sideSign * (w * 0.62), 0.56, 0.34, 0, 0, 0, 3);

      addRoundedBox(door, w * 1.03, 0.022, d * 0.96, 0.008, trimMat, 0, hLower, 0, 0, 0, 0, 2);

      const yTop = 1.30;
      const zFrontTop = -0.22;
      const dz = zFrontTop - zFront;
      const dy = yTop - hLower;
      const slantLen = Math.hypot(dz, dy);
      const slantAng = Math.atan2(dz, dy);

      addRoundedBox(
        door,
        w * 0.70,
        slantLen,
        0.048,
        0.014,
        outerMat,
        0,
        (hLower + yTop) * 0.5,
        (zFront + zFrontTop) * 0.5,
        slantAng,
        0,
        0,
        4
      );
      addRoundedBox(door, w * 0.70, dy, 0.056, 0.014, outerMat, 0, (hLower + yTop) * 0.5, zBack - 0.025, 0, 0, 0, 3);
      const topLen = zBack - zFrontTop;
      addRoundedBox(door, w * 0.70, 0.044, topLen, 0.014, outerMat, 0, yTop - 0.018, (zFrontTop + zBack) * 0.5, 0, 0, 0, 3);

      const glassShape = new THREE.Shape();
      glassShape.moveTo(zFront + 0.04, hLower + 0.01);
      glassShape.lineTo(zBack - 0.04, hLower + 0.01);
      glassShape.lineTo(zBack - 0.04, yTop - 0.032);
      glassShape.lineTo(zFrontTop + 0.025, yTop - 0.032);
      glassShape.closePath();

      const glassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 0.012, bevelEnabled: false });
      glassGeo.rotateY(-Math.PI / 2);
      glassGeo.translate(0.006, 0, 0);
      const pane = new THREE.Mesh(glassGeo, glassMat);
      door.add(pane);

      addBentTube(
        door,
        [
          new THREE.Vector3(sideSign * 0.03, hLower + 0.055, zFront + 0.10),
          new THREE.Vector3(sideSign * 0.11, hLower + 0.075, zFront + 0.11),
          new THREE.Vector3(sideSign * 0.18, hLower + 0.085, zFront + 0.10)
        ],
        0.018,
        trimMat,
        10,
        false
      );
      addRoundedBox(door, 0.165, 0.135, 0.105, 0.036, outerMat, sideSign * 0.215, hLower + 0.09, zFront + 0.10, 0, 0, 0, 5);
      addRoundedBox(door, 0.168, 0.024, 0.108, 0.008, trimMat, sideSign * 0.215, hLower + 0.024, zFront + 0.10, 0, 0, 0, 2);
      addRoundedBox(door, 0.022, 0.018, 0.088, 0.006, turnSignalMat, sideSign * 0.298, hLower + 0.075, zFront + 0.105, 0, 0, 0, 2);
      addRoundedBox(door, 0.135, 0.108, 0.010, 0.004, mirrorGlassMat, sideSign * 0.215, hLower + 0.09, zFront + 0.152, 0, 0, 0, 2);

      return door;
    }

    function createMussoGrille(outerFrameMat, slatMat, darkMeshMat, emblemMat) {
      const grille = new THREE.Group();
      const wTop = 1.06;
      const wBot = 0.88;
      const h = 0.42;

      const shape = new THREE.Shape();
      shape.moveTo(-wTop * 0.5, h * 0.5);
      shape.lineTo(wTop * 0.5, h * 0.5);
      shape.lineTo(wBot * 0.52, -h * 0.5);
      shape.lineTo(-wBot * 0.52, -h * 0.5);
      shape.closePath();

      const frameGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.042,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 4
      });
      frameGeo.center();
      const bgMesh = new THREE.Mesh(frameGeo, darkMeshMat);
      finalizeMesh(bgMesh, 1.2);
      grille.add(bgMesh);

      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        const y = h * 0.34 - t * (h * 0.68);
        const wRow = (wTop * (1 - t) + wBot * t) * 0.94;
        addRoundedBox(grille, wRow, 0.036, 0.032, 0.010, slatMat, 0, y, -0.028, 0, 0, 0, 3);
      }

      addRoundedBox(grille, 0.16, h * 0.96, 0.046, 0.014, outerFrameMat, 0, 0, -0.026, 0, 0, 0, 3);
      const badgeRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 14, 28), emblemMat);
      badgeRing.position.set(0, 0.02, -0.052);
      grille.add(badgeRing);

      const badgeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.014, 24), emblemMat);
      badgeCore.rotation.x = Math.PI / 2;
      badgeCore.position.set(0, 0.02, -0.048);
      grille.add(badgeCore);

      return grille;
    }

    function createPickupCollisionSystem(pickupGrp, turretYawGrp) {
      const raycastMat = new THREE.MeshBasicMaterial({ visible: false });

      const localBoxes = [
        { name: 'chassis_underbody', min: new THREE.Vector3(-0.92, 0.32, -2.72), max: new THREE.Vector3(0.92, 0.74, 2.46) },
        { name: 'front_bumper_bullbar', min: new THREE.Vector3(-0.96, 0.54, -2.84), max: new THREE.Vector3(0.96, 1.24, -2.54) },
        { name: 'front_hood_engine', min: new THREE.Vector3(-0.92, 0.72, -2.56), max: new THREE.Vector3(0.92, 1.44, -1.46) },
        { name: 'cabin_compartment', min: new THREE.Vector3(-0.90, 0.72, -1.46), max: new THREE.Vector3(0.90, 2.08, -0.16) },
        { name: 'bed_floor', min: new THREE.Vector3(-0.88, 0.72, -0.16), max: new THREE.Vector3(0.88, 0.86, 2.38) },
        { name: 'bed_wall_left', min: new THREE.Vector3(-0.93, 0.72, -0.16), max: new THREE.Vector3(-0.80, 1.42, 2.38) },
        { name: 'bed_wall_right', min: new THREE.Vector3(0.80, 0.72, -0.16), max: new THREE.Vector3(0.93, 1.42, 2.38) },
        { name: 'bed_tailgate', min: new THREE.Vector3(-0.90, 0.72, 2.28), max: new THREE.Vector3(0.90, 1.42, 2.40) },
        { name: 'rear_bumper', min: new THREE.Vector3(-0.96, 0.52, 2.36), max: new THREE.Vector3(0.96, 0.75, 2.54) },
        { name: 'turret_pedestal', min: new THREE.Vector3(-0.24, 0.84, 0.48), max: new THREE.Vector3(0.24, 1.72, 0.96) }
      ];

      const localWheels = [
        { name: 'wheel_fl', center: new THREE.Vector3(-0.84, 0.41, -1.72), radius: 0.42, width: 0.27 },
        { name: 'wheel_fr', center: new THREE.Vector3(0.84, 0.41, -1.72), radius: 0.42, width: 0.27 },
        { name: 'wheel_rl', center: new THREE.Vector3(-0.84, 0.41, 1.42), radius: 0.42, width: 0.27 },
        { name: 'wheel_rr', center: new THREE.Vector3(0.84, 0.41, 1.42), radius: 0.42, width: 0.27 }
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

    const camoMat = new THREE.MeshStandardMaterial({
      map: pTex.bodyMap || textures.paintDiff,
      bumpMap: pTex.bodyBump || textures.paintBump,
      bumpScale: 0.012,
      roughnessMap: textures.paintRough,
      color: 0x767e88,
      roughness: 0.30,
      metalness: 0.68
    });

    const darkMetalMat = new THREE.MeshStandardMaterial({
      map: textures.bedDiff,
      bumpMap: textures.bedBump,
      bumpScale: 0.008,
      color: 0x262b31,
      roughness: 0.38,
      metalness: 0.72
    });

    const chassisSteelMat = new THREE.MeshStandardMaterial({
      map: textures.bedBump,
      bumpMap: textures.bedBump,
      bumpScale: 0.010,
      color: 0x1d2126,
      roughness: 0.52,
      metalness: 0.74
    });

    const alloyRimMat = new THREE.MeshStandardMaterial({
      map: pTex.rimMap || textures.steelWheelDiff,
      bumpMap: pTex.rimBump || textures.steelWheelBump,
      bumpScale: 0.018,
      color: 0xdce2e8,
      roughness: 0.25,
      metalness: 0.88
    });

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe8eef4,
      roughness: 0.14,
      metalness: 0.96
    });

    const tireTreadMat = new THREE.MeshStandardMaterial({
      map: pTex.tireMap || textures.tireDiff,
      bumpMap: pTex.tireBump || textures.tireBump,
      bumpScale: 0.042,
      color: 0x181b1f,
      roughness: 0.78,
      metalness: 0.08
    });

    const rubberMat = new THREE.MeshStandardMaterial({
      map: textures.tireBump,
      bumpMap: textures.tireBump,
      bumpScale: 0.012,
      color: 0x121518,
      roughness: 0.76,
      metalness: 0.08
    });

    const interiorDarkMat = new THREE.MeshStandardMaterial({
      map: textures.seatDiff,
      bumpMap: textures.seatBump,
      bumpScale: 0.012,
      color: 0x202429,
      roughness: 0.75,
      metalness: 0.14
    });

    const seatFabricMat = new THREE.MeshStandardMaterial({
      map: pTex.seatMap || textures.seatDiff,
      bumpMap: pTex.seatBump || textures.seatBump,
      bumpScale: 0.024,
      color: 0x353b42,
      roughness: 0.85,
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
          color: 0x192530,
          emissive: 0x56b2ff,
          emissiveIntensity: 0.28,
          roughness: 0.22
        });

    const bedLinerMat = new THREE.MeshStandardMaterial({
      map: pTex.bedMap || textures.bedDiff,
      bumpMap: pTex.bedBump || textures.bedBump,
      bumpScale: 0.032,
      color: 0x262b30,
      roughness: 0.74,
      metalness: 0.24
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x22333d,
      roughness: 0.05,
      metalness: 0.15,
      reflectivity: 0.95,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide
    });

    const mirrorGlassMat = new THREE.MeshStandardMaterial({
      color: 0xdbe7ee,
      roughness: 0.05,
      metalness: 0.96
    });

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffbc52,
      emissiveIntensity: 1.05,
      roughness: 0.10
    });

    const turnSignalMat = new THREE.MeshStandardMaterial({
      color: 0xffb038,
      emissive: 0xff9500,
      emissiveIntensity: 1.1,
      roughness: 0.14
    });

    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xc91e16,
      emissive: 0xff2e1c,
      emissiveIntensity: 0.45,
      roughness: 0.20
    });

    const decalMat = new THREE.MeshStandardMaterial({
      map: pTex.decalTex || textures.decalTex,
      transparent: true,
      roughness: 0.34,
      metalness: 0.22,
      depthWrite: false
    });

    const plateMat = new THREE.MeshStandardMaterial({
      map: pTex.plateTex || textures.plateTex,
      roughness: 0.30,
      metalness: 0.22
    });

    addRoundedBox(pickupGroup, 0.09, 0.12, 4.82, 0.015, chassisSteelMat, -0.40, 0.50, -0.18, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.09, 0.12, 4.82, 0.015, chassisSteelMat, 0.40, 0.50, -0.18, 0, 0, 0, 2);
    [-2.35, -1.50, -0.35, 0.85, 2.00].forEach((zCross) => {
      addRoundedBox(pickupGroup, 0.76, 0.10, 0.09, 0.012, chassisSteelMat, 0, 0.50, zCross, 0, 0, 0, 2);
    });

    addCyl(pickupGroup, 0.046, 0.046, 1.62, 16, chassisSteelMat, 0, 0.41, -1.72, 0, 0, Math.PI / 2);
    addCyl(pickupGroup, 0.050, 0.050, 1.62, 16, chassisSteelMat, 0, 0.41, 1.42, 0, 0, Math.PI / 2);
    addCyl(pickupGroup, 0.034, 0.034, 3.10, 14, chassisSteelMat, 0, 0.45, -0.15, Math.PI / 2, 0, 0);

    addRoundedBox(pickupGroup, 1.82, 0.11, 0.24, 0.024, rubberMat, 0, 0.54, -2.56, 0.15, 0, 0, 3);
    [-0.90, 0.90].forEach((rx) => {
      addRoundedBox(pickupGroup, 0.06, 0.07, 1.28, 0.016, rubberMat, rx, 0.62, -0.82, 0, 0, 0, 3);
    });

    const wheelGroups = [];
    const wheelSpecs = [
      { x: -0.84, y: 0.41, z: -1.72, left: true },
      { x: 0.84, y: 0.41, z: -1.72, left: false },
      { x: -0.84, y: 0.41, z: 1.42, left: true },
      { x: 0.84, y: 0.41, z: 1.42, left: false }
    ];

    wheelSpecs.forEach(({ x, y, z, left }) => {
      const wheel = createMussoSteelWheel(
        tireTreadMat,
        rubberMat,
        alloyRimMat,
        darkMetalMat,
        chromeMat,
        left
      );
      wheel.position.set(x, y, z);
      wheel.userData.suspension = {
        localX: x,
        localZ: z,
        restY: y,
        restSteeringY: wheel.rotation.y,
        radius: 0.41,
        front: z < 0,
        left: x < 0
      };
      pickupGroup.add(wheel);
      wheelGroups.push(wheel);

      const sideSign = left ? -1 : 1;

      const archBody = new THREE.Mesh(new THREE.TorusGeometry(0.495, 0.032, 14, 36, Math.PI), camoMat);
      archBody.rotation.y = Math.PI / 2;
      archBody.scale.set(1.0, 1.0, 1.14);
      archBody.position.set(sideSign * 0.905, y + 0.01, z);
      finalizeMesh(archBody, 1.0);
      pickupGroup.add(archBody);

      const archLip = new THREE.Mesh(new THREE.TorusGeometry(0.495, 0.014, 10, 36, Math.PI), rubberMat);
      archLip.rotation.y = Math.PI / 2;
      archLip.scale.set(1.0, 1.0, 1.14);
      archLip.position.set(sideSign * 0.926, y + 0.01, z);
      finalizeMesh(archLip, 1.0);
      pickupGroup.add(archLip);

      const linerGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 24, 1, true, 0, Math.PI);
      linerGeo.rotateZ(Math.PI / 2);
      const liner = new THREE.Mesh(linerGeo, rubberMat);
      liner.position.set(sideSign * 0.74, y + 0.01, z);
      finalizeMesh(liner, 1.0);
      pickupGroup.add(liner);

      if (z > 0) {
        addRoundedBox(pickupGroup, 0.24, 0.22, 0.018, 0.008, rubberMat, sideSign * 0.84, 0.34, z + 0.48, 0, 0, 0, 2);
      }
    });

    addRoundedBox(pickupGroup, 1.70, 0.06, 2.44, 0.014, bedLinerMat, 0, 0.80, 1.12, 0, 0, 0, 2);

    const leftBedSide = createSculptedSidePanel({
      zStart: -0.12,
      zEnd: 2.38,
      yBottom: 0.70,
      yTopFront: 1.40,
      yTopRear: 1.40,
      archZ: 1.42,
      archY: 0.42,
      archR: 0.495,
      thickness: 0.072,
      bevelSize: 0.026,
      bevelThickness: 0.030,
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
      archR: 0.495,
      thickness: 0.072,
      bevelSize: 0.026,
      bevelThickness: 0.030,
      roundRearCorner: true,
      mat: camoMat
    });
    rightBedSide.position.x = 0.885;
    pickupGroup.add(rightBedSide);

    addRoundedBox(pickupGroup, 0.026, 0.56, 2.38, 0.008, bedLinerMat, -0.842, 1.12, 1.12, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.026, 0.56, 2.38, 0.008, bedLinerMat, 0.842, 1.12, 1.12, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 1.72, 0.60, 0.055, 0.015, camoMat, 0, 1.10, -0.09, 0, 0, 0, 2);

    addRoundedBox(pickupGroup, 1.74, 0.64, 0.072, 0.024, camoMat, 0, 1.08, 2.35, 0, 0, 0, 4);
    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.105), plateMat);
    rearPlate.position.set(0, 0.94, 2.39);
    pickupGroup.add(rearPlate);

    [-0.84, 0.84].forEach((lx) => {
      addRoundedBox(pickupGroup, 0.12, 0.44, 0.055, 0.022, darkMetalMat, lx, 1.18, 2.36, 0, 0, 0, 3);
      const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.39), taillightMat);
      tl.position.set(lx, 1.18, 2.39);
      pickupGroup.add(tl);
    });

    addRoundedBox(pickupGroup, 1.88, 0.14, 0.16, 0.032, rubberMat, 0, 0.64, 2.43, 0, 0, 0, 4);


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
      addRoundedBox(pickupGroup, 0.10, 0.046, 0.024, 0.008, chromeMat, vx, 1.31, -1.21, -0.12, 0, 0, 2);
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
      bevelThickness: 0.072,
      bevelSize: 0.056,
      bevelSegments: 6
    });
    roofGeo.rotateY(-Math.PI / 2);
    roofGeo.center();
    const roofMesh = new THREE.Mesh(roofGeo, camoMat);
    finalizeMesh(roofMesh, 0.65);
    roofGroup.add(roofMesh);

    addRoundedBox(pickupGroup, 1.44, 0.022, 1.24, 0.008, seatFabricMat, 0, 1.985, -0.68, 0, 0, 0, 2);
    addRoundedBox(pickupGroup, 0.16, 0.024, 0.12, 0.008, interiorDarkMat, 0, 1.972, -0.86, 0, 0, 0, 2);

    addCyl(pickupGroup, 0.018, 0.024, 0.035, 14, darkMetalMat, -0.06, 2.085, -0.04);
    addCyl(pickupGroup, 0.004, 0.010, 0.34, 10, darkMetalMat, -0.05, 2.25, -0.02, 0.14, 0, 0.06);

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

    [-0.80, 0.80].forEach((px) => {
      addRoundedBox(pickupGroup, 0.068, wsLen + 0.03, 0.072, 0.024, camoMat, px, wsMidY, wsMidZ, wsAng, 0, 0, 4);
      addRoundedBox(pickupGroup, 0.076, 0.62, 0.092, 0.026, camoMat, px, 1.71, -0.18, 0, 0, 0, 4);
    });

    addRoundedBox(pickupGroup, 1.62, 0.052, 0.074, 0.020, camoMat, 0, wsY1, wsZ1, 0, 0, 0, 3);
    addRoundedBox(pickupGroup, 1.62, 0.052, 0.082, 0.020, camoMat, 0, wsY1, -0.18, 0, 0, 0, 3);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.54, wsLen - 0.03, 0.016), glassMat);
    windshield.position.set(0, wsMidY, wsMidZ);
    windshield.rotation.x = wsAng;
    pickupGroup.add(windshield);

    [-0.28, 0.24].forEach((wx) => {
      const wiper = addBox(pickupGroup, 0.42, 0.012, 0.012, rubberMat, wx + 0.1, 1.44, -1.495, 0, 0, 0.10);
      wiper.castShadow = false;
    });

    const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.48, 0.016), glassMat);
    rearWindow.position.set(0, 1.71, -0.175);
    pickupGroup.add(rearWindow);

    const leftDoor = createMussoDoor(
      camoMat,
      interiorDarkMat,
      rubberMat,
      glassMat,
      camoMat,
      mirrorGlassMat,
      turnSignalMat,
      chromeMat,
      -1
    );
    leftDoor.position.set(-0.865, 0.72, -0.84);
    pickupGroup.add(leftDoor);

    const rightDoor = createMussoDoor(
      camoMat,
      interiorDarkMat,
      rubberMat,
      glassMat,
      camoMat,
      mirrorGlassMat,
      turnSignalMat,
      chromeMat,
      1
    );
    rightDoor.position.set(0.865, 0.72, -0.84);
    pickupGroup.add(rightDoor);

    const leftFender = createSculptedSidePanel({
      zStart: -2.56,
      zEnd: -1.46,
      yBottom: 0.72,
      yTopFront: 1.28,
      yTopRear: 1.38,
      archZ: -1.72,
      archY: 0.42,
      archR: 0.495,
      thickness: 0.074,
      bevelSize: 0.028,
      bevelThickness: 0.032,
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
      archR: 0.495,
      thickness: 0.074,
      bevelSize: 0.028,
      bevelThickness: 0.032,
      roundFrontNose: true,
      mat: camoMat
    });
    rightFender.position.x = 0.885;
    pickupGroup.add(rightFender);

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
      bevelThickness: 0.068,
      bevelSize: 0.054,
      bevelSegments: 6
    });
    hoodGeo.rotateY(-Math.PI / 2);
    hoodGeo.translate(0.78, 0, 0);
    const hoodMesh = new THREE.Mesh(hoodGeo, camoMat);
    finalizeMesh(hoodMesh, 0.65);
    pickupGroup.add(hoodMesh);

    addRoundedBox(pickupGroup, 1.72, 0.52, 0.08, 0.024, camoMat, 0, 1.04, -2.54, 0, 0, 0, 4);

    const grille = createMussoGrille(camoMat, alloyRimMat, darkMetalMat, chromeMat);
    grille.position.set(0, 1.08, -2.585);
    pickupGroup.add(grille);

    [-0.68, 0.68].forEach((hx) => {
      addRoundedBox(pickupGroup, 0.34, 0.145, 0.075, 0.024, darkMetalMat, hx, 1.16, -2.56, 0, 0, 0, 4);
      const hlPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.105), headlightMat);
      hlPlane.rotation.y = Math.PI;
      hlPlane.position.set(hx, 1.16, -2.598);
      pickupGroup.add(hlPlane);

      addRoundedBox(pickupGroup, 0.14, 0.24, 0.09, 0.022, darkMetalMat, hx * 1.24, 0.86, -2.57, 0, 0, 0, 3);
      addCyl(pickupGroup, 0.026, 0.026, 0.03, 16, chromeMat, hx * 1.24, 0.81, -2.615, Math.PI / 2, 0, 0);
    });

    addRoundedBox(pickupGroup, 1.84, 0.16, 0.18, 0.036, camoMat, 0, 0.72, -2.60, 0, 0, 0, 4);
    addRoundedBox(pickupGroup, 1.86, 0.12, 0.22, 0.032, rubberMat, 0, 0.60, -2.62, 0, 0, 0, 4);

    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.105), plateMat);
    frontPlate.rotation.y = Math.PI;
    frontPlate.position.set(0, 0.72, -2.695);
    pickupGroup.add(frontPlate);

    const rightDecal = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 0.66), decalMat);
    rightDecal.position.set(0.925, 1.06, 0.98);
    rightDecal.rotation.y = Math.PI / 2;
    pickupGroup.add(rightDecal);

    const leftDecal = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 0.66), decalMat);
    leftDecal.position.set(-0.925, 1.06, 0.98);
    leftDecal.rotation.y = -Math.PI / 2;
    pickupGroup.add(leftDecal);

    const model = {
      group: pickupGroup,
      wheelGroups,
      suspensionAxes: { pitch: 'x', roll: 'z' },
      materials: {
        camoMat,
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