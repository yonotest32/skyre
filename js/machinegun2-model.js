window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  function getOrCreateZU23Textures() {
    if (PVO._zu23Textures) {
      return PVO._zu23Textures;
    }

    function makeCanvas(size) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      return { canvas, ctx: canvas.getContext('2d') };
    }

    function configureTex(canvas, repeatX, repeatY, isSRGB) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
      tex.anisotropy = 2;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      if (isSRGB && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      tex.needsUpdate = true;
      return tex;
    }

    let seed = 231402;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    // 1. Основная олива 4БО (512×512 diff, 256×256 bump/rough)
    const DIFF_SIZE = 512;
    const { canvas: oliveDiffC, ctx: oCtx } = makeCanvas(DIFF_SIZE);
    oCtx.fillStyle = '#535b3c';
    oCtx.fillRect(0, 0, DIFF_SIZE, DIFF_SIZE);

    for (let i = 0; i < 95; i++) {
      const cx = rand() * DIFF_SIZE;
      const cy = rand() * DIFF_SIZE;
      const r = 18 + rand() * 68;
      const g = oCtx.createRadialGradient(cx, cy, 2, cx, cy, r);
      g.addColorStop(0, rand() > 0.48 ? 'rgba(98, 108, 70, 0.16)' : 'rgba(42, 46, 30, 0.18)');
      g.addColorStop(1, 'rgba(83, 91, 60, 0)');
      oCtx.fillStyle = g;
      oCtx.beginPath();
      oCtx.arc(cx, cy, r, 0, Math.PI * 2);
      oCtx.fill();
    }

    for (let i = 0; i < 80; i++) {
      const x = rand() * DIFF_SIZE;
      const y = rand() * DIFF_SIZE;
      oCtx.fillStyle = rand() > 0.5 ? 'rgba(68, 62, 46, 0.12)' : 'rgba(130, 128, 102, 0.08)';
      oCtx.fillRect(x, y, 1 + rand() * 3, 20 + rand() * 85);
    }

    for (let i = 0; i < 240; i++) {
      const x = rand() * DIFF_SIZE;
      const y = rand() * DIFF_SIZE;
      const len = 6 + rand() * 36;
      const isEdge = rand() > 0.84;
      oCtx.fillStyle = isEdge ? 'rgba(148, 152, 140, 0.22)' : 'rgba(30, 34, 22, 0.14)';
      oCtx.fillRect(x, y, len, isEdge ? 1.2 : 1.0);
    }

    const grain = oCtx.createImageData(DIFF_SIZE, DIFF_SIZE);
    for (let i = 0; i < grain.data.length; i += 4) {
      const v = 128 + Math.floor((rand() - 0.5) * 30);
      grain.data[i] = v;
      grain.data[i + 1] = v;
      grain.data[i + 2] = v;
      grain.data[i + 3] = 20;
    }
    const gTmp = makeCanvas(DIFF_SIZE);
    gTmp.ctx.putImageData(grain, 0, 0);
    oCtx.drawImage(gTmp.canvas, 0, 0);

    const MAP_SIZE = 256;
    const { canvas: bumpC, ctx: bCtx } = makeCanvas(MAP_SIZE);
    const { canvas: roughC, ctx: rCtx } = makeCanvas(MAP_SIZE);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    rCtx.fillStyle = '#a8a8a8';
    rCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    for (let i = 0; i < 280; i++) {
      const x = rand() * MAP_SIZE;
      const y = rand() * MAP_SIZE;
      const len = 4 + rand() * 24;
      const worn = rand() > 0.82;
      bCtx.fillStyle = worn ? 'rgba(55, 55, 55, 0.35)' : 'rgba(165, 165, 165, 0.16)';
      bCtx.fillRect(x, y, len, 1.2);
      if (worn) {
        rCtx.fillStyle = 'rgba(72, 72, 72, 0.40)';
        rCtx.fillRect(x, y, len, 2);
      }
    }

    // 2. Тёмная воронёная сталь (256×256)
    const { canvas: darkDiffC, ctx: dCtx } = makeCanvas(MAP_SIZE);
    dCtx.fillStyle = '#252929';
    dCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    for (let i = 0; i < 180; i++) {
      const x = rand() * MAP_SIZE;
      const y = rand() * MAP_SIZE;
      dCtx.fillStyle = rand() > 0.78 ? 'rgba(128, 134, 136, 0.18)' : 'rgba(14, 16, 16, 0.25)';
      dCtx.fillRect(x, y, 8 + rand() * 44, 1 + rand() * 2);
    }

    // 3. Короба под 23-мм ленту со штамповкой и трафаретом (256×256)
    const { canvas: boxDiffC, ctx: bxCtx } = makeCanvas(MAP_SIZE);
    const { canvas: boxBumpC, ctx: bxbCtx } = makeCanvas(MAP_SIZE);
    bxCtx.fillStyle = '#4e5638';
    bxCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    bxbCtx.fillStyle = '#808080';
    bxbCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    bxCtx.strokeStyle = '#333a24';
    bxCtx.lineWidth = 6;
    bxCtx.strokeRect(18, 22, MAP_SIZE - 36, MAP_SIZE - 44);
    bxbCtx.strokeStyle = '#d4d4d4';
    bxbCtx.lineWidth = 7;
    bxbCtx.strokeRect(18, 22, MAP_SIZE - 36, MAP_SIZE - 44);

    bxCtx.strokeStyle = 'rgba(38, 43, 27, 0.75)';
    bxCtx.lineWidth = 4;
    bxCtx.strokeRect(42, 48, MAP_SIZE - 84, 52);
    bxCtx.strokeRect(42, 156, MAP_SIZE - 84, 52);
    bxbCtx.strokeStyle = '#484848';
    bxbCtx.lineWidth = 5;
    bxbCtx.strokeRect(42, 48, MAP_SIZE - 84, 52);
    bxbCtx.strokeRect(42, 156, MAP_SIZE - 84, 52);

    for (let i = 0; i < 65; i++) {
      bxCtx.fillStyle = rand() > 0.65 ? 'rgba(135, 138, 120, 0.20)' : 'rgba(28, 30, 20, 0.22)';
      bxCtx.fillRect(rand() * MAP_SIZE, rand() * MAP_SIZE, 3 + rand() * 16, 1 + rand() * 3);
    }

    bxCtx.fillStyle = 'rgba(226, 218, 178, 0.76)';
    bxCtx.font = 'bold 24px monospace';
    bxCtx.textAlign = 'center';
    bxCtx.fillText('23-мм ЗУ-23', MAP_SIZE * 0.5, 130);
    bxCtx.font = 'bold 14px monospace';
    bxCtx.fillText('ОФЗ / БЗТ • 50 ШТ', MAP_SIZE * 0.5, 148);

    // 4. Резина/бакелит (128×128)
    const { canvas: padC, ctx: pCtx } = makeCanvas(128);
    pCtx.fillStyle = '#1b1d1c';
    pCtx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 220; i++) {
      pCtx.fillStyle = rand() > 0.5 ? 'rgba(65, 65, 60, 0.14)' : 'rgba(10, 10, 10, 0.28)';
      pCtx.fillRect(rand() * 128, rand() * 128, 2 + rand() * 4, 2 + rand() * 4);
    }

    const { canvas: flashC, ctx: flashCtx } = makeCanvas(128);
    const flashGradient = flashCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
    flashGradient.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    flashGradient.addColorStop(0.32, 'rgba(245, 240, 224, 0.78)');
    flashGradient.addColorStop(0.68, 'rgba(205, 200, 188, 0.25)');
    flashGradient.addColorStop(1.0, 'rgba(180, 180, 175, 0.0)');
    flashCtx.fillStyle = flashGradient;
    flashCtx.fillRect(0, 0, 128, 128);

    const { canvas: reticleC, ctx: reticleCtx } = makeCanvas(128);
    reticleCtx.strokeStyle = '#56ff9f';
    reticleCtx.lineWidth = 3;
    reticleCtx.beginPath();
    reticleCtx.arc(64, 64, 46, 0, Math.PI * 2);
    reticleCtx.stroke();
    reticleCtx.lineWidth = 2;
    reticleCtx.beginPath();
    reticleCtx.arc(64, 64, 22, 0, Math.PI * 2);
    reticleCtx.stroke();
    reticleCtx.beginPath();
    reticleCtx.moveTo(10, 64);
    reticleCtx.lineTo(44, 64);
    reticleCtx.moveTo(84, 64);
    reticleCtx.lineTo(118, 64);
    reticleCtx.moveTo(64, 10);
    reticleCtx.lineTo(64, 44);
    reticleCtx.moveTo(64, 84);
    reticleCtx.lineTo(64, 118);
    reticleCtx.stroke();
    reticleCtx.fillStyle = '#9effc8';
    reticleCtx.beginPath();
    reticleCtx.arc(64, 64, 3.5, 0, Math.PI * 2);
    reticleCtx.fill();

    PVO._zu23Textures = {
      oliveDiff: configureTex(oliveDiffC, 1, 1, true),
      steelBump: configureTex(bumpC, 1, 1, false),
      steelRough: configureTex(roughC, 1, 1, false),
      darkDiff: configureTex(darkDiffC, 1, 1, true),
      boxDiff: configureTex(boxDiffC, 1, 1, true),
      boxBump: configureTex(boxBumpC, 1, 1, false),
      padDiff: configureTex(padC, 1, 1, true),
      puffTex: configureTex(flashC, 1, 1, true),
      reticleTex: configureTex(reticleC, 1, 1, true)
    };

    return PVO._zu23Textures;
  }

  PVO.createMachineGun2Model = function (options) {
    const { pickupGroup, materials = {}, textures = {} } = options || {};
    const tx = getOrCreateZU23Textures();

    const addBox = options && options.addBox
      ? options.addBox
      : function (parent, w, h, d, mat, x, y, z, rx, ry, rz) {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          mesh.position.set(x || 0, y || 0, z || 0);
          if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        };

    function addCyl(parent, rt, rb, h, segs, mat, x, y, z, rx, ry, rz) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs || 16), mat);
      mesh.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addTube(parent, pts, radius, mat, tubularSegs) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, tubularSegs || 16, radius, 8, false);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addHandwheel(parent, x, y, z, rotY, rotZ) {
      const hw = new THREE.Group();
      hw.position.set(x, y, z);
      hw.rotation.set(0, rotY || 0, rotZ || 0);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 8, 20), darkMetalMat);
      rim.castShadow = true;
      hw.add(rim);
      addCyl(hw, 0.018, 0.018, 0.036, 10, oliveMat, 0, 0, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const spoke = addCyl(hw, 0.007, 0.007, 0.085, 6, oliveDarkMat, Math.cos(a) * 0.044, Math.sin(a) * 0.044, 0, 0, 0, a - Math.PI / 2);
        spoke.castShadow = false;
      }
      addCyl(hw, 0.009, 0.009, 0.048, 8, padMat, 0.088, 0, 0.026, Math.PI / 2, 0, 0);
      parent.add(hw);
      return hw;
    }

    const oliveMat = new THREE.MeshStandardMaterial({
      map: tx.oliveDiff,
      bumpMap: tx.steelBump,
      bumpScale: 0.008,
      roughnessMap: tx.steelRough,
      color: 0xffffff,
      roughness: 0.68,
      metalness: 0.24
    });

    const oliveDarkMat = new THREE.MeshStandardMaterial({
      map: tx.oliveDiff,
      bumpMap: tx.steelBump,
      bumpScale: 0.009,
      color: 0xc2c6b6,
      roughness: 0.74,
      metalness: 0.28
    });

    const darkMetalMat = new THREE.MeshStandardMaterial({
      map: tx.darkDiff,
      bumpMap: tx.steelBump,
      bumpScale: 0.006,
      color: 0x3b4040,
      roughness: 0.42,
      metalness: 0.78
    });

    const wornSteelMat = new THREE.MeshStandardMaterial({
      map: tx.darkDiff,
      color: 0x7c8284,
      roughness: 0.34,
      metalness: 0.88
    });

    const ammoBoxMat = new THREE.MeshStandardMaterial({
      map: tx.boxDiff,
      bumpMap: tx.boxBump,
      bumpScale: 0.012,
      roughness: 0.66,
      metalness: 0.26
    });

    const padMat = materials.rubberMat
      ? materials.rubberMat
      : new THREE.MeshStandardMaterial({
          map: tx.padDiff,
          roughness: 0.90,
          metalness: 0.05
        });

    const boreBlackMat = new THREE.MeshBasicMaterial({ color: 0x0a0b0b });

    const lampLensMat = new THREE.MeshStandardMaterial({
      color: 0xdcc47a,
      emissive: 0x4d3c16,
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.15
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a644,
      roughness: 0.28,
      metalness: 0.88
    });

    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xb56936,
      roughness: 0.32,
      metalness: 0.84
    });

    const redBandMat = new THREE.MeshStandardMaterial({
      color: 0xa6261d,
      roughness: 0.4,
      metalness: 0.2
    });

    // 1. ОПОРНАЯ ТУМБА
    const turretBase = new THREE.Group();
    turretBase.name = 'zu23_turret_base';
    turretBase.position.set(0, 0.87, 0.92);
    if (pickupGroup) {
      pickupGroup.add(turretBase);
    }

    addCyl(turretBase, 0.32, 0.36, 0.06, 20, oliveDarkMat, 0, 0.03, 0);
    addCyl(turretBase, 0.24, 0.28, 0.05, 18, oliveMat, 0, 0.08, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addCyl(turretBase, 0.015, 0.015, 0.026, 6, wornSteelMat, Math.cos(a) * 0.295, 0.065, Math.sin(a) * 0.295);
    }

    addCyl(turretBase, 0.092, 0.128, 1.24, 18, oliveDarkMat, 0, 0.72, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = addBox(turretBase, 0.024, 0.30, 0.17, oliveMat, Math.cos(a) * 0.155, 0.21, Math.sin(a) * 0.155);
      rib.rotation.y = -a + Math.PI / 2;
    }

    addCyl(turretBase, 0.155, 0.150, 0.07, 22, oliveMat, 0, 1.355, 0);
    addCyl(turretBase, 0.172, 0.172, 0.026, 22, wornSteelMat, 0, 1.388, 0);
    addCyl(turretBase, 0.012, 0.012, 0.11, 8, wornSteelMat, 0.17, 1.36, 0.05, 0, 0, Math.PI / 2);
    addCyl(turretBase, 0.022, 0.022, 0.036, 10, padMat, 0.225, 1.36, 0.05, 0, 0, Math.PI / 2);

    // 2. ПОВОРОТНАЯ ПЛАТФОРМА (ЛАФЕТ, СЕКТОР, КОРОБА, ПРИЦЕЛ, СИДЕНЬЕ)
    const turretYaw = new THREE.Group();
    turretYaw.name = 'zu23_turret_yaw';
    turretYaw.position.y = 1.40;
    turretBase.add(turretYaw);

    addCyl(turretYaw, 0.145, 0.155, 0.05, 18, oliveDarkMat, 0, 0.025, 0);
    addBox(turretYaw, 0.56, 0.055, 0.48, oliveMat, 0, 0.058, 0.02);
    addBox(turretYaw, 0.44, 0.038, 0.22, oliveDarkMat, 0, 0.055, -0.22);

    [-0.225, 0.225].forEach((sx) => {
      addBox(turretYaw, 0.052, 0.26, 0.24, oliveMat, sx, 0.195, -0.01);
      addCyl(turretYaw, 0.068, 0.068, 0.068, 16, oliveDarkMat, sx, 0.28, 0, 0, 0, Math.PI / 2);
      addCyl(turretYaw, 0.032, 0.032, 0.088, 12, wornSteelMat, sx, 0.28, 0, 0, 0, Math.PI / 2);
      addBox(turretYaw, 0.042, 0.18, 0.06, oliveDarkMat, sx, 0.16, -0.14, -0.45, 0, 0);
    });

    [-0.235, 0.235].forEach((sx, idx) => {
      const rDrum = idx === 0 ? 0.215 : 0.17;
      addCyl(turretYaw, rDrum, rDrum, 0.062, 22, oliveMat, sx, 0.20, 0.11, 0, 0, Math.PI / 2);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(rDrum - 0.018, 0.016, 8, 22), oliveDarkMat);
      rim.position.set(sx + (idx === 0 ? -0.03 : 0.03), 0.20, 0.11);
      rim.rotation.y = Math.PI / 2;
      turretYaw.add(rim);
      addCyl(turretYaw, 0.052, 0.052, 0.082, 12, oliveDarkMat, sx, 0.20, 0.11, 0, 0, Math.PI / 2);
    });
    addCyl(turretYaw, 0.032, 0.032, 0.56, 12, darkMetalMat, 0, 0.20, 0.11, 0, 0, Math.PI / 2);

    {
      const lampGrp = new THREE.Group();
      lampGrp.position.set(0.24, 0.115, 0.30);
      addCyl(lampGrp, 0.044, 0.036, 0.06, 12, oliveDarkMat, 0, 0, 0, Math.PI / 2, 0, 0);
      addCyl(lampGrp, 0.034, 0.034, 0.015, 12, lampLensMat, 0, 0, -0.028, Math.PI / 2, 0, 0);
      turretYaw.add(lampGrp);
    }

    [-1, 1].forEach((side) => {
      const boxMount = new THREE.Group();
      boxMount.position.set(side * 0.44, 0.22, 0.12);
      boxMount.rotation.set(0.32, 0, side * -0.10);

      addBox(boxMount, 0.18, 0.028, 0.26, oliveDarkMat, side * -0.12, -0.145, 0);
      addBox(boxMount, 0.032, 0.16, 0.18, oliveDarkMat, side * -0.12, -0.05, 0);

      addBox(boxMount, 0.19, 0.28, 0.35, ammoBoxMat, 0, 0, 0);
      addBox(boxMount, 0.205, 0.032, 0.365, oliveMat, 0, 0.148, 0);
      addBox(boxMount, 0.024, 0.065, 0.05, darkMetalMat, side * 0.10, 0.11, 0);
      addTube(
        boxMount,
        [
          new THREE.Vector3(side * 0.098, 0.0, -0.06),
          new THREE.Vector3(side * 0.132, 0.0, -0.045),
          new THREE.Vector3(side * 0.132, 0.0,  0.045),
          new THREE.Vector3(side * 0.098, 0.0,  0.06)
        ],
        0.008,
        darkMetalMat,
        10
      );

      turretYaw.add(boxMount);
    });

    addHandwheel(turretYaw, -0.32, 0.22, 0.29, 0.55, 0);
    addHandwheel(turretYaw,  0.30, 0.21, 0.29, -0.55, 0);

    {
      const seatGrp = new THREE.Group();
      seatGrp.position.set(0.24, 0.12, 0.48);
      addTube(
        turretYaw,
        [
          new THREE.Vector3(0.18, 0.05, 0.22),
          new THREE.Vector3(0.23, 0.06, 0.36),
          new THREE.Vector3(0.24, 0.11, 0.48)
        ],
        0.018,
        oliveDarkMat,
        10
      );
      addCyl(seatGrp, 0.13, 0.11, 0.028, 12, oliveMat, 0, 0.02, 0);
      addCyl(seatGrp, 0.118, 0.118, 0.022, 12, padMat, 0, 0.036, 0);
      addTube(
        seatGrp,
        [
          new THREE.Vector3(0, 0.02, 0.09),
          new THREE.Vector3(0, 0.12, 0.15),
          new THREE.Vector3(0, 0.24, 0.16)
        ],
        0.012,
        oliveDarkMat,
        8
      );
      addBox(seatGrp, 0.18, 0.075, 0.024, oliveMat, 0, 0.23, 0.165);
      addBox(seatGrp, 0.16, 0.062, 0.016, padMat, 0, 0.23, 0.150);
      turretYaw.add(seatGrp);
    }

    {
      const sightBase = new THREE.Group();
      sightBase.position.set(0.21, 0.33, 0.28);
      addBox(sightBase, 0.06, 0.24, 0.06, oliveDarkMat, 0, 0.04, 0);
      addBox(sightBase, 0.13, 0.11, 0.16, oliveMat, 0.02, 0.19, -0.02);
      addCyl(sightBase, 0.038, 0.038, 0.11, 12, oliveDarkMat, -0.04, 0.22, -0.04, 0, 0, Math.PI / 2);
      addCyl(sightBase, 0.022, 0.026, 0.08, 10, darkMetalMat, 0.03, 0.20, 0.08, Math.PI / 2, 0, 0);
      addCyl(sightBase, 0.028, 0.028, 0.032, 10, padMat, 0.03, 0.20, 0.12, Math.PI / 2, 0, 0);
      addCyl(sightBase, 0.026, 0.026, 0.02, 10, wornSteelMat, 0.10, 0.19, 0.01, 0, 0, Math.PI / 2);
      turretYaw.add(sightBase);

      addTube(
        turretYaw,
        [
          new THREE.Vector3(0.21, 0.50, 0.24),
          new THREE.Vector3(0.22, 0.28, 0.00)
        ],
        0.010,
        oliveMat,
        4
      );
    }

    // 3. КАЧАЮЩАЯСЯ ЧАСТЬ (ЛЮЛЬКА, 2 СТВОЛА 2А14, ПЛАМЕГАСИТЕЛИ, ЛЕНТЫ)
    const turretPitch = new THREE.Group();
    turretPitch.name = 'zu23_turret_pitch';
    turretPitch.position.set(0, 0.28, 0);
    turretYaw.add(turretPitch);

    const gunGroup = new THREE.Group();
    gunGroup.name = 'zu23_gun_group';
    turretPitch.add(gunGroup);

    addCyl(gunGroup, 0.030, 0.030, 0.48, 12, wornSteelMat, 0, 0, 0, 0, 0, Math.PI / 2);
    addBox(gunGroup, 0.42, 0.075, 0.54, oliveDarkMat, 0, -0.068, -0.14);
    addBox(gunGroup, 0.36, 0.095, 0.30, oliveMat, 0, -0.032, 0.02);

    [-0.145, 0.145].forEach((txPos) => {
      addCyl(gunGroup, 0.034, 0.034, 0.88, 12, oliveMat, txPos, -0.078, -0.34, Math.PI / 2, 0, 0);
      addCyl(gunGroup, 0.022, 0.022, 0.18, 10, wornSteelMat, txPos, -0.078, 0.12, Math.PI / 2, 0, 0);
      addBox(gunGroup, 0.095, 0.11, 0.18, oliveDarkMat, txPos, -0.125, 0.02, 0.25, 0, 0);
    });

    [-0.145, 0.145].forEach((txPos) => {
      addCyl(gunGroup, 0.015, 0.015, 0.78, 8, oliveDarkMat, txPos, -0.056, -0.88, Math.PI / 2, 0, 0);
      addCyl(gunGroup, 0.044, 0.044, 0.038, 14, oliveMat, txPos, 0.015, -0.86, Math.PI / 2, 0, 0);
      addCyl(gunGroup, 0.040, 0.040, 0.044, 14, oliveMat, txPos, 0.015, -1.26, Math.PI / 2, 0, 0);
    });
    addBox(gunGroup, 0.31, 0.038, 0.042, oliveDarkMat, 0, 0.015, -0.86);
    addBox(gunGroup, 0.31, 0.055, 0.046, oliveMat, 0, -0.022, -1.26);
    addBox(gunGroup, 0.28, 0.024, 0.032, oliveDarkMat, 0, 0.045, -1.26);

    addBox(gunGroup, 0.38, 0.045, 0.045, darkMetalMat, 0, -0.01, 0.30);
    [-0.21, 0.21].forEach((gx) => {
      addCyl(gunGroup, 0.016, 0.018, 0.13, 10, padMat, gx, -0.01, 0.33, 0.18, 0, 0);
    });

    const ammoBeltLinks = [];
    [-1, 1].forEach((side) => {
      const beltGrp = new THREE.Group();
      beltGrp.name = side < 0 ? 'zu23_belt_left' : 'zu23_belt_right';

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.355, 0.045, 0.01),
        new THREE.Vector3(side * 0.295, 0.078, -0.015),
        new THREE.Vector3(side * 0.240, 0.058, -0.03),
        new THREE.Vector3(side * 0.195, 0.025, -0.04)
      ]);

      const count = 6;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const pt = curve.getPoint(t);
        const tan = curve.getTangent(t);
        const roll = Math.atan2(tan.y, tan.x);

        const round = new THREE.Group();
        round.position.copy(pt);
        round.rotation.z = roll;

        addCyl(round, 0.012, 0.015, 0.115, 8, brassMat, 0, 0, 0.015, Math.PI / 2, 0, 0);
        addCyl(round, 0.008, 0.012, 0.048, 8, copperMat, 0, 0, -0.062, Math.PI / 2, 0, 0);
        addCyl(round, 0.002, 0.008, 0.024, 8, redBandMat, 0, 0, -0.095, Math.PI / 2, 0, 0);
        addBox(round, 0.030, 0.024, 0.038, darkMetalMat, 0, 0, 0.008);

        beltGrp.add(round);
      }

      gunGroup.add(beltGrp);
      ammoBeltLinks.push(beltGrp);
    });

    const suppressorPts = [
      new THREE.Vector2(0.022, 0.00),
      new THREE.Vector2(0.033, 0.00),
      new THREE.Vector2(0.035, 0.055),
      new THREE.Vector2(0.030, 0.065),
      new THREE.Vector2(0.052, 0.32),
      new THREE.Vector2(0.045, 0.32),
      new THREE.Vector2(0.021, 0.085),
      new THREE.Vector2(0.020, 0.00)
    ];
    const suppressorGeo = new THREE.LatheGeometry(suppressorPts, 20);
    suppressorGeo.rotateX(-Math.PI / 2);
    suppressorGeo.computeVertexNormals();

    // Фикс: поворачиваем геометрию вдоль оси Z, чтобы плоскости вспышки расходились звездой ровно вокруг ствола
    const jetGeo = new THREE.PlaneGeometry(0.86, 0.28);
    jetGeo.rotateY(Math.PI / 2);

    const barrelOffsetsX = [-0.145, 0.145];
    const barrelAssemblies = [];
    const muzzleFlashMeshes = [];
    const muzzleLocalPositions = [];
    const muzzleZ = -2.04;

    const flashPlaneMat = new THREE.MeshBasicMaterial({
      color: 0xffcf64,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const flashCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff6dc,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    barrelOffsetsX.forEach((ox, idx) => {
      const mount = new THREE.Group();
      mount.position.set(ox, 0.015, 0);
      gunGroup.add(mount);

      const bGroup = new THREE.Group();
      bGroup.name = idx === 0 ? 'zu23_barrel_left' : 'zu23_barrel_right';
      mount.add(bGroup);

      addBox(bGroup, 0.118, 0.132, 0.56, oliveMat, 0, 0.008, -0.04);
      addBox(bGroup, 0.128, 0.032, 0.36, darkMetalMat, 0, 0.072, -0.03);
      addBox(bGroup, 0.132, 0.075, 0.18, oliveDarkMat, idx === 0 ? -0.015 : 0.015, 0.035, -0.04);
      addCyl(bGroup, 0.036, 0.042, 0.16, 12, darkMetalMat, 0, 0.008, 0.28, Math.PI / 2, 0, 0);
      addCyl(bGroup, 0.020, 0.020, 0.06, 10, wornSteelMat, 0, 0.008, 0.37, Math.PI / 2, 0, 0);

      addCyl(bGroup, 0.042, 0.048, 0.24, 16, oliveMat, 0, 0, -0.42, Math.PI / 2, 0, 0);
      addBox(bGroup, 0.095, 0.088, 0.10, oliveDarkMat, 0, 0, -0.34);

      addCyl(bGroup, 0.018, 0.020, 0.62, 10, darkMetalMat, 0, -0.044, -0.78, Math.PI / 2, 0, 0);

      addCyl(bGroup, 0.022, 0.032, 1.24, 18, oliveMat, 0, 0, -1.10, Math.PI / 2, 0, 0);
      addCyl(bGroup, 0.030, 0.026, 0.055, 14, oliveDarkMat, 0, 0, -1.70, Math.PI / 2, 0, 0);

      const suppressor = new THREE.Mesh(suppressorGeo, oliveMat);
      suppressor.position.set(0, 0, -1.72);
      suppressor.castShadow = true;
      suppressor.receiveShadow = true;
      bGroup.add(suppressor);

      addCyl(bGroup, 0.022, 0.022, 0.015, 12, boreBlackMat, 0, 0, -1.79, Math.PI / 2, 0, 0);

      const flashGroup = new THREE.Group();
      flashGroup.name = idx === 0 ? 'zu23_flash_left' : 'zu23_flash_right';
      flashGroup.position.set(0, 0, -2.06);

      for (let p = 0; p < 3; p++) {
        const jet = new THREE.Mesh(jetGeo, flashPlaneMat);
        jet.rotation.z = (p * Math.PI) / 3;
        jet.position.z = -0.36;
        flashGroup.add(jet);
      }

      const ringBurst = new THREE.Mesh(
        new THREE.PlaneGeometry(0.48, 0.48),
        new THREE.MeshBasicMaterial({
          map: tx.puffTex,
          color: 0xffba52,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      ringBurst.position.z = -0.02;
      flashGroup.add(ringBurst);

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), flashCoreMat);
      core.scale.set(1.0, 1.0, 1.5);
      flashGroup.add(core);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tx.puffTex,
          color: 0xffa638,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.scale.set(0.92, 0.92, 1);
      flashGroup.add(halo);

      flashGroup.visible = false;
      bGroup.add(flashGroup);

      barrelAssemblies.push({ group: bGroup, recoil: 0 });
      muzzleFlashMeshes.push(flashGroup);
      muzzleLocalPositions.push(new THREE.Vector3(ox, 0.015, muzzleZ));
    });

    // 4. КОЛЛИМАТОРНЫЙ ПРИЦЕЛ ПО ЦЕНТРУ
    addBox(gunGroup, 0.056, 0.052, 0.14, oliveDarkMat, 0, 0.105, -0.14);
    const sightGroup = new THREE.Group();
    sightGroup.name = 'zu23_collimator_sight';
    sightGroup.position.set(0, 0.185, -0.14);
    gunGroup.add(sightGroup);

    addBox(sightGroup, 0.145, 0.020, 0.11, darkMetalMat, 0, -0.052, 0);
    addBox(sightGroup, 0.145, 0.014, 0.064, darkMetalMat, 0,  0.052, 0);
    addBox(sightGroup, 0.014, 0.112, 0.064, darkMetalMat, -0.066, 0, 0);
    addBox(sightGroup, 0.014, 0.112, 0.064, darkMetalMat,  0.066, 0, 0);

    sightGroup.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(0.118, 0.092),
        new THREE.MeshBasicMaterial({
          color: 0x356b58,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      )
    );

    const reticleMat = new THREE.MeshBasicMaterial({
      map: tx.reticleTex,
      color: 0x00ff00,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide
    });
    const reticleMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.088), reticleMat);
    reticleMesh.position.z = 0.002;
    sightGroup.add(reticleMesh);

    const muzzleLight = new THREE.PointLight(0xffaa42, 0, 18, 1.7);
    muzzleLight.position.set(0, 0.10, -2.02);
    gunGroup.add(muzzleLight);

    // 5. ЭФФЕКТЫ (гильзы 23мм, откат, вспышки)
    const shellCasings = [];
    const flashTimers = [0, 0];
    const shellGeo = new THREE.CylinderGeometry(0.012, 0.015, 0.11, 6);
    shellGeo.rotateX(Math.PI / 2);
    let nextBarrel = 0;

    function spawnShellCasing(barrelIdx) {
      turretBase.updateWorldMatrix(true, false);
      gunGroup.updateWorldMatrix(true, false);
      const side = barrelIdx === 0 ? -1 : 1;
      const ejectWorld = new THREE.Vector3(side * 0.15, -0.14, 0.04).applyMatrix4(gunGroup.matrixWorld);
      const localPos = turretBase.worldToLocal(ejectWorld);

      const casing = new THREE.Mesh(shellGeo, brassMat);
      casing.position.copy(localPos);
      casing.castShadow = true;
      turretBase.add(casing);

      const outVec = new THREE.Vector3(side * (0.9 + Math.random() * 0.6), -0.4 + Math.random() * 0.5, 0.6 + Math.random() * 0.5);
      const worldOut = outVec.applyQuaternion(gunGroup.getWorldQuaternion(new THREE.Quaternion()));
      const localVel = worldOut.applyQuaternion(turretBase.getWorldQuaternion(new THREE.Quaternion()).invert());

      shellCasings.push({
        mesh: casing,
        vel: localVel,
        ang: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        age: 0,
        life: 2.2
      });
    }

    function triggerShot(barrelIndex) {
      const idx = (barrelIndex === 0 || barrelIndex === 1) ? barrelIndex : (nextBarrel++ & 1);
      const asm = barrelAssemblies[idx];
      const flash = muzzleFlashMeshes[idx];

      asm.recoil = 0.095;
      flash.visible = true;
      flash.rotation.z = Math.random() * Math.PI * 2;
      const s = 0.9 + Math.random() * 0.28;
      flash.scale.set(s, s, 0.95 + Math.random() * 0.35);
      flashTimers[idx] = 0.055;
      muzzleLight.intensity = 10.5;

      spawnShellCasing(idx);

      return idx;
    }

    function updateEffects(dt) {
      const step = Math.min(dt || 0.016, 0.05);

      for (let i = 0; i < barrelAssemblies.length; i++) {
        const asm = barrelAssemblies[i];
        if (asm.recoil > 0.0005) {
          asm.recoil *= Math.exp(-16 * step);
        } else {
          asm.recoil = 0;
        }
        asm.group.position.z = asm.recoil;

        if (flashTimers[i] > 0) {
          flashTimers[i] -= step;
          if (flashTimers[i] <= 0) {
            muzzleFlashMeshes[i].visible = false;
          }
        }
      }

      if (muzzleLight.intensity > 0.05) {
        muzzleLight.intensity *= Math.exp(-20 * step);
      } else {
        muzzleLight.intensity = 0;
      }

      for (let i = shellCasings.length - 1; i >= 0; i--) {
        const c = shellCasings[i];
        c.age += step;
        if (c.age >= c.life) {
          turretBase.remove(c.mesh);
          shellCasings.splice(i, 1);
          continue;
        }
        c.vel.y -= 9.8 * step;
        c.mesh.position.addScaledVector(c.vel, step);
        if (c.mesh.position.y < 0.016) {
          c.mesh.position.y = 0.016;
          c.vel.y *= -0.32;
          c.vel.x *= 0.62;
          c.vel.z *= 0.62;
          c.ang.multiplyScalar(0.5);
        }
        c.mesh.rotation.x += c.ang.x * step;
        c.mesh.rotation.y += c.ang.y * step;
        c.mesh.rotation.z += c.ang.z * step;
      }
    }

    return {
      turretBase,
      turretYaw,
      turretPitch,
      gunGroup,
      barrelAssemblies,
      muzzleFlashMeshes,
      muzzleLocalPositions,
      ammoBeltLinks,
      muzzleLight,
      brassMat,
      triggerShot,
      updateEffects
    };
  };

})(window.PVO);
