window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';


  function getOrCreateZRKTextures() {
    if (PVO._zrkTextures) return PVO._zrkTextures;

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 31);
    gradient.addColorStop(0, 'rgba(224, 222, 214, 0.26)');
    gradient.addColorStop(0.45, 'rgba(190, 190, 184, 0.14)');
    gradient.addColorStop(1, 'rgba(150, 150, 145, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);

    const smokeTex = new THREE.CanvasTexture(canvas);
    smokeTex.wrapS = THREE.ClampToEdgeWrapping;
    smokeTex.wrapT = THREE.ClampToEdgeWrapping;
    smokeTex.minFilter = THREE.LinearFilter;
    smokeTex.magFilter = THREE.LinearFilter;
    smokeTex.generateMipmaps = false;
    if (THREE.SRGBColorSpace) smokeTex.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) smokeTex.encoding = THREE.sRGBEncoding;
    smokeTex.needsUpdate = true;

    PVO._zrkTextures = { smokeTex };
    return PVO._zrkTextures;
  }

  
  PVO.createZRKLauncherModel = function (options) {
    const opts = options || {};
    const { pickupGroup, materials = {}, textures = {} } = opts;
    const zrkTextures = getOrCreateZRKTextures();
    let currentVariant = opts.variant === 'compact' ? 'compact' : 'radar';

    const addBox = opts.addBox
      ? opts.addBox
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

    function addHexBolt(parent, radius, height, mat, x, y, z, rx, ry, rz) {
      return addCyl(parent, radius, radius, height, 6, mat, x, y, z, rx, ry, rz);
    }

    const darkSteelMat = materials.darkMetalMat || new THREE.MeshStandardMaterial({
      color: 0x26342b,
      roughness: 0.62,
      metalness: 0.42
    });
    const mountOliveMat = darkSteelMat;
    const gunmetalMat = darkSteelMat;
    const wornMetalMat = darkSteelMat;
    const chromePistonMat = darkSteelMat;

    const darkCamoMat = materials.camoMat
      ? materials.camoMat.clone()
      : new THREE.MeshStandardMaterial({ color: 0x263a2b, roughness: 0.72, metalness: 0.18 });
    darkCamoMat.color.setHex(0x263a2b);
    darkCamoMat.roughness = 0.72;
    darkCamoMat.metalness = 0.18;

    const rubberMat = materials.rubberMat
      ? materials.rubberMat
      : new THREE.MeshStandardMaterial({
          color: 0x161819,
          roughness: 0.88,
          metalness: 0.06
        });

    const braidedCableMat = new THREE.MeshStandardMaterial({
      color: 0x171d19,
      roughness: 0.82,
      metalness: 0.12
    });

    const oliveTube01Mat = darkCamoMat;
    const oliveTube02Mat = darkCamoMat;
    const oliveSolidMat = darkCamoMat;

    const innerBoreMat = new THREE.MeshStandardMaterial({
      color: 0x181917,
      roughness: 0.90,
      metalness: 0.35
    });

    const scorchEmberMat = new THREE.MeshBasicMaterial({
      color: 0xff6220,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const radomeFaceMat = darkCamoMat;
    const radomeShellMat = darkCamoMat;
    const frontCapFaceMat = darkCamoMat;
    const rearCapFaceMat = darkCamoMat;

    const capRimMat = new THREE.MeshStandardMaterial({
      color: 0x353b2e,
      roughness: 0.76,
      metalness: 0.16
    });

    const missileBodyMat = darkCamoMat;

    const missileFinMat = new THREE.MeshStandardMaterial({
      color: 0x3e4548,
      roughness: 0.38,
      metalness: 0.74
    });

    const seekerDomeMat = new THREE.MeshStandardMaterial({
      color: 0x3b1218,
      emissive: 0x1e0508,
      roughness: 0.08,
      metalness: 0.85,
      transparent: true,
      opacity: 0.78
    });

    const irLensMat = new THREE.MeshStandardMaterial({
      color: 0x1d2846,
      emissive: 0x0b1630,
      roughness: 0.05,
      metalness: 0.92
    });

    const laserWindowMat = new THREE.MeshStandardMaterial({
      color: 0x4b1220,
      emissive: 0x22040a,
      roughness: 0.08,
      metalness: 0.88
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a843,
      roughness: 0.25,
      metalness: 0.90
    });

    const warningRedMat = new THREE.MeshStandardMaterial({
      color: 0xb8281c,
      roughness: 0.38,
      metalness: 0.28
    });

    const warningYellowMat = new THREE.MeshStandardMaterial({
      color: 0xd8a82e,
      roughness: 0.46,
      metalness: 0.18
    });

    const controlPlateMat = darkSteelMat;

    const ledGreenMat = new THREE.MeshBasicMaterial({ color: 0x38ff8a });
    const ledAmberMat = new THREE.MeshBasicMaterial({ color: 0xffb838 });


    const turretBase = new THREE.Group();
    turretBase.name = 'zrk_turret_base';
    turretBase.position.set(0, 0.87, 0.92);
    if (pickupGroup) {
      pickupGroup.add(turretBase);
    }

    addCyl(turretBase, 0.36, 0.40, 0.052, 32, darkSteelMat, 0, 0.026, 0);
    addCyl(turretBase, 0.27, 0.31, 0.044, 24, mountOliveMat, 0, 0.070, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addCyl(turretBase, 0.020, 0.020, 0.008, 12, gunmetalMat, Math.cos(a) * 0.33, 0.054, Math.sin(a) * 0.33);
      addHexBolt(turretBase, 0.013, 0.022, wornMetalMat, Math.cos(a) * 0.33, 0.064, Math.sin(a) * 0.33);
    }

    addRoundedBox(turretBase, 0.33, 0.34, 0.35, 0.018, mountOliveMat, 0, 0.25, 0, 0, 0, 0, 3);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const gusset = addRoundedBox(turretBase, 0.028, 0.38, 0.17, 0.006, darkSteelMat, 0, 0.25, 0, 0, 0, 0, 2);
      gusset.position.set(Math.cos(a) * 0.185, 0.24, Math.sin(a) * 0.185);
      gusset.rotation.y = -a + Math.PI / 2;
    }

    addRoundedBox(turretBase, 0.23, 0.94, 0.27, 0.020, darkSteelMat, 0, 0.85, 0, 0, 0, 0, 3);

    [-0.142, 0.142].forEach((sz) => {
      addRoundedBox(turretBase, 0.16, 0.78, 0.022, 0.006, mountOliveMat, 0, 0.84, sz, 0, 0, 0, 2);
    });

    [-0.125, 0.125].forEach((sx) => {
      addRoundedBox(turretBase, 0.026, 0.80, 0.06, 0.006, gunmetalMat, sx, 0.85, 0.05, 0, 0, 0, 2);
    });
    const liftRingL = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 16), wornMetalMat);
    liftRingL.position.set(-0.145, 0.42, 0.13);
    liftRingL.rotation.y = Math.PI / 2;
    turretBase.add(liftRingL);
    const liftRingR = liftRingL.clone();
    liftRingR.position.x = 0.145;
    turretBase.add(liftRingR);

    const powerBox = new THREE.Group();
    powerBox.position.set(-0.175, 0.84, 0.02);
    turretBase.add(powerBox);
    addRoundedBox(powerBox, 0.115, 0.42, 0.24, 0.014, darkSteelMat, 0, 0, 0, 0, 0, 0, 3);
    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.34), controlPlateMat);
    frontPlate.position.set(-0.061, 0, 0);
    frontPlate.rotation.y = -Math.PI / 2;
    powerBox.add(frontPlate);

    addCyl(powerBox, 0.008, 0.008, 0.010, 10, ledGreenMat, -0.058, 0.16, -0.06, 0, 0, Math.PI / 2);
    addCyl(powerBox, 0.008, 0.008, 0.010, 10, ledAmberMat, -0.058, 0.16, -0.03, 0, 0, Math.PI / 2);
    addCyl(powerBox, 0.018, 0.018, 0.016, 14, warningYellowMat, -0.062, 0.15, 0.06, 0, 0, Math.PI / 2);
    addCyl(powerBox, 0.015, 0.015, 0.024, 14, warningRedMat, -0.072, 0.15, 0.06, 0, 0, Math.PI / 2);

    [-0.05, 0.05].forEach((cz) => {
      addCyl(powerBox, 0.016, 0.016, 0.036, 14, brassMat, -0.015, -0.225, cz);
    });

    addBentTube(
      turretBase,
      [
        new THREE.Vector3(-0.19, 0.62, 0.07),
        new THREE.Vector3(-0.21, 0.36, 0.14),
        new THREE.Vector3(-0.15, 0.12, 0.16),
        new THREE.Vector3(-0.08, 0.05, 0.16)
      ],
      0.012,
      braidedCableMat,
      18,
      true
    );
    addBentTube(
      turretBase,
      [
        new THREE.Vector3(-0.19, 1.05, 0.05),
        new THREE.Vector3(-0.22, 1.18, 0.12),
        new THREE.Vector3(-0.15, 1.32, 0.10),
        new THREE.Vector3(-0.08, 1.36, 0.06)
      ],
      0.011,
      braidedCableMat,
      18,
      true
    );

    addCyl(turretBase, 0.185, 0.195, 0.044, 32, gunmetalMat, 0, 1.315, 0);
    addCyl(turretBase, 0.158, 0.158, 0.056, 32, wornMetalMat, 0, 1.362, 0);

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const tooth = addBox(turretBase, 0.020, 0.036, 0.020, gunmetalMat, Math.cos(a) * 0.162, 1.362, Math.sin(a) * 0.162);
      tooth.rotation.y = -a;
    }

    addRoundedBox(turretBase, 0.11, 0.09, 0.11, 0.010, darkSteelMat, 0.165, 1.24, -0.05, 0, 0, 0, 2);
    addCyl(turretBase, 0.046, 0.046, 0.17, 18, gunmetalMat, 0.19, 1.12, -0.05);
    addCyl(turretBase, 0.052, 0.052, 0.022, 18, mountOliveMat, 0.19, 1.03, -0.05);

    addCyl(turretBase, 0.011, 0.011, 0.11, 10, wornMetalMat, -0.17, 1.335, -0.07, 0, 0, Math.PI / 2);
    addCyl(turretBase, 0.020, 0.020, 0.034, 14, warningRedMat, -0.225, 1.335, -0.07, 0, 0, Math.PI / 2);

    const radarModule = new THREE.Group();
    radarModule.name = 'zrk_radar_module';
    turretBase.add(radarModule);

    addRoundedBox(radarModule, 0.88, 0.068, 0.34, 0.012, darkSteelMat, 0.44, 0.56, -0.18, 0, 0, 0, 2);

    addRoundedBox(radarModule, 0.46, 0.055, 0.14, 0.008, mountOliveMat, 0.28, 0.38, -0.16, 0, 0, 0.72, 2);

    addRoundedBox(radarModule, 0.14, 0.34, 0.24, 0.014, darkSteelMat, 0.68, 0.74, -0.18, 0, 0, 0, 3);
    addCyl(radarModule, 0.10, 0.12, 0.05, 20, gunmetalMat, 0.68, 0.90, -0.18);

    const radarHeadGroup = new THREE.Group();
    radarHeadGroup.name = 'zrk_radar_head';
    radarHeadGroup.position.set(0.68, 0.94, -0.18);
    radarModule.add(radarHeadGroup);

    addRoundedBox(radarHeadGroup, 0.36, 0.38, 0.22, 0.022, darkSteelMat, 0, 0.02, 0.09, 0, 0, 0, 3);
    addRoundedBox(radarHeadGroup, 0.32, 0.30, 0.04, 0.008, gunmetalMat, 0, 0.02, 0.20, 0, 0, 0, 2);

    for (let rx = -0.12; rx <= 0.125; rx += 0.03) {
      addBox(radarHeadGroup, 0.010, 0.26, 0.030, wornMetalMat, rx, 0.02, 0.225);
    }

    [-0.19, 0.19].forEach((hx) => {
      addBentTube(
        radarHeadGroup,
        [
          new THREE.Vector3(hx, 0.11, 0.06),
          new THREE.Vector3(hx + Math.sign(hx) * 0.038, 0.11, 0.06),
          new THREE.Vector3(hx + Math.sign(hx) * 0.038, -0.07, 0.06),
          new THREE.Vector3(hx, -0.07, 0.06)
        ],
        0.008,
        gunmetalMat,
        12,
        false
      );
    });

    addCyl(radarHeadGroup, 0.018, 0.024, 0.05, 12, gunmetalMat, -0.10, 0.23, 0.06);
    addCyl(radarHeadGroup, 0.009, 0.013, 0.22, 10, mountOliveMat, -0.10, 0.36, 0.06);
    addCyl(radarHeadGroup, 0.004, 0.006, 0.16, 8, wornMetalMat, -0.10, 0.50, 0.06);

    addCyl(radarHeadGroup, 0.012, 0.012, 0.018, 12, ledGreenMat, 0.11, 0.22, 0.04);

    const domePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.246, 0.0),
      new THREE.Vector2(0.268, 0.016),
      new THREE.Vector2(0.272, 0.088),
      new THREE.Vector2(0.266, 0.108),
      new THREE.Vector2(0.250, 0.120),
      new THREE.Vector2(0.0, 0.122)
    ];
    const radomeGeo = new THREE.LatheGeometry(domePts, 44);
    radomeGeo.rotateX(-Math.PI / 2);
    const radomeDrum = new THREE.Mesh(radomeGeo, radomeShellMat);
    radomeDrum.position.set(0, 0.02, -0.02);
    radomeDrum.castShadow = true;
    radomeDrum.receiveShadow = true;
    radarHeadGroup.add(radomeDrum);

    const radomeFace = new THREE.Mesh(new THREE.CircleGeometry(0.250, 44), radomeFaceMat);
    radomeFace.position.set(0, 0.02, -0.143);
    radomeFace.rotation.y = Math.PI;
    radarHeadGroup.add(radomeFace);

    const radomeGasket = new THREE.Mesh(new THREE.TorusGeometry(0.267, 0.011, 12, 44), rubberMat);
    radomeGasket.position.set(0, 0.02, -0.112);
    radarHeadGroup.add(radomeGasket);

    addBentTube(
      radarModule,
      [
        new THREE.Vector3(0.55, 0.85, -0.06),
        new THREE.Vector3(0.42, 0.68, -0.02),
        new THREE.Vector3(0.26, 0.60, -0.04),
        new THREE.Vector3(0.12, 0.68, -0.06)
      ],
      0.013,
      braidedCableMat,
      20,
      true
    );

    const compactPack = new THREE.Group();
    compactPack.name = 'zrk_compact_battery_pack';
    turretBase.add(compactPack);
    addRoundedBox(compactPack, 0.14, 0.34, 0.22, 0.014, mountOliveMat, 0.175, 0.84, 0.02, 0, 0, 0, 3);
    addBox(compactPack, 0.018, 0.26, 0.16, darkSteelMat, 0.246, 0.84, 0.02);
    addHexBolt(compactPack, 0.010, 0.016, brassMat, 0.254, 0.94, 0.08, 0, 0, Math.PI / 2);
    addHexBolt(compactPack, 0.010, 0.016, brassMat, 0.254, 0.74, -0.04, 0, 0, Math.PI / 2);

    function applyVariant(variantName) {
      currentVariant = variantName === 'compact' ? 'compact' : 'radar';
      radarModule.visible = currentVariant === 'radar';
      compactPack.visible = currentVariant === 'compact';
    }
    applyVariant(currentVariant);

    const turretYaw = new THREE.Group();
    turretYaw.name = 'zrk_turret_yaw';
    turretYaw.position.y = 1.40;
    turretBase.add(turretYaw);

    addCyl(turretYaw, 0.145, 0.162, 0.048, 32, darkSteelMat, 0, 0.024, 0);
    addRoundedBox(turretYaw, 0.42, 0.068, 0.28, 0.018, mountOliveMat, 0, 0.070, 0.02, 0, 0, 0, 3);

    addRoundedBox(turretYaw, 0.29, 0.135, 0.16, 0.016, darkSteelMat, 0, 0.125, 0.19, 0, 0, 0, 3);
    addCyl(turretYaw, 0.014, 0.014, 0.026, 12, brassMat, -0.09, 0.125, 0.275, Math.PI / 2, 0, 0);
    addCyl(turretYaw, 0.014, 0.014, 0.026, 12, brassMat, 0.09, 0.125, 0.275, Math.PI / 2, 0, 0);
    addCyl(turretYaw, 0.008, 0.008, 0.012, 10, ledGreenMat, 0, 0.165, 0.272, Math.PI / 2, 0, 0);

    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(-0.12, 0.0);
    cheekShape.lineTo(0.11, 0.0);
    cheekShape.lineTo(0.085, 0.26);
    cheekShape.quadraticCurveTo(0.075, 0.305, 0.0, 0.305);
    cheekShape.quadraticCurveTo(-0.075, 0.305, -0.085, 0.26);
    cheekShape.closePath();

    const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
      depth: 0.038,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3
    });
    cheekGeo.rotateY(Math.PI / 2);

    [-0.184, 0.146].forEach((xOff, idx) => {
      const cheek = new THREE.Mesh(cheekGeo, mountOliveMat);
      cheek.position.set(xOff, 0.06, 0);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      turretYaw.add(cheek);

      const bossX = idx === 0 ? -0.194 : 0.194;
      addCyl(turretYaw, 0.068, 0.068, 0.036, 24, darkSteelMat, bossX, 0.28, 0, 0, 0, Math.PI / 2);
      for (let b = 0; b < 6; b++) {
        const a = (b / 6) * Math.PI * 2;
        addHexBolt(
          turretYaw,
          0.007,
          0.016,
          wornMetalMat,
          bossX + (idx === 0 ? -0.020 : 0.020),
          0.28 + Math.cos(a) * 0.048,
          Math.sin(a) * 0.048,
          0,
          0,
          Math.PI / 2
        );
      }
    });

    addCyl(turretYaw, 0.105, 0.105, 0.085, 28, gunmetalMat, -0.252, 0.28, 0, 0, 0, Math.PI / 2);
    addCyl(turretYaw, 0.072, 0.072, 0.030, 22, darkSteelMat, -0.305, 0.28, 0, 0, 0, Math.PI / 2);

    addCyl(turretYaw, 0.048, 0.048, 0.16, 18, darkSteelMat, -0.245, 0.15, -0.06, Math.PI / 2, 0, 0);
    addCyl(turretYaw, 0.052, 0.052, 0.020, 18, mountOliveMat, -0.245, 0.15, -0.145, Math.PI / 2, 0, 0);

    addCyl(turretYaw, 0.024, 0.024, 0.08, 16, wornMetalMat, 0.228, 0.28, 0, 0, 0, Math.PI / 2);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 10, 24), rubberMat);
    wheelRim.position.set(0.268, 0.28, 0);
    wheelRim.rotation.y = Math.PI / 2;
    turretYaw.add(wheelRim);
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2;
      addCyl(
        turretYaw,
        0.005,
        0.005,
        0.065,
        8,
        wornMetalMat,
        0.268,
        0.28 + Math.cos(a) * 0.032,
        Math.sin(a) * 0.032,
        a,
        0,
        0
      );
    }

    addBentTube(
      turretYaw,
      [
        new THREE.Vector3(-0.14, 0.15, 0.14),
        new THREE.Vector3(-0.24, 0.14, 0.22),
        new THREE.Vector3(-0.25, 0.28, 0.18),
        new THREE.Vector3(-0.19, 0.36, 0.12)
      ],
      0.014,
      braidedCableMat,
      20,
      true
    );

    const turretPitch = new THREE.Group();
    turretPitch.name = 'zrk_turret_pitch';
    turretPitch.position.set(0, 0.28, 0);
    turretYaw.add(turretPitch);

    const gunGroup = new THREE.Group();
    gunGroup.name = 'zrk_gun_group';
    turretPitch.add(gunGroup);

    addCyl(gunGroup, 0.030, 0.030, 0.42, 18, wornMetalMat, 0, 0, 0, 0, 0, Math.PI / 2);

    addRoundedBox(gunGroup, 0.25, 0.088, 1.38, 0.014, darkSteelMat, 0, 0.025, -0.18, 0, 0, 0, 3);

    addRoundedBox(gunGroup, 0.14, 0.044, 0.94, 0.010, gunmetalMat, 0, -0.028, -0.22, 0, 0, 0, 2);

    const eoPodGroup = new THREE.Group();
    eoPodGroup.name = 'zrk_eo_targeting_pod';
    eoPodGroup.position.set(0, -0.092, -0.58);
    gunGroup.add(eoPodGroup);

    addRoundedBox(eoPodGroup, 0.17, 0.068, 0.19, 0.010, mountOliveMat, 0, 0.072, 0.02, 0, 0, 0, 2);

    const eoLensHead = new THREE.Group();
    eoPodGroup.add(eoLensHead);
    addRoundedBox(eoLensHead, 0.22, 0.145, 0.24, 0.024, darkSteelMat, 0, -0.022, 0, 0, 0, 0, 3);

    addRoundedBox(eoLensHead, 0.228, 0.018, 0.078, 0.005, gunmetalMat, 0, 0.056, -0.125, 0.08, 0, 0, 2);
    [-0.106, 0.106].forEach((sx) => {
      addRoundedBox(eoLensHead, 0.016, 0.115, 0.058, 0.004, gunmetalMat, sx, 0.004, -0.125, 0, 0, 0, 2);
    });

    addCyl(eoLensHead, 0.048, 0.052, 0.036, 24, gunmetalMat, -0.044, -0.022, -0.116, Math.PI / 2, 0, 0);
    addCyl(eoLensHead, 0.039, 0.039, 0.012, 24, irLensMat, -0.044, -0.022, -0.132, Math.PI / 2, 0, 0);

    addCyl(eoLensHead, 0.028, 0.032, 0.032, 20, gunmetalMat, 0.052, 0.005, -0.116, Math.PI / 2, 0, 0);
    addCyl(eoLensHead, 0.021, 0.021, 0.012, 20, irLensMat, 0.052, 0.005, -0.130, Math.PI / 2, 0, 0);

    addRoundedBox(eoLensHead, 0.054, 0.026, 0.018, 0.004, gunmetalMat, 0.052, -0.052, -0.122, 0, 0, 0, 2);
    addBox(eoLensHead, 0.040, 0.014, 0.006, laserWindowMat, 0.052, -0.052, -0.131);

    for (let ry = -0.06; ry <= 0.025; ry += 0.022) {
      addBox(eoLensHead, 0.16, 0.008, 0.026, wornMetalMat, 0, ry, 0.128);
    }
    addBentTube(
      eoPodGroup,
      [
        new THREE.Vector3(-0.08, -0.02, 0.12),
        new THREE.Vector3(-0.11, 0.02, 0.22),
        new THREE.Vector3(-0.07, 0.08, 0.30)
      ],
      0.010,
      braidedCableMat,
      14,
      true
    );

    const tubeOffsetX = 0.115;
    const tubeOffsetY = 0.155;
    const tubeOuterR = 0.088;
    const tubeInnerR = 0.075;
    const tubeLength = 1.90;
    const tubeCenterZ = -0.24;
    const muzzleZ = tubeCenterZ - tubeLength * 0.5;
    const rearZ = tubeCenterZ + tubeLength * 0.5;

    [-0.78, -0.24, 0.34].forEach((cz) => {

      addRoundedBox(gunGroup, 0.42, 0.036, 0.078, 0.008, mountOliveMat, 0, 0.072, cz, 0, 0, 0, 2);

      [-tubeOffsetX, tubeOffsetX].forEach((tx) => {
        const clampRing = new THREE.Mesh(
          new THREE.TorusGeometry(tubeOuterR + 0.006, 0.012, 10, 28),
          darkSteelMat
        );
        clampRing.position.set(tx, tubeOffsetY, cz);
        clampRing.castShadow = true;
        gunGroup.add(clampRing);

        const sideSign = tx < 0 ? -1 : 1;
        addRoundedBox(gunGroup, 0.028, 0.044, 0.056, 0.004, gunmetalMat, tx + sideSign * (tubeOuterR + 0.014), tubeOffsetY, cz, 0, 0, 0, 2);
        addHexBolt(gunGroup, 0.008, 0.024, wornMetalMat, tx + sideSign * (tubeOuterR + 0.014), tubeOffsetY + 0.026, cz);
      });

      addRoundedBox(gunGroup, 0.088, 0.026, 0.064, 0.006, gunmetalMat, 0, tubeOffsetY + 0.024, cz, 0, 0, 0, 2);
    });

    addBentTube(
      gunGroup,
      [
        new THREE.Vector3(0, tubeOffsetY + 0.034, -0.78),
        new THREE.Vector3(0, tubeOffsetY + 0.102, -0.72),
        new THREE.Vector3(0, tubeOffsetY + 0.102, -0.30),
        new THREE.Vector3(0, tubeOffsetY + 0.034, -0.24)
      ],
      0.011,
      gunmetalMat,
      20,
      false
    );

    const sightGroup = new THREE.Group();
    sightGroup.name = 'zrk_collimator_sight';
    sightGroup.position.set(0, 0.30, -0.10);
    gunGroup.add(sightGroup);

    const barrelAssemblies = [];
    const muzzleFlashMeshes = [];
    const rearFlashMeshes = [];
    const muzzleLocalPositions = [];
    const rearLocalPositions = [];
    const frontCaps = [];
    const rearCaps = [];
    const missiles = [];
    const tubeMeshesForCutaway = [];
    const tubes = [];

    const flashOuterMat = new THREE.MeshBasicMaterial({
      color: 0xffa838,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const flashCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d4,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    function createMissileMesh(tubeIdx) {
      const mGroup = new THREE.Group();
      mGroup.name = 'zrk_missile_' + (tubeIdx + 1);

      const bodyCyl = addCyl(mGroup, 0.056, 0.056, 1.32, 24, missileBodyMat, 0, 0, 0.02, Math.PI / 2, 0, 0);
      bodyCyl.userData.isMissile = true;

      const nosePts = [
        new THREE.Vector2(0.040, -0.11),
        new THREE.Vector2(0.050, -0.05),
        new THREE.Vector2(0.056, 0.0),
        new THREE.Vector2(0.056, 0.04)
      ];
      const noseGeo = new THREE.LatheGeometry(nosePts, 24);
      noseGeo.rotateX(Math.PI / 2);
      const noseMesh = new THREE.Mesh(noseGeo, gunmetalMat);
      noseMesh.position.z = -0.64;
      noseMesh.castShadow = true;
      mGroup.add(noseMesh);

      addCyl(mGroup, 0.024, 0.028, 0.036, 16, brassMat, 0, 0, -0.72, Math.PI / 2, 0, 0);
      addCyl(mGroup, 0.018, 0.018, 0.012, 16, irLensMat, 0, 0, -0.736, Math.PI / 2, 0, 0);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.040, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        seekerDomeMat
      );
      dome.rotation.x = -Math.PI / 2;
      dome.position.z = -0.74;
      mGroup.add(dome);

      const canardShape = new THREE.Shape();
      canardShape.moveTo(0, 0.04);
      canardShape.lineTo(0.095, -0.02);
      canardShape.lineTo(0.095, -0.065);
      canardShape.lineTo(0, -0.055);
      canardShape.closePath();
      const canardGeo = new THREE.ExtrudeGeometry(canardShape, {
        depth: 0.006,
        bevelEnabled: true,
        bevelThickness: 0.0015,
        bevelSize: 0.0015,
        bevelSegments: 2
      });
      canardGeo.center();
      canardGeo.rotateX(-Math.PI / 2);

      const canardPivots = [];
      for (let f = 0; f < 4; f++) {
        const ang = (f * Math.PI) / 2 + Math.PI / 4;
        const holder = new THREE.Group();
        holder.position.set(Math.cos(ang) * 0.052, Math.sin(ang) * 0.052, -0.50);
        holder.rotation.z = ang;
        const pivot = new THREE.Group();
        pivot.rotation.y = -Math.PI / 2;
        const fin = new THREE.Mesh(canardGeo, missileFinMat);
        fin.position.set(0.0475, 0, 0);
        fin.castShadow = true;
        pivot.add(fin);
        holder.add(pivot);
        mGroup.add(holder);
        canardPivots.push(pivot);
      }

      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0.09);
      tailShape.lineTo(0.145, -0.03);
      tailShape.lineTo(0.145, -0.105);
      tailShape.lineTo(0, -0.085);
      tailShape.closePath();
      const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 2
      });
      tailGeo.center();
      tailGeo.rotateX(-Math.PI / 2);

      const tailPivots = [];
      for (let f = 0; f < 4; f++) {
        const ang = (f * Math.PI) / 2 + Math.PI / 4;
        const holder = new THREE.Group();
        holder.position.set(Math.cos(ang) * 0.052, Math.sin(ang) * 0.052, 0.56);
        holder.rotation.z = ang;
        const pivot = new THREE.Group();
        pivot.rotation.y = -Math.PI / 2;
        const fin = new THREE.Mesh(tailGeo, missileFinMat);
        fin.position.set(0.0725, 0, 0);
        fin.castShadow = true;
        pivot.add(fin);
        holder.add(pivot);
        mGroup.add(holder);
        tailPivots.push(pivot);
      }

      addCyl(mGroup, 0.056, 0.042, 0.10, 22, gunmetalMat, 0, 0, 0.72, Math.PI / 2, 0, 0);
      const nozPts = [
        new THREE.Vector2(0.026, 0.0),
        new THREE.Vector2(0.038, 0.0),
        new THREE.Vector2(0.045, 0.065),
        new THREE.Vector2(0.036, 0.065),
        new THREE.Vector2(0.024, 0.020),
        new THREE.Vector2(0.026, 0.0)
      ];
      const nozGeo = new THREE.LatheGeometry(nozPts, 20);
      nozGeo.rotateX(Math.PI / 2);
      const noz = new THREE.Mesh(nozGeo, wornMetalMat);
      noz.position.z = 0.76;
      mGroup.add(noz);

      const plume = new THREE.Group();
      plume.position.z = 0.84;
      plume.visible = false;
      const pCone1 = new THREE.Mesh(
        new THREE.ConeGeometry(0.088, 1.35, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xff922b,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      pCone1.rotation.x = Math.PI / 2;
      pCone1.position.z = 0.68;
      plume.add(pCone1);
      const pCore = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.68, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfff8dc,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      pCore.rotation.x = Math.PI / 2;
      pCore.position.z = 0.34;
      plume.add(pCore);
      mGroup.add(plume);

      mGroup.userData.canardPivots = canardPivots;
      mGroup.userData.tailPivots = tailPivots;
      mGroup.userData.plume = plume;

      return mGroup;
    }

    function createFrontCap(idx) {
      const cap = new THREE.Group();
      cap.name = 'zrk_front_cap_' + (idx + 1);

      addCyl(cap, 0.108, 0.108, 0.056, 32, capRimMat, 0, 0, 0.022, Math.PI / 2, 0, 0);

      addCyl(cap, 0.100, 0.108, 0.022, 32, capRimMat, 0, 0, -0.015, Math.PI / 2, 0, 0);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.098, 32), frontCapFaceMat);
      face.position.z = -0.028;
      face.rotation.y = Math.PI;
      cap.add(face);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const lug = addRoundedBox(cap, 0.020, 0.014, 0.048, 0.003, gunmetalMat, Math.cos(a) * 0.107, Math.sin(a) * 0.107, 0.018, 0, 0, a, 2);
        lug.castShadow = true;
      }

      const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.006, 8, 32), warningYellowMat);
      rimRing.position.z = -0.008;
      cap.add(rimRing);

      return cap;
    }

    function createRearCap(idx) {
      const cap = new THREE.Group();
      cap.name = 'zrk_rear_cap_' + (idx + 1);

      addCyl(cap, 0.110, 0.110, 0.054, 32, capRimMat, 0, 0, -0.020, Math.PI / 2, 0, 0);
      addCyl(cap, 0.102, 0.110, 0.020, 32, capRimMat, 0, 0, 0.016, Math.PI / 2, 0, 0);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.100, 32), rearCapFaceMat);
      face.position.z = 0.028;
      cap.add(face);

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        addRoundedBox(cap, 0.026, 0.014, 0.046, 0.003, warningRedMat, Math.cos(a) * 0.109, Math.sin(a) * 0.109, -0.014, 0, 0, a, 2);
      }
      return cap;
    }

    function createBrokenCapHalf(side, matFace) {
      const g = new THREE.Group();
      const shape = new THREE.Shape();
      if (side < 0) {
        shape.absarc(0, 0, 0.102, Math.PI * 0.5, Math.PI * 1.5, false);
      } else {
        shape.absarc(0, 0, 0.102, -Math.PI * 0.5, Math.PI * 0.5, false);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 2
      });
      geo.center();

      const uvAttr = geo.attributes.uv;
      const posAttr = geo.attributes.position;
      if (uvAttr && posAttr) {
        const shiftX = side < 0 ? -0.051 : 0.051;
        for (let i = 0; i < uvAttr.count; i++) {
          const px = posAttr.getX(i) + shiftX;
          const py = posAttr.getY(i);
          uvAttr.setXY(i, px / 0.204 + 0.5, py / 0.204 + 0.5);
        }
        uvAttr.needsUpdate = true;
      }
      const mesh = new THREE.Mesh(geo, matFace);
      mesh.castShadow = true;
      g.add(mesh);

      addBox(g, 0.010, 0.198, 0.024, rubberMat, side < 0 ? 0.044 : -0.044, 0, 0);
      return g;
    }

    function createLaunchFlash(isRear) {
      const fg = new THREE.Group();
      const scaleLen = isRear ? 1.45 : 0.92;
      const dir = isRear ? 1 : -1;
      for (let p = 0; p < 3; p++) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.95 * scaleLen, 0.34 * scaleLen), flashOuterMat);
        pl.rotation.z = (p * Math.PI) / 3;
        pl.rotation.y = Math.PI / 2;
        pl.position.z = dir * 0.42 * scaleLen;
        fg.add(pl);
      }

      const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.38 * scaleLen, 24), flashOuterMat);
      ring.position.z = dir * 0.12;
      fg.add(ring);
      fg.add(new THREE.Mesh(new THREE.SphereGeometry(0.14 * scaleLen, 12, 12), flashCoreMat));
      fg.visible = false;
      return fg;
    }

    [-tubeOffsetX, tubeOffsetX].forEach((tx, idx) => {
      const tGroup = new THREE.Group();
      tGroup.name = 'zrk_tpk_tube_' + (idx + 1);
      tGroup.position.set(tx, tubeOffsetY, 0);
      gunGroup.add(tGroup);

      const tubeMat = idx === 0 ? oliveTube01Mat.clone() : oliveTube02Mat.clone();
      const cuffMat = oliveSolidMat.clone();
      tubeMeshesForCutaway.push({ mat: tubeMat, cuffMat });

      const outerGeo = new THREE.CylinderGeometry(tubeOuterR, tubeOuterR, tubeLength - 0.14, 32, 1, true);
      outerGeo.rotateX(Math.PI / 2);
      const outerShell = new THREE.Mesh(outerGeo, tubeMat);
      outerShell.position.z = tubeCenterZ;
      outerShell.castShadow = true;
      outerShell.receiveShadow = true;
      tGroup.add(outerShell);

      const innerGeo = new THREE.CylinderGeometry(tubeInnerR, tubeInnerR, tubeLength - 0.02, 28, 1, true);
      innerGeo.rotateX(Math.PI / 2);

      innerGeo.scale(-1, 1, 1);
      const boreMesh = new THREE.Mesh(innerGeo, innerBoreMat);
      boreMesh.position.z = tubeCenterZ;
      tGroup.add(boreMesh);

      for (let r = 0; r < 4; r++) {
        const a = (r * Math.PI) / 2 + Math.PI / 4;
        const rail = addBox(
          tGroup,
          0.012,
          0.016,
          tubeLength - 0.12,
          gunmetalMat,
          Math.cos(a) * (tubeInnerR - 0.008),
          Math.sin(a) * (tubeInnerR - 0.008),
          tubeCenterZ
        );
        rail.rotation.z = a + Math.PI / 2;
      }

      const emberGeo = new THREE.CylinderGeometry(tubeInnerR - 0.006, tubeInnerR - 0.006, 0.45, 20, 1, true);
      emberGeo.rotateX(Math.PI / 2);
      emberGeo.scale(-1, 1, 1);
      const emberMat = scorchEmberMat.clone();
      const emberRear = new THREE.Mesh(emberGeo, emberMat);
      emberRear.position.z = rearZ - 0.25;
      tGroup.add(emberRear);
      const emberFront = new THREE.Mesh(emberGeo, emberMat);
      emberFront.position.z = muzzleZ + 0.25;
      tGroup.add(emberFront);

      const frontCuffPts = [
        new THREE.Vector2(tubeInnerR, -0.09),
        new THREE.Vector2(0.098, -0.09),
        new THREE.Vector2(0.104, -0.07),
        new THREE.Vector2(0.104, 0.02),
        new THREE.Vector2(0.094, 0.06),
        new THREE.Vector2(tubeOuterR, 0.09),
        new THREE.Vector2(tubeInnerR, 0.09),
        new THREE.Vector2(tubeInnerR, -0.09)
      ];
      const fCuffGeo = new THREE.LatheGeometry(frontCuffPts, 32);
      fCuffGeo.rotateX(Math.PI / 2);
      const fCuff = new THREE.Mesh(fCuffGeo, cuffMat);
      fCuff.position.z = muzzleZ + 0.09;
      fCuff.castShadow = true;
      fCuff.receiveShadow = true;
      tGroup.add(fCuff);

      const rearCuffPts = [
        new THREE.Vector2(tubeInnerR, -0.10),
        new THREE.Vector2(tubeOuterR, -0.10),
        new THREE.Vector2(0.098, -0.05),
        new THREE.Vector2(0.108, 0.02),
        new THREE.Vector2(0.108, 0.09),
        new THREE.Vector2(0.098, 0.10),
        new THREE.Vector2(tubeInnerR, 0.10),
        new THREE.Vector2(tubeInnerR, -0.10)
      ];
      const rCuffGeo = new THREE.LatheGeometry(rearCuffPts, 32);
      rCuffGeo.rotateX(Math.PI / 2);
      const rCuff = new THREE.Mesh(rCuffGeo, cuffMat);
      rCuff.position.z = rearZ - 0.10;
      rCuff.castShadow = true;
      rCuff.receiveShadow = true;
      tGroup.add(rCuff);

      [-0.86, -0.52, -0.02, 0.48].forEach((rz) => {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(tubeOuterR + 0.002, 0.006, 8, 32),
          gunmetalMat
        );
        rib.position.z = rz;
        tGroup.add(rib);
      });

      const sideSign = idx === 0 ? -1 : 1;
      addCyl(tGroup, 0.024, 0.024, 0.24, 16, mountOliveMat, sideSign * 0.088, -0.068, -0.78, Math.PI / 2, 0, 0);
      addCyl(tGroup, 0.018, 0.024, 0.036, 14, brassMat, sideSign * 0.088, -0.068, -0.91, Math.PI / 2, 0, 0);
      addCyl(tGroup, 0.022, 0.022, 0.030, 14, gunmetalMat, sideSign * 0.088, -0.068, -0.66, Math.PI / 2, 0, 0);

      addRoundedBox(tGroup, 0.036, 0.034, 0.056, 0.006, gunmetalMat, sideSign * 0.066, -0.082, 0.12, 0, 0, 0, 2);
      addCyl(tGroup, 0.013, 0.013, 0.032, 12, brassMat, sideSign * 0.066, -0.104, 0.12);
      addBentTube(
        tGroup,
        [
          new THREE.Vector3(sideSign * 0.066, -0.116, 0.12),
          new THREE.Vector3(sideSign * 0.048, -0.155, 0.06),
          new THREE.Vector3(sideSign * 0.018, -0.165, -0.04)
        ],
        0.009,
        braidedCableMat,
        12,
        true
      );

      const missile = createMissileMesh(idx);
      missile.position.set(0, 0, tubeCenterZ + 0.02);
      tGroup.add(missile);

      const frontCap = createFrontCap(idx);
      frontCap.position.set(0, 0, muzzleZ - 0.024);
      tGroup.add(frontCap);

      const rearCap = createRearCap(idx);
      rearCap.position.set(0, 0, rearZ + 0.024);
      tGroup.add(rearCap);

      const fFlash = createLaunchFlash(false);
      fFlash.position.set(0, 0, muzzleZ - 0.04);
      tGroup.add(fFlash);

      const rFlash = createLaunchFlash(true);
      rFlash.position.set(0, 0, rearZ + 0.04);
      tGroup.add(rFlash);

      barrelAssemblies.push({ group: tGroup, recoil: 0, index: idx });
      muzzleFlashMeshes.push(fFlash);
      rearFlashMeshes.push(rFlash);
      muzzleLocalPositions.push(new THREE.Vector3(tx, tubeOffsetY, muzzleZ));
      rearLocalPositions.push(new THREE.Vector3(tx, tubeOffsetY, rearZ));
      frontCaps.push(frontCap);
      rearCaps.push(rearCap);
      missiles.push(missile);

      tubes.push({
        index: idx,
        name: 'ТПК-0' + (idx + 1),
        group: tGroup,
        outerShell,
        boreMesh,
        emberMat,
        emberHeat: 0,
        frontCap,
        rearCap,
        missile,
        frontFlash: fFlash,
        rearFlash: rFlash,
        flashTimer: 0,
        recoil: 0,
        loaded: true,
        localMuzzleZ: muzzleZ,
        localRearZ: rearZ,
        tubeCenterZ
      });
    });

    const muzzleLight = new THREE.PointLight(0xff9c38, 0, 22, 1.6);
    muzzleLight.position.set(0, tubeOffsetY + 0.08, muzzleZ - 0.25);
    gunGroup.add(muzzleLight);

    const dynamicParticles = [];
    const ejectedBodies = [];
    const activeMissiles = [];

    const tmpWorldPos = new THREE.Vector3();
    const tmpWorldQuat = new THREE.Quaternion();
    const tmpForward = new THREE.Vector3();
    const tmpRight = new THREE.Vector3();
    const tmpUp = new THREE.Vector3();
    const guidanceDirection = new THREE.Vector3();
    const missileForward = new THREE.Vector3(0, 0, -1);

    function ensureFxRoot(customRoot) {
      if (customRoot) return customRoot;
      let p = turretBase;
      while (p.parent) p = p.parent;
      return p;
    }

    function spawnSmokePuff(fxRoot, pos, vel, startScale, endScale, life, tintHex) {
      const mat = new THREE.SpriteMaterial({
        map: zrkTextures.smokeTex,
        color: tintHex || 0xdcdad0,
        transparent: true,
        opacity: 0.80,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(pos);
      sp.scale.setScalar(startScale);
      fxRoot.add(sp);
      dynamicParticles.push({
        sprite: sp,
        vel: vel.clone(),
        startScale,
        endScale,
        life,
        age: 0,
        drag: 1.85
      });
    }

    function spawnCapRingArc(fxRoot, pos, quat, vel, angVel) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.104, 0.008, 6, 12, Math.PI * 0.82),
        warningYellowMat
      );
      arc.position.copy(pos);
      arc.quaternion.copy(quat);
      fxRoot.add(arc);
      ejectedBodies.push({
        mesh: arc,
        vel: vel.clone(),
        angVel: angVel.clone(),
        age: 0,
        maxAge: 6.0,
        radius: 0.04,
        restitution: 0.42
      });
    }

    function fireTube(tubeIndex, fxOptions) {
      const tube = tubes[tubeIndex];
      if (!tube || !tube.loaded) return false;

      const fOpts = fxOptions || {};
      const fxRoot = ensureFxRoot(fOpts.fxRoot);
      const groundY = typeof fOpts.groundY === 'number' ? fOpts.groundY : 0;

      tube.loaded = false;
      tube.recoil = 0.095;
      tube.flashTimer = 0.16;
      tube.emberHeat = 1.0;
      tube.frontFlash.visible = true;
      tube.rearFlash.visible = true;
      muzzleLight.intensity = 12;

      turretBase.updateMatrixWorld(true);
      tube.group.getWorldQuaternion(tmpWorldQuat);
      tmpForward.set(0, 0, -1).applyQuaternion(tmpWorldQuat).normalize();
      tmpRight.set(1, 0, 0).applyQuaternion(tmpWorldQuat).normalize();
      tmpUp.set(0, 1, 0).applyQuaternion(tmpWorldQuat).normalize();

      tube.frontCap.getWorldPosition(tmpWorldPos);
      tube.frontCap.visible = false;

      const flyingFrontCap = createFrontCap(tubeIndex);
      flyingFrontCap.position.copy(tmpWorldPos);
      flyingFrontCap.quaternion.copy(tmpWorldQuat);
      fxRoot.add(flyingFrontCap);

      const frontSideKick = (tubeIndex === 0 ? -1 : 1) * (1.8 + Math.random() * 1.4);
      const fVel = tmpForward.clone().multiplyScalar(14.0 + Math.random() * 3.5)
        .addScaledVector(tmpRight, frontSideKick)
        .addScaledVector(tmpUp, 2.2 + Math.random() * 1.5);
      ejectedBodies.push({
        mesh: flyingFrontCap,
        vel: fVel,
        angVel: new THREE.Vector3(
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 18
        ),
        age: 0,
        maxAge: 6.0,
        radius: 0.08,
        restitution: 0.36
      });

      [-1, 1].forEach((side) => {
        const sVel = tmpForward.clone().multiplyScalar(7.5 + Math.random() * 3)
          .addScaledVector(tmpRight, side * (3.8 + Math.random() * 1.8))
          .addScaledVector(tmpUp, 2.5 + Math.random() * 2.0);
        const qArc = tmpWorldQuat.clone().multiply(
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, side < 0 ? Math.PI : 0))
        );
        spawnCapRingArc(
          fxRoot,
          tmpWorldPos,
          qArc,
          sVel,
          new THREE.Vector3(12 * side, 8, -14 * side)
        );
      });

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const pVel = tmpForward.clone().multiplyScalar(3.2 + Math.random() * 2.8)
          .addScaledVector(tmpRight, Math.cos(ang) * 2.2)
          .addScaledVector(tmpUp, Math.sin(ang) * 2.2);
        spawnSmokePuff(fxRoot, tmpWorldPos, pVel, 0.22, 1.35, 1.2 + Math.random() * 0.6, 0xddd6c4);
      }

      tube.rearCap.getWorldPosition(tmpWorldPos);
      tube.rearCap.visible = false;

      [-1, 1].forEach((side) => {
        const half = createBrokenCapHalf(side, rearCapFaceMat);
        half.position.copy(tmpWorldPos).addScaledVector(tmpRight, side * 0.04);
        half.quaternion.copy(tmpWorldQuat);
        fxRoot.add(half);

        const rVel = tmpForward.clone().multiplyScalar(-(15.5 + Math.random() * 5.0))
          .addScaledVector(tmpRight, side * (3.2 + Math.random() * 2.5))
          .addScaledVector(tmpUp, 1.8 + Math.random() * 2.8);
        ejectedBodies.push({
          mesh: half,
          vel: rVel,
          angVel: new THREE.Vector3(
            14 + Math.random() * 10,
            side * (16 + Math.random() * 8),
            side * (12 + Math.random() * 10)
          ),
          age: 0,
          maxAge: 6.0,
          radius: 0.075,
          restitution: 0.34
        });
      });

      for (let i = 0; i < 16; i++) {
        const spread = (Math.random() - 0.5) * 4.5;
        const upKick = (Math.random() - 0.3) * 3.5;
        const pVel = tmpForward.clone().multiplyScalar(-(7.0 + Math.random() * 9.5))
          .addScaledVector(tmpRight, spread)
          .addScaledVector(tmpUp, upKick);
        const startPos = tmpWorldPos.clone().addScaledVector(tmpForward, -Math.random() * 0.25);
        const tint = i < 4 ? 0xf5c878 : 0xd0cec4;
        spawnSmokePuff(fxRoot, startPos, pVel, 0.28 + Math.random() * 0.14, 2.1 + Math.random() * 1.2, 1.8 + Math.random() * 1.1, tint);
      }

      tube.missile.getWorldPosition(tmpWorldPos);
      tube.missile.visible = false;

      const flightDirection = tmpForward.clone();
      if (typeof fOpts.guidanceTarget === 'function') {
        const launchTarget = fOpts.guidanceTarget({ pos: tmpWorldPos, speed: 14.0, age: 0 });
        if (launchTarget && launchTarget.isVector3 &&
            Number.isFinite(launchTarget.x) && Number.isFinite(launchTarget.y) &&
            Number.isFinite(launchTarget.z)) {
          flightDirection.subVectors(launchTarget, tmpWorldPos).normalize();
          if (flightDirection.lengthSq() < 1e-6) flightDirection.copy(tmpForward);
        }
      }

      const flyingMissile = createMissileMesh(tubeIndex);
      flyingMissile.position.copy(tmpWorldPos);
      flyingMissile.quaternion.setFromUnitVectors(missileForward, flightDirection);
      flyingMissile.userData.plume.visible = true;
      fxRoot.add(flyingMissile);

      activeMissiles.push({
        mesh: flyingMissile,
        dir: flightDirection,
        pos: tmpWorldPos.clone(),
        prevPos: tmpWorldPos.clone(),
        speed: 14.0,
        age: 0,
        maxAge: Number.isFinite(fOpts.maxFlightSeconds)
          ? Math.min(12, Math.max(2, fOpts.maxFlightSeconds))
          : 4.5,
        smokeAcc: 0,
        finDeploy: 0,
        fxRoot,
        guidanceTarget: typeof fOpts.guidanceTarget === 'function' ? fOpts.guidanceTarget : null,
        turnRate: Number.isFinite(fOpts.turnRate) ? Math.max(0, fOpts.turnRate) : 2.4
      });
      if (typeof fOpts.onMissile === 'function') {
        fOpts.onMissile(activeMissiles[activeMissiles.length - 1]);
      }

      ejectedBodies.forEach((b) => {
        if (typeof b.groundY !== 'number') b.groundY = groundY;
      });

      if (typeof fOpts.onFire === 'function') {
        fOpts.onFire(tubeIndex);
      }
      return true;
    }

    function updateFX(dt, fxOptions) {
      const clampedDt = Math.min(Math.max(dt || 0, 0), 0.05);
      const defaultGroundY = fxOptions && typeof fxOptions.groundY === 'number' ? fxOptions.groundY : 0;
      const groundHeightAt = fxOptions && typeof fxOptions.groundHeightAt === 'function'
        ? fxOptions.groundHeightAt
        : null;

      tubes.forEach((t) => {
        if (t.recoil > 0) {
          t.recoil = Math.max(0, t.recoil - clampedDt * 0.42);
        }
        t.group.position.z = t.recoil;

        if (t.flashTimer > 0) {
          t.flashTimer = Math.max(0, t.flashTimer - clampedDt);
          const s = 0.8 + Math.random() * 0.45;
          t.frontFlash.scale.set(s, s, s * 1.15);
          t.rearFlash.scale.set(s * 1.1, s * 1.1, s * 1.3);
          t.frontFlash.rotation.z += clampedDt * 18;
          t.rearFlash.rotation.z -= clampedDt * 22;
          if (t.flashTimer <= 0) {
            t.frontFlash.visible = false;
            t.rearFlash.visible = false;
          }
        }

        if (t.emberHeat > 0) {
          t.emberHeat = Math.max(0, t.emberHeat - clampedDt * 0.42);
          t.emberMat.opacity = t.emberHeat * 0.55;
        }
      });

      if (muzzleLight.intensity > 0) {
        muzzleLight.intensity = Math.max(0, muzzleLight.intensity - clampedDt * 58);
      }

      for (let i = ejectedBodies.length - 1; i >= 0; i--) {
        const b = ejectedBodies[i];
        b.age += clampedDt;
        const gy = groundHeightAt
          ? groundHeightAt(b.mesh.position.x, b.mesh.position.z)
          : typeof b.groundY === 'number' ? b.groundY : defaultGroundY;

        b.vel.y -= 9.81 * clampedDt;
        b.vel.x *= Math.max(0, 1 - 0.12 * clampedDt);
        b.vel.z *= Math.max(0, 1 - 0.12 * clampedDt);

        b.mesh.position.addScaledVector(b.vel, clampedDt);
        b.mesh.rotation.x += b.angVel.x * clampedDt;
        b.mesh.rotation.y += b.angVel.y * clampedDt;
        b.mesh.rotation.z += b.angVel.z * clampedDt;

        if (b.mesh.position.y < gy + b.radius) {
          b.mesh.position.y = gy + b.radius;
          if (Math.abs(b.vel.y) > 0.6) {
            b.vel.y = -b.vel.y * b.restitution;
            b.vel.x *= 0.72;
            b.vel.z *= 0.72;
            b.angVel.multiplyScalar(0.66);
          } else {
            b.vel.y = 0;
            b.vel.x *= 0.88;
            b.vel.z *= 0.88;
            b.angVel.multiplyScalar(0.84);
          }
        }

        if (b.age >= b.maxAge) {
          if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
          ejectedBodies.splice(i, 1);
        }
      }

      for (let i = activeMissiles.length - 1; i >= 0; i--) {
        const m = activeMissiles[i];
        m.age += clampedDt;
        m.prevPos.copy(m.pos);

        if (m.age > 0.045 && m.finDeploy < 1) {
          m.finDeploy = Math.min(1, m.finDeploy + clampedDt * 9.5);
          const angleOpen = -(1 - m.finDeploy) * (Math.PI / 2);
          m.mesh.userData.canardPivots.forEach((pv) => {
            pv.rotation.y = angleOpen;
          });
          m.mesh.userData.tailPivots.forEach((pv) => {
            pv.rotation.y = angleOpen;
          });
        }

        const accel = m.age < 0.08 ? 22.0 : 62.0;
        m.speed = Math.min(68.0, m.speed + accel * clampedDt);
        if (m.guidanceTarget && m.turnRate > 0) {
          const targetPos = m.guidanceTarget(m);
          if (targetPos && targetPos.isVector3 && Number.isFinite(targetPos.x) &&
              Number.isFinite(targetPos.y) && Number.isFinite(targetPos.z)) {
            guidanceDirection.subVectors(targetPos, m.pos);
            if (guidanceDirection.lengthSq() > 0.0001) {
              const turnFraction = 1 - Math.exp(-m.turnRate * clampedDt);
              m.dir.lerp(guidanceDirection.normalize(), turnFraction).normalize();
            }
          }
        }
        m.mesh.quaternion.setFromUnitVectors(missileForward, m.dir);
        m.pos.addScaledVector(m.dir, m.speed * clampedDt);
        m.mesh.position.copy(m.pos);

        const pl = m.mesh.userData.plume;
        const ps = 0.85 + Math.random() * 0.42;
        pl.scale.set(ps, ps, 0.9 + Math.random() * 0.45);

        m.smokeAcc += clampedDt;
        if (m.smokeAcc > 0.018 && m.age < 2.2) {
          m.smokeAcc = 0;
          const tailPos = m.pos.clone().addScaledVector(m.dir, -0.95);
          spawnSmokePuff(
            m.fxRoot,
            tailPos,
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.8,
              0.3 + Math.random() * 0.6,
              (Math.random() - 0.5) * 0.8
            ),
            0.22,
            1.75,
            1.5 + Math.random() * 0.7,
            0xe8e5db
          );
        }

        if (m.age >= m.maxAge) {
          if (m.mesh.parent) m.mesh.parent.remove(m.mesh);
          activeMissiles.splice(i, 1);
        }
      }

      for (let i = dynamicParticles.length - 1; i >= 0; i--) {
        const p = dynamicParticles[i];
        p.age += clampedDt;
        const t = Math.min(1, p.age / p.life);
        p.vel.multiplyScalar(Math.max(0, 1 - p.drag * clampedDt));
        p.vel.y += 0.65 * clampedDt;
        p.sprite.position.addScaledVector(p.vel, clampedDt);
        const s = p.startScale + (p.endScale - p.startScale) * Math.pow(t, 0.65);
        p.sprite.scale.setScalar(s);
        p.sprite.material.opacity = (1 - t) * (1 - t * 0.45) * 0.78;
        if (p.age >= p.life) {
          if (p.sprite.parent) p.sprite.parent.remove(p.sprite);
          p.sprite.material.dispose();
          dynamicParticles.splice(i, 1);
        }
      }
    }

    function resetAll(loadedCount = 2) {
      const normalizedLoadedCount = Math.max(0, Math.min(tubes.length, Math.floor(loadedCount)));
      ejectedBodies.forEach((b) => {
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
      });
      ejectedBodies.length = 0;

      activeMissiles.forEach((m) => {
        if (m.mesh.parent) m.mesh.parent.remove(m.mesh);
      });
      activeMissiles.length = 0;

      dynamicParticles.forEach((p) => {
        if (p.sprite.parent) p.sprite.parent.remove(p.sprite);
        p.sprite.material.dispose();
      });
      dynamicParticles.length = 0;

      tubes.forEach((t, index) => {
        t.loaded = index < normalizedLoadedCount;
        t.recoil = 0;
        t.flashTimer = 0;
        t.emberHeat = 0;
        t.emberMat.opacity = 0;
        t.group.position.z = 0;
        t.frontCap.visible = t.loaded;
        t.rearCap.visible = t.loaded;
        t.missile.visible = t.loaded;
        t.frontFlash.visible = false;
        t.rearFlash.visible = false;
      });
      muzzleLight.intensity = 0;
    }

    function setCutaway(enabled) {
      tubeMeshesForCutaway.forEach(({ mat, cuffMat }) => {
        mat.transparent = !!enabled;
        mat.opacity = enabled ? 0.24 : 1.0;
        mat.depthWrite = !enabled;
        mat.needsUpdate = true;

        cuffMat.transparent = !!enabled;
        cuffMat.opacity = enabled ? 0.36 : 1.0;
        cuffMat.depthWrite = !enabled;
        cuffMat.needsUpdate = true;
      });
    }

    return {
      turretBase,
      turretYaw,
      turretPitch,
      gunGroup,
      barrelAssemblies,
      muzzleFlashMeshes,
      rearFlashMeshes,
      muzzleLocalPositions,
      rearLocalPositions,
      ammoBeltLinks: [],
      muzzleLight,
      brassMat,

      radarModule,
      radarHeadGroup,
      eoPodGroup,
      eoLensHead,
      sightGroup,
      tubes,
      frontCaps,
      rearCaps,
      missiles,
      fireTube,
      getActiveMissiles: () => activeMissiles,
      updateFX,
      resetAll,
      setVariant: applyVariant,
      setCutaway,
      getVariant: () => currentVariant
    };
  };
})(window.PVO);
