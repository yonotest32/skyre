window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    const scale = PVO.isTouchDevice ? 0.5 : 1;
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const ctx = c.getContext('2d');
    if (scale !== 1) ctx.scale(scale, scale);
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = PVO.isTouchDevice ? 1 : 8;
    return tex;
  }

  function createPickupTextures(baseTextures) {
    const detailScale = PVO.isTouchDevice ? 0.25 : 1;

    const paintDiff = makeCanvasTex(512, 512, (ctx, w, h) => {
      if (baseTextures && baseTextures.camoDiff && baseTextures.camoDiff.image) {
        ctx.drawImage(baseTextures.camoDiff.image, 0, 0, w, h);
        ctx.fillStyle = 'rgba(42, 52, 36, 0.25)';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = '#3c4734';
        ctx.fillRect(0, 0, w, h);
        const patches = [
          { col: '#2d3627', x: 60, y: 80, rx: 120, ry: 70 },
          { col: '#4e5840', x: 320, y: 140, rx: 130, ry: 85 },
          { col: '#272c22', x: 180, y: 340, rx: 140, ry: 75 },
          { col: '#4a4a38', x: 420, y: 390, rx: 110, ry: 90 }
        ];
        patches.forEach((p) => {
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      for (let i = 0; i < 4500 * detailScale; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const v = Math.random() > 0.5 ? 255 : 0;
        ctx.fillStyle = `rgba(${v},${v},${v},${0.015 + Math.random() * 0.03})`;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.strokeStyle = 'rgba(180, 185, 170, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 35; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (Math.random() - 0.5) * 45, y + (Math.random() - 0.5) * 14);
        ctx.stroke();
      }

      for (let i = 0; i < 160; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 1 + Math.random() * 4;
        ctx.fillStyle = `rgba(92, 80, 62, ${0.06 + Math.random() * 0.09})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    const paintBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000 * detailScale; i++) {
        const g = 112 + Math.floor(Math.random() * 32);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, 2, 2);

    const tireTreadDiff = makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#181a1b';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#2d2822';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#141617';
      const rows = 16;
      const rowH = h / rows;
      for (let i = 0; i < rows; i++) {
        const y = i * rowH;

        ctx.fillRect(6, y + 3, 56, rowH * 0.68);
        ctx.fillRect(w - 62, y + rowH * 0.22, 56, rowH * 0.68);

        ctx.fillRect(72, y + 4, 48, rowH * 0.62);
        ctx.fillRect(136, y + rowH * 0.28, 48, rowH * 0.62);
      }

      for (let i = 0; i < 2000 * detailScale; i++) {
        const v = 16 + Math.floor(Math.random() * 18);
        ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, 1, 2);

    const tireTreadBump = makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#252525';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e8e8e8';
      const rows = 16;
      const rowH = h / rows;
      for (let i = 0; i < rows; i++) {
        const y = i * rowH;
        ctx.fillRect(6, y + 3, 56, rowH * 0.68);
        ctx.fillRect(w - 62, y + rowH * 0.22, 56, rowH * 0.68);
        ctx.fillRect(72, y + 4, 48, rowH * 0.62);
        ctx.fillRect(136, y + rowH * 0.28, 48, rowH * 0.62);
      }
    }, 1, 2);

    const seatFabricDiff = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#2c3029';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let y = 0; y < h; y += 4) {
        for (let x = (y % 8 === 0 ? 0 : 2); x < w; x += 4) {
          ctx.fillRect(x, y, 2, 2);
        }
      }

      ctx.strokeStyle = 'rgba(12, 14, 12, 0.55)';
      ctx.lineWidth = 3;
      for (let y = 24; y < h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(130, 140, 118, 0.22)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y + 3);
        ctx.lineTo(w, y + 3);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(12, 14, 12, 0.55)';
        ctx.lineWidth = 3;
      }
    }, 1, 1);

    const seatFabricBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#909090';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#303030';
      for (let y = 24; y < h; y += 36) {
        ctx.fillRect(0, y - 2, w, 4);
      }
    }, 1, 1);

    const dashGaugeTex = makeCanvasTex(512, 192, (ctx, w, h) => {
      ctx.fillStyle = '#0c0f11';
      ctx.fillRect(0, 0, w, h);

      const drawDial = (cx, cy, r, maxLabel, needleAng) => {
        ctx.strokeStyle = '#3b454c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#111619';
        ctx.beginPath();
        ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i <= 12; i++) {
          const a = Math.PI * 0.78 + (i / 12) * Math.PI * 1.44;
          const x1 = cx + Math.cos(a) * (r - 14);
          const y1 = cy + Math.sin(a) * (r - 14);
          const x2 = cx + Math.cos(a) * (r - 5);
          const y2 = cy + Math.sin(a) * (r - 5);
          ctx.strokeStyle = i >= 10 ? '#e04838' : '#b8e0c8';
          ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        ctx.strokeStyle = '#ff5a36';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(needleAng) * (r - 18), cy + Math.sin(needleAng) * (r - 18));
        ctx.stroke();

        ctx.fillStyle = '#606c72';
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#78d4a0';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(maxLabel, cx, cy + r * 0.55);
      };

      drawDial(118, 96, 72, 'RPM x1000', Math.PI * 1.05);
      drawDial(394, 96, 72, 'KM/H', Math.PI * 0.85);

      ctx.fillStyle = '#13241c';
      ctx.fillRect(212, 34, 88, 124);
      ctx.strokeStyle = '#2d4f3d';
      ctx.lineWidth = 2;
      ctx.strokeRect(212, 34, 88, 124);

      ctx.fillStyle = '#5ee89c';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('4x4 H', 256, 62);
      ctx.font = '12px monospace';
      ctx.fillText('FUEL 82%', 256, 94);
      ctx.fillText('TEMP 88C', 256, 118);
      ctx.fillStyle = '#f0b840';
      ctx.fillText('PTO RDY', 256, 144);
    });

    const bedLinerDiff = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#202325';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = '#2a2e31';
        ctx.fillRect(x + 3, 0, 12, h);
        ctx.fillStyle = '#151718';
        ctx.fillRect(x + 15, 0, 3, h);
      }
      for (let i = 0; i < 1800 * detailScale; i++) {
        const g = 25 + Math.floor(Math.random() * 25);
        ctx.fillStyle = `rgba(${g},${g},${g},0.4)`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, 3, 3);

    const bedLinerBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d0d0d0';
      for (let x = 0; x < w; x += 24) {
        ctx.fillRect(x + 3, 0, 12, h);
      }
    }, 3, 3);

    const radiatorMeshTex = makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#0d0f10';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2b3033';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 8) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 0; x < w; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }, 2, 1);

    const headlightTex = makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#1d2226';
      ctx.fillRect(0, 0, w, h);

      const grad = ctx.createRadialGradient(104, 64, 8, 104, 64, 60);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#fff0c8');
      grad.addColorStop(0.75, '#9ea8b0');
      grad.addColorStop(1, '#343b40');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(104, 64, 56, 0, Math.PI * 2);
      ctx.fill();

      const amb = ctx.createRadialGradient(212, 64, 6, 212, 64, 34);
      amb.addColorStop(0, '#ffcb52');
      amb.addColorStop(0.7, '#d97b16');
      amb.addColorStop(1, '#4a2606');
      ctx.fillStyle = amb;
      ctx.fillRect(178, 22, 62, 84);

      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let x = 12; x < w; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, 8);
        ctx.lineTo(x, h - 8);
        ctx.stroke();
      }
      ctx.strokeStyle = '#5a646a';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
    });

    const taillightTex = makeCanvasTex(128, 256, (ctx, w, h) => {
      ctx.fillStyle = '#181818';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#a81814';
      ctx.fillRect(10, 10, w - 20, 110);

      ctx.fillStyle = '#cf7a12';
      ctx.fillRect(10, 126, w - 20, 58);

      ctx.fillStyle = '#cfd6da';
      ctx.fillRect(10, 190, w - 20, 56);

      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      for (let y = 16; y < h - 10; y += 10) {
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(w - 10, y);
        ctx.stroke();
      }
    });

    const plateTex = makeCanvasTex(256, 64, (ctx, w, h) => {
      ctx.fillStyle = '#141715';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d2d8cc';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#e2e6dc';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('МВГ-127', w / 2, h / 2 + 2);
    });

    return {
      paintDiff,
      paintBump,
      tireTreadDiff,
      tireTreadBump,
      seatFabricDiff,
      seatFabricBump,
      dashGaugeTex,
      bedLinerDiff,
      bedLinerBump,
      radiatorMeshTex,
      headlightTex,
      taillightTex,
      plateTex
    };
  }

  function castsBoxShadow(w, h, d) {
    const width = Math.abs(w);
    const height = Math.abs(h);
    const depth = Math.abs(d);
    return Math.max(width, height, depth) >= 0.3 &&
      width * height + width * depth + height * depth >= 0.24;
  }

  function castsCylinderShadow(rTop, rBottom, height) {
    const radius = Math.max(Math.abs(rTop), Math.abs(rBottom));
    const length = Math.abs(height);
    return Math.max(radius * 2, length) >= 0.3 &&
      Math.PI * radius * (radius + length) >= 0.18;
  }

  function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = castsBoxShadow(w, h, d);
    m.receiveShadow = m.castShadow;
    parent.add(m);
    return m;
  }

  function addCyl(parent, rTop, rBot, h, segs, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = castsCylinderShadow(rTop, rBot, h);
    m.receiveShadow = m.castShadow;
    parent.add(m);
    return m;
  }

  PVO.initEntities = function () {
    const scene = PVO.scene;
    const textures = PVO.textures;
    const baseHeight = PVO.getTerrainHeight(0, 0);
    PVO.baseHeight = baseHeight;

    const pTex = createPickupTextures(textures);
    const vehicleModels = new Map();

    PVO.applySelectedVehicle = function (forceRebuild = false) {
      if (PVO.camera) {
        if (PVO.camera.parent) PVO.camera.parent.remove(PVO.camera);
      }
      if (PVO.pickupGroup) scene.remove(PVO.pickupGroup);
      const vehicleId = PVO.profile.selectedVehicle || 'standard';
      const weaponId = PVO.getSelectedWeaponId ? PVO.getSelectedWeaponId() : 'machinegun';
      const modelKey = `${vehicleId}:${weaponId}`;
      if (forceRebuild) {
        const cached = vehicleModels.get(modelKey);
        if (cached && cached.pickupModel && cached.pickupModel.group) {
          scene.remove(cached.pickupModel.group);
        }
        vehicleModels.delete(modelKey);
      }
      let vehicle = vehicleModels.get(modelKey);
      if (!vehicle) {
        let pickupModel;
        let weapon;
        if (vehicleId === 'strela10') {
          weapon = PVO.createStrela10Model({ baseHeight });
          pickupModel = {
            group: weapon.group,
            materials: weapon.materials,
            driveHeadingOffset: weapon.driveHeadingOffset,
            updateTracks: weapon.updateTracks,
            advanceTracks: weapon.advanceTracks,
            updateSuspension: weapon.updateSuspension
          };
          scene.add(pickupModel.group);
        } else {
          const factory = vehicleId === 'armored'
            ? PVO.createPickupModel2
            : vehicleId === 'landtrek'
              ? PVO.createPickupModel3
              : PVO.createPickupModel1;
          pickupModel = factory({
            scene,
            baseHeight,
            textures,
            pickupTextures: pTex,
            addBox,
            addCyl
          });
          weapon = weaponId === 'zrk2m'
            ? PVO.createZRKLauncherModel({
              pickupGroup: pickupModel.group,
              materials: pickupModel.materials,
              textures,
              addBox,
              addCyl,
              variant: 'compact'
            })
            : weaponId === 'machinegun2'
              ? PVO.createMachineGun2Model({
                pickupGroup: pickupModel.group,
                materials: pickupModel.materials,
                textures,
                addBox
              })
              : weaponId === 'browning'
                ? PVO.createBrowningM2Model({ pickupGroup: pickupModel.group })
                : PVO.createMachineGunModel({
                pickupGroup: pickupModel.group,
                materials: pickupModel.materials,
                textures,
                addBox
              });
          pickupModel.attachMachineGun(weapon);
        }
        vehicle = { pickupModel, weapon };
        vehicleModels.set(modelKey, vehicle);
      } else {
        scene.add(vehicle.pickupModel.group);
      }

      const pickupGroup = vehicle.pickupModel.group;
      const weaponModel = vehicle.weapon;
      PVO.activePickupModel = vehicle.pickupModel;
      PVO.pickupGroup = pickupGroup;
      PVO.activeVehicleId = vehicleId;
      PVO.activeWeaponId = weaponId;
      PVO.activeWeaponModel = weaponModel;
      PVO.activeBrowning = weaponId === 'browning' ? weaponModel : null;
      PVO.activeZRKLauncher = vehicleId === 'strela10' || weaponId === 'zrk2m' ? weaponModel : null;
      PVO.turretBase = weaponModel.turretBase;
      PVO.turretYaw = weaponModel.turretYaw;
      PVO.turretPitch = weaponModel.turretPitch;
      PVO.gunGroup = weaponModel.gunGroup;
      PVO.barrelAssemblies = weaponModel.barrelAssemblies;
      PVO.muzzleFlashMeshes = weaponModel.muzzleFlashMeshes;
      PVO.muzzleLocalPositions = weaponModel.muzzleLocalPositions;
      PVO.ammoBeltLinks = weaponModel.ammoBeltLinks;
      PVO.muzzleLight = weaponModel.muzzleLight;
      PVO.brassMat = weaponModel.brassMat;
      if (PVO.camera && PVO.state && PVO.state.onTurret) {
        if (PVO.attachCameraToTurret) {
          PVO.attachCameraToTurret();
        } else {
          PVO.turretPitch.add(PVO.camera);
          PVO.camera.position.set(0, 0.20, 0.36);
          PVO.camera.rotation.set(0, 0, 0);
        }
      } else if (PVO.camera) {
        scene.add(PVO.camera);
      }
    };

    PVO.createMenuPickupPreview = function (vehicleId, selectedWeaponId) {
      if (vehicleId === 'strela10') {
        const preview = PVO.createStrela10Model({ baseHeight: 0.05, preview: true }).group;
        preview.scale.setScalar(0.78);
        return preview;
      }
      const factory = vehicleId === 'armored'
        ? PVO.createPickupModel2
        : vehicleId === 'landtrek'
          ? PVO.createPickupModel3
          : PVO.createPickupModel1;
      const pickupModel = factory({
        baseHeight: 0,
        textures,
        pickupTextures: pTex,
        addBox,
        addCyl
      });
      const weaponId = selectedWeaponId || (PVO.getSelectedWeaponId ? PVO.getSelectedWeaponId() : 'machinegun');
      const weapon = weaponId === 'zrk2m'
        ? PVO.createZRKLauncherModel({
          pickupGroup: pickupModel.group,
          materials: pickupModel.materials,
          textures,
          addBox,
          addCyl,
          variant: 'compact'
        })
        : weaponId === 'machinegun2'
          ? PVO.createMachineGun2Model({
            pickupGroup: pickupModel.group,
            materials: pickupModel.materials,
            textures,
            addBox
          })
          : weaponId === 'browning'
            ? PVO.createBrowningM2Model({ pickupGroup: pickupModel.group })
            : PVO.createMachineGunModel({
              pickupGroup: pickupModel.group,
              materials: pickupModel.materials,
              textures,
              addBox
            });
      pickupModel.attachMachineGun(weapon);
      return pickupModel.group;
    };

    PVO.applySelectedVehicle();

    const droneMat = new THREE.MeshStandardMaterial({ map: textures.droneDiff, roughness: 0.62, metalness: 0.24 });
    const wingTipMat = new THREE.MeshStandardMaterial({ color: 0x222526, roughness: 0.7 });
    const propMat = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.55, side: THREE.DoubleSide });

    function createFallbackGeran2() {
      const g = new THREE.Group();
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 1.9);
      wingShape.lineTo(1.35, -1.45);
      wingShape.lineTo(0.28, -1.35);
      wingShape.lineTo(0, -1.55);
      wingShape.lineTo(-0.28, -1.35);
      wingShape.lineTo(-1.35, -1.45);
      wingShape.closePath();

      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2
      });
      wingGeo.rotateX(-Math.PI / 2);
      wingGeo.translate(0, -0.07, 0);
      const wing = new THREE.Mesh(wingGeo, droneMat);
      wing.castShadow = true;
      g.add(wing);

      const fuseGeo = new THREE.CylinderGeometry(0.14, 0.22, 3.1, 10);
      fuseGeo.rotateX(Math.PI / 2);
      const fuse = new THREE.Mesh(fuseGeo, droneMat);
      fuse.position.set(0, 0.06, -0.1);
      g.add(fuse);

      const noseGeo = new THREE.ConeGeometry(0.14, 0.55, 10);
      noseGeo.rotateX(-Math.PI / 2);
      const nose = new THREE.Mesh(noseGeo, droneMat);
      nose.position.set(0, 0.06, -1.9);
      g.add(nose);

      const finGeo = new THREE.BoxGeometry(0.05, 0.52, 0.62);
      [-1.34, 1.34].forEach((x) => {
        const fin = new THREE.Mesh(finGeo, wingTipMat);
        fin.position.set(x, 0.06, 1.25);
        g.add(fin);
      });

      const prop = new THREE.Group();
      prop.position.set(0, 0.05, 1.62);
      prop.add(
        new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.02), propMat),
        new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.66, 0.02), propMat)
      );
      g.add(prop);

      g.scale.setScalar(1.35);
      g.userData.prop = prop;
      return g;
    }

    let customDroneTemplate = null;
    if (THREE.GLTFLoader) {
      const gltfLoader = new THREE.GLTFLoader();
      gltfLoader.load(
        'geran-2.gltf',
        (gltf) => {
          const model = gltf.scene;
          model.scale.setScalar(1.0);
          model.rotation.y = Math.PI;
          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          if (!bounds.isEmpty()) {
            model.position.sub(bounds.getCenter(new THREE.Vector3()));
            model.updateMatrixWorld(true);
          }
          model.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          customDroneTemplate = model;
          console.log('geran-2.gltf успешно загружен');
        },
        undefined,
        (err) => {
          console.warn('Не удалось загрузить geran-2.gltf (проверьте локальный сервер и файлы .bin/textures):', err);
        }
      );
    }

    PVO.createGeran2Mesh = function () {
      if (customDroneTemplate) {
        const g = new THREE.Group();
        g.add(customDroneTemplate.clone());
        g.userData.prop = new THREE.Object3D();
        return g;
      }
      return createFallbackGeran2();
    };
  };
})(window.PVO);