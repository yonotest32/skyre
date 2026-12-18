window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  function getOrCreateDShKTextures() {
    if (PVO._dshkTextures) {
      return PVO._dshkTextures;
    }

    const SIZE_4K = 4096;
    const TEXTURE_SIZE = 1024;

    function createTextureCanvas(sourceSize = SIZE_4K) {
      const canvas = document.createElement('canvas');
      canvas.width = TEXTURE_SIZE;
      canvas.height = TEXTURE_SIZE;
      const context = canvas.getContext('2d');
      const scale = TEXTURE_SIZE / sourceSize;
      context.scale(scale, scale);
      return { canvas, context };
    }

    function configureTex(canvas, repeatX, repeatY, isSRGB) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
      tex.anisotropy = 4;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      if (isSRGB && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      tex.needsUpdate = true;
      return tex;
    }

    let seed = 127108;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const { canvas: steelDiffCanvas, context: sCtx } = createTextureCanvas();
    const { canvas: steelBumpCanvas, context: sbCtx } = createTextureCanvas();
    const { canvas: steelRoughCanvas, context: srCtx } = createTextureCanvas();

    sCtx.fillStyle = '#1e2226';
    sCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    sbCtx.fillStyle = '#808080';
    sbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    srCtx.fillStyle = '#787878';
    srCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    for (let i = 0; i < 180; i++) {
      const cx = rand() * SIZE_4K;
      const cy = rand() * SIZE_4K;
      const rad = 120 + rand() * 420;
      const grad = sCtx.createRadialGradient(cx, cy, 10, cx, cy, rad);
      const tone = rand() > 0.5 ? 'rgba(42, 49, 56, 0.22)' : 'rgba(14, 16, 18, 0.28)';
      grad.addColorStop(0, tone);
      grad.addColorStop(1, 'rgba(30, 34, 38, 0)');
      sCtx.fillStyle = grad;
      sCtx.beginPath();
      sCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      sCtx.fill();

      const rGrad = srCtx.createRadialGradient(cx, cy, 10, cx, cy, rad);
      rGrad.addColorStop(0, rand() > 0.5 ? 'rgba(65, 65, 65, 0.35)' : 'rgba(150, 150, 150, 0.30)');
      rGrad.addColorStop(1, 'rgba(120, 120, 120, 0)');
      srCtx.fillStyle = rGrad;
      srCtx.beginPath();
      srCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      srCtx.fill();
    }

    for (let i = 0; i < 4200; i++) {
      const x = rand() * SIZE_4K;
      const y = rand() * SIZE_4K;
      const len = 40 + rand() * 380;
      const isEdgeWear = rand() > 0.88;
      sCtx.fillStyle = isEdgeWear
        ? 'rgba(148, 156, 164, 0.16)'
        : rand() > 0.5
          ? 'rgba(255, 255, 255, 0.035)'
          : 'rgba(0, 0, 0, 0.07)';
      sCtx.fillRect(x, y, len, isEdgeWear ? 2.5 : 1.5);

      sbCtx.fillStyle = isEdgeWear ? 'rgba(40, 40, 40, 0.45)' : 'rgba(175, 175, 175, 0.14)';
      sbCtx.fillRect(x, y, len, 2);

      if (isEdgeWear) {
        srCtx.fillStyle = 'rgba(42, 42, 42, 0.45)';
        srCtx.fillRect(x, y, len, 3);
      }
    }

    const grainTile = document.createElement('canvas');
    grainTile.width = 256;
    grainTile.height = 256;
    const gCtx = grainTile.getContext('2d');
    const gImg = gCtx.createImageData(256, 256);
    for (let i = 0; i < gImg.data.length; i += 4) {
      const v = 124 + Math.floor((rand() - 0.5) * 42);
      gImg.data[i] = v;
      gImg.data[i + 1] = v;
      gImg.data[i + 2] = v;
      gImg.data[i + 3] = 28;
    }
    gCtx.putImageData(gImg, 0, 0);
    const grainPat = sCtx.createPattern(grainTile, 'repeat');
    sCtx.fillStyle = grainPat;
    sCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    sbCtx.fillStyle = grainPat;
    sbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    const { canvas: boxDiffCanvas, context: bCtx } = createTextureCanvas();
    const { canvas: boxBumpCanvas, context: bbCtx } = createTextureCanvas();

    bCtx.fillStyle = '#38442c';
    bCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);
    bbCtx.fillStyle = '#808080';
    bbCtx.fillRect(0, 0, SIZE_4K, SIZE_4K);

    bCtx.strokeStyle = '#252e1d';
    bCtx.lineWidth = 48;
    bbCtx.strokeStyle = '#dcdcdc';
    bbCtx.lineWidth = 54;
    for (let y = 520; y <= 3560; y += 520) {
      bCtx.strokeRect(220, y - 140, SIZE_4K - 440, 220);
      bbCtx.strokeRect(220, y - 140, SIZE_4K - 440, 220);
    }

    for (let i = 0; i < 420; i++) {
      const sx = rand() * SIZE_4K;
      const sy = rand() * SIZE_4K;
      bCtx.fillStyle = rand() > 0.65 ? 'rgba(130, 138, 130, 0.25)' : 'rgba(26, 30, 20, 0.30)';
      bCtx.fillRect(sx, sy, 14 + rand() * 90, 4 + rand() * 14);
    }

    bCtx.fillStyle = 'rgba(232, 224, 182, 0.82)';
    bCtx.font = 'bold 280px monospace';
    bCtx.textAlign = 'center';
    bCtx.fillText('12,7 ДШКМ', SIZE_4K * 0.5, SIZE_4K * 0.44);
    bCtx.font = 'bold 185px monospace';
    bCtx.fillText('Б-32 / БЗТ • 50 ШТ', SIZE_4K * 0.5, SIZE_4K * 0.58);

    const { canvas: gripDiffCanvas, context: grCtx } = createTextureCanvas(2048);
    const { canvas: gripBumpCanvas, context: grbCtx } = createTextureCanvas(2048);

    grCtx.fillStyle = '#472515';
    grCtx.fillRect(0, 0, 2048, 2048);
    grbCtx.fillStyle = '#7c7c7c';
    grbCtx.fillRect(0, 0, 2048, 2048);

    for (let i = 0; i < 600; i++) {
      grCtx.fillStyle = rand() > 0.5 ? 'rgba(92, 48, 24, 0.24)' : 'rgba(32, 16, 8, 0.28)';
      grCtx.fillRect(0, rand() * 2048, 2048, 3 + rand() * 10);
    }
    grbCtx.strokeStyle = '#383838';
    grbCtx.lineWidth = 6;
    for (let d = -2048; d < 4096; d += 44) {
      grbCtx.beginPath();
      grbCtx.moveTo(d, 0);
      grbCtx.lineTo(d + 2048, 2048);
      grbCtx.stroke();
      grbCtx.beginPath();
      grbCtx.moveTo(d + 2048, 0);
      grbCtx.lineTo(d, 2048);
      grbCtx.stroke();
    }

    PVO._dshkTextures = {
      steelDiff: configureTex(steelDiffCanvas, 1, 1, true),
      steelBump: configureTex(steelBumpCanvas, 1, 1, false),
      steelRough: configureTex(steelRoughCanvas, 1, 1, false),
      boxDiff: configureTex(boxDiffCanvas, 1, 1, true),
      boxBump: configureTex(boxBumpCanvas, 1, 1, false),
      gripDiff: configureTex(gripDiffCanvas, 1, 1, true),
      gripBump: configureTex(gripBumpCanvas, 2, 2, false)
    };

    return PVO._dshkTextures;
  }

  PVO.createMachineGunModel = function (options) {
    const { pickupGroup, materials = {}, textures = {} } = options || {};
    const dshkTextures = getOrCreateDShKTextures();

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
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs || 20), mat);
      mesh.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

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
        bevelSegments: bevelSegs || 3
      });
      geo.center();

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addBentTube(parent, pts, radius, mat, tubularSegs, capEnds) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, tubularSegs || 24, radius, 12, false);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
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

    const gunSteelMat = new THREE.MeshStandardMaterial({
      map: dshkTextures.steelDiff,
      bumpMap: dshkTextures.steelBump,
      bumpScale: 0.009,
      roughnessMap: dshkTextures.steelRough,
      color: 0x262b30,
      roughness: 0.36,
      metalness: 0.88
    });

    const bluedBarrelMat = new THREE.MeshStandardMaterial({
      map: dshkTextures.steelDiff,
      bumpMap: dshkTextures.steelBump,
      bumpScale: 0.007,
      roughnessMap: dshkTextures.steelRough,
      color: 0x1a1e23,
      roughness: 0.30,
      metalness: 0.92
    });

    const wornMetalMat = new THREE.MeshStandardMaterial({
      map: dshkTextures.steelDiff,
      bumpMap: dshkTextures.steelBump,
      bumpScale: 0.006,
      color: 0x5c636b,
      roughness: 0.28,
      metalness: 0.92
    });

    const mountSteelMat = materials.darkMetalMat
      ? materials.darkMetalMat
      : new THREE.MeshStandardMaterial({
          map: dshkTextures.steelDiff,
          color: 0x22262a,
          roughness: 0.44,
          metalness: 0.82
        });

    const ammoBoxMat = new THREE.MeshStandardMaterial({
      map: dshkTextures.boxDiff,
      bumpMap: dshkTextures.boxBump,
      bumpScale: 0.015,
      roughness: 0.66,
      metalness: 0.28
    });

    const bakeliteGripMat = new THREE.MeshStandardMaterial({
      map: dshkTextures.gripDiff,
      bumpMap: dshkTextures.gripBump,
      bumpScale: 0.014,
      roughness: 0.52,
      metalness: 0.08
    });

    const rubberPadMat = materials.rubberMat
      ? materials.rubberMat
      : new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.88, metalness: 0.05 });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a843,
      roughness: 0.26,
      metalness: 0.90
    });

    const copperBulletMat = new THREE.MeshStandardMaterial({
      color: 0xb86b35,
      roughness: 0.28,
      metalness: 0.88
    });

    const blackTipMat = new THREE.MeshStandardMaterial({
      color: 0x151719,
      roughness: 0.35,
      metalness: 0.65
    });

    const redRingMat = new THREE.MeshStandardMaterial({
      color: 0xb32018,
      roughness: 0.35,
      metalness: 0.35
    });

    const canvasBagMat = new THREE.MeshStandardMaterial({
      color: 0x4b4e38,
      roughness: 0.92,
      metalness: 0.04
    });


    const turretBase = new THREE.Group();
    turretBase.name = 'dshk_turret_base';
    turretBase.position.set(0, 0.87, 0.92);
    if (pickupGroup) {
      pickupGroup.add(turretBase);
    }

    addCyl(turretBase, 0.29, 0.34, 0.055, 28, mountSteelMat, 0, 0.028, 0);
    addCyl(turretBase, 0.22, 0.26, 0.045, 24, gunSteelMat, 0, 0.075, 0);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      addCyl(turretBase, 0.013, 0.013, 0.026, 6, wornMetalMat, Math.cos(ang) * 0.27, 0.062, Math.sin(ang) * 0.27);
    }

    addCyl(turretBase, 0.078, 0.112, 1.30, 24, mountSteelMat, 0, 0.72, 0);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = addRoundedBox(turretBase, 0.022, 0.32, 0.16, 0.005, mountSteelMat, 0, 0.21, 0, 0, 0, 0, 2);
      rib.position.set(Math.cos(ang) * 0.145, 0.21, Math.sin(ang) * 0.145);
      rib.rotation.y = -ang + Math.PI / 2;
    }

    addCyl(turretBase, 0.125, 0.125, 0.07, 28, gunSteelMat, 0, 1.36, 0);
    addCyl(turretBase, 0.140, 0.140, 0.028, 28, wornMetalMat, 0, 1.39, 0);

    addCyl(turretBase, 0.012, 0.012, 0.12, 10, wornMetalMat, 0.14, 1.36, 0.04, 0, 0, Math.PI / 2);
    addCyl(turretBase, 0.022, 0.022, 0.036, 14, rubberPadMat, 0.20, 1.36, 0.04, 0, 0, Math.PI / 2);

    const turretYaw = new THREE.Group();
    turretYaw.name = 'dshk_turret_yaw';
    turretYaw.position.y = 1.40;
    turretBase.add(turretYaw);

    addCyl(turretYaw, 0.095, 0.105, 0.06, 24, gunSteelMat, 0, 0.03, 0);
    addRoundedBox(turretYaw, 0.28, 0.056, 0.18, 0.016, mountSteelMat, 0, 0.068, 0, 0, 0, 0, 3);

    [-0.125, 0.125].forEach((sx) => {
      addRoundedBox(turretYaw, 0.038, 0.24, 0.13, 0.014, mountSteelMat, sx, 0.19, 0, 0, 0, 0, 3);
      addCyl(turretYaw, 0.052, 0.052, 0.048, 20, gunSteelMat, sx, 0.28, 0, 0, 0, Math.PI / 2);
    });

    addCyl(turretYaw, 0.022, 0.022, 0.30, 16, wornMetalMat, 0, 0.28, 0, 0, 0, Math.PI / 2);
    addCyl(turretYaw, 0.014, 0.014, 0.09, 10, wornMetalMat, 0.175, 0.28, 0, 0, 0, Math.PI / 2);
    addRoundedBox(turretYaw, 0.022, 0.095, 0.022, 0.006, gunSteelMat, 0.22, 0.28, 0, 0.3, 0, 0, 2);

    const turretPitch = new THREE.Group();
    turretPitch.name = 'dshk_turret_pitch';
    turretPitch.position.set(0, 0.28, 0);
    turretYaw.add(turretPitch);

    const gunGroup = new THREE.Group();
    gunGroup.name = 'dshk_gun_group';
    turretPitch.add(gunGroup);


    addRoundedBox(gunGroup, 0.165, 0.046, 0.72, 0.012, mountSteelMat, 0, -0.092, -0.14, 0, 0, 0, 3);

    [-0.088, 0.088].forEach((sx) => {
      addRoundedBox(gunGroup, 0.024, 0.082, 0.68, 0.008, gunSteelMat, sx, -0.052, -0.14, 0, 0, 0, 2);
    });

    [-0.064, 0.064].forEach((bx) => {
      addCyl(gunGroup, 0.022, 0.022, 0.42, 14, wornMetalMat, bx, -0.118, -0.22, Math.PI / 2, 0, 0);
      addCyl(gunGroup, 0.028, 0.028, 0.16, 14, mountSteelMat, bx, -0.118, -0.04, Math.PI / 2, 0, 0);
    });

    addRoundedBox(gunGroup, 0.13, 0.032, 0.20, 0.008, mountSteelMat, 0, -0.125, -0.08, 0, 0, 0, 2);
    const bagGeo = new THREE.CylinderGeometry(0.072, 0.055, 0.26, 14);
    const bagMesh = new THREE.Mesh(bagGeo, canvasBagMat);
    bagMesh.position.set(0.01, -0.255, -0.07);
    bagMesh.rotation.z = -0.08;
    bagMesh.scale.set(0.95, 1.0, 1.25);
    bagMesh.castShadow = true;
    gunGroup.add(bagMesh);

    addRoundedBox(gunGroup, 0.22, 0.024, 0.26, 0.006, mountSteelMat, -0.20, -0.11, -0.16, 0, 0, 0, 2);
    addRoundedBox(gunGroup, 0.026, 0.12, 0.22, 0.006, mountSteelMat, -0.105, -0.06, -0.16, 0, 0, 0, 2);

    addRoundedBox(gunGroup, 0.148, 0.255, 0.295, 0.014, ammoBoxMat, -0.245, -0.045, -0.16, 0, 0, 0.04, 3);
    addRoundedBox(gunGroup, 0.158, 0.028, 0.305, 0.008, ammoBoxMat, -0.248, 0.088, -0.16, 0, 0, 0.04, 2);

    addRoundedBox(gunGroup, 0.022, 0.045, 0.055, 0.005, gunSteelMat, -0.324, 0.062, -0.16, 0, 0, 0, 2);
    addBentTube(
      gunGroup,
      [
        new THREE.Vector3(-0.322, -0.01, -0.22),
        new THREE.Vector3(-0.355, -0.01, -0.20),
        new THREE.Vector3(-0.355, -0.01, -0.12),
        new THREE.Vector3(-0.322, -0.01, -0.10)
      ],
      0.0065,
      wornMetalMat,
      14,
      false
    );

    const ammoBeltLinks = [];
    const beltGroup = new THREE.Group();
    beltGroup.name = 'dshk_ammo_belt';
    gunGroup.add(beltGroup);

    const beltCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.23, 0.06, -0.155),
      new THREE.Vector3(-0.18, 0.105, -0.155),
      new THREE.Vector3(-0.12, 0.088, -0.155),
      new THREE.Vector3(-0.072, 0.045, -0.155)
    ]);

    const cartridgeCount = 10;
    for (let k = 0; k < cartridgeCount; k++) {
      const t = k / (cartridgeCount - 1);
      const pos = beltCurve.getPoint(t);
      const tan = beltCurve.getTangent(t);
      const roll = Math.atan2(tan.y, tan.x);

      const roundGrp = new THREE.Group();
      roundGrp.position.copy(pos);
      roundGrp.rotation.z = roll;

      addCyl(roundGrp, 0.0082, 0.0102, 0.098, 10, brassMat, 0, 0, 0.012, Math.PI / 2, 0, 0);

      addCyl(roundGrp, 0.0108, 0.0108, 0.008, 10, brassMat, 0, 0, 0.062, Math.PI / 2, 0, 0);

      addCyl(roundGrp, 0.0068, 0.0082, 0.018, 10, brassMat, 0, 0, -0.044, Math.PI / 2, 0, 0);

      addCyl(roundGrp, 0.0046, 0.0066, 0.030, 10, copperBulletMat, 0, 0, -0.066, Math.PI / 2, 0, 0);
      addCyl(roundGrp, 0.0038, 0.0046, 0.006, 10, redRingMat, 0, 0, -0.082, Math.PI / 2, 0, 0);
      addCyl(roundGrp, 0.0008, 0.0038, 0.016, 10, blackTipMat, 0, 0, -0.092, Math.PI / 2, 0, 0);

      addRoundedBox(roundGrp, 0.022, 0.020, 0.036, 0.003, gunSteelMat, 0, 0, 0.002, 0, 0, 0, 2);

      beltGroup.add(roundGrp);
    }
    ammoBeltLinks.push(beltGroup);

    const barrelAssemblies = [];
    const muzzleFlashMeshes = [];
    const muzzleLocalPositions = [new THREE.Vector3(0, 0.012, -1.96)];

    const bGroup = new THREE.Group();
    bGroup.name = 'dshk_receiver_and_barrel';
    gunGroup.add(bGroup);


    addRoundedBox(bGroup, 0.118, 0.136, 0.74, 0.014, gunSteelMat, 0, 0.012, -0.14, 0, 0, 0, 3);

    addRoundedBox(bGroup, 0.088, 0.056, 0.66, 0.012, gunSteelMat, 0, -0.060, -0.18, 0, 0, 0, 2);

    [-0.062, 0.062].forEach((sx) => {
      addRoundedBox(bGroup, 0.010, 0.032, 0.56, 0.004, bluedBarrelMat, sx, 0.036, -0.15, 0, 0, 0, 2);
      addRoundedBox(bGroup, 0.010, 0.026, 0.52, 0.004, wornMetalMat, sx, -0.024, -0.14, 0, 0, 0, 2);
    });

    addRoundedBox(bGroup, 0.124, 0.038, 0.36, 0.012, gunSteelMat, 0, 0.092, -0.16, 0, 0, 0, 3);

    addRoundedBox(bGroup, 0.162, 0.072, 0.16, 0.014, bluedBarrelMat, -0.012, 0.066, -0.155, 0, 0, 0, 3);

    addRoundedBox(bGroup, 0.106, 0.026, 0.30, 0.008, bluedBarrelMat, 0, 0.085, 0.08, 0, 0, 0, 2);
    addCyl(bGroup, 0.014, 0.014, 0.135, 12, wornMetalMat, 0, 0.094, -0.34, 0, 0, Math.PI / 2);

    addRoundedBox(bGroup, 0.018, 0.056, 0.14, 0.004, bluedBarrelMat, 0.068, 0.048, -0.155, 0, 0, 0, 2);

    addRoundedBox(bGroup, 0.032, 0.024, 0.09, 0.006, gunSteelMat, 0.072, 0.005, -0.04, 0, 0, 0, 2);
    addBentTube(
      bGroup,
      [
        new THREE.Vector3(0.075, 0.005, -0.04),
        new THREE.Vector3(0.125, 0.002, -0.02),
        new THREE.Vector3(0.148, -0.028, 0.01)
      ],
      0.011,
      wornMetalMat,
      12,
      false
    );
    addCyl(bGroup, 0.022, 0.018, 0.048, 16, bluedBarrelMat, 0.152, -0.032, 0.014, 0, 0, Math.PI / 2 - 0.35);


    addCyl(bGroup, 0.046, 0.052, 0.18, 22, gunSteelMat, 0, 0.012, -0.58, Math.PI / 2, 0, 0);
    addRoundedBox(bGroup, 0.104, 0.096, 0.10, 0.014, bluedBarrelMat, 0, 0.012, -0.54, 0, 0, 0, 3);

    addRoundedBox(bGroup, 0.038, 0.034, 0.042, 0.006, wornMetalMat, -0.062, 0.024, -0.54, 0, 0, 0, 2);

    addBentTube(
      bGroup,
      [
        new THREE.Vector3(0.024, 0.048, -0.58),
        new THREE.Vector3(0.078, 0.132, -0.60),
        new THREE.Vector3(0.078, 0.132, -0.76),
        new THREE.Vector3(0.024, 0.048, -0.78)
      ],
      0.0085,
      gunSteelMat,
      18,
      false
    );
    addCyl(bGroup, 0.016, 0.016, 0.13, 14, bakeliteGripMat, 0.078, 0.132, -0.68, Math.PI / 2, 0, 0);

    addCyl(bGroup, 0.022, 0.035, 1.24, 24, bluedBarrelMat, 0, 0.012, -1.24, Math.PI / 2, 0, 0);


    const finStartZ = -0.66;
    const finEndZ = -1.32;
    const finCount = 22;
    for (let f = 0; f < finCount; f++) {
      const t = f / (finCount - 1);
      const fz = finStartZ + (finEndZ - finStartZ) * t;
      const finRadius = 0.046 - t * 0.007;
      addCyl(bGroup, finRadius, finRadius, 0.012, 22, gunSteelMat, 0, 0.012, fz, Math.PI / 2, 0, 0);
    }


    addCyl(bGroup, 0.019, 0.022, 0.90, 18, gunSteelMat, 0, -0.056, -0.94, Math.PI / 2, 0, 0);

    addRoundedBox(bGroup, 0.056, 0.105, 0.038, 0.010, bluedBarrelMat, 0, -0.022, -0.96, 0, 0, 0, 2);

    addRoundedBox(bGroup, 0.058, 0.118, 0.092, 0.012, gunSteelMat, 0, -0.018, -1.38, 0, 0, 0, 3);

    addCyl(bGroup, 0.022, 0.022, 0.088, 16, wornMetalMat, 0, -0.056, -1.43, Math.PI / 2, 0, 0);
    addRoundedBox(bGroup, 0.072, 0.016, 0.016, 0.004, wornMetalMat, 0, -0.056, -1.47, 0, 0, 0.35, 2);

    addRoundedBox(bGroup, 0.034, 0.068, 0.044, 0.006, gunSteelMat, 0, 0.068, -1.38, 0, 0, 0, 2);

    [-0.022, 0.022].forEach((mx) => {
      addRoundedBox(bGroup, 0.007, 0.052, 0.034, 0.002, bluedBarrelMat, mx, 0.112, -1.38, 0, 0, mx > 0 ? -0.12 : 0.12, 2);
    });

    addCyl(bGroup, 0.0028, 0.0038, 0.042, 8, wornMetalMat, 0, 0.110, -1.38);

    const brakeGroup = new THREE.Group();
    brakeGroup.name = 'dshk_muzzle_brake';
    brakeGroup.position.set(0, 0.012, -1.86);
    bGroup.add(brakeGroup);

    addCyl(brakeGroup, 0.030, 0.028, 0.055, 18, gunSteelMat, 0, 0, 0.075, Math.PI / 2, 0, 0);

    const brakePlateShape = new THREE.Shape();
    brakePlateShape.moveTo(-0.028, 0.055);
    brakePlateShape.lineTo(0.028, 0.055);
    brakePlateShape.lineTo(0.056, -0.075);
    brakePlateShape.quadraticCurveTo(0.056, -0.095, 0.036, -0.095);
    brakePlateShape.lineTo(-0.036, -0.095);
    brakePlateShape.quadraticCurveTo(-0.056, -0.095, -0.056, -0.075);
    brakePlateShape.closePath();

    const plateGeo = new THREE.ExtrudeGeometry(brakePlateShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2
    });
    plateGeo.rotateX(Math.PI / 2);

    const topBrakePlate = new THREE.Mesh(plateGeo, bluedBarrelMat);
    topBrakePlate.position.set(0, 0.027, 0);
    topBrakePlate.castShadow = true;
    brakeGroup.add(topBrakePlate);

    const botBrakePlate = new THREE.Mesh(plateGeo, bluedBarrelMat);
    botBrakePlate.position.set(0, -0.015, 0);
    botBrakePlate.castShadow = true;
    brakeGroup.add(botBrakePlate);

    addRoundedBox(brakeGroup, 0.098, 0.044, 0.018, 0.004, bluedBarrelMat, 0, 0, -0.084, 0, 0, 0, 2);
    addRoundedBox(brakeGroup, 0.082, 0.042, 0.014, 0.003, gunSteelMat, 0, 0, -0.024, 0, 0, 0, 2);
    addRoundedBox(brakeGroup, 0.066, 0.042, 0.014, 0.003, gunSteelMat, 0, 0, 0.030, 0, 0, 0, 2);

    addCyl(brakeGroup, 0.013, 0.013, 0.022, 16, rubberPadMat, 0, 0, -0.088, Math.PI / 2, 0, 0);


    addRoundedBox(bGroup, 0.132, 0.145, 0.055, 0.014, gunSteelMat, 0, 0.008, 0.255, 0, 0, 0, 3);
    addCyl(bGroup, 0.034, 0.038, 0.09, 18, bluedBarrelMat, 0, 0.015, 0.305, Math.PI / 2, 0, 0);
    addCyl(bGroup, 0.022, 0.022, 0.03, 14, wornMetalMat, 0, 0.015, 0.355, Math.PI / 2, 0, 0);

    [-0.098, 0.098].forEach((gx) => {
      const sign = gx < 0 ? -1 : 1;

      addRoundedBox(bGroup, 0.062, 0.022, 0.024, 0.006, gunSteelMat, sign * 0.072, 0.085, 0.325, 0, 0, 0, 2);
      addRoundedBox(bGroup, 0.062, 0.022, 0.024, 0.006, gunSteelMat, sign * 0.072, -0.068, 0.355, 0, 0, 0, 2);

      addCyl(bGroup, 0.019, 0.022, 0.155, 16, bakeliteGripMat, gx, 0.008, 0.34, 0.18, 0, 0);
      addCyl(bGroup, 0.021, 0.021, 0.018, 14, gunSteelMat, gx, 0.082, 0.326, 0.18, 0, 0);
      addCyl(bGroup, 0.022, 0.022, 0.018, 14, gunSteelMat, gx, -0.065, 0.354, 0.18, 0, 0);
    });

    addRoundedBox(bGroup, 0.095, 0.036, 0.022, 0.006, wornMetalMat, 0, 0.048, 0.335, 0.15, 0, 0, 2);
    addRoundedBox(bGroup, 0.024, 0.042, 0.016, 0.004, redRingMat, 0.048, -0.022, 0.295, 0, 0, 0, 2);

    addBentTube(
      bGroup,
      [
        new THREE.Vector3(0, -0.032, 0.28),
        new THREE.Vector3(0, -0.055, 0.44),
        new THREE.Vector3(0, -0.105, 0.56),
        new THREE.Vector3(0, -0.145, 0.57)
      ],
      0.014,
      gunSteelMat,
      18,
      true
    );
    addRoundedBox(bGroup, 0.052, 0.145, 0.038, 0.014, rubberPadMat, 0, -0.105, 0.585, 0.12, 0, 0, 3);


    addRoundedBox(bGroup, 0.052, 0.024, 0.085, 0.005, gunSteelMat, 0, 0.112, 0.05, 0, 0, 0, 2);
    addRoundedBox(bGroup, 0.036, 0.014, 0.075, 0.003, wornMetalMat, 0, 0.128, 0.05, 0.22, 0, 0, 2);

    addRoundedBox(bGroup, 0.048, 0.018, 0.026, 0.004, gunSteelMat, 0.072, 0.118, -0.16, 0, 0, 0, 2);
    const aaOuterRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0032, 8, 28), gunSteelMat);
    aaOuterRing.position.set(0.095, 0.172, -0.16);
    bGroup.add(aaOuterRing);
    const aaInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0022, 8, 22), wornMetalMat);
    aaInnerRing.position.set(0.095, 0.172, -0.16);
    bGroup.add(aaInnerRing);
    addBox(bGroup, 0.100, 0.0026, 0.0026, gunSteelMat, 0.095, 0.172, -0.16);
    addBox(bGroup, 0.0026, 0.100, 0.0026, gunSteelMat, 0.095, 0.172, -0.16);

    const flashGroup = new THREE.Group();
    flashGroup.name = 'dshk_muzzle_flash';
    flashGroup.position.set(0, 0.012, -1.98);

    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffd275,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const flashCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d6,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    for (let p = 0; p < 3; p++) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.22), flashMat);
      plane.rotation.z = (p * Math.PI) / 3;
      plane.rotation.y = Math.PI / 2;
      plane.position.z = -0.18;
      flashGroup.add(plane);
    }

    [-1, 1].forEach((side) => {
      const sideJet = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.16), flashMat);
      sideJet.position.set(side * 0.22, 0, 0.11);
      sideJet.rotation.y = side * -0.25;
      flashGroup.add(sideJet);

      const sideJetVert = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.16), flashMat);
      sideJetVert.position.set(side * 0.22, 0, 0.11);
      sideJetVert.rotation.x = Math.PI / 2;
      sideJetVert.rotation.z = side * 0.25;
      flashGroup.add(sideJetVert);
    });
    flashGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), flashCoreMat));
    flashGroup.visible = false;
    bGroup.add(flashGroup);

    barrelAssemblies.push({ group: bGroup, recoil: 0 });
    muzzleFlashMeshes.push(flashGroup);



    addRoundedBox(gunGroup, 0.044, 0.055, 0.14, 0.006, gunSteelMat, 0, 0.125, -0.18, 0, 0, 0, 2);
    for (let pz = -0.23; pz <= -0.13; pz += 0.02) {
      addBox(gunGroup, 0.048, 0.008, 0.010, wornMetalMat, 0, 0.154, pz);
    }

    const sightGroup = new THREE.Group();
    sightGroup.name = 'dshk_collimator_sight';
    sightGroup.position.set(0, 0.20, -0.18);
    gunGroup.add(sightGroup);

    addRoundedBox(sightGroup, 0.156, 0.024, 0.125, 0.006, gunSteelMat, 0, -0.056, 0, 0, 0, 0, 3);
    addRoundedBox(sightGroup, 0.158, 0.016, 0.072, 0.006, gunSteelMat, 0, 0.056, 0, 0, 0, 0, 3);
    addRoundedBox(sightGroup, 0.016, 0.116, 0.072, 0.006, gunSteelMat, -0.071, 0, 0, 0, 0, 0, 3);
    addRoundedBox(sightGroup, 0.016, 0.116, 0.072, 0.006, gunSteelMat, 0.071, 0, 0, 0, 0, 0, 3);

    addCyl(sightGroup, 0.014, 0.014, 0.022, 14, wornMetalMat, 0.084, -0.036, 0.01, 0, 0, Math.PI / 2);
    addCyl(sightGroup, 0.012, 0.012, 0.016, 12, wornMetalMat, -0.082, -0.040, -0.015, 0, 0, Math.PI / 2);

    sightGroup.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(0.124, 0.098),
        new THREE.MeshBasicMaterial({
          color: 0x386e5c,
          transparent: true,
          opacity: 0.12,
          depthWrite: false
        })
      )
    );

    const reticleMat = textures && textures.reticleTex
      ? new THREE.MeshBasicMaterial({
          map: textures.reticleTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      : new THREE.MeshBasicMaterial({
          color: 0x44ff99,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });

    const reticleMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.092, 0.092), reticleMat);
    reticleMesh.position.z = 0.002;
    sightGroup.add(reticleMesh);

    const muzzleLight = new THREE.PointLight(0xffaa44, 0, 15, 1.8);
    muzzleLight.position.set(0, 0.14, -1.94);
    gunGroup.add(muzzleLight);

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
      brassMat
    };
  };
})(window.PVO);