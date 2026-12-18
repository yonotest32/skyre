window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  PVO.createStrela10Model = function (options) {
    const opts = options || {};
    function seededRand(seed) {
      let value = seed >>> 0;
      return () => {
        value = (value * 1664525 + 1013904223) >>> 0;
        return value / 4294967296;
      };
    }

    function setSrgb(texture) {
      if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
      else if (THREE.sRGBEncoding !== undefined) texture.encoding = THREE.sRGBEncoding;
      return texture;
    }

    function createArmorTextures() {
      const size = 256;
      const colorCanvas = document.createElement('canvas');
      colorCanvas.width = size;
      colorCanvas.height = size;
      const colorContext = colorCanvas.getContext('2d');
      const bumpCanvas = document.createElement('canvas');
      bumpCanvas.width = size;
      bumpCanvas.height = size;
      const bumpContext = bumpCanvas.getContext('2d');

      colorContext.fillStyle = '#535b3d';
      colorContext.fillRect(0, 0, size, size);
      bumpContext.fillStyle = '#808080';
      bumpContext.fillRect(0, 0, size, size);

      const random = seededRand(42);
      for (let i = 0; i < 420; i++) {
        const x = random() * size;
        const y = random() * size;
        const radius = 6 + random() * 24;
        colorContext.fillStyle = random() > 0.5
          ? 'rgba(98,108,72,0.09)'
          : 'rgba(48,54,36,0.11)';
        colorContext.beginPath();
        colorContext.arc(x, y, radius, 0, Math.PI * 2);
        colorContext.fill();
      }
      for (let i = 0; i < 95; i++) {
        colorContext.fillStyle = random() > 0.45
          ? 'rgba(62,56,42,0.11)'
          : 'rgba(130,126,102,0.08)';
        colorContext.fillRect(random() * size, random() * size, 1 + random() * 3, 14 + random() * 58);
      }

      colorContext.strokeStyle = 'rgba(30,34,22,0.34)';
      colorContext.lineWidth = 2;
      colorContext.strokeRect(2, 2, size - 4, size - 4);
      colorContext.beginPath();
      colorContext.moveTo(0, size * 0.5);
      colorContext.lineTo(size, size * 0.5);
      colorContext.moveTo(size * 0.5, 0);
      colorContext.lineTo(size * 0.5, size);
      colorContext.stroke();
      bumpContext.strokeStyle = '#404040';
      bumpContext.lineWidth = 3;
      bumpContext.strokeRect(2, 2, size - 4, size - 4);

      for (let i = 0; i < 85; i++) {
        const x = random() * size;
        const y = random() * size;
        const dx = (random() - 0.5) * 14;
        const dy = (random() - 0.5) * 10;
        colorContext.strokeStyle = 'rgba(145,152,132,0.22)';
        colorContext.lineWidth = 0.8;
        colorContext.beginPath();
        colorContext.moveTo(x, y);
        colorContext.lineTo(x + dx, y + dy);
        colorContext.stroke();
        bumpContext.strokeStyle = '#a0a0a0';
        bumpContext.beginPath();
        bumpContext.moveTo(x, y);
        bumpContext.lineTo(x + dx, y + dy);
        bumpContext.stroke();
      }
      for (let i = 16; i < size; i += 32) {
        [
          [i, 8], [i, size - 8], [8, i], [size - 8, i]
        ].forEach(([x, y]) => {
          colorContext.fillStyle = 'rgba(32,36,24,0.5)';
          colorContext.beginPath();
          colorContext.arc(x + 1, y + 1, 2, 0, Math.PI * 2);
          colorContext.fill();
          colorContext.fillStyle = 'rgba(104,114,76,0.65)';
          colorContext.beginPath();
          colorContext.arc(x, y, 1.8, 0, Math.PI * 2);
          colorContext.fill();
          bumpContext.fillStyle = '#cfcfcf';
          bumpContext.beginPath();
          bumpContext.arc(x, y, 2, 0, Math.PI * 2);
          bumpContext.fill();
        });
      }
      for (let i = 0; i < 1600; i++) {
        const x = random() * size;
        const y = random() * size;
        colorContext.fillStyle = random() > 0.5
          ? 'rgba(255,255,240,0.035)'
          : 'rgba(15,15,10,0.05)';
        colorContext.fillRect(x, y, 2, 2);
        bumpContext.fillStyle = random() > 0.5
          ? 'rgba(255,255,255,0.06)'
          : 'rgba(0,0,0,0.06)';
        bumpContext.fillRect(x, y, 2, 2);
      }

      const map = setSrgb(new THREE.CanvasTexture(colorCanvas));
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(2, 2);
      const bumpMap = new THREE.CanvasTexture(bumpCanvas);
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
      bumpMap.repeat.set(2, 2);
      return { map, bumpMap };
    }

    function createCanvasTexture(size, draw) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d');
      draw(context, size);
      return setSrgb(new THREE.CanvasTexture(canvas));
    }

    function createStrelaMaterials() {
      const armor = createArmorTextures();
      const darkArmor = createCanvasTexture(256, (context, size) => {
        const gradient = context.createLinearGradient(0, 0, 0, size);
        gradient.addColorStop(0, '#4c5439');
        gradient.addColorStop(0.55, '#464d36');
        gradient.addColorStop(1, '#3e3d31');
        context.fillStyle = gradient;
        context.fillRect(0, 0, size, size);
        const random = seededRand(101);
        for (let i = 0; i < 500; i++) {
          context.fillStyle = random() > 0.5
            ? 'rgba(92,84,66,0.12)'
            : 'rgba(30,32,24,0.14)';
          context.fillRect(random() * size, random() * size, 3 + random() * 8, 6 + random() * 20);
        }
        context.strokeStyle = 'rgba(26,28,22,0.45)';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(size * 0.5, 0);
        context.lineTo(size * 0.5, size);
        context.stroke();
      });
      darkArmor.wrapS = darkArmor.wrapT = THREE.RepeatWrapping;

      const capX = createCanvasTexture(128, context => {
        context.fillStyle = '#5c6445';
        context.fillRect(0, 0, 128, 128);
        [
          { points: [[0, 0], [128, 0], [64, 64]], color: '#697250' },
          { points: [[128, 0], [128, 128], [64, 64]], color: '#555d40' },
          { points: [[128, 128], [0, 128], [64, 64]], color: '#474f35' },
          { points: [[0, 128], [0, 0], [64, 64]], color: '#5c6545' }
        ].forEach(triangle => {
          context.fillStyle = triangle.color;
          context.beginPath();
          context.moveTo(triangle.points[0][0], triangle.points[0][1]);
          context.lineTo(triangle.points[1][0], triangle.points[1][1]);
          context.lineTo(triangle.points[2][0], triangle.points[2][1]);
          context.closePath();
          context.fill();
        });
        context.strokeStyle = 'rgba(25,28,19,0.75)';
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(4, 4);
        context.lineTo(124, 124);
        context.moveTo(124, 4);
        context.lineTo(4, 124);
        context.stroke();
        context.strokeStyle = 'rgba(130,140,104,0.45)';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(8, 2);
        context.lineTo(126, 120);
        context.moveTo(120, 2);
        context.lineTo(2, 120);
        context.stroke();
        context.strokeStyle = 'rgba(28,31,22,0.85)';
        context.lineWidth = 8;
        context.strokeRect(4, 4, 120, 120);
        context.fillStyle = '#2d3124';
        context.beginPath();
        context.arc(64, 64, 9, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#4c523c';
        context.beginPath();
        context.arc(64, 64, 4.5, 0, Math.PI * 2);
        context.fill();
      });
      const radar = createCanvasTexture(256, context => {
        const gradient = context.createRadialGradient(118, 108, 12, 128, 128, 128);
        gradient.addColorStop(0, '#6a7454');
        gradient.addColorStop(0.7, '#515a3f');
        gradient.addColorStop(1, '#39402c');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 256, 256);
        context.strokeStyle = 'rgba(28,32,22,0.5)';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(0, 128);
        context.lineTo(256, 128);
        context.moveTo(128, 0);
        context.lineTo(128, 256);
        context.stroke();
        context.lineWidth = 2;
        context.beginPath();
        context.arc(128, 128, 114, 0, Math.PI * 2);
        context.stroke();
      });
      const rubber = createCanvasTexture(128, (context, size) => {
        context.fillStyle = '#202221';
        context.fillRect(0, 0, size, size);
        const random = seededRand(88);
        for (let i = 0; i < 400; i++) {
          context.fillStyle = random() > 0.5
            ? 'rgba(72,68,58,0.16)'
            : 'rgba(12,12,12,0.3)';
          context.fillRect(random() * size, random() * size, 2 + random() * 5, 2 + random() * 5);
        }
      });
      const track = createCanvasTexture(128, (context, size) => {
        context.fillStyle = '#292c2a';
        context.fillRect(0, 0, size, size);
        const random = seededRand(77);
        for (let i = 0; i < 360; i++) {
          context.fillStyle = random() > 0.72
            ? 'rgba(142,146,144,0.28)'
            : 'rgba(62,56,46,0.24)';
          context.fillRect(random() * size, random() * size, 3 + random() * 8, 2 + random() * 6);
        }
        context.strokeStyle = 'rgba(175,180,178,0.25)';
        context.lineWidth = 2;
        context.strokeRect(10, 10, 108, 108);
      });
      const glass = createCanvasTexture(128, (context, size) => {
        const gradient = context.createLinearGradient(0, 0, size, size);
        gradient.addColorStop(0, '#364147');
        gradient.addColorStop(0.45, '#1b2226');
        gradient.addColorStop(0.65, '#3b464a');
        gradient.addColorStop(1, '#12171a');
        context.fillStyle = gradient;
        context.fillRect(0, 0, size, size);
        context.strokeStyle = 'rgba(200,220,230,0.22)';
        context.lineWidth = 6;
        context.beginPath();
        context.moveTo(14, 118);
        context.lineTo(100, 12);
        context.stroke();
      });
      const smoke = createCanvasTexture(128, context => {
        const gradient = context.createRadialGradient(64, 64, 6, 64, 64, 60);
        gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
        gradient.addColorStop(0.35, 'rgba(240,238,230,0.75)');
        gradient.addColorStop(0.7, 'rgba(205,205,200,0.28)');
        gradient.addColorStop(1, 'rgba(180,180,180,0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 128, 128);
      });

      return {
        olive: new THREE.MeshStandardMaterial({
          map: armor.map, bumpMap: armor.bumpMap, bumpScale: 0.015,
          roughness: 0.68, metalness: 0.18
        }),
        oliveDark: new THREE.MeshStandardMaterial({
          map: darkArmor, bumpMap: armor.bumpMap, bumpScale: 0.015,
          roughness: 0.76, metalness: 0.22
        }),
        oliveLight: new THREE.MeshStandardMaterial({
          color: '#636c49', map: armor.map, roughness: 0.64, metalness: 0.16
        }),
        capX: new THREE.MeshStandardMaterial({ map: capX, roughness: 0.65, metalness: 0.2 }),
        cap: new THREE.MeshStandardMaterial({ map: capX, roughness: 0.65, metalness: 0.2 }),
        radar: new THREE.MeshStandardMaterial({
          map: radar, roughness: 0.6, metalness: 0.26, side: THREE.DoubleSide
        }),
        steel: new THREE.MeshStandardMaterial({
          color: '#4e5252', roughness: 0.48, metalness: 0.72
        }),
        steelBright: new THREE.MeshStandardMaterial({
          color: '#888c8c', roughness: 0.36, metalness: 0.85
        }),
        gunmetal: new THREE.MeshStandardMaterial({
          color: '#2d302f', roughness: 0.46, metalness: 0.78
        }),
        track: new THREE.MeshStandardMaterial({
          map: track, roughness: 0.56, metalness: 0.68
        }),
        rubber: new THREE.MeshStandardMaterial({ map: rubber, roughness: 0.9, metalness: 0.05 }),
        glass: new THREE.MeshStandardMaterial({
          map: glass, roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.92
        }),
        lamp: new THREE.MeshStandardMaterial({
          color: '#f2ecd6', emissive: '#ffdca0', emissiveIntensity: 0.35,
          roughness: 0.15, metalness: 0.2
        }),
        rocket: new THREE.MeshStandardMaterial({
          map: armor.map, roughness: 0.68, metalness: 0.18
        }),
        exhaust: new THREE.MeshBasicMaterial({
          color: '#ffe082', transparent: true, opacity: 0.92,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        }),
        tailLight: new THREE.MeshStandardMaterial({
          color: '#9c2418', emissive: '#6e1008', emissiveIntensity: 0.35, roughness: 0.28
        }),
        smoke
      };
    }

    const materials = PVO._strela10Materials ||
      (PVO._strela10Materials = createStrelaMaterials());

    function addBox(parent, w, h, d, x, y, z, material, rx, ry, rz) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x || 0, y || 0, z || 0);
      mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addCylinder(parent, top, bottom, height, segments, x, y, z, material, rx, ry, rz) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(top, bottom, height, segments || 16),
        material
      );
      mesh.position.set(x || 0, y || 0, z || 0);
      mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addArmorProfile(parent, points, depth, material, x, bevelThickness, bevelSize, bevelSegments) {
      const shape = new THREE.Shape();
      points.forEach((point, index) => {
        if (index === 0) shape.moveTo(point[0], point[1]);
        else shape.lineTo(point[0], point[1]);
      });
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevelThickness === undefined ? 0.022 : bevelThickness,
        bevelSize: bevelSize === undefined ? 0.018 : bevelSize,
        bevelSegments: bevelSegments === undefined ? 2 : bevelSegments
      });
      geometry.translate(0, 0, -depth / 2);
      geometry.rotateY(-Math.PI / 2);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.x = x || 0;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function mergeSimpleGeometries(geometries) {
      const nonIndexed = geometries.map(geometry =>
        geometry.index ? geometry.toNonIndexed() : geometry.clone()
      );
      let totalVertices = 0;
      nonIndexed.forEach(geometry => {
        totalVertices += geometry.attributes.position.count;
      });
      const positions = new Float32Array(totalVertices * 3);
      const normals = new Float32Array(totalVertices * 3);
      const uvs = new Float32Array(totalVertices * 2);
      let offset = 0;
      nonIndexed.forEach(geometry => {
        const vertexCount = geometry.attributes.position.count;
        positions.set(geometry.attributes.position.array, offset * 3);
        if (geometry.attributes.normal) {
          normals.set(geometry.attributes.normal.array, offset * 3);
        }
        if (geometry.attributes.uv) {
          uvs.set(geometry.attributes.uv.array, offset * 2);
        }
        offset += vertexCount;
        geometry.dispose();
      });
      const merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      return merged;
    }

    function createMissileMesh() {
      const missile = new THREE.Group();
      addCylinder(missile, 0.056, 0.056, 1.72, 14, 0, 0, 0, materials.rocket, Math.PI / 2);
      addCylinder(missile, 0.048, 0.056, 0.14, 14, 0, 0, 0.92, materials.oliveDark, Math.PI / 2);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), materials.glass);
      nose.position.set(0, 0, 0.99);
      nose.scale.z = 1.25;
      missile.add(nose);
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const frontFin = addBox(
          missile, 0.012, 0.11, 0.18,
          Math.cos(angle) * 0.075, Math.sin(angle) * 0.075, 0.68,
          materials.steel, 0, 0, angle
        );
        frontFin.castShadow = true;
        addBox(
          missile, 0.014, 0.17, 0.30,
          Math.cos(angle) * 0.11, Math.sin(angle) * 0.11, -0.72,
          materials.oliveDark, 0, 0, angle
        );
      }

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.95, 10, 1, true), materials.exhaust);
      flame.name = 'strela10_exhaust';
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(0, 0, -1.32);
      missile.add(flame);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: materials.smoke,
        color: '#ffb74d',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      glow.name = 'strela10_engine_glow';
      glow.position.set(0, 0, -0.95);
      glow.scale.set(0.62, 0.62, 1);
      missile.add(glow);
      return missile;
    }

    const root = new THREE.Group();
    root.name = 'strela10_vehicle';
    root.position.y = Number(opts.baseHeight) || 0;
    root.rotation.y = Math.PI;
    if (opts.preview) {
      const previewFill = new THREE.PointLight(0xc9d5b6, 0.8, 10, 2);
      previewFill.position.set(-1.5, 4, 3.5);
      root.add(previewFill);
    }

    const chassis = new THREE.Group();
    chassis.name = 'strela10_chassis';
    root.add(chassis);

    addArmorProfile(chassis, [
      [-2.90, 0.72], [-2.30, 0.42], [2.12, 0.42], [3.04, 1.09],
      [2.02, 1.33], [1.48, 1.65], [-1.55, 1.65], [-1.88, 1.56],
      [-2.94, 1.49], [-3.04, 1.12]
    ], 2.02, materials.olive, 0, 0.03, 0.025, 2);
    addBox(chassis, 2.00, 0.08, 4.30, 0, 0.40, -0.08, materials.oliveDark);

    const cab = new THREE.Group();
    cab.position.set(0, 1.49, 1.75);
    cab.rotation.x = -Math.atan2(0.54, 0.32);
    chassis.add(cab);
    [-0.56, 0.56].forEach(x => {
      addBox(cab, 0.62, 0.39, 0.05, x, 0, 0.01, materials.oliveDark);
      addBox(cab, 0.52, 0.28, 0.035, x, -0.01, 0.026, materials.glass);
      addBox(cab, 0.60, 0.05, 0.14, x, 0.20, 0.07, materials.olive);
      addBox(cab, 0.06, 0.05, 0.06, x - 0.18, 0.21, 0.03, materials.steel);
      addBox(cab, 0.06, 0.05, 0.06, x + 0.18, 0.21, 0.03, materials.steel);
    });

    addBox(chassis, 0.34, 0.18, 0.32, 0, 1.48, 2.02, materials.oliveDark, 0.2);
    addBox(chassis, 0.26, 0.12, 0.08, 0, 1.47, 2.18, materials.steel);
    addBox(chassis, 0.30, 0.04, 0.36, 0, 1.29, 2.50, materials.oliveDark);
    [-0.56, 0.56].forEach(x => {
      addCylinder(chassis, 0.28, 0.30, 0.07, 16, x, 1.68, 1.20, materials.olive);
      addBox(chassis, 0.16, 0.06, 0.10, x, 1.72, 1.38, materials.oliveDark);
    });

    [-0.64, -0.22, 0.22, 0.64].forEach(x => {
      const bracket = new THREE.Group();
      bracket.position.set(x, 0.96, 2.86);
      bracket.rotation.x = 0.64;
      addBox(bracket, 0.14, 0.09, 0.08, 0, 0, 0.03, materials.oliveDark);
      addBox(bracket, 0.09, 0.04, 0.09, 0, 0.045, 0.055, materials.steel);
      chassis.add(bracket);
    });
    addBox(chassis, 1.88, 0.05, 0.08, 0, 1.13, 3.01, materials.oliveLight, 0.25);
    addBox(chassis, 0.22, 0.04, 0.10, 0, 1.16, 2.94, materials.steel);
    [-0.92, 0.92].forEach(x => {
      const hookBase = new THREE.Group();
      hookBase.position.set(x, 0.92, 2.85);
      addBox(hookBase, 0.09, 0.11, 0.12, 0, 0, 0.02, materials.oliveDark);
      const shackle = new THREE.Mesh(
        new THREE.TorusGeometry(0.075, 0.018, 8, 16, Math.PI * 1.45),
        materials.steelBright
      );
      shackle.position.set(x > 0 ? 0.03 : -0.03, -0.05, 0.08);
      shackle.rotation.set(0.3, x > 0 ? 0.55 : -0.55, 0.7);
      shackle.castShadow = true;
      hookBase.add(shackle);
      chassis.add(hookBase);
    });

    const roadWheelZ = [-1.92, -1.18, -0.44, 0.30, 1.04, 1.78];
    const roadWheels = [];
    const rotatingWheels = [];
    const trackSupportOffsets = [-1, 1].map(() => roadWheelZ.map(() => 0));
    function createRoadWheel(side) {
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.LatheGeometry([
        new THREE.Vector2(0.275, -0.115),
        new THREE.Vector2(0.322, -0.115),
        new THREE.Vector2(0.332, -0.095),
        new THREE.Vector2(0.332, 0.095),
        new THREE.Vector2(0.322, 0.115),
        new THREE.Vector2(0.275, 0.115)
      ], 28), materials.rubber);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      tire.receiveShadow = true;
      wheel.add(tire);
      addCylinder(wheel, 0.28, 0.28, 0.16, 26, 0, 0, 0, materials.olive, 0, 0, Math.PI / 2);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.022, 8, 26), materials.oliveDark);
      rim.position.x = side * 0.072;
      rim.rotation.y = Math.PI / 2;
      wheel.add(rim);
      addCylinder(wheel, 0.215, 0.215, 0.025, 22, side * 0.074, 0, 0, materials.oliveDark, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const rib = addBox(
          wheel, 0.032, 0.055, 0.11, side * 0.088,
          Math.sin(angle) * 0.155, Math.cos(angle) * 0.155,
          materials.oliveLight, -angle
        );
        rib.castShadow = true;
      }
      addCylinder(wheel, 0.088, 0.095, 0.065, 14, side * 0.095, 0, 0, materials.olive, 0, 0, Math.PI / 2);
      addCylinder(wheel, 0.052, 0.052, 0.078, 10, side * 0.105, 0, 0, materials.oliveDark, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        addCylinder(
          wheel, 0.011, 0.011, 0.028, 6, side * 0.115,
          Math.sin(angle) * 0.068, Math.cos(angle) * 0.068,
          materials.steel, 0, 0, Math.PI / 2
        );
      }
      return wheel;
    }

    function createSprocket(side) {
      const sprocket = new THREE.Group();
      addCylinder(sprocket, 0.21, 0.21, 0.24, 18, 0, 0, 0, materials.oliveDark, 0, 0, Math.PI / 2);
      [-0.13, 0.13].forEach(x => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.022, 6, 18), materials.olive);
        ring.position.x = x;
        ring.rotation.y = Math.PI / 2;
        sprocket.add(ring);
        for (let i = 0; i < 13; i++) {
          const angle = (i / 13) * Math.PI * 2;
          addBox(
            sprocket, 0.032, 0.075, 0.048, x,
            Math.sin(angle) * 0.258, Math.cos(angle) * 0.258,
            materials.steel, -angle
          );
        }
      });
      addCylinder(sprocket, 0.09, 0.10, 0.08, 12, side * 0.125, 0, 0, materials.olive, 0, 0, Math.PI / 2);
      return sprocket;
    }

    function createIdler(side) {
      const idler = new THREE.Group();
      addCylinder(idler, 0.245, 0.245, 0.18, 22, 0, 0, 0, materials.oliveDark, 0, 0, Math.PI / 2);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.022, 6, 22), materials.steel);
      rim.position.x = side * 0.085;
      rim.rotation.y = Math.PI / 2;
      idler.add(rim);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        addBox(
          idler, 0.03, 0.038, 0.18, side * 0.08,
          Math.sin(angle) * 0.11, Math.cos(angle) * 0.11,
          materials.olive, -angle
        );
      }
      addCylinder(idler, 0.075, 0.08, 0.06, 10, side * 0.095, 0, 0, materials.olive, 0, 0, Math.PI / 2);
      return idler;
    }

    function buildTrackSamples() {
      const points = [];
      const roadWheelY = 0.36;
      const sprocketPosition = { z: 2.50, y: 0.62, radius: 0.27 };
      const idlerPosition = { z: -2.56, y: 0.63, radius: 0.25 };
      const addLine = (z0, y0, z1, y1, steps) => {
        for (let i = 0; i < steps; i++) {
          const t = i / steps;
          points.push({ z: z0 + (z1 - z0) * t, y: y0 + (y1 - y0) * t });
        }
      };
      const addArc = (centerZ, centerY, radius, startAngle, endAngle, steps) => {
        for (let i = 0; i < steps; i++) {
          const angle = startAngle + (endAngle - startAngle) * (i / steps);
          points.push({
            z: centerZ + Math.cos(angle) * radius,
            y: centerY + Math.sin(angle) * radius
          });
        }
      };

      const trackWheelRadius = 0.33 + 0.015;
      const sprocketRadius = sprocketPosition.radius + 0.015;
      const idlerRadius = idlerPosition.radius + 0.015;
      addLine(roadWheelZ[0], roadWheelY - trackWheelRadius, roadWheelZ[5], roadWheelY - trackWheelRadius, 40);
      addArc(roadWheelZ[5], roadWheelY, trackWheelRadius, -Math.PI / 2, -0.58, 8);
      addLine(
        roadWheelZ[5] + Math.cos(-0.58) * trackWheelRadius,
        roadWheelY + Math.sin(-0.58) * trackWheelRadius,
        sprocketPosition.z + Math.cos(-0.58) * sprocketRadius,
        sprocketPosition.y + Math.sin(-0.58) * sprocketRadius,
        10
      );
      addArc(sprocketPosition.z, sprocketPosition.y, sprocketRadius, -0.58, Math.PI * 0.56, 18);
      addLine(
        sprocketPosition.z + Math.cos(Math.PI * 0.56) * sprocketRadius,
        sprocketPosition.y + Math.sin(Math.PI * 0.56) * sprocketRadius,
        roadWheelZ[5],
        roadWheelY + trackWheelRadius,
        8
      );
      for (let i = 5; i > 0; i--) {
        const startZ = roadWheelZ[i];
        const endZ = roadWheelZ[i - 1];
        for (let step = 0; step < 8; step++) {
          const t = step / 8;
          const sag = Math.sin(t * Math.PI) * 0.018;
          points.push({
            z: startZ + (endZ - startZ) * t,
            y: roadWheelY + trackWheelRadius - sag
          });
        }
      }
      addLine(
        roadWheelZ[0],
        roadWheelY + trackWheelRadius,
        idlerPosition.z + Math.cos(Math.PI * 0.48) * idlerRadius,
        idlerPosition.y + Math.sin(Math.PI * 0.48) * idlerRadius,
        8
      );
      addArc(idlerPosition.z, idlerPosition.y, idlerRadius, Math.PI * 0.48, Math.PI * 1.18, 16);
      addLine(
        idlerPosition.z + Math.cos(Math.PI * 1.18) * idlerRadius,
        idlerPosition.y + Math.sin(Math.PI * 1.18) * idlerRadius,
        roadWheelZ[0] + Math.cos(-Math.PI * 0.80) * trackWheelRadius,
        roadWheelY + Math.sin(-Math.PI * 0.80) * trackWheelRadius,
        10
      );
      addArc(roadWheelZ[0], roadWheelY, trackWheelRadius, -Math.PI * 0.80, -Math.PI / 2, 6);

      const arcLengths = [0];
      let totalLength = 0;
      for (let i = 1; i <= points.length; i++) {
        const a = points[i - 1];
        const b = points[i % points.length];
        totalLength += Math.hypot(b.z - a.z, b.y - a.y);
        arcLengths.push(totalLength);
      }
      return {
        totalLength,
        sampleAt(distance) {
          const normalizedDistance = ((distance % totalLength) + totalLength) % totalLength;
          let low = 0;
          let high = points.length - 1;
          while (low < high) {
            const middle = (low + high + 1) >> 1;
            if (arcLengths[middle] <= normalizedDistance) low = middle;
            else high = middle - 1;
          }
          const a = points[low];
          const b = points[(low + 1) % points.length];
          const segmentLength = Math.max(1e-5, arcLengths[low + 1] - arcLengths[low]);
          const t = (normalizedDistance - arcLengths[low]) / segmentLength;
          return {
            z: a.z + (b.z - a.z) * t,
            y: a.y + (b.y - a.y) * t,
            angle: Math.atan2(b.y - a.y, b.z - a.z)
          };
        }
      };
    }

    function createTrackLinkGeometry() {
      const shoe = new THREE.BoxGeometry(0.35, 0.032, 0.115);
      const grouserFront = new THREE.BoxGeometry(0.35, 0.018, 0.022);
      grouserFront.translate(0, -0.020, 0.035);
      const grouserRear = new THREE.BoxGeometry(0.35, 0.018, 0.022);
      grouserRear.translate(0, -0.020, -0.035);
      const hornLeft = new THREE.BoxGeometry(0.022, 0.068, 0.065);
      hornLeft.translate(-0.025, 0.045, 0);
      const hornRight = new THREE.BoxGeometry(0.022, 0.068, 0.065);
      hornRight.translate(0.025, 0.045, 0);
      return mergeSimpleGeometries([shoe, grouserFront, grouserRear, hornLeft, hornRight]);
    }

    [-1, 1].forEach(side => {
      addArmorProfile(chassis, [
        [0.05, 0.98], [2.04, 0.98], [2.04, 1.33], [1.48, 1.64], [0.05, 1.64]
      ], 0.38, materials.olive, side * 1.22, 0.015, 0.015, 1);
      addBox(chassis, 0.42, 0.045, 0.88, side * 1.24, 0.98, 2.48, materials.olive);
      addBox(chassis, 0.43, 0.04, 0.28, side * 1.24, 0.93, 2.98, materials.olive, 0.48);
      addBox(chassis, 0.03, 0.16, 0.92, side * 1.44, 0.92, 2.46, materials.oliveDark);
      const lamp = new THREE.Group();
      lamp.position.set(side * 1.08, 1.20, 2.22);
      addCylinder(lamp, 0.085, 0.075, 0.12, 14, 0, 0, 0, materials.oliveDark, Math.PI / 2);
      addCylinder(lamp, 0.068, 0.068, 0.02, 14, 0, 0, 0.055, materials.lamp, Math.PI / 2);
      const lampGuard = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.009, 6, 14, Math.PI * 1.15),
        materials.gunmetal
      );
      lampGuard.position.set(0, 0, 0.04);
      lampGuard.rotation.z = -0.08;
      lamp.add(lampGuard);
      chassis.add(lamp);

      const cable = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.14, 1.20, 2.15),
        new THREE.Vector3(side * 1.46, 1.14, 1.75),
        new THREE.Vector3(side * 1.48, 1.04, 1.15),
        new THREE.Vector3(side * 1.46, 1.16, 0.55),
        new THREE.Vector3(side * 1.38, 1.24, 0.05)
      ]);
      chassis.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 22, 0.014, 6, false), materials.gunmetal));
      const cable2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.45, 1.02, 1.85),
        new THREE.Vector3(side * 1.47, 0.99, 1.20),
        new THREE.Vector3(side * 1.45, 1.06, 0.65),
        new THREE.Vector3(side * 1.41, 1.12, 0.12)
      ]);
      chassis.add(new THREE.Mesh(new THREE.TubeGeometry(cable2, 18, 0.01, 6, false), materials.steel));

      const sponson = addArmorProfile(chassis, [
        [-2.34, 0.94], [-0.08, 0.94], [-0.08, 1.54], [-0.24, 1.62], [-2.12, 1.62], [-2.34, 1.46]
      ], 0.42, materials.oliveDark, side * 1.25, 0.02, 0.02, 2);
      sponson.receiveShadow = true;
      addBox(chassis, 0.02, 0.56, 0.025, side * 1.48, 1.26, -1.16, materials.gunmetal);
      addBox(chassis, 0.04, 0.04, 0.14, side * 1.47, 1.56, -0.45, materials.steel);
      addBox(chassis, 0.04, 0.04, 0.14, side * 1.47, 1.56, -1.85, materials.steel);

      roadWheelZ.forEach(z => {
        const wheel = createRoadWheel(side);
        wheel.position.set(side * 1.24, 0.36, z);
        chassis.add(wheel);
        wheel.userData.suspension = {
          localX: side * 1.24,
          localZ: z,
          restY: 0.36,
          radius: 0.332,
          sideIndex: side > 0 ? 1 : 0,
          roadWheelIndex: roadWheelZ.indexOf(z)
        };
        roadWheels.push(wheel);
        rotatingWheels.push({ mesh: wheel, radius: 0.332 });
        addCylinder(chassis, 0.06, 0.06, 0.12, 8, side * 1.04, 0.50, z + 0.16, materials.oliveDark, 0, 0, Math.PI / 2);
        addBox(chassis, 0.08, 0.09, 0.24, side * 1.07, 0.43, z + 0.08, materials.oliveDark, 0.65);
      });
      const sprocket = createSprocket(side);
      sprocket.position.set(side * 1.24, 0.62, 2.50);
      chassis.add(sprocket);
      rotatingWheels.push({ mesh: sprocket, radius: 0.27 });
      addCylinder(chassis, 0.11, 0.12, 0.18, 12, side * 1.06, 0.62, 2.50, materials.oliveDark, 0, 0, Math.PI / 2);
      const idler = createIdler(side);
      idler.position.set(side * 1.24, 0.63, -2.56);
      chassis.add(idler);
      rotatingWheels.push({ mesh: idler, radius: 0.25 });
      addCylinder(chassis, 0.08, 0.08, 0.16, 10, side * 1.06, 0.63, -2.56, materials.oliveDark, 0, 0, Math.PI / 2);

      addBox(chassis, 0.44, 0.24, 0.04, side * 1.24, 0.84, -2.92, materials.oliveDark, -0.22);
      addBox(chassis, 0.12, 0.09, 0.06, side * 0.98, 1.38, -3.02, materials.gunmetal);
      addBox(chassis, 0.07, 0.055, 0.03, side * 0.98, 1.38, -3.05, materials.tailLight);
      addBox(chassis, 0.42, 0.05, 0.64, side * 1.24, 0.93, -2.62, materials.oliveDark);
    });

    const trackData = buildTrackSamples();
    const trackGeometry = createTrackLinkGeometry();
    const trackLinksPerSide = 78;
    const trackDummy = new THREE.Object3D();
    const trackMeshes = [];
    let trackOffset = 0;
    [-1, 1].forEach(side => {
      const track = new THREE.InstancedMesh(trackGeometry, materials.track, trackLinksPerSide);
      track.castShadow = true;
      track.receiveShadow = true;
      chassis.add(track);
      trackMeshes.push({ mesh: track, x: side * 1.24, sideIndex: side > 0 ? 1 : 0 });
    });

    function getTrackSupportOffset(z, offsets) {
      if (z <= roadWheelZ[0]) return offsets[0];
      const lastIndex = roadWheelZ.length - 1;
      if (z >= roadWheelZ[lastIndex]) return offsets[lastIndex];
      for (let i = 0; i < lastIndex; i++) {
        if (z <= roadWheelZ[i + 1]) {
          const t = (z - roadWheelZ[i]) / (roadWheelZ[i + 1] - roadWheelZ[i]);
          return THREE.MathUtils.lerp(offsets[i], offsets[i + 1], t);
        }
      }
      return offsets[lastIndex];
    }

    function updateTracks(offset) {
      const step = trackData.totalLength / trackLinksPerSide;
      trackMeshes.forEach(({ mesh, x, sideIndex }) => {
        const supportOffsets = trackSupportOffsets[sideIndex];
        for (let i = 0; i < trackLinksPerSide; i++) {
          const sample = trackData.sampleAt((offset || 0) + i * step);
          const supportOffset = getTrackSupportOffset(sample.z, supportOffsets);
          const offsetBefore = getTrackSupportOffset(sample.z - 0.05, supportOffsets);
          const offsetAfter = getTrackSupportOffset(sample.z + 0.05, supportOffsets);
          const baseAngle = sample.angle;
          const supportSlope = (offsetAfter - offsetBefore) / 0.1;
          sample.y += supportOffset;
          sample.angle = Math.atan2(
            Math.sin(baseAngle) + supportSlope * Math.cos(baseAngle),
            Math.cos(baseAngle)
          );
          trackDummy.position.set(x, sample.y, sample.z);
          trackDummy.rotation.set(-sample.angle, 0, 0);
          trackDummy.updateMatrix();
          mesh.setMatrixAt(i, trackDummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
    }
    function advanceTracks(distance) {
      trackOffset -= distance;
      updateTracks(trackOffset);
      rotatingWheels.forEach(({ mesh, radius }) => {
        mesh.rotation.x += distance / radius;
      });
    }
    updateTracks(0);

    function updateSuspension(getSurfaceHeight, delta) {
      root.rotation.order = 'YXZ';
      const yawCos = Math.cos(root.rotation.y);
      const yawSin = Math.sin(root.rotation.y);
      let totalGround = 0;
      let frontGround = 0;
      let rearGround = 0;
      let leftGround = 0;
      let rightGround = 0;
      let frontCount = 0;
      let rearCount = 0;
      let leftCount = 0;
      let rightCount = 0;
      const groundHeights = [];

      roadWheels.forEach(wheel => {
        const suspension = wheel.userData.suspension;
        const worldX = root.position.x + yawCos * suspension.localX + yawSin * suspension.localZ;
        const worldZ = root.position.z - yawSin * suspension.localX + yawCos * suspension.localZ;
        const groundY = getSurfaceHeight(worldX, worldZ);
        groundHeights.push(groundY);
        totalGround += groundY;
        if (suspension.localZ > 0) {
          frontGround += groundY;
          frontCount++;
        } else {
          rearGround += groundY;
          rearCount++;
        }
        if (suspension.localX > 0) {
          rightGround += groundY;
          rightCount++;
        } else {
          leftGround += groundY;
          leftCount++;
        }
      });

      const averageGround = totalGround / roadWheels.length;
      const targetPitch = -Math.atan2(
        frontGround / frontCount - rearGround / rearCount,
        3.7
      );
      const targetRoll = Math.atan2(
        rightGround / rightCount - leftGround / leftCount,
        2.48
      );
      const suspensionAlpha = 1 - Math.exp(-10 * delta);
      const bodyAlpha = 1 - Math.exp(-7 * delta);
      root.rotation.x += (THREE.MathUtils.clamp(targetPitch, -0.28, 0.28) - root.rotation.x) * bodyAlpha;
      root.rotation.z += (THREE.MathUtils.clamp(targetRoll, -0.24, 0.24) - root.rotation.z) * bodyAlpha;
      root.position.y += (averageGround - root.position.y) * suspensionAlpha;

      roadWheels.forEach((wheel, index) => {
        const suspension = wheel.userData.suspension;
        wheel.position.y = suspension.restY + THREE.MathUtils.clamp(
          groundHeights[index] - averageGround,
          -0.16,
          0.16
        );
        trackSupportOffsets[suspension.sideIndex][suspension.roadWheelIndex] =
          wheel.position.y - suspension.restY;
      });
      updateTracks(trackOffset);
    }

    const irGroup = new THREE.Group();
    irGroup.position.set(1.22, 1.38, 2.02);
    addCylinder(irGroup, 0.015, 0.015, 0.28, 6, 0, -0.10, 0, materials.gunmetal, -0.18, 0, 0.18);
    addCylinder(irGroup, 0.095, 0.085, 0.06, 16, 0.05, 0.04, 0.02, materials.oliveDark, Math.PI / 2, 0, 0.25);
    addCylinder(irGroup, 0.078, 0.078, 0.02, 16, 0.05, 0.04, 0.052, materials.glass, Math.PI / 2, 0, 0.25);
    chassis.add(irGroup);
    addCylinder(chassis, 0.075, 0.068, 0.14, 12, 0.96, 1.48, 1.88, materials.oliveDark, Math.PI / 2);

    const antennaBase = new THREE.Group();
    antennaBase.position.set(1.24, 1.18, 1.82);
    addCylinder(antennaBase, 0.065, 0.09, 0.12, 12, 0, 0.06, 0, materials.olive);
    addCylinder(antennaBase, 0.04, 0.055, 0.10, 10, 0, 0.16, 0, materials.steel);
    addCylinder(antennaBase, 0.048, 0.048, 0.14, 10, 0, 0.27, 0, materials.gunmetal);
    addCylinder(antennaBase, 0.005, 0.014, 2.35, 6, 0, 1.515, 0, materials.steel);
    chassis.add(antennaBase);

    const rearRack = new THREE.Group();
    rearRack.position.set(0, 1.54, -2.65);
    [-1.08, 1.08].forEach(x => {
      addCylinder(rearRack, 0.018, 0.018, 0.56, 8, x, 0.06, -0.18, materials.olive, Math.PI / 2);
      addCylinder(rearRack, 0.018, 0.018, 0.20, 8, x, 0.02, -0.44, materials.olive);
    });
    addCylinder(rearRack, 0.02, 0.02, 2.20, 8, 0, 0.06, -0.44, materials.olive, 0, 0, Math.PI / 2);
    addCylinder(rearRack, 0.018, 0.018, 2.20, 8, 0, 0.02, -0.14, materials.olive, 0, 0, Math.PI / 2);
    addBox(rearRack, 1.25, 0.10, 0.58, 0, -0.02, 0.18, materials.oliveDark);
    for (let x = -0.5; x <= 0.5; x += 0.16) {
      addBox(rearRack, 0.04, 0.04, 0.50, x, 0.04, 0.18, materials.gunmetal);
    }
    chassis.add(rearRack);
    [-0.74, 0.74].forEach(x => {
      addBox(chassis, 0.14, 0.12, 0.12, x, 0.96, -3.02, materials.steel);
    });

    const turretBase = new THREE.Group();
    turretBase.name = 'strela10_turret_base';
    turretBase.position.set(0, 1.65, -0.34);
    chassis.add(turretBase);
    const turretYaw = new THREE.Group();
    turretYaw.name = 'strela10_turret_yaw';
    turretBase.add(turretYaw);
    addCylinder(turretYaw, 0.78, 0.84, 0.12, 24, 0, 0.06, 0, materials.oliveDark);
    addBox(turretYaw, 0.94, 0.24, 0.86, 0, 0.20, -0.06, materials.olive);
    addBox(turretYaw, 0.12, 0.36, 0.56, 0.46, 0.34, -0.18, materials.oliveDark, 0.12);
    addBox(turretYaw, 0.12, 0.36, 0.56, -0.46, 0.34, -0.18, materials.oliveDark, 0.12);
    addBox(turretYaw, 0.74, 0.26, 0.26, 0, 0.36, -0.36, materials.olive);

    const shield = new THREE.Group();
    shield.position.set(0, 0.34, 0.42);
    shield.rotation.x = -0.38;
    addBox(shield, 0.78, 0.62, 0.045, 0, 0.18, 0, materials.oliveDark);
    addBox(shield, 0.68, 0.52, 0.052, 0, 0.19, 0.005, materials.glass);
    addBox(shield, 0.032, 0.58, 0.06, 0.02, 0.18, 0.01, materials.oliveDark, 0, 0, 0.14);
    addBox(shield, 0.025, 0.56, 0.06, -0.18, 0.18, 0.01, materials.gunmetal);
    addBox(shield, 0.035, 0.54, 0.07, 0.37, 0.18, 0.01, materials.olive);
    addBox(shield, 0.035, 0.54, 0.07, -0.37, 0.18, 0.01, materials.olive);
    turretYaw.add(shield);

    addBox(turretYaw, 0.52, 0.88, 0.42, 0, 0.68, -0.12, materials.olive);
    addBox(turretYaw, 0.46, 0.76, 0.06, 0, 0.72, 0.09, materials.oliveDark);
    addBox(turretYaw, 0.28, 0.22, 0.04, 0, 0.72, 0.125, materials.oliveLight);
    addCylinder(turretYaw, 0.065, 0.065, 0.52, 12, 0, 1.06, -0.10, materials.steel, 0, 0, Math.PI / 2);
    addCylinder(turretYaw, 0.042, 0.052, 0.62, 10, 0, 0.60, -0.38, materials.gunmetal, -0.22);
    addCylinder(turretYaw, 0.026, 0.026, 0.46, 10, 0, 0.86, -0.30, materials.steel, -0.22);

    const turretPitch = new THREE.Group();
    turretPitch.name = 'strela10_launcher_pitch';
    turretPitch.position.set(0, 1.12, -0.02);
    turretYaw.add(turretPitch);
    addBox(turretPitch, 2.08, 0.12, 0.26, 0, -0.14, -0.06, materials.oliveDark);
    addBox(turretPitch, 0.56, 0.22, 0.34, 0, -0.08, -0.06, materials.olive);
    [-0.75, 0.75].forEach(x => {
      addBox(turretPitch, 0.68, 0.10, 0.52, x, -0.12, 0.02, materials.olive);
      addCylinder(turretPitch, 0.022, 0.022, 0.42, 8, x, -0.12, 0.28, materials.gunmetal, 0, 0, Math.PI / 2);
    });
    const dishGroup = new THREE.Group();
    dishGroup.position.set(0, 0.18, 0.68);
    const dishPoints = [];
    for (let i = 0; i <= 10; i++) {
      const ratio = i / 10;
      dishPoints.push(new THREE.Vector2((ratio * 0.32), -0.06 * (1 - ratio * ratio)));
    }
    const dishMesh = new THREE.Mesh(
      new THREE.LatheGeometry(dishPoints, 28),
      materials.radar
    );
    dishMesh.rotation.x = Math.PI / 2;
    dishMesh.castShadow = true;
    dishMesh.receiveShadow = true;
    dishGroup.add(dishMesh);
    addCylinder(dishGroup, 0.09, 0.14, 0.22, 12, 0, 0, -0.15, materials.oliveDark, Math.PI / 2);
    addBox(dishGroup, 0.08, 0.12, 0.72, 0, -0.10, -0.44, materials.oliveDark);
    addBox(dishGroup, 0.54, 0.014, 0.02, 0, 0, 0.005, materials.oliveDark);
    addBox(dishGroup, 0.014, 0.54, 0.02, 0, 0, 0.005, materials.oliveDark);
    const radarAntenna = new THREE.Group();
    radarAntenna.position.set(-0.08, 0.28, -0.12);
    addCylinder(radarAntenna, 0.018, 0.028, 0.12, 8, 0, 0.06, 0, materials.gunmetal);
    addCylinder(radarAntenna, 0.004, 0.010, 1.35, 6, 0, 0.78, 0, materials.steel);
    dishGroup.add(radarAntenna);
    turretPitch.add(dishGroup);
    addBox(turretPitch, 0.36, 0.035, 0.42, -0.58, 0.24, 0.32, materials.olive);
    addBox(turretPitch, 0.22, 0.055, 0.24, -0.58, 0.21, 0.22, materials.oliveDark);

    const sightGroup = new THREE.Group();
    sightGroup.name = 'strela10_sight';
    sightGroup.position.set(0, 0.25, 0.44);
    sightGroup.rotation.y = Math.PI;
    turretPitch.add(sightGroup);

    const cameraMount = new THREE.Group();
    cameraMount.name = 'strela10_sight_camera_mount';
    cameraMount.position.set(0, 0.44, 1.48);
    cameraMount.rotation.y = Math.PI;
    turretPitch.add(cameraMount);

    const missileTemplate = createMissileMesh();
    const tubes = [];
    const canisterPositions = [
      { x: 0.94, outer: 1 }, { x: -0.94, outer: -1 },
      { x: 0.58, outer: 0 }, { x: -0.58, outer: 0 }
    ];

    canisterPositions.forEach((config, index) => {
      const group = new THREE.Group();
      group.name = 'strela10_canister_' + (index + 1);
      group.position.set(config.x, 0.06, 0.10);
      const width = 0.29;
      const height = 0.29;
      const length = 2.28;
      addBox(group, width - 0.03, height - 0.03, length, 0, 0, 0, materials.olive);
      addBox(group, width + 0.025, height + 0.025, 0.10, 0, 0, length / 2 - 0.04, materials.oliveDark);
      addBox(group, width + 0.025, height + 0.025, 0.12, 0, 0, -length / 2 + 0.05, materials.oliveDark);
      addBox(group, width - 0.08, height - 0.08, 0.02, 0, 0, -length / 2 - 0.006, materials.gunmetal);
      if (config.outer) {
        const railX = config.outer * (width / 2 + 0.015);
        addBox(group, 0.028, 0.038, length - 0.18, railX, height / 2 - 0.018, 0, materials.oliveLight);
        addBox(group, 0.028, 0.038, length - 0.18, railX, -height / 2 + 0.018, 0, materials.oliveLight);
        for (let z = -0.92; z <= 0.92; z += 0.23) {
          addBox(group, 0.030, height - 0.02, 0.042, railX, 0, z, materials.oliveDark);
        }
        addBox(group, 0.008, height - 0.10, length - 0.28,
          config.outer * (width / 2 - 0.008), 0, 0, materials.gunmetal);
      }
      for (let z = -0.84; z <= 0.84; z += 0.28) {
        addBox(group, width + 0.01, 0.028, 0.04, 0, -height / 2 - 0.006, z, materials.oliveDark);
      }
      addBox(group, 0.06, 0.026, length - 0.16, 0, height / 2 + 0.008, 0, materials.oliveLight);

      const cap = addBox(group, width - 0.01, height - 0.01, 0.032, 0, 0, length / 2 + 0.016, materials.cap);
      turretPitch.add(group);
      tubes.push({
        index,
        name: '9М37М ' + (index + 1),
        group,
        cap,
        loaded: true,
        muzzleLocal: new THREE.Vector3(0, 0, length / 2 - 0.10),
        exhaustLocal: new THREE.Vector3(0, 0, -length / 2 - 0.08)
      });
    });

    const muzzleLight = new THREE.PointLight(0xff9c38, 0, 18, 1.6);
    muzzleLight.position.set(0, 0.2, 1.1);
    turretPitch.add(muzzleLight);

    const activeMissiles = [];
    const smokeParticles = [];
    const ejectedCaps = [];
    const forward = new THREE.Vector3(0, 0, 1);
    const guidanceDirection = new THREE.Vector3();
    const worldPosition = new THREE.Vector3();
    const worldQuaternion = new THREE.Quaternion();
    const worldUp = new THREE.Vector3(0, 1, 0);

    function spawnSmoke(position, velocity, size, life) {
      const material = new THREE.SpriteMaterial({
        map: materials.smoke,
        color: 0xdcd8cd,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(material);
      sprite.position.copy(position);
      sprite.scale.setScalar(size);
      PVO.scene.add(sprite);
      smokeParticles.push({ sprite, velocity: velocity.clone(), age: 0, life, startSize: size });
    }

    function fireTube(index, fxOptions) {
      const tube = tubes[index];
      if (!tube || !tube.loaded) return false;
      const fireOptions = fxOptions || {};
      const fxRoot = fireOptions.fxRoot || PVO.scene;
      root.updateMatrixWorld(true);
      tube.group.updateMatrixWorld(true);
      tube.group.getWorldQuaternion(worldQuaternion);
      tube.group.localToWorld(worldPosition.copy(tube.muzzleLocal));
      const startPosition = worldPosition.clone();

      tube.loaded = false;
      tube.cap.visible = false;
      muzzleLight.intensity = 10;

      const launchedMissile = missileTemplate.clone(true);
      const direction = forward.clone().applyQuaternion(worldQuaternion).normalize();
      launchedMissile.position.copy(startPosition);
      launchedMissile.quaternion.setFromUnitVectors(forward, direction);
      fxRoot.add(launchedMissile);

      const missile = {
        mesh: launchedMissile,
        pos: startPosition.clone(),
        prevPos: startPosition.clone(),
        dir: direction,
        speed: 5,
        age: 0,
        maxAge: Number.isFinite(fireOptions.maxFlightSeconds) ? fireOptions.maxFlightSeconds : 10,
        turnRate: Number.isFinite(fireOptions.turnRate) ? fireOptions.turnRate : 3,
        guidanceTarget: fireOptions.guidanceTarget,
        fxRoot,
        smokeAcc: 0
      };
      activeMissiles.push(missile);

      const cap = tube.cap.clone();
      cap.position.copy(tube.cap.getWorldPosition(new THREE.Vector3()));
      cap.quaternion.copy(worldQuaternion);
      fxRoot.add(cap);
      const capVelocity = direction.clone().multiplyScalar(5).addScaledVector(worldUp, 2.5);
      ejectedCaps.push({ mesh: cap, velocity: capVelocity, age: 0 });

      tube.group.localToWorld(worldPosition.copy(tube.exhaustLocal));
      for (let i = 0; i < 16; i++) {
        spawnSmoke(
          worldPosition,
          direction.clone().multiplyScalar(-1 - Math.random() * 2)
            .add(new THREE.Vector3((Math.random() - 0.5) * 1.6, Math.random() * 2, (Math.random() - 0.5) * 1.6)),
          0.3 + Math.random() * 0.3,
          0.6 + Math.random() * 0.6
        );
      }
      for (let i = 0; i < 8; i++) {
        spawnSmoke(
          startPosition,
          direction.clone().multiplyScalar(1 + Math.random() * 2)
            .add(new THREE.Vector3((Math.random() - 0.5) * 1.8, Math.random() * 2, (Math.random() - 0.5) * 1.8)),
          0.2 + Math.random() * 0.22,
          0.6 + Math.random() * 0.7
        );
      }

      if (typeof fireOptions.onMissile === 'function') fireOptions.onMissile(missile);
      if (typeof fireOptions.onFire === 'function') fireOptions.onFire();
      return true;
    }

    function updateFX(dt) {
      const delta = Math.min(Math.max(0, dt || 0), 0.05);
      muzzleLight.intensity = Math.max(0, muzzleLight.intensity - delta * 40);
      for (let i = activeMissiles.length - 1; i >= 0; i--) {
        const missile = activeMissiles[i];
        missile.age += delta;
        missile.prevPos.copy(missile.pos);
        missile.speed = Math.min(68, missile.speed + (missile.age < 0.08 ? 22 : 62) * delta);
        if (typeof missile.guidanceTarget === 'function' && missile.turnRate > 0) {
          const target = missile.guidanceTarget(missile);
          if (target && target.isVector3 && Number.isFinite(target.x) &&
              Number.isFinite(target.y) && Number.isFinite(target.z)) {
            guidanceDirection.subVectors(target, missile.pos);
            if (guidanceDirection.lengthSq() > 0.0001) {
              missile.dir.lerp(guidanceDirection.normalize(), 1 - Math.exp(-missile.turnRate * delta)).normalize();
            }
          }
        }
        missile.pos.addScaledVector(missile.dir, missile.speed * delta);
        missile.mesh.position.copy(missile.pos);
        missile.mesh.quaternion.setFromUnitVectors(forward, missile.dir);
        missile.smokeAcc += delta;
        if (missile.smokeAcc >= 0.035 && missile.age < 2.5) {
          missile.smokeAcc = 0;
          const tail = missile.pos.clone().addScaledVector(missile.dir, -0.9);
          spawnSmoke(tail, new THREE.Vector3(
            (Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8
          ), 0.18, 1.25);
        }
        if (missile.age >= missile.maxAge) {
          if (missile.mesh.parent) missile.mesh.parent.remove(missile.mesh);
          activeMissiles.splice(i, 1);
        }
      }

      for (let i = smokeParticles.length - 1; i >= 0; i--) {
        const particle = smokeParticles[i];
        particle.age += delta;
        particle.velocity.multiplyScalar(Math.max(0, 1 - delta * 1.85));
        particle.velocity.y += 0.55 * delta;
        particle.sprite.position.addScaledVector(particle.velocity, delta);
        const progress = Math.min(1, particle.age / particle.life);
        particle.sprite.scale.setScalar(particle.startSize * (1 + progress * 4));
        particle.sprite.material.opacity = 0.72 * (1 - progress);
        if (particle.age >= particle.life) {
          if (particle.sprite.parent) particle.sprite.parent.remove(particle.sprite);
          particle.sprite.material.dispose();
          smokeParticles.splice(i, 1);
        }
      }

      for (let i = ejectedCaps.length - 1; i >= 0; i--) {
        const cap = ejectedCaps[i];
        cap.age += delta;
        cap.velocity.y -= 9.8 * delta;
        cap.mesh.position.addScaledVector(cap.velocity, delta);
        cap.mesh.rotation.x += delta * 3;
        if (cap.age > 2.5) {
          if (cap.mesh.parent) cap.mesh.parent.remove(cap.mesh);
          ejectedCaps.splice(i, 1);
        }
      }
    }

    function resetAll(loadedCount) {
      const count = Number.isFinite(loadedCount) ? loadedCount : tubes.length;
      activeMissiles.forEach(missile => {
        if (missile.mesh.parent) missile.mesh.parent.remove(missile.mesh);
      });
      activeMissiles.length = 0;
      smokeParticles.forEach(particle => {
        if (particle.sprite.parent) particle.sprite.parent.remove(particle.sprite);
        particle.sprite.material.dispose();
      });
      smokeParticles.length = 0;
      ejectedCaps.forEach(cap => {
        if (cap.mesh.parent) cap.mesh.parent.remove(cap.mesh);
      });
      ejectedCaps.length = 0;
      tubes.forEach((tube, index) => {
        tube.loaded = index < Math.max(0, Math.min(tubes.length, Math.floor(count)));
        tube.cap.visible = tube.loaded;
      });
      muzzleLight.intensity = 0;
    }

    const collisionMin = new THREE.Vector3(-1.6, 0, -3.1);
    const collisionMax = new THREE.Vector3(1.6, 1.95, 3.1);
    const localPosition = new THREE.Vector3();
    const closestPoint = new THREE.Vector3();
    const collisionDelta = new THREE.Vector3();
    const worldQuaternionForCollision = new THREE.Quaternion();
    function resolveCollision(position, radius) {
      root.updateMatrixWorld(true);
      localPosition.copy(position);
      root.worldToLocal(localPosition);
      closestPoint.set(
        THREE.MathUtils.clamp(localPosition.x, collisionMin.x, collisionMax.x),
        THREE.MathUtils.clamp(localPosition.y, collisionMin.y, collisionMax.y),
        THREE.MathUtils.clamp(localPosition.z, collisionMin.z, collisionMax.z)
      );
      collisionDelta.subVectors(localPosition, closestPoint);
      const distance = collisionDelta.length();
      if (distance >= radius) {
        return { hit: false, part: null, penetration: 0, normal: new THREE.Vector3() };
      }

      let penetration = radius - distance;
      if (distance > 1e-6) {
        collisionDelta.divideScalar(distance);
      } else {
        const faceDistances = [
          Math.abs(localPosition.x - collisionMin.x),
          Math.abs(collisionMax.x - localPosition.x),
          Math.abs(localPosition.y - collisionMin.y),
          Math.abs(collisionMax.y - localPosition.y),
          Math.abs(localPosition.z - collisionMin.z),
          Math.abs(collisionMax.z - localPosition.z)
        ];
        const nearestFace = faceDistances.indexOf(Math.min(...faceDistances));
        collisionDelta.set(
          nearestFace === 0 ? -1 : nearestFace === 1 ? 1 : 0,
          nearestFace === 2 ? -1 : nearestFace === 3 ? 1 : 0,
          nearestFace === 4 ? -1 : nearestFace === 5 ? 1 : 0
        );
        penetration = radius + faceDistances[nearestFace];
      }

      root.getWorldQuaternion(worldQuaternionForCollision);
      const normal = collisionDelta.clone().applyQuaternion(worldQuaternionForCollision).normalize();
      position.addScaledVector(normal, penetration);
      return { hit: true, part: 'chassis', penetration, normal };
    }

    root.userData.resolveCollision = resolveCollision;
    root.userData.turret = { base: turretBase, yaw: turretYaw, pitch: turretPitch };
    return {
      group: root,
      materials,
      driveHeadingOffset: Math.PI,
      turretBase,
      turretYaw,
      turretPitch,
      gunGroup: turretPitch,
      barrelAssemblies: [],
      muzzleFlashMeshes: [],
      muzzleLocalPositions: [],
      ammoBeltLinks: [],
      muzzleLight,
      brassMat: materials.steel,
      sightGroup,
      cameraMount,
      tubes,
      fireTube,
      updateTracks,
      advanceTracks,
      updateSuspension,
      getActiveMissiles: () => activeMissiles,
      updateFX,
      resetAll
    };
  };
})(window.PVO);
