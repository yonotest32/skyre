window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  function getOrCreateBrowningTextures() {
    if (PVO._m2Textures) {
      return PVO._m2Textures;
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

    let seed = 5021933;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    // 1. Фосфатированная тёмно-серая сталь M2 (512×512 diff, 256×256 bump/rough)
    const DIFF_SIZE = 512;
    const { canvas: gunDiffC, ctx: gCtx } = makeCanvas(DIFF_SIZE);
    gCtx.fillStyle = '#2d3133';
    gCtx.fillRect(0, 0, DIFF_SIZE, DIFF_SIZE);

    for (let i = 0; i < 110; i++) {
      const cx = rand() * DIFF_SIZE;
      const cy = rand() * DIFF_SIZE;
      const r = 16 + rand() * 64;
      const grad = gCtx.createRadialGradient(cx, cy, 2, cx, cy, r);
      grad.addColorStop(0, rand() > 0.5 ? 'rgba(66, 72, 75, 0.16)' : 'rgba(18, 20, 22, 0.22)');
      grad.addColorStop(1, 'rgba(45, 49, 51, 0)');
      gCtx.fillStyle = grad;
      gCtx.beginPath();
      gCtx.arc(cx, cy, r, 0, Math.PI * 2);
      gCtx.fill();
    }

    for (let i = 0; i < 260; i++) {
      const x = rand() * DIFF_SIZE;
      const y = rand() * DIFF_SIZE;
      const len = 8 + rand() * 42;
      const edge = rand() > 0.80;
      gCtx.fillStyle = edge ? 'rgba(155, 162, 166, 0.22)' : 'rgba(14, 16, 17, 0.24)';
      gCtx.fillRect(x, y, len, edge ? 1.2 : 1.0);
    }

    const grain = gCtx.createImageData(DIFF_SIZE, DIFF_SIZE);
    for (let i = 0; i < grain.data.length; i += 4) {
      const v = 128 + Math.floor((rand() - 0.5) * 34);
      grain.data[i] = v;
      grain.data[i + 1] = v;
      grain.data[i + 2] = v;
      grain.data[i + 3] = 22;
    }
    const gTmp = makeCanvas(DIFF_SIZE);
    gTmp.ctx.putImageData(grain, 0, 0);
    gCtx.drawImage(gTmp.canvas, 0, 0);

    const MAP_SIZE = 256;
    const { canvas: bumpC, ctx: bCtx } = makeCanvas(MAP_SIZE);
    const { canvas: roughC, ctx: rCtx } = makeCanvas(MAP_SIZE);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    rCtx.fillStyle = '#9a9a9a';
    rCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    for (let i = 0; i < 280; i++) {
      const x = rand() * MAP_SIZE;
      const y = rand() * MAP_SIZE;
      const len = 5 + rand() * 26;
      const worn = rand() > 0.80;
      bCtx.fillStyle = worn ? 'rgba(52, 52, 52, 0.36)' : 'rgba(168, 168, 168, 0.16)';
      bCtx.fillRect(x, y, len, 1.2);
      if (worn) {
        rCtx.fillStyle = 'rgba(60, 60, 60, 0.42)';
        rCtx.fillRect(x, y, len, 2);
      }
    }

    // 2. Оливковая краска станка / тумбы (256×256)
    const { canvas: oliveDiffC, ctx: oCtx } = makeCanvas(MAP_SIZE);
    oCtx.fillStyle = '#4c5438';
    oCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    for (let i = 0; i < 70; i++) {
      const cx = rand() * MAP_SIZE;
      const cy = rand() * MAP_SIZE;
      const r = 12 + rand() * 44;
      const gr = oCtx.createRadialGradient(cx, cy, 1, cx, cy, r);
      gr.addColorStop(0, rand() > 0.5 ? 'rgba(92, 102, 66, 0.18)' : 'rgba(36, 40, 26, 0.20)');
      gr.addColorStop(1, 'rgba(76, 84, 56, 0)');
      oCtx.fillStyle = gr;
      oCtx.beginPath();
      oCtx.arc(cx, cy, r, 0, Math.PI * 2);
      oCtx.fill();
    }
    for (let i = 0; i < 140; i++) {
      oCtx.fillStyle = rand() > 0.82 ? 'rgba(150, 152, 138, 0.22)' : 'rgba(26, 29, 19, 0.18)';
      oCtx.fillRect(rand() * MAP_SIZE, rand() * MAP_SIZE, 5 + rand() * 22, 1.2);
    }

    // 3. Короб M2A1 .50 CAL со штамповкой и жёлтым трафаретом (256×256)
    const { canvas: boxDiffC, ctx: bxCtx } = makeCanvas(MAP_SIZE);
    const { canvas: boxBumpC, ctx: bxbCtx } = makeCanvas(MAP_SIZE);
    bxCtx.fillStyle = '#475034';
    bxCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    bxbCtx.fillStyle = '#808080';
    bxbCtx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    bxCtx.strokeStyle = '#2d3320';
    bxCtx.lineWidth = 6;
    bxCtx.strokeRect(16, 20, MAP_SIZE - 32, MAP_SIZE - 40);
    bxbCtx.strokeStyle = '#d0d0d0';
    bxbCtx.lineWidth = 7;
    bxbCtx.strokeRect(16, 20, MAP_SIZE - 32, MAP_SIZE - 40);

    bxCtx.strokeStyle = 'rgba(32, 38, 22, 0.72)';
    bxCtx.lineWidth = 4;
    bxCtx.strokeRect(36, 46, MAP_SIZE - 72, 46);
    bxCtx.strokeRect(36, 162, MAP_SIZE - 72, 46);
    bxbCtx.strokeStyle = '#4a4a4a';
    bxbCtx.lineWidth = 5;
    bxbCtx.strokeRect(36, 46, MAP_SIZE - 72, 46);
    bxbCtx.strokeRect(36, 162, MAP_SIZE - 72, 46);

    for (let i = 0; i < 70; i++) {
      bxCtx.fillStyle = rand() > 0.65 ? 'rgba(140, 144, 126, 0.20)' : 'rgba(22, 26, 18, 0.24)';
      bxCtx.fillRect(rand() * MAP_SIZE, rand() * MAP_SIZE, 3 + rand() * 16, 1 + rand() * 3);
    }

    bxCtx.fillStyle = 'rgba(232, 210, 128, 0.85)';
    bxCtx.font = 'bold 24px monospace';
    bxCtx.textAlign = 'center';
    bxCtx.fillText('100 CARTRIDGES', MAP_SIZE * 0.5, 122);
    bxCtx.font = 'bold 20px monospace';
    bxCtx.fillText('CAL .50 M2', MAP_SIZE * 0.5, 145);
    bxCtx.font = 'bold 13px monospace';
    bxCtx.fillText('4 API / 1 API-T • LINK M9', MAP_SIZE * 0.5, 162);

    // 4. Дерево/бакелит рукояток (128×128)
    const { canvas: gripC, ctx: pCtx } = makeCanvas(128);
    pCtx.fillStyle = '#3a2417';
    pCtx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 160; i++) {
      pCtx.fillStyle = rand() > 0.5 ? 'rgba(84, 52, 32, 0.25)' : 'rgba(22, 12, 8, 0.30)';
      pCtx.fillRect(0, rand() * 128, 128, 1 + rand() * 2.5);
    }

    // 5. Вспышка (128×128)
    const { canvas: flashC, ctx: flashCtx } = makeCanvas(128);
    const flashGradient = flashCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
    flashGradient.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    flashGradient.addColorStop(0.32, 'rgba(248, 236, 200, 0.80)');
    flashGradient.addColorStop(0.68, 'rgba(215, 185, 140, 0.24)');
    flashGradient.addColorStop(1.0, 'rgba(180, 170, 150, 0.0)');
    flashCtx.fillStyle = flashGradient;
    flashCtx.fillRect(0, 0, 128, 128);

    PVO._m2Textures = {
      gunDiff: configureTex(gunDiffC, 1, 1, true),
      steelBump: configureTex(bumpC, 1, 1, false),
      steelRough: configureTex(roughC, 1, 1, false),
      oliveDiff: configureTex(oliveDiffC, 1, 1, true),
      boxDiff: configureTex(boxDiffC, 1, 1, true),
      boxBump: configureTex(boxBumpC, 1, 1, false),
      gripDiff: configureTex(gripC, 1, 1, true),
      puffTex: configureTex(flashC, 1, 1, true)
    };

    return PVO._m2Textures;
  }

  PVO.createBrowningM2Model = function (options) {
    const { pickupGroup } = options || {};
    const tx = getOrCreateBrowningTextures();

    function addBox(parent, w, h, d, mat, x, y, z, rx, ry, rz) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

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

    const gunMetalMat = new THREE.MeshStandardMaterial({
      map: tx.gunDiff,
      bumpMap: tx.steelBump,
      bumpScale: 0.007,
      roughnessMap: tx.steelRough,
      color: 0xffffff,
      roughness: 0.50,
      metalness: 0.72
    });

    const darkSteelMat = new THREE.MeshStandardMaterial({
      map: tx.gunDiff,
      bumpMap: tx.steelBump,
      bumpScale: 0.006,
      color: 0x62686b,
      roughness: 0.42,
      metalness: 0.82
    });

    const wornSteelMat = new THREE.MeshStandardMaterial({
      map: tx.gunDiff,
      color: 0x9aa2a6,
      roughness: 0.32,
      metalness: 0.90
    });

    const oliveMat = new THREE.MeshStandardMaterial({
      map: tx.oliveDiff,
      bumpMap: tx.steelBump,
      bumpScale: 0.008,
      roughnessMap: tx.steelRough,
      color: 0xffffff,
      roughness: 0.70,
      metalness: 0.24
    });

    const oliveDarkMat = new THREE.MeshStandardMaterial({
      map: tx.oliveDiff,
      bumpMap: tx.steelBump,
      bumpScale: 0.008,
      color: 0xc2c6b6,
      roughness: 0.76,
      metalness: 0.28
    });

    const ammoBoxMat = new THREE.MeshStandardMaterial({
      map: tx.boxDiff,
      bumpMap: tx.boxBump,
      bumpScale: 0.012,
      roughness: 0.66,
      metalness: 0.28
    });

    const gripMat = new THREE.MeshStandardMaterial({
      map: tx.gripDiff,
      roughness: 0.65,
      metalness: 0.08
    });

    const boreBlackMat = new THREE.MeshBasicMaterial({ color: 0x070808 });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd6a846,
      roughness: 0.26,
      metalness: 0.88
    });

    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xb86d39,
      roughness: 0.30,
      metalness: 0.84
    });

    const tipRedMat = new THREE.MeshStandardMaterial({
      color: 0xb22820,
      roughness: 0.40,
      metalness: 0.22
    });

    // 1. ОПОРНАЯ ТУМБА (M31 / станок под M2)
    const turretBase = new THREE.Group();
    turretBase.name = 'm2_turret_base';
    turretBase.position.set(0, 0.87, 0.92);
    if (pickupGroup) pickupGroup.add(turretBase);

    addCyl(turretBase, 0.26, 0.30, 0.05, 20, oliveDarkMat, 0, 0.025, 0);
    addCyl(turretBase, 0.19, 0.22, 0.04, 18, oliveMat, 0, 0.068, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addCyl(turretBase, 0.013, 0.013, 0.022, 6, wornSteelMat, Math.cos(a) * 0.235, 0.056, Math.sin(a) * 0.235);
    }

    // Колонна + рёбра жёсткости
    addCyl(turretBase, 0.068, 0.095, 1.18, 18, oliveDarkMat, 0, 0.66, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = addBox(turretBase, 0.020, 0.28, 0.14, oliveMat, Math.cos(a) * 0.125, 0.20, Math.sin(a) * 0.125);
      rib.rotation.y = -a + Math.PI / 2;
    }

    // Вертлюжный узел с зажимом
    addCyl(turretBase, 0.095, 0.095, 0.08, 20, oliveMat, 0, 1.26, 0);
    addCyl(turretBase, 0.106, 0.106, 0.024, 20, wornSteelMat, 0, 1.305, 0);
    addCyl(turretBase, 0.010, 0.010, 0.10, 8, wornSteelMat, 0.11, 1.26, 0.03, 0, 0, Math.PI / 2);
    addCyl(turretBase, 0.018, 0.018, 0.032, 10, darkSteelMat, 0.16, 1.26, 0.03, 0, 0, Math.PI / 2);

    // 2. ПОВОРОТНАЯ ВИЛКА (YAW)
    const turretYaw = new THREE.Group();
    turretYaw.name = 'm2_turret_yaw';
    turretYaw.position.y = 1.32;
    turretBase.add(turretYaw);

    addCyl(turretYaw, 0.072, 0.078, 0.09, 16, oliveDarkMat, 0, 0.045, 0);
    addBox(turretYaw, 0.20, 0.045, 0.11, oliveMat, 0, 0.095, 0);
    [-0.082, 0.082].forEach((sx) => {
      addBox(turretYaw, 0.032, 0.15, 0.085, oliveMat, sx, 0.165, 0);
      addCyl(turretYaw, 0.032, 0.032, 0.045, 14, oliveDarkMat, sx, 0.22, 0, 0, 0, Math.PI / 2);
    });
    addCyl(turretYaw, 0.018, 0.018, 0.24, 12, wornSteelMat, 0, 0.22, 0, 0, 0, Math.PI / 2);

    // 3. КАЧАЮЩАЯСЯ ЛЮЛЬКА + ПУЛЕМЁТ BROWNING M2HB (PITCH)
    const turretPitch = new THREE.Group();
    turretPitch.name = 'm2_turret_pitch';
    turretPitch.position.set(0, 0.22, 0);
    turretYaw.add(turretPitch);

    const gunGroup = new THREE.Group();
    gunGroup.name = 'm2_gun_group';
    turretPitch.add(gunGroup);

    // Люлька M23 / Mk93 под ствольной коробкой
    addBox(gunGroup, 0.135, 0.032, 0.44, oliveDarkMat, 0, -0.025, 0.04);
    [-0.068, 0.068].forEach((sx) => {
      addBox(gunGroup, 0.016, 0.075, 0.36, oliveMat, sx, 0.012, 0.04);
    });
    // Механизм фиксации люльки и передний буфер
    addCyl(gunGroup, 0.024, 0.024, 0.18, 12, darkSteelMat, 0, -0.018, -0.22, Math.PI / 2, 0, 0);
    addCyl(gunGroup, 0.014, 0.014, 0.17, 10, wornSteelMat, 0, 0.018, -0.11, 0, 0, Math.PI / 2);
    addCyl(gunGroup, 0.014, 0.014, 0.17, 10, wornSteelMat, 0, 0.018,  0.19, 0, 0, Math.PI / 2);

    // Кронштейн и короб M2A1 .50 CAL слева
    const ammoTray = new THREE.Group();
    ammoTray.position.set(-0.225, -0.035, -0.02);
    ammoTray.rotation.z = 0.08;
    gunGroup.add(ammoTray);

    addBox(ammoTray, 0.16, 0.018, 0.30, oliveDarkMat, 0.05, -0.105, 0);
    addBox(ammoTray, 0.022, 0.14, 0.24, oliveDarkMat, 0.125, -0.03, 0);
    // Сам короб M2A1
    addBox(ammoTray, 0.155, 0.195, 0.295, ammoBoxMat, 0, 0, 0);
    // Крышка короба и защёлка
    addBox(ammoTray, 0.168, 0.024, 0.310, oliveMat, 0, 0.102, 0);
    addBox(ammoTray, 0.022, 0.055, 0.045, darkSteelMat, -0.082, 0.07, 0);
    addTube(
      ammoTray,
      [
        new THREE.Vector3(-0.082, -0.01, -0.055),
        new THREE.Vector3(-0.112, -0.01, -0.042),
        new THREE.Vector3(-0.112, -0.01,  0.042),
        new THREE.Vector3(-0.082, -0.01,  0.055)
      ],
      0.006,
      darkSteelMat,
      10
    );

    // Лента патронов .50 BMG (слева в приёмник)
    const beltGrp = new THREE.Group();
    beltGrp.name = 'm2_ammo_belt';
    const beltCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.215, 0.078, -0.04),
      new THREE.Vector3(-0.165, 0.112, -0.045),
      new THREE.Vector3(-0.112, 0.108, -0.05),
      new THREE.Vector3(-0.068, 0.095, -0.055)
    ]);
    const roundCount = 7;
    for (let i = 0; i < roundCount; i++) {
      const t = i / (roundCount - 1);
      const pt = beltCurve.getPoint(t);
      const tan = beltCurve.getTangent(t);
      const roll = Math.atan2(tan.y, tan.x);

      const round = new THREE.Group();
      round.position.copy(pt);
      round.rotation.z = roll;

      // Гильза 12.7×99 мм
      addCyl(round, 0.0075, 0.0098, 0.095, 8, brassMat, 0, 0, 0.018, Math.PI / 2, 0, 0);
      // Пуля
      addCyl(round, 0.0045, 0.0072, 0.038, 8, copperMat, 0, 0, -0.046, Math.PI / 2, 0, 0);
      // Трассирующий/бронебойный носик (каждый 4-й красный)
      addCyl(round, 0.0012, 0.0045, 0.018, 8, i % 4 === 0 ? tipRedMat : copperMat, 0, 0, -0.073, Math.PI / 2, 0, 0);
      // Звено M9
      addBox(round, 0.022, 0.018, 0.032, darkSteelMat, 0, 0, 0.010);

      beltGrp.add(round);
    }
    gunGroup.add(beltGrp);

    // =====================================================================
    // ТЕЛО ПУЛЕМЁТА M2HB (ствольная коробка)
    // =====================================================================
    const receiverGroup = new THREE.Group();
    receiverGroup.name = 'm2_receiver';
    receiverGroup.position.set(0, 0.088, 0.03);
    gunGroup.add(receiverGroup);

    // Главный прямоугольный корпус ствольной коробки
    addBox(receiverGroup, 0.108, 0.132, 0.64, gunMetalMat, 0, 0, 0);
    // Верхняя откидная крышка приёмника (Top Cover)
    addBox(receiverGroup, 0.114, 0.022, 0.52, darkSteelMat, 0, 0.072, -0.02);
    addBox(receiverGroup, 0.088, 0.014, 0.16, gunMetalMat, 0, 0.084, -0.10);
    // Защёлка крышки сзади
    addBox(receiverGroup, 0.046, 0.026, 0.036, wornSteelMat, 0, 0.078, 0.25);
    // Приёмное окно ленты слева
    addBox(receiverGroup, 0.024, 0.042, 0.145, darkSteelMat, -0.056, 0.024, -0.08);
    // Нижнее окно выброса гильз
    addBox(receiverGroup, 0.058, 0.016, 0.14, boreBlackMat, 0, -0.068, -0.02);

    // Боковые заклёпки ствольной коробки
    [-0.056, 0.056].forEach((sx) => {
      for (let r = 0; r < 7; r++) {
        const rz = -0.26 + r * 0.085;
        addCyl(receiverGroup, 0.0055, 0.0055, 0.006, 6, wornSteelMat, sx, 0.048, rz, 0, 0, Math.PI / 2);
        addCyl(receiverGroup, 0.0055, 0.0055, 0.006, 6, wornSteelMat, sx, -0.048, rz, 0, 0, Math.PI / 2);
      }
    });

    // Рукоятка взведения справа (Charging Handle)
    const chargeGrp = new THREE.Group();
    chargeGrp.position.set(0.065, -0.005, 0.04);
    addBox(chargeGrp, 0.018, 0.028, 0.14, darkSteelMat, 0, 0, 0);
    addCyl(chargeGrp, 0.008, 0.008, 0.065, 8, wornSteelMat, 0.032, 0, 0.03, 0, 0, Math.PI / 2);
    addCyl(chargeGrp, 0.014, 0.014, 0.052, 10, darkSteelMat, 0.064, 0, 0.03, 0, 0, 0);
    receiverGroup.add(chargeGrp);

    // Затыльник, двойные рукоятки (Spade Grips) и гашетка-«бабочка»
    const backplate = new THREE.Group();
    backplate.position.set(0, 0, 0.33);
    receiverGroup.add(backplate);

    addBox(backplate, 0.114, 0.136, 0.032, darkSteelMat, 0, 0, 0);
    // Буферная трубка по центру
    addCyl(backplate, 0.024, 0.026, 0.11, 12, gunMetalMat, 0, -0.022, 0.062, Math.PI / 2, 0, 0);
    addCyl(backplate, 0.028, 0.028, 0.024, 12, wornSteelMat, 0, -0.022, 0.12, Math.PI / 2, 0, 0);

    // Гашетка-«бабочка» (Butterfly Trigger)
    const triggerMesh = addBox(backplate, 0.058, 0.024, 0.016, wornSteelMat, 0, 0.038, 0.038, -0.25, 0, 0);
    addBox(backplate, 0.020, 0.030, 0.034, darkSteelMat, 0, 0.035, 0.02);

    // Двойные рукоятки (Spade Grips)
    [-1, 1].forEach((side) => {
      addTube(
        backplate,
        [
          new THREE.Vector3(side * 0.044, 0.052, 0.01),
          new THREE.Vector3(side * 0.075, 0.054, 0.08),
          new THREE.Vector3(side * 0.078, 0.048, 0.11)
        ],
        0.0085,
        darkSteelMat,
        10
      );
      addTube(
        backplate,
        [
          new THREE.Vector3(side * 0.044, -0.052, 0.01),
          new THREE.Vector3(side * 0.075, -0.054, 0.08),
          new THREE.Vector3(side * 0.078, -0.048, 0.11)
        ],
        0.0085,
        darkSteelMat,
        10
      );
      addCyl(backplate, 0.0145, 0.0145, 0.105, 10, gripMat, side * 0.078, 0, 0.11);
    });

    // Складной рамочный целик (Rear Leaf Sight)
    const rearSight = new THREE.Group();
    rearSight.position.set(0, 0.095, 0.22);
    receiverGroup.add(rearSight);
    addBox(rearSight, 0.044, 0.026, 0.046, darkSteelMat, 0, 0, 0);
    // Стойка целика
    addBox(rearSight, 0.007, 0.085, 0.010, darkSteelMat, -0.015, 0.048, 0);
    addBox(rearSight, 0.007, 0.085, 0.010, darkSteelMat,  0.015, 0.048, 0);
    addBox(rearSight, 0.037, 0.008, 0.010, darkSteelMat, 0, 0.090, 0);
    addBox(rearSight, 0.036, 0.014, 0.014, wornSteelMat, 0, 0.055, 0);

    // Передняя мушка в намушнике (Front Sight)
    const frontSight = new THREE.Group();
    frontSight.position.set(0, 0.088, -0.27);
    receiverGroup.add(frontSight);
    addBox(frontSight, 0.032, 0.022, 0.038, darkSteelMat, 0, 0, 0);
    addBox(frontSight, 0.005, 0.046, 0.028, darkSteelMat, -0.014, 0.028, 0);
    addBox(frontSight, 0.005, 0.046, 0.028, darkSteelMat,  0.014, 0.028, 0);
    addBox(frontSight, 0.004, 0.034, 0.008, wornSteelMat, 0, 0.024, 0);

    // =====================================================================
    // ПЕРФОРИРОВАННЫЙ КОЖУХ СТВОЛА (Barrel Support Jacket)
    // =====================================================================
    const jacketGroup = new THREE.Group();
    jacketGroup.position.set(0, 0.006, -0.32);
    receiverGroup.add(jacketGroup);

    // Передний фланец ствольной коробки
    addCyl(jacketGroup, 0.044, 0.046, 0.055, 16, darkSteelMat, 0, 0, -0.025, Math.PI / 2, 0, 0);
    // Основной цилиндр перфорированного кожуха
    addCyl(jacketGroup, 0.037, 0.039, 0.40, 18, gunMetalMat, 0, 0, -0.25, Math.PI / 2, 0, 0);
    // Переднее опорное кольцо кожуха
    addCyl(jacketGroup, 0.042, 0.040, 0.036, 18, darkSteelMat, 0, 0, -0.46, Math.PI / 2, 0, 0);

    // Имитация перфорации (овальные вентиляционные окна по окружности)
    for (let row = 0; row < 5; row++) {
      const zPos = -0.10 - row * 0.072;
      const angleOffset = (row % 2) * (Math.PI / 6);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + angleOffset;
        const slot = addBox(
          jacketGroup,
          0.013,
          0.006,
          0.038,
          boreBlackMat,
          Math.cos(a) * 0.0365,
          Math.sin(a) * 0.0365,
          zPos
        );
        slot.rotation.z = a + Math.PI / 2;
        slot.castShadow = false;
      }
    }

    // =====================================================================
    // ОТКАТЫВАЮЩИЙСЯ ТЯЖЁЛЫЙ СТВОЛ M2HB + РУКОЯТКА + ПЛАМЕГАСИТЕЛЬ
    // =====================================================================
    const barrelGroup = new THREE.Group();
    barrelGroup.name = 'm2_barrel_assembly';
    barrelGroup.position.set(0, 0.006, -0.32);
    receiverGroup.add(barrelGroup);

    // Утолщённая казённая часть ствола внутри кожуха
    addCyl(barrelGroup, 0.026, 0.028, 0.46, 16, darkSteelMat, 0, 0, -0.24, Math.PI / 2, 0, 0);
    // Тяжёлый конический ствол M2HB
    addCyl(barrelGroup, 0.017, 0.025, 0.78, 18, gunMetalMat, 0, 0, -0.84, Math.PI / 2, 0, 0);
    // Муфта и рукоятка быстрой смены ствола (Quick-Change Handle)
    addCyl(barrelGroup, 0.030, 0.030, 0.042, 16, darkSteelMat, 0, 0, -0.52, Math.PI / 2, 0, 0);
    addTube(
      barrelGroup,
      [
        new THREE.Vector3(0.026, 0.012, -0.52),
        new THREE.Vector3(0.088, 0.055, -0.52),
        new THREE.Vector3(0.088, 0.055, -0.66),
        new THREE.Vector3(0.024, 0.012, -0.66)
      ],
      0.007,
      darkSteelMat,
      12
    );
    addCyl(barrelGroup, 0.013, 0.013, 0.11, 10, gripMat, 0.088, 0.055, -0.59, Math.PI / 2, 0, 0);

    // Щелевой пламегаситель M2HB (Flash Hider)
    const fhZ = -1.27;
    addCyl(barrelGroup, 0.022, 0.020, 0.13, 16, darkSteelMat, 0, 0, fhZ, Math.PI / 2, 0, 0);
    addCyl(barrelGroup, 0.024, 0.024, 0.022, 16, wornSteelMat, 0, 0, fhZ + 0.055, Math.PI / 2, 0, 0);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const slit = addBox(
        barrelGroup,
        0.006,
        0.006,
        0.072,
        boreBlackMat,
        Math.cos(a) * 0.020,
        Math.sin(a) * 0.020,
        fhZ - 0.015
      );
      slit.rotation.z = a;
      slit.castShadow = false;
    }
    // Канал ствола
    addCyl(barrelGroup, 0.010, 0.010, 0.014, 12, boreBlackMat, 0, 0, fhZ - 0.062, Math.PI / 2, 0, 0);

    // =====================================================================
    // ДУЛЬНАЯ ВСПЫШКА И СВЕТ
    // =====================================================================
    const muzzleZ = -1.36;
    const jetGeo = new THREE.PlaneGeometry(0.76, 0.24);
    jetGeo.rotateY(Math.PI / 2);

    const flashPlaneMat = new THREE.MeshBasicMaterial({
      color: 0xffcc5c,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const flashCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff7e0,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const flashGroup = new THREE.Group();
    flashGroup.name = 'm2_muzzle_flash';
    flashGroup.position.set(0, 0, muzzleZ);

    for (let p = 0; p < 3; p++) {
      const jet = new THREE.Mesh(jetGeo, flashPlaneMat);
      jet.rotation.z = (p * Math.PI) / 3;
      jet.position.z = -0.32;
      flashGroup.add(jet);
    }

    const ringBurst = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.MeshBasicMaterial({
        map: tx.puffTex,
        color: 0xffb84d,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    ringBurst.position.z = -0.02;
    flashGroup.add(ringBurst);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), flashCoreMat);
    core.scale.set(1.0, 1.0, 1.45);
    flashGroup.add(core);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tx.puffTex,
        color: 0xffa638,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(0.82, 0.82, 1);
    flashGroup.add(halo);

    flashGroup.visible = false;
    barrelGroup.add(flashGroup);

    const muzzleLight = new THREE.PointLight(0xffaa42, 0, 16, 1.7);
    muzzleLight.position.set(0, 0.08, -1.68);
    receiverGroup.add(muzzleLight);

    // =====================================================================
    // ЭФФЕКТЫ: ОТКАТ, ВЫБРОС ГИЛЬЗ .50 BMG ВНИЗ, ВИБРАЦИЯ ЛЕНТЫ
    // =====================================================================
    const shellCasings = [];
    const shellGeo = new THREE.CylinderGeometry(0.0085, 0.0105, 0.098, 6);
    shellGeo.rotateX(Math.PI / 2);

    let barrelRecoil = 0;
    let gunKick = 0;
    let flashTimer = 0;
    let beltShake = 0;

    function spawnShellCasing() {
      turretBase.updateWorldMatrix(true, false);
      receiverGroup.updateWorldMatrix(true, false);

      // У M2 гильзы вылетают вниз из-под ствольной коробки
      const ejectWorld = new THREE.Vector3(0.01, -0.085, -0.02).applyMatrix4(receiverGroup.matrixWorld);
      const localPos = turretBase.worldToLocal(ejectWorld);

      const casing = new THREE.Mesh(shellGeo, brassMat);
      casing.position.copy(localPos);
      casing.castShadow = true;
      turretBase.add(casing);

      const outVec = new THREE.Vector3(
        0.25 + (Math.random() - 0.5) * 0.45,
        -1.2 - Math.random() * 0.4,
        0.25 + (Math.random() - 0.5) * 0.35
      );
      const worldOut = outVec.applyQuaternion(receiverGroup.getWorldQuaternion(new THREE.Quaternion()));
      const localVel = worldOut.applyQuaternion(turretBase.getWorldQuaternion(new THREE.Quaternion()).invert());

      shellCasings.push({
        mesh: casing,
        vel: localVel,
        ang: new THREE.Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16),
        age: 0,
        life: 2.8
      });
    }

    function triggerShot() {
      barrelRecoil = 0.062;
      gunKick = 0.014;
      beltShake = 1.0;

      flashGroup.visible = true;
      flashGroup.rotation.z = Math.random() * Math.PI * 2;
      const s = 0.88 + Math.random() * 0.28;
      flashGroup.scale.set(s, s, 0.92 + Math.random() * 0.35);
      flashTimer = 0.052;
      muzzleLight.intensity = 9.5;

      triggerMesh.rotation.x = -0.55;
      spawnShellCasing();
    }

    function updateEffects(dt) {
      const step = Math.min(dt || 0.016, 0.05);

      if (barrelRecoil > 0.0005) {
        barrelRecoil *= Math.exp(-18 * step);
      } else {
        barrelRecoil = 0;
      }
      barrelGroup.position.z = -0.32 + barrelRecoil;

      if (gunKick > 0.0004) {
        gunKick *= Math.exp(-16 * step);
      } else {
        gunKick = 0;
      }
      receiverGroup.position.z = 0.03 + gunKick;
      triggerMesh.rotation.x += (-0.25 - triggerMesh.rotation.x) * Math.min(1, 14 * step);

      if (beltShake > 0.001) {
        beltShake *= Math.exp(-18 * step);
        beltGrp.position.y = Math.sin(beltShake * Math.PI * 3) * 0.010 * beltShake;
      } else {
        beltShake = 0;
        beltGrp.position.y = 0;
      }

      if (flashTimer > 0) {
        flashTimer -= step;
        if (flashTimer <= 0) flashGroup.visible = false;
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
        if (c.mesh.position.y < 0.012) {
          c.mesh.position.y = 0.012;
          c.vel.y *= -0.34;
          c.vel.x *= 0.62;
          c.vel.z *= 0.62;
          c.ang.multiplyScalar(0.5);
        }
        c.mesh.rotation.x += c.ang.x * step;
        c.mesh.rotation.y += c.ang.y * step;
        c.mesh.rotation.z += c.ang.z * step;
      }
    }

    function getMuzzleWorldPositionAndDir() {
      barrelGroup.updateWorldMatrix(true, false);
      const pos = new THREE.Vector3(0, 0, muzzleZ).applyMatrix4(barrelGroup.matrixWorld);
      const dir = new THREE.Vector3(0, 0, -1)
        .applyQuaternion(barrelGroup.getWorldQuaternion(new THREE.Quaternion()))
        .normalize();
      return { pos, dir };
    }

    return {
      turretBase,
      turretYaw,
      turretPitch,
      gunGroup,
      barrelAssemblies: [{ group: barrelGroup, recoil: 0 }],
      muzzleFlashMeshes: [flashGroup],
      muzzleLocalPositions: [new THREE.Vector3(0, 0.094, -1.65)],
      ammoBeltLinks: [],
      muzzleLight,
      brassMat,
      receiverGroup,
      barrelGroup,
      triggerShot,
      updateEffects,
      getMuzzleWorldPositionAndDir
    };
  };
})(window.PVO);
