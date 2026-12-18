window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  PVO.createPickupModel3 = function (options) {
    const { scene, baseHeight = 0 } = options || {};
    const textureCache = PVO._pickupModel3Textures || (PVO._pickupModel3Textures = {});
    const textureScale = PVO.isTouchDevice ? 0.5 : 1;
    const detailScale = PVO.isTouchDevice ? 0.25 : 1;

    function mkCanvas(w, h) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * textureScale));
      c.height = Math.max(1, Math.round(h * textureScale));
      const ctx = c.getContext('2d');
      if (textureScale !== 1) ctx.scale(textureScale, textureScale);
      return { c, ctx };
    }

    function markTextureSRGB(texture) {
      if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
      else if (THREE.sRGBEncoding !== undefined) texture.encoding = THREE.sRGBEncoding;
      return texture;
    }

    function createMetallicFlakeTextures() {
      const { c: dC, ctx: d } = mkCanvas(512, 512);
      const { c: rC, ctx: r } = mkCanvas(512, 512);
      d.fillStyle = '#7d8790';
      d.fillRect(0, 0, 512, 512);
      r.fillStyle = '#383838';
      r.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 18000 * detailScale; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        d.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(18,24,32,0.045)';
        d.fillRect(x, y, 1.5, 1.5);
        r.fillStyle = i % 2 === 0 ? 'rgba(95,95,95,0.2)' : 'rgba(35,35,35,0.2)';
        r.fillRect(x, y, 2, 2);
      }
      const map = new THREE.CanvasTexture(dC);
      markTextureSRGB(map);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(4, 4);
      const rough = new THREE.CanvasTexture(rC);
      rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
      rough.repeat.set(4, 4);
      return { map, rough };
    }

    function createPeugeotBadgeTexture() {
      const { c, ctx } = mkCanvas(256, 256);
      ctx.clearRect(0, 0, 256, 256);

      ctx.beginPath();
      ctx.moveTo(42, 26);
      ctx.lineTo(214, 26);
      ctx.lineTo(214, 152);
      ctx.quadraticCurveTo(214, 212, 128, 238);
      ctx.quadraticCurveTo(42, 212, 42, 152);
      ctx.closePath();

      const bg = ctx.createLinearGradient(0, 20, 0, 238);
      bg.addColorStop(0, '#1e242d');
      bg.addColorStop(0.5, '#0b0e14');
      bg.addColorStop(1, '#1a2028');
      ctx.fillStyle = bg;
      ctx.fill();

      ctx.lineWidth = 10;
      ctx.strokeStyle = '#e5edf6';
      ctx.stroke();

      ctx.fillStyle = '#e8eff7';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PEUGEOT', 128, 66);

      ctx.fillStyle = '#eef4fb';
      ctx.beginPath();
      ctx.moveTo(128, 86);
      ctx.lineTo(168, 102);
      ctx.lineTo(176, 134);
      ctx.lineTo(156, 156);
      ctx.lineTo(164, 186);
      ctx.lineTo(128, 204);
      ctx.lineTo(92, 184);
      ctx.lineTo(100, 154);
      ctx.lineTo(82, 132);
      ctx.lineTo(94, 98);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0e131b';
      ctx.beginPath();
      ctx.moveTo(116, 126);
      ctx.lineTo(148, 124);
      ctx.lineTo(136, 146);
      ctx.closePath();
      ctx.fill();

      const tex = new THREE.CanvasTexture(c);
      markTextureSRGB(tex);
      return tex;
    }

    function createLicensePlateTexture(text = 'LANDTREK') {
      const { c, ctx } = mkCanvas(512, 112);
      ctx.fillStyle = '#f2f5f8';
      ctx.fillRect(0, 0, 512, 112);

      ctx.strokeStyle = '#181c22';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 502, 102);

      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(10, 10, 56, 92);
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(38 + Math.cos(a) * 14, 42 + Math.sin(a) * 14, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('F', 38, 88);

      ctx.fillStyle = '#11161d';
      ctx.font = 'bold 58px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 286, 59);

      const tex = new THREE.CanvasTexture(c);
      markTextureSRGB(tex);
      return tex;
    }

    function createTireLatheTextures() {
      const { c: dC, ctx: d } = mkCanvas(1024, 512);
      const { c: bC, ctx: b } = mkCanvas(1024, 512);

      d.fillStyle = '#1b1d20';
      d.fillRect(0, 0, 1024, 512);
      b.fillStyle = '#383838';
      b.fillRect(0, 0, 1024, 512);

      const sideDust = d.createLinearGradient(0, 0, 0, 512);
      sideDust.addColorStop(0.00, '#1e2024');
      sideDust.addColorStop(0.18, '#26282b');
      sideDust.addColorStop(0.27, '#4c493c');
      sideDust.addColorStop(0.50, '#2a2c2b');
      sideDust.addColorStop(0.73, '#4c493c');
      sideDust.addColorStop(0.82, '#26282b');
      sideDust.addColorStop(1.00, '#1e2024');
      d.fillStyle = sideDust;
      d.fillRect(0, 0, 1024, 512);

      for (let i = 0; i < 64; i++) {
        const x = (i / 64) * 1024;
        d.fillStyle = 'rgba(10,12,15,0.45)';
        d.fillRect(x, 82, 4, 42);
        d.fillRect(x, 388, 4, 42);
        b.fillStyle = '#999999';
        b.fillRect(x, 82, 4, 42);
        b.fillRect(x, 388, 4, 42);
      }

      const cols = 42;
      const cw = 1024 / cols;
      const bands = [
        { y: 138, h: 48, skew: 7 },
        { y: 196, h: 52, skew: -5 },
        { y: 264, h: 52, skew: 5 },
        { y: 326, h: 48, skew: -7 }
      ];
      for (let i = 0; i < cols; i++) {
        const x = i * cw;
        const off = (i % 2) * 4;
        bands.forEach((bd) => {
          const drawLug = (ctx, fill) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.moveTo(x + 2, bd.y);
            ctx.lineTo(x + cw - 3, bd.y + bd.skew);
            ctx.lineTo(x + cw - 3 - off * 0.4, bd.y + bd.h + bd.skew);
            ctx.lineTo(x + 2 - off * 0.4, bd.y + bd.h);
            ctx.closePath();
            ctx.fill();
          };
          drawLug(d, '#202327');
          drawLug(b, '#efefef');
        });
      }

      for (let i = 0; i < 4500 * detailScale; i++) {
        const x = Math.random() * 1024;
        const y = 128 + Math.random() * 256;
        d.fillStyle = 'rgba(155, 145, 118, 0.14)';
        d.fillRect(x, y, 2, 2);
      }

      const map = new THREE.CanvasTexture(dC);
      markTextureSRGB(map);
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.ClampToEdgeWrapping;
      const bump = new THREE.CanvasTexture(bC);
      bump.wrapS = THREE.RepeatWrapping;
      bump.wrapT = THREE.ClampToEdgeWrapping;
      return { map, bump };
    }

    function createBedlinerTextures() {
      const { c: dC, ctx: d } = mkCanvas(512, 512);
      const { c: bC, ctx: b } = mkCanvas(512, 512);
      d.fillStyle = '#171a1e';
      d.fillRect(0, 0, 512, 512);
      b.fillStyle = '#383838';
      b.fillRect(0, 0, 512, 512);
      for (let x = 0; x < 512; x += 22) {
        d.fillStyle = '#252930';
        d.fillRect(x + 4, 0, 11, 512);
        b.fillStyle = '#e5e5e5';
        b.fillRect(x + 4, 0, 11, 512);
      }
      const map = new THREE.CanvasTexture(dC);
      markTextureSRGB(map);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      const bump = new THREE.CanvasTexture(bC);
      bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
      return { map, bump };
    }

    function createInstrumentClusterTexture() {
      const { c, ctx } = mkCanvas(512, 224);
      ctx.fillStyle = '#090d14';
      ctx.fillRect(0, 0, 512, 224);

      const drawGauge = (cx, cy, r, maxVal, steps, redStart, needleFrac, label, unit) => {
        const grd = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
        grd.addColorStop(0, '#121a28');
        grd.addColorStop(0.86, '#0b1019');
        grd.addColorStop(1, '#2a374b');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 2, Math.PI * 0.72, Math.PI * 2.28);
        ctx.stroke();

        const a0 = Math.PI * 0.78;
        const a1 = Math.PI * 2.22;
        for (let i = 0; i <= steps * 4; i++) {
          const frac = i / (steps * 4);
          const ang = a0 + (a1 - a0) * frac;
          const isMajor = i % 4 === 0;
          const isRed = frac >= redStart;
          const rIn = isMajor ? r - 18 : r - 11;
          ctx.strokeStyle = isRed ? '#ef4444' : (isMajor ? '#f8fafc' : '#94a3b8');
          ctx.lineWidth = isMajor ? 2.6 : 1.3;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
          ctx.lineTo(cx + Math.cos(ang) * (r - 5), cy + Math.sin(ang) * (r - 5));
          ctx.stroke();

          if (isMajor) {
            const val = Math.round((i / (steps * 4)) * maxVal);
            ctx.fillStyle = isRed ? '#fca5a5' : '#e2e8f0';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(val), cx + Math.cos(ang) * (r - 30), cy + Math.sin(ang) * (r - 30));
          }
        }

        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, cx, cy + 28);
        ctx.fillStyle = '#64748b';
        ctx.font = '9px sans-serif';
        ctx.fillText(unit, cx, cy + 40);

        const nAng = a0 + (a1 - a0) * needleFrac;
        ctx.strokeStyle = '#ff3b30';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(nAng) * 12, cy - Math.sin(nAng) * 12);
        ctx.lineTo(cx + Math.cos(nAng) * (r - 16), cy + Math.sin(nAng) * (r - 16));
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      };

      drawGauge(110, 114, 86, 7, 7, 0.80, 0.13, 'RPM', 'x1000');
      drawGauge(402, 114, 86, 200, 10, 0.90, 0.02, 'KM/H', 'SPEED');

      ctx.fillStyle = '#0e1726';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.fillRect(204, 34, 104, 156);
      ctx.strokeRect(204, 34, 104, 156);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('14:30', 214, 54);
      ctx.textAlign = 'right';
      ctx.fillText('22°C', 298, 54);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('0', 256, 104);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('KM/H', 256, 120);

      ctx.fillStyle = '#2563eb';
      ctx.fillRect(236, 130, 40, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('P', 256, 146);

      ctx.fillStyle = '#475569';
      ctx.fillRect(214, 166, 84, 6);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(214, 166, 62, 6);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px sans-serif';
      ctx.fillText('ODO 14 820 km', 256, 184);

      const tex = new THREE.CanvasTexture(c);
      markTextureSRGB(tex);
      return tex;
    }

    function createInfotainmentTexture() {
      const { c, ctx } = mkCanvas(512, 256);
      ctx.fillStyle = '#0d1522';
      ctx.fillRect(0, 0, 512, 256);

      ctx.fillStyle = '#162235';
      ctx.fillRect(0, 0, 512, 34);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('14:30', 18, 22);
      ctx.fillStyle = '#93c5fd';
      ctx.fillText('PEUGEOT i-CONNECT', 175, 22);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('4G  BT', 442, 22);

      ctx.fillStyle = '#13263a';
      ctx.fillRect(14, 46, 290, 156);
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(14, 65 + i * 26);
        ctx.lineTo(304, 52 + i * 26);
        ctx.stroke();
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(60, 200);
      ctx.lineTo(135, 135);
      ctx.lineTo(225, 118);
      ctx.lineTo(275, 58);
      ctx.stroke();
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.moveTo(135, 122);
      ctx.lineTo(147, 145);
      ctx.lineTo(123, 145);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#172334';
      ctx.fillRect(318, 46, 180, 156);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('FM 102.5 MHz', 336, 82);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px sans-serif';
      ctx.fillText('Stereo Audio', 336, 106);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(336, 134, 144, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('◀   ❚❚   ▶', 358, 178);

      ctx.fillStyle = '#111b2b';
      ctx.fillRect(0, 212, 512, 44);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('21.5°', 22, 240);
      ctx.fillText('21.5°', 442, 240);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('AUTO   •   A/C   •   NAV   •   MEDIA', 128, 239);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }



    const flakeTex = textureCache.flake || (textureCache.flake = createMetallicFlakeTextures());
    const paintMat = new THREE.MeshPhysicalMaterial({
      map: flakeTex.map,
      roughnessMap: flakeTex.rough,
      color: 0xd7dce1,
      metalness: 0.22,
      roughness: 0.38,
      clearcoat: 0.78,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.75,
      side: THREE.DoubleSide
    });

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xf0f5fa,
      metalness: 0.42,
      roughness: 0.24,
      envMapIntensity: 0.8
    });

    const satinAlloyMat = new THREE.MeshStandardMaterial({
      color: 0xdce3ec,
      metalness: 0.48,
      roughness: 0.32,
      envMapIntensity: 0.75
    });

    const darkAlloyMat = new THREE.MeshStandardMaterial({
      color: 0x262c34,
      metalness: 0.72,
      roughness: 0.32
    });

    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x363d45,
      metalness: 0.84,
      roughness: 0.36
    });

    const blackTrimMat = new THREE.MeshStandardMaterial({
      color: 0x16191e,
      metalness: 0.16,
      roughness: 0.52,
      side: THREE.DoubleSide
    });

    const glossBlackMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c0f14,
      metalness: 0.16,
      roughness: 0.12,
      clearcoat: 0.95,
      side: THREE.DoubleSide
    });

    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x181a1e,
      metalness: 0.05,
      roughness: 0.85
    });

    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x13161a,
      metalness: 0.36,
      roughness: 0.78
    });

    const frontGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x8bb6d4,
      metalness: 0.08,
      roughness: 0.05,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.55,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const rearTintGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1722,
      metalness: 0.14,
      roughness: 0.05,
      transparent: true,
      opacity: 0.74,
      clearcoat: 1.0,
      envMapIntensity: 1.55,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const interiorMat = new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.84, metalness: 0.06 });
    const dashSoftMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide });
    const seatFabricMat = new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.90, metalness: 0.03 });
    const leatherWheelMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.45, metalness: 0.10 });
    const headlinerMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.92, metalness: 0.02 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.96, metalness: 0.02 });

    const clusterTex = textureCache.cluster || (textureCache.cluster = createInstrumentClusterTexture());
    const clusterMat = new THREE.MeshStandardMaterial({
      map: clusterTex,
      emissiveMap: clusterTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.05
    });

    const screenTex = textureCache.screen || (textureCache.screen = createInfotainmentTexture());
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.82,
      roughness: 0.10,
      metalness: 0.08
    });

    const badgeTex = textureCache.badge || (textureCache.badge = createPeugeotBadgeTexture());
    const badgeMat = new THREE.MeshStandardMaterial({
      map: badgeTex,
      transparent: true,
      roughness: 0.25,
      metalness: 0.45
    });

    const plateTex = textureCache.plate || (textureCache.plate = createLicensePlateTexture('LANDTREK'));
    const plateMat = new THREE.MeshStandardMaterial({
      map: plateTex,
      roughness: 0.35,
      metalness: 0.18
    });

    const bedTex = textureCache.bedliner || (textureCache.bedliner = createBedlinerTextures());
    const bedlinerMat = new THREE.MeshStandardMaterial({
      map: bedTex.map,
      bumpMap: bedTex.bump,
      bumpScale: 0.018,
      roughness: 0.72,
      metalness: 0.08
    });

    const tireTex = textureCache.tires || (textureCache.tires = createTireLatheTextures());
    const tireMat = new THREE.MeshStandardMaterial({
      map: tireTex.map,
      bumpMap: tireTex.bump,
      bumpScale: 0.032,
      roughness: 0.84,
      metalness: 0.04
    });

    const headHousingMat = new THREE.MeshPhysicalMaterial({
      color: 0x12161d,
      metalness: 0.55,
      roughness: 0.24,
      clearcoat: 0.8,
      side: THREE.DoubleSide
    });

    const headProjMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f2ff,
      emissive: 0xcbe4ff,
      emissiveIntensity: 0.48,
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1.0
    });

    const drlMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe6f3ff,
      emissiveIntensity: 1.45,
      roughness: 0.12,
      metalness: 0.05
    });

    const fogLensMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfeafa,
      emissive: 0xcce0ff,
      emissiveIntensity: 0.28,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 1.0
    });

    const amberSignalMat = new THREE.MeshStandardMaterial({
      color: 0xff9d1c,
      emissive: 0xd96b00,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.15,
      side: THREE.DoubleSide
    });

    const headLensGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      metalness: 0.06,
      roughness: 0.04,
      transparent: true,
      opacity: 0.26,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.8,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const tailHousingMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a080a,
      metalness: 0.35,
      roughness: 0.25,
      clearcoat: 0.8,
      side: THREE.DoubleSide
    });

    const tailRedMat = new THREE.MeshPhysicalMaterial({
      color: 0xaa1114,
      emissive: 0x5c0507,
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.22,
      clearcoat: 1.0,
      side: THREE.DoubleSide
    });

    const tailLedBarMat = new THREE.MeshStandardMaterial({
      color: 0xff3b3b,
      emissive: 0xff1616,
      emissiveIntensity: 1.35,
      roughness: 0.12,
      side: THREE.DoubleSide
    });

    const tailClearMat = new THREE.MeshPhysicalMaterial({
      color: 0xdce4ee,
      metalness: 0.55,
      roughness: 0.14,
      clearcoat: 1.0,
      side: THREE.DoubleSide
    });

    const tailOuterLensMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff0f0,
      metalness: 0.06,
      roughness: 0.04,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.7,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const brakeDiscMat = new THREE.MeshStandardMaterial({ color: 0xa2aab4, metalness: 0.86, roughness: 0.32 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0x565e68, metalness: 0.62, roughness: 0.38 });



    const truckRoot = new THREE.Group();
    truckRoot.name = 'pickup_landtrek';
    truckRoot.position.set(0, baseHeight, 0);
    truckRoot.rotation.y = Math.PI / 2;
    if (scene) scene.add(truckRoot);

    const FRONT_AXLE_X = 1.64;
    const REAR_AXLE_X = -1.54;
    const WHEEL_Y = 0.405;
    const WHEEL_R = 0.405;
    const ARCH_R = 0.488;
    const TRACK_Z = 0.825;

    function smoothstep(e0, e1, x) {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    }

    function beltlineY(x) {
      if (x >= 1.06) {
        const t = Math.max(0, Math.min(1, (x - 1.06) / (2.52 - 1.06)));
        return 1.255 - 0.045 * t - 0.14 * Math.pow(t, 2.7);
      }
      const t = Math.max(0, Math.min(1, (1.06 - x) / (1.06 - (-2.46))));
      return 1.255 + 0.032 * t;
    }

    function bottomEdgeY(x) {
      if (x > 2.05) {
        const t = smoothstep(2.05, 2.58, x);
        return 0.40 + 0.09 * t;
      }
      if (x < -2.02) {
        const t = smoothstep(-2.02, -2.48, x);
        return 0.42 + 0.11 * t;
      }
      return 0.39;
    }

    function planHalfWidth(x) {
      let w = 0.925;
      if (x > 1.85) {
        const t = Math.max(0, Math.min(1, (x - 1.85) / (2.58 - 1.85)));
        w -= 0.19 * Math.pow(t, 2.15);
      }
      if (x < -1.98) {
        const t = Math.max(0, Math.min(1, (-1.98 - x) / (2.48 - 1.98)));
        w -= 0.075 * Math.pow(t, 2.0);
      }
      return w;
    }

    function evalBodyZ(x, y) {
      let z = planHalfWidth(x);
      const yBelt = beltlineY(x);
      const yBot = bottomEdgeY(x);

      const tLow = smoothstep(yBot, yBot + 0.20, y);
      z -= (1 - tLow) * 0.095;

      const midNorm = (y - (yBot + 0.16)) / Math.max(0.1, (yBelt - (yBot + 0.16)));
      const midClamped = Math.max(0, Math.min(1, midNorm));
      z += Math.sin(midClamped * Math.PI) * 0.038;

      const doorMask = smoothstep(-0.85, -0.50, x) * (1 - smoothstep(0.85, 1.15, x));
      const lowerDoorBand = Math.exp(-Math.pow((y - 0.62) / 0.11, 2));
      z -= doorMask * lowerDoorBand * 0.024;

      const creaseY = yBelt - 0.145;
      const creaseBump = Math.exp(-Math.pow((y - creaseY) / 0.048, 2));
      z += creaseBump * 0.014;

      const shoulderRoll = smoothstep(yBelt - 0.14, yBelt, y);
      z -= shoulderRoll * 0.036;

      [FRONT_AXLE_X, REAR_AXLE_X].forEach((ax) => {
        const dx = x - ax;
        const dy = y - WHEEL_Y;
        const r = Math.hypot(dx, dy);
        if (r > ARCH_R - 0.03 && r < ARCH_R + 0.16 && dy > -0.04) {
          const u = (r - (ARCH_R - 0.01)) / 0.17;
          const archBell = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI);
          const archFade = smoothstep(-0.04, 0.08, dy);
          z += Math.pow(archBell, 0.85) * archFade * 0.046;
        }
      });

      if (y > yBelt) {
        const ghT = Math.max(0, Math.min(1, (y - yBelt) / (1.84 - yBelt)));
        z -= 0.195 * Math.pow(ghT, 1.48);
        if (x > 0.45) {
          z -= 0.035 * smoothstep(0.45, 1.02, x) * ghT;
        }
        if (x < -0.45) {
          z -= 0.022 * smoothstep(-0.45, -0.72, x) * ghT;
        }
      }

      return z;
    }

    function frontTopY(u) {
      const edgeMask = 1 - Math.pow(Math.abs(u), 2.4);
      return beltlineY(2.50) + (1 - u * u) * 0.048 - 0.042 * edgeMask;
    }

    function frontBotY(u) {
      return bottomEdgeY(2.50) - (1 - u * u) * 0.025;
    }

    function evalFrontX(y, z) {
      const zMax = Math.max(0.001, evalBodyZ(2.50, y));
      const u = Math.max(-1, Math.min(1, z / zMax));
      const yB = frontBotY(u);
      const yT = frontTopY(u);
      const tv = Math.max(0, Math.min(1, (y - yB) / Math.max(0.001, yT - yB)));
      const edgeFade = 1 - Math.pow(Math.abs(u), 2.25);
      const bumperLip = Math.exp(-Math.pow((tv - 0.24) / 0.24, 2)) * 0.062;
      return 2.50 + edgeFade * (0.155 + bumperLip - tv * 0.032);
    }

    function buildGridMesh(grid, material, flipWinding = false, uScale = 1, vScale = 1) {
      const rows = grid.length;
      const cols = grid[0].length;
      const positions = [];
      const uvs = [];
      const indices = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = grid[r][c];
          positions.push(p.x, p.y, p.z);
          uvs.push((c / (cols - 1)) * uScale, (r / (rows - 1)) * vScale);
        }
      }
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const a = r * cols + c;
          const b = a + 1;
          const d = (r + 1) * cols + c;
          const e = d + 1;
          if (!flipWinding) {
            indices.push(a, d, b, b, d, e);
          } else {
            indices.push(a, b, d, b, e, d);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }



    function buildSculptedBodySide(sideSign) {
      const xs = [];
      const segments = [
        [-2.48, -2.06, 12],
        [-2.06, REAR_AXLE_X - ARCH_R - 0.02, 4],
        [REAR_AXLE_X - ARCH_R - 0.02, REAR_AXLE_X + ARCH_R + 0.02, 26],
        [REAR_AXLE_X + ARCH_R + 0.02, FRONT_AXLE_X - ARCH_R - 0.02, 26],
        [FRONT_AXLE_X - ARCH_R - 0.02, FRONT_AXLE_X + ARCH_R + 0.02, 26],
        [FRONT_AXLE_X + ARCH_R + 0.02, 2.50, 14]
      ];
      segments.forEach(([x0, x1, n], idx) => {
        for (let i = (idx === 0 ? 0 : 1); i <= n; i++) {
          xs.push(x0 + (x1 - x0) * (i / n));
        }
      });

      const vSteps = 18;
      const grid = [];
      for (let v = 0; v <= vSteps; v++) {
        const row = [];
        const tv = v / vSteps;
        for (let i = 0; i < xs.length; i++) {
          const x = xs[i];
          let yLow = bottomEdgeY(x);
          [FRONT_AXLE_X, REAR_AXLE_X].forEach((ax) => {
            const dx = x - ax;
            if (Math.abs(dx) < ARCH_R) {
              const archY = WHEEL_Y + Math.sqrt(Math.max(0, ARCH_R * ARCH_R - dx * dx));
              if (archY > yLow) yLow = archY;
            }
          });
          const yTop = beltlineY(x);
          const y = yLow + (yTop - yLow) * tv;
          const z = sideSign * evalBodyZ(x, y);
          row.push(new THREE.Vector3(x, y, z));
        }
        grid.push(row);
      }

      const sideMesh = buildGridMesh(grid, paintMat, sideSign > 0, 2.5, 1.0);
      truckRoot.add(sideMesh);

      [FRONT_AXLE_X, REAR_AXLE_X].forEach((ax) => {
        const lipGrid = [];
        const aSteps = 28;
        for (let d = 0; d <= 3; d++) {
          const row = [];
          const td = d / 3;
          for (let j = 0; j <= aSteps; j++) {
            const ang = Math.PI - (j / aSteps) * Math.PI;
            const r = ARCH_R - td * 0.012;
            const x = ax + Math.cos(ang) * r;
            const y = Math.max(bottomEdgeY(x), WHEEL_Y + Math.sin(ang) * r);
            const zOut = evalBodyZ(x, y);
            const z = sideSign * (zOut - td * 0.085);
            row.push(new THREE.Vector3(x, y, z));
          }
          lipGrid.push(row);
        }
        truckRoot.add(buildGridMesh(lipGrid, paintMat, sideSign < 0));

        const well = new THREE.Mesh(
          new THREE.CylinderGeometry(ARCH_R - 0.015, ARCH_R - 0.015, 0.36, 28, 1, true, 0, Math.PI),
          chassisMat
        );
        well.rotation.x = Math.PI / 2;
        well.rotation.y = Math.PI / 2;
        well.position.set(ax, WHEEL_Y, sideSign * 0.72);
        truckRoot.add(well);
      });
    }

    buildSculptedBodySide(1);
    buildSculptedBodySide(-1);



    const hoodGrid = [];
    const hRows = 22, hCols = 28;
    for (let r = 0; r <= hRows; r++) {
      const tx = r / hRows;
      const x = 1.06 + (2.50 - 1.06) * tx;
      const yEdge = beltlineY(x);
      const zEdge = evalBodyZ(x, yEdge);
      const row = [];
      for (let c = 0; c <= hCols; c++) {
        const u = (c / hCols) * 2 - 1;
        const absU = Math.abs(u);
        const z = u * zEdge;
        const edgeMask = 1 - Math.pow(absU, 2.4);
        const crown = (1 - u * u) * (0.072 - 0.024 * tx);
        const powerDome = Math.exp(-Math.pow(absU / 0.42, 4)) * 0.024 * Math.sin(tx * Math.PI * 0.92);
        const noseDrop = Math.pow(Math.max(0, (tx - 0.72) / 0.28), 2.1) * 0.042 * edgeMask;
        const xBulge = Math.pow(tx, 1.8) * edgeMask * 0.125;
        const y = yEdge + crown + powerDome - noseDrop;
        row.push(new THREE.Vector3(x + xBulge, y, z));
      }
      hoodGrid.push(row);
    }
    truckRoot.add(buildGridMesh(hoodGrid, paintMat, false, 1.4, 1.4));

    const frontGrid = [];
    const fRows = 16, fCols = 32;
    for (let r = 0; r <= fRows; r++) {
      const tv = r / fRows;
      const row = [];
      for (let c = 0; c <= fCols; c++) {
        const u = (c / fCols) * 2 - 1;
        const yBot = frontBotY(u);
        const yTop = frontTopY(u) - 0.002;
        const y = yBot + (yTop - yBot) * tv;
        const zMax = evalBodyZ(2.50, y);
        const z = u * zMax;
        const edgeFade = 1 - Math.pow(Math.abs(u), 2.25);
        const bumperLip = Math.exp(-Math.pow((tv - 0.24) / 0.24, 2)) * 0.062;
        const x = 2.50 + edgeFade * (0.155 + bumperLip - tv * 0.032);
        row.push(new THREE.Vector3(x, y, z));
      }
      frontGrid.push(row);
    }
    truckRoot.add(buildGridMesh(frontGrid, paintMat, true, 1.2, 1.0));

    const hoodGapPts = [];
    for (let c = 0; c <= 20; c++) {
      const u = (c / 20) * 2 - 1;
      const y = frontTopY(u) - 0.001;
      const z = u * evalBodyZ(2.50, y);
      hoodGapPts.push(new THREE.Vector3(evalFrontX(y, z) + 0.004, y, z));
    }
    truckRoot.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoodGapPts), 28, 0.0035, 6, false),
      chassisMat
    ));

    const grilleGrid = [];
    for (let r = 0; r <= 10; r++) {
      const tv = r / 10;
      const row = [];
      const halfW = 0.36 + 0.095 * tv;
      const y = 0.72 + tv * 0.34;
      for (let c = 0; c <= 16; c++) {
        const u = (c / 16) * 2 - 1;
        const z = u * halfW;
        const x = evalFrontX(y, z) + 0.009;
        row.push(new THREE.Vector3(x, y, z));
      }
      grilleGrid.push(row);
    }
    truckRoot.add(buildGridMesh(grilleGrid, glossBlackMat, true));

    for (let s = 0; s < 5; s++) {
      const tv = 0.14 + s * 0.18;
      const halfW = 0.345 + 0.09 * tv;
      const y = 0.72 + tv * 0.34;
      const pts = [];
      for (let k = -8; k <= 8; k++) {
        const z = (k / 8) * halfW;
        pts.push(new THREE.Vector3(evalFrontX(y, z) + 0.015, y, z));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0085, 6, false),
        darkAlloyMat
      ));

      for (let k = -3; k <= 3; k++) {
        if (s === 2 && Math.abs(k) <= 1) continue;
        const z = (k + (s % 2 === 0 ? 0.0 : 0.35)) * (halfW * 0.24);
        if (Math.abs(z) > halfW - 0.04) continue;
        const stud = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.036), chromeMat);
        stud.position.set(evalFrontX(y, z) + 0.017, y, z);
        truckRoot.add(stud);
      }
    }

    const gFrameAnchors = [
      { y: 1.06, z: -0.455 },
      { y: 1.068, z: -0.22 },
      { y: 1.072, z: 0.0 },
      { y: 1.068, z: 0.22 },
      { y: 1.06, z: 0.455 },
      { y: 0.90, z: 0.412 },
      { y: 0.72, z: 0.36 },
      { y: 0.715, z: 0.18 },
      { y: 0.712, z: 0.0 },
      { y: 0.715, z: -0.18 },
      { y: 0.72, z: -0.36 },
      { y: 0.90, z: -0.412 }
    ];
    const gFramePts = gFrameAnchors.map((pt) =>
      new THREE.Vector3(evalFrontX(pt.y, pt.z) + 0.019, pt.y, pt.z)
    );
    truckRoot.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gFramePts, true, 'catmullrom', 0.15), 64, 0.016, 10, true),
      chromeMat
    ));

    const emblemBack = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.115, 0.098), glossBlackMat);
    emblemBack.position.set(evalFrontX(0.90, 0) + 0.018, 0.90, 0);
    const emblemFace = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.115), badgeMat);
    emblemFace.rotation.y = Math.PI / 2;
    emblemFace.position.set(evalFrontX(0.90, 0) + 0.0305, 0.90, 0);
    truckRoot.add(emblemBack, emblemFace);

    function evalHeadlightPt(side, s, tv, offset = 0.012) {
      const yBot = 0.945 + 0.045 * Math.pow(s, 1.25) + 0.022 * smoothstep(0.62, 1.0, s);
      const yTop = 1.068 + 0.024 * Math.pow(s, 1.1) + 0.012 * smoothstep(0.62, 1.0, s);
      const tipTaper = smoothstep(0.80, 1.0, s);
      const yMid = 0.5 * (yBot + yTop) + 0.018 * tipTaper;
      const halfH = 0.5 * (yTop - yBot) * (1.0 - 0.62 * tipTaper);
      const y = (yMid - halfH) + tv * (2.0 * halfH);

      const split = 0.62;
      if (s <= split) {
        const t = s / split;
        const zIn = 0.455 + 0.025 * tv;
        const zCorner = evalBodyZ(2.50, y);
        const zAbs = zIn + (zCorner - zIn) * t;
        const xSurf = evalFrontX(y, zAbs);
        const nx = Math.cos(t * Math.PI * 0.38);
        const nz = Math.sin(t * Math.PI * 0.38);
        return new THREE.Vector3(xSurf + nx * offset, y, side * (zAbs + nz * offset));
      } else {
        const t = (s - split) / (1.0 - split);
        const xBase = 2.50 - t * 0.27;
        const zSurf = evalBodyZ(xBase, y);
        const nx = Math.cos(0.38 * Math.PI + t * 0.12 * Math.PI);
        const nz = Math.sin(0.38 * Math.PI + t * 0.12 * Math.PI);
        return new THREE.Vector3(xBase + nx * offset * (1.0 - t), y, side * (zSurf + nz * offset));
      }
    }

    [-1, 1].forEach((side) => {

      const hBaseGrid = [];
      const hLensGrid = [];
      const rows = 8, cols = 16;
      for (let r = 0; r <= rows; r++) {
        const tv = r / rows;
        const rowBase = [];
        const rowLens = [];
        for (let c = 0; c <= cols; c++) {
          const s = c / cols;
          const dome = Math.sin(tv * Math.PI) * Math.sin(s * Math.PI) * 0.008;
          rowBase.push(evalHeadlightPt(side, s, tv, 0.008));
          rowLens.push(evalHeadlightPt(side, s, tv, 0.020 + dome));
        }
        hBaseGrid.push(rowBase);
        hLensGrid.push(rowLens);
      }
      const hBaseMesh = buildGridMesh(hBaseGrid, headHousingMat, side < 0);
      hBaseMesh.castShadow = false;
      truckRoot.add(hBaseMesh);

      const perimPts = [];
      for (let i = 0; i <= 14; i++) perimPts.push(evalHeadlightPt(side, i / 14, 0, 0.013));
      for (let i = 1; i <= 6; i++) perimPts.push(evalHeadlightPt(side, 1, i / 6, 0.013));
      for (let i = 1; i <= 14; i++) perimPts.push(evalHeadlightPt(side, 1 - i / 14, 1, 0.013));
      for (let i = 1; i < 6; i++) perimPts.push(evalHeadlightPt(side, 0, 1 - i / 6, 0.013));
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(perimPts, true), 56, 0.0065, 7, true),
        glossBlackMat
      ));

      const chromeBarPts = [];
      for (let i = 0; i <= 12; i++) {
        const s = 0.04 + (i / 12) * 0.84;
        chromeBarPts.push(evalHeadlightPt(side, s, 0.14 + 0.10 * Math.pow(s, 1.5), 0.0145));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chromeBarPts), 24, 0.006, 7, false),
        chromeMat
      ));

      [
        { s: 0.19, tv: 0.48, rad: 0.032, yaw: -0.14 },
        { s: 0.44, tv: 0.50, rad: 0.036, yaw: -0.32 }
      ].forEach((pr) => {
        const pos = evalHeadlightPt(side, pr.s, pr.tv, 0.0155);
        const pg = new THREE.Group();
        pg.position.copy(pos);
        pg.rotation.y = side * pr.yaw;

        const shroud = new THREE.Mesh(new THREE.TorusGeometry(pr.rad, 0.0065, 10, 24), chromeMat);
        shroud.rotation.y = Math.PI / 2;
        pg.add(shroud);

        const cup = new THREE.Mesh(new THREE.CylinderGeometry(pr.rad * 0.92, pr.rad * 0.82, 0.018, 20), glossBlackMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.x = -0.006;
        pg.add(cup);

        const lens = new THREE.Mesh(new THREE.SphereGeometry(pr.rad * 0.72, 16, 14), headProjMat);
        lens.scale.set(0.42, 1.0, 1.0);
        lens.position.x = 0.002;
        pg.add(lens);

        truckRoot.add(pg);
      });

      const amberPts = [];
      for (let i = 0; i <= 6; i++) {
        const s = 0.68 + (i / 6) * 0.25;
        amberPts.push(evalHeadlightPt(side, s, 0.44, 0.015));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(amberPts), 12, 0.0085, 7, false),
        amberSignalMat
      ));

      const browPts = [];
      for (let i = 0; i <= 14; i++) {
        const s = 0.03 + (i / 14) * 0.86;
        browPts.push(evalHeadlightPt(side, s, 0.84, 0.0165));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(browPts), 24, 0.0075, 8, false),
        drlMat
      ));

      const hLensMesh = buildGridMesh(hLensGrid, headLensGlassMat, side < 0);
      hLensMesh.castShadow = false;
      truckRoot.add(hLensMesh);

      const fangBgPts = [];
      const fangLedPts = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const y = 0.945 - t * 0.235;
        const zAbs = 0.475 + t * 0.072 + Math.sin(t * Math.PI) * 0.012;
        const xSurf = evalFrontX(y, zAbs);
        fangBgPts.push(new THREE.Vector3(xSurf + 0.009, y, side * zAbs));
        fangLedPts.push(new THREE.Vector3(xSurf + 0.016, y, side * zAbs));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fangBgPts), 16, 0.0145, 8, false),
        glossBlackMat
      ));
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fangLedPts), 16, 0.009, 8, false),
        drlMat
      ));

      const fogBezelGrid = [];
      for (let r = 0; r <= 4; r++) {
        const tv = r / 4;
        const row = [];
        const y = 0.545 + tv * 0.125;
        const zStart = 0.49 + (1 - tv) * 0.04;
        const zEnd = 0.675 - tv * 0.02;
        for (let c = 0; c <= 6; c++) {
          const tc = c / 6;
          const zAbs = zStart + (zEnd - zStart) * tc;
          const xSurf = evalFrontX(y, zAbs);
          row.push(new THREE.Vector3(xSurf + 0.009, y, side * zAbs));
        }
        fogBezelGrid.push(row);
      }
      truckRoot.add(buildGridMesh(fogBezelGrid, glossBlackMat, side < 0));

      const fy = 0.605, fz = 0.595;
      const fx = evalFrontX(fy, fz);
      const fogGroup = new THREE.Group();
      fogGroup.position.set(fx + 0.013, fy, side * fz);
      fogGroup.rotation.y = side * -0.26;
      const fogRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 10, 20), chromeMat);
      fogRing.rotation.y = Math.PI / 2;
      const fogBulb = new THREE.Mesh(new THREE.SphereGeometry(0.031, 14, 12), fogLensMat);
      fogBulb.scale.set(0.45, 1.0, 1.0);
      fogGroup.add(fogRing, fogBulb);
      truckRoot.add(fogGroup);
    });

    const intakeGrid = [];
    for (let r = 0; r <= 4; r++) {
      const tv = r / 4;
      const row = [];
      const y = 0.50 + tv * 0.11;
      const halfW = 0.39 + tv * 0.05;
      for (let c = 0; c <= 14; c++) {
        const u = (c / 14) * 2 - 1;
        const z = u * halfW;
        row.push(new THREE.Vector3(evalFrontX(y, z) + 0.010, y, z));
      }
      intakeGrid.push(row);
    }
    truckRoot.add(buildGridMesh(intakeGrid, blackTrimMat, true));

    const intakeBarPts = [];
    for (let k = -6; k <= 6; k++) {
      const z = (k / 6) * 0.40;
      intakeBarPts.push(new THREE.Vector3(evalFrontX(0.555, z) + 0.016, 0.555, z));
    }
    truckRoot.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(intakeBarPts), 16, 0.009, 6, false),
      darkAlloyMat
    ));

    const fPlateY = 0.655;
    const fPlateX = evalFrontX(fPlateY, 0) + 0.016;
    const frontPlateHolder = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.105, 0.47), blackTrimMat);
    frontPlateHolder.position.set(fPlateX, fPlateY, 0);
    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.455, 0.095), plateMat);
    frontPlate.rotation.y = Math.PI / 2;
    frontPlate.position.set(fPlateX + 0.010, fPlateY, 0);
    truckRoot.add(frontPlateHolder, frontPlate);

    const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.068, 0.80), satinAlloyMat);
    frontSkid.position.set(2.58, 0.45, 0);
    frontSkid.rotation.z = 0.28;
    truckRoot.add(frontSkid);



    function roofCenterY(x) {
      const t = Math.max(0, Math.min(1, (x - (-0.60)) / (0.58 - (-0.60))));
      return 1.825 + Math.sin(t * Math.PI) * 0.036 - (1 - t) * 0.006;
    }

    const roofGrid = [];
    const rRows = 18, rCols = 24;
    for (let r = 0; r <= rRows; r++) {
      const tx = r / rRows;
      const x = -0.60 + (0.58 - (-0.60)) * tx;
      const yMid = roofCenterY(x);
      const zSide = evalBodyZ(x, 1.82);
      const row = [];
      for (let c = 0; c <= rCols; c++) {
        const u = (c / rCols) * 2 - 1;
        const z = u * zSide;
        const y = yMid - Math.pow(Math.abs(u), 2.3) * 0.055;
        const xCurve = tx * (1 - u * u) * 0.07;
        row.push(new THREE.Vector3(x + xCurve, y, z));
      }
      roofGrid.push(row);
    }
    truckRoot.add(buildGridMesh(roofGrid, paintMat, false, 1.4, 1.2));

    const wsGrid = [];
    for (let r = 0; r <= 12; r++) {
      const tv = r / 12;
      const row = [];
      for (let c = 0; c <= 20; c++) {
        const u = (c / 20) * 2 - 1;
        const xBase = 1.08 + (0.58 - 1.08) * tv;
        const yBase = 1.26 + (1.81 - 1.26) * tv;
        const zEdge = evalBodyZ(xBase, yBase) - 0.025;
        const z = u * zEdge;
        const bowX = (1 - u * u) * (0.105 - 0.035 * tv);
        const bowY = (1 - u * u) * 0.02 * tv;
        row.push(new THREE.Vector3(xBase + bowX, yBase + bowY, z));
      }
      wsGrid.push(row);
    }
    const windshieldMesh = buildGridMesh(wsGrid, frontGlassMat, true);
    windshieldMesh.castShadow = false;
    truckRoot.add(windshieldMesh);

    [-1, 1].forEach((side) => {
      const xFrontEdge = (tv) => 1.07 + (0.58 - 1.07) * tv;
      const xRearEdge = (tv) => -0.71 + (-0.59 - (-0.71)) * tv;

      function buildSideWindow(xStartFn, xEndFn, mat, inset = 0.008) {
        const g = [];
        for (let r = 0; r <= 10; r++) {
          const tv = r / 10;
          const row = [];
          const x0 = xStartFn(tv);
          const x1 = xEndFn(tv);
          for (let c = 0; c <= 12; c++) {
            const tc = c / 12;
            const x = x0 + (x1 - x0) * tc;
            let yB = beltlineY(x) + 0.015;
            if (x < -0.34) {
              yB += smoothstep(-0.34, -0.58, x) * 0.068;
            }
            const yTop = roofCenterY(Math.max(-0.60, Math.min(0.58, x))) - 0.065;
            const y = yB + (yTop - yB) * tv;
            const z = side * (evalBodyZ(x, y) - inset);
            row.push(new THREE.Vector3(x, y, z));
          }
          g.push(row);
        }
        const m = buildGridMesh(g, mat, side > 0);
        m.castShadow = false;
        return m;
      }

      truckRoot.add(buildSideWindow((tv) => 0.17, (tv) => xFrontEdge(tv) - 0.07, frontGlassMat, 0.012));
      truckRoot.add(buildSideWindow((tv) => xRearEdge(tv) + 0.145, (tv) => 0.08, rearTintGlassMat, 0.012));

      const aPts = [];
      for (let i = 0; i <= 10; i++) {
        const tv = i / 10;
        const x = xFrontEdge(tv);
        const y = 1.25 + (1.805 - 1.25) * tv;
        aPts.push(new THREE.Vector3(x, y, side * (evalBodyZ(x, y) - 0.008)));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(aPts), 16, 0.044, 10, false),
        paintMat
      ));

      const cantPts = [];
      for (let i = 0; i <= 14; i++) {
        const tx = i / 14;
        const x = 0.58 + (-0.60 - 0.58) * tx;
        const y = roofCenterY(x) - 0.042;
        cantPts.push(new THREE.Vector3(x, y, side * (evalBodyZ(x, y) - 0.005)));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cantPts), 20, 0.046, 10, false),
        paintMat
      ));

      const bGrid = [];
      for (let r = 0; r <= 8; r++) {
        const tv = r / 8;
        const y = 1.26 + (1.80 - 1.26) * tv;
        const row = [];
        for (let c = 0; c <= 3; c++) {
          const x = 0.07 + (c / 3) * 0.115;
          row.push(new THREE.Vector3(x, y, side * (evalBodyZ(x, y) - 0.004)));
        }
        bGrid.push(row);
      }
      truckRoot.add(buildGridMesh(bGrid, glossBlackMat, side > 0));

      const cGrid = [];
      for (let r = 0; r <= 10; r++) {
        const tv = r / 10;
        const y = 1.26 + (1.805 - 1.26) * tv;
        const xBack = xRearEdge(tv);
        const xFront = xBack + 0.16 + (1 - tv) * 0.04;
        const row = [];
        for (let c = 0; c <= 4; c++) {
          const x = xBack + (xFront - xBack) * (c / 4);
          row.push(new THREE.Vector3(x, y, side * (evalBodyZ(x, y) + 0.002)));
        }
        cGrid.push(row);
      }
      truckRoot.add(buildGridMesh(cGrid, paintMat, side > 0));

      const beltPts = [];
      for (let i = 0; i <= 20; i++) {
        const x = 1.02 - (i / 20) * (1.02 - (-0.56));
        let y = beltlineY(x) + 0.012;
        if (x < -0.34) y += smoothstep(-0.34, -0.56, x) * 0.072;
        beltPts.push(new THREE.Vector3(x, y, side * (evalBodyZ(x, y) + 0.008)));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beltPts), 28, 0.010, 6, false),
        chromeMat
      ));

      [1.04, 0.125, -0.69].forEach((xSeam) => {
        const sPts = [];
        for (let i = 0; i <= 12; i++) {
          const y = 0.43 + (i / 12) * (beltlineY(xSeam) - 0.43);
          sPts.push(new THREE.Vector3(xSeam, y, side * (evalBodyZ(xSeam, y) + 0.004)));
        }
        truckRoot.add(new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sPts), 14, 0.004, 5, false),
          chassisMat
        ));
      });

      [0.34, -0.42].forEach((hx) => {
        const hy = 1.095;
        const hz = evalBodyZ(hx, hy);
        const hCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(hx - 0.085, hy, side * (hz - 0.004)),
          new THREE.Vector3(hx - 0.04, hy, side * (hz + 0.026)),
          new THREE.Vector3(hx + 0.04, hy, side * (hz + 0.026)),
          new THREE.Vector3(hx + 0.085, hy, side * (hz - 0.004))
        ]);
        truckRoot.add(new THREE.Mesh(
          new THREE.TubeGeometry(hCurve, 12, 0.015, 8, false),
          chromeMat
        ));
      });

      const mirPos = new THREE.Vector3(0.90, 1.29, side * evalBodyZ(0.90, 1.29));
      const mirGroup = new THREE.Group();
      mirGroup.position.copy(mirPos);

      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, -0.02, 0),
        new THREE.Vector3(0.0, 0.0, side * 0.08),
        new THREE.Vector3(-0.02, 0.02, side * 0.14)
      ]);
      mirGroup.add(new THREE.Mesh(new THREE.TubeGeometry(stalkCurve, 8, 0.024, 8, false), blackTrimMat));

      const mirShell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), paintMat);
      mirShell.scale.set(0.72, 0.68, 1.15);
      mirShell.position.set(-0.02, 0.045, side * 0.18);
      mirShell.castShadow = false;
      mirGroup.add(mirShell);

      const mirLower = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), blackTrimMat);
      mirLower.scale.set(0.72, 0.68, 1.15);
      mirLower.position.set(-0.02, 0.042, side * 0.18);
      mirGroup.add(mirLower);

      const mirSignal = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.11), drlMat);
      mirSignal.position.set(0.045, 0.044, side * 0.21);
      mirGroup.add(mirSignal);

      const mirFace = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), chromeMat);
      mirFace.scale.set(1.3, 0.85, 1);
      mirFace.rotation.y = -Math.PI / 2;
      mirFace.position.set(-0.095, 0.045, side * 0.18);
      mirGroup.add(mirFace);
      truckRoot.add(mirGroup);

      const railPts = [
        new THREE.Vector3(0.50, 1.815, side * 0.62),
        new THREE.Vector3(0.36, 1.895, side * 0.61),
        new THREE.Vector3(-0.04, 1.912, side * 0.61),
        new THREE.Vector3(-0.44, 1.892, side * 0.61),
        new THREE.Vector3(-0.56, 1.820, side * 0.62)
      ];
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.019, 10, false),
        satinAlloyMat
      ));
      [0.46, -0.52].forEach((rx) => {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.05), blackTrimMat);
        foot.position.set(rx, 1.835, side * 0.62);
        truckRoot.add(foot);
      });

      const rockerPts = [
        new THREE.Vector3(1.12, 0.40, side * (evalBodyZ(1.12, 0.40) + 0.005)),
        new THREE.Vector3(0.05, 0.39, side * (evalBodyZ(0.05, 0.39) + 0.005)),
        new THREE.Vector3(-1.02, 0.40, side * (evalBodyZ(-1.02, 0.40) + 0.005))
      ];
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rockerPts), 16, 0.028, 8, false),
        blackTrimMat
      ));
    });

    const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), glossBlackMat);
    sharkFin.position.set(-0.38, 1.88, 0);
    sharkFin.rotation.z = 0.55;
    truckRoot.add(sharkFin);

    const fuelPts = [];
    const fx0 = -1.04, fy0 = 1.07;
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = fx0 + Math.cos(a) * 0.095;
      const py = fy0 + Math.sin(a) * 0.075;
      fuelPts.push(new THREE.Vector3(px, py, -(evalBodyZ(px, py) + 0.004)));
    }
    truckRoot.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fuelPts, true), 24, 0.0035, 5, true),
      chassisMat
    ));

    const cowlGrid = [];
    for (let r = 0; r <= 3; r++) {
      const tr = r / 3;
      const row = [];
      for (let c = 0; c <= 16; c++) {
        const u = (c / 16) * 2 - 1;
        const x = 1.05 + tr * 0.08 + (1 - u * u) * 0.095;
        const y = 1.255 + (1 - u * u) * 0.055;
        row.push(new THREE.Vector3(x, y, u * (evalBodyZ(1.06, 1.26) - 0.02)));
      }
      cowlGrid.push(row);
    }
    truckRoot.add(buildGridMesh(cowlGrid, blackTrimMat, false));

    [
      [new THREE.Vector3(1.14, 1.30, -0.46), new THREE.Vector3(1.11, 1.36, -0.02)],
      [new THREE.Vector3(1.17, 1.31, 0.04), new THREE.Vector3(1.08, 1.35, 0.50)]
    ].forEach(([p0, p1]) => {
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1]), 8, 0.0085, 6, false),
        blackTrimMat
      ));
    });

    const cabBackGrid = [];
    for (let r = 0; r <= 12; r++) {
      const tv = r / 12;
      const y = 0.78 + tv * (1.82 - 0.78);
      const x = y < 1.26 ? -0.71 : (-0.71 + ((-0.60) - (-0.71)) * ((y - 1.26) / (1.82 - 1.26)));
      const zW = evalBodyZ(x, y) - 0.004;
      const row = [];
      for (let c = 0; c <= 14; c++) {
        const u = (c / 14) * 2 - 1;
        row.push(new THREE.Vector3(x - (1 - u * u) * 0.015, y, u * zW));
      }
      cabBackGrid.push(row);
    }
    truckRoot.add(buildGridMesh(cabBackGrid, paintMat, false));

    const rearWinGrid = [];
    for (let r = 0; r <= 6; r++) {
      const tv = r / 6;
      const y = 1.32 + tv * (1.76 - 1.32);
      const x = -0.71 + ((-0.60) - (-0.71)) * ((y - 1.26) / (1.82 - 1.26)) - 0.022;
      const zW = evalBodyZ(x, y) - 0.12;
      const row = [];
      for (let c = 0; c <= 12; c++) {
        const u = (c / 12) * 2 - 1;
        row.push(new THREE.Vector3(x - (1 - u * u) * 0.012, y, u * zW));
      }
      rearWinGrid.push(row);
    }
    const rearWinMesh = buildGridMesh(rearWinGrid, rearTintGlassMat, false);
    rearWinMesh.castShadow = false;
    truckRoot.add(rearWinMesh);

    const thirdStopHousing = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.042, 0.31), glossBlackMat);
    thirdStopHousing.position.set(-0.618, 1.80, 0);
    const thirdStop = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.27), tailLedBarMat);
    thirdStop.position.set(-0.635, 1.80, 0);
    truckRoot.add(thirdStopHousing, thirdStop);



    const interiorGroup = new THREE.Group();
    truckRoot.add(interiorGroup);

    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 1.54), carpetMat);
    cabFloor.position.set(0.18, 0.65, 0);
    cabFloor.receiveShadow = true;
    interiorGroup.add(cabFloor);

    const firewall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 1.54), carpetMat);
    firewall.position.set(1.04, 0.96, 0);
    interiorGroup.add(firewall);

    const headliner = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.035, 1.26), headlinerMat);
    headliner.position.set(-0.02, 1.79, 0);
    interiorGroup.add(headliner);

    [-1, 1].forEach((side) => {
      const doorCard = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.06), interiorMat);
      doorCard.position.set(0.18, 0.96, side * 0.77);
      const doorArmrest = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.065, 0.085), dashSoftMat);
      doorArmrest.position.set(0.16, 1.05, side * 0.73);
      const doorHandleIn = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.024), satinAlloyMat);
      doorHandleIn.position.set(0.46, 1.15, side * 0.735);
      interiorGroup.add(doorCard, doorArmrest, doorHandleIn);
    });

    const dashUpper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 1.48), dashSoftMat);
    dashUpper.position.set(0.84, 1.21, 0);
    dashUpper.castShadow = false;
    dashUpper.receiveShadow = false;

    const dashLower = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.46), interiorMat);
    dashLower.position.set(0.89, 1.03, 0);

    const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 1.44), satinAlloyMat);
    dashTrim.position.set(0.628, 1.18, 0);

    const glovebox = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.19, 0.46), dashSoftMat);
    glovebox.position.set(0.72, 1.02, 0.42);
    const gloveHandle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.09), satinAlloyMat);
    gloveHandle.position.set(0.70, 1.09, 0.34);

    interiorGroup.add(dashUpper, dashLower, dashTrim, glovebox, gloveHandle);

    [-0.62, -0.14, 0.14, 0.62].forEach((vz) => {
      const ventFrame = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.075, 0.105), satinAlloyMat);
      ventFrame.position.set(0.635, 1.225, vz);
      const ventCore = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.056, 0.086), blackTrimMat);
      ventCore.position.set(0.632, 1.225, vz);
      interiorGroup.add(ventFrame, ventCore);
    });

    const binnacleGroup = new THREE.Group();
    binnacleGroup.position.set(0.77, 1.28, -0.36);
    interiorGroup.add(binnacleGroup);

    const hoodArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.175, 0.23, 24, 1, true, Math.PI * 0.02, Math.PI * 0.96),
      dashSoftMat
    );
    hoodArch.rotation.z = Math.PI / 2;
    hoodArch.scale.set(0.66, 1.0, 1.24);
    hoodArch.position.set(0.0, -0.015, 0);
    binnacleGroup.add(hoodArch);

    const clusterTilt = new THREE.Group();
    clusterTilt.position.set(0.055, 0.02, 0);
    clusterTilt.rotation.z = -0.18;
    binnacleGroup.add(clusterTilt);

    const clusterBacking = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.152, 0.36), blackTrimMat);
    clusterTilt.add(clusterBacking);

    const clusterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.142), clusterMat);
    clusterFace.position.set(-0.016, 0, 0);
    clusterFace.rotation.y = -Math.PI / 2;
    clusterTilt.add(clusterFace);

    const screenGroup = new THREE.Group();
    screenGroup.position.set(0.67, 1.32, 0.0);
    screenGroup.rotation.z = -0.16;
    interiorGroup.add(screenGroup);

    const screenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.155, 0.275), glossBlackMat);
    const screenTrim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.163, 0.283), satinAlloyMat);
    const screenDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.252, 0.132), screenMat);
    screenDisplay.rotation.y = -Math.PI / 2;
    screenDisplay.position.x = -0.0145;
    screenGroup.add(screenTrim, screenBezel, screenDisplay);

    const pianoBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.042, 0.24), glossBlackMat);
    pianoBar.position.set(0.635, 1.135, 0.0);
    interiorGroup.add(pianoBar);
    for (let k = -2; k <= 2; k++) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.024), satinAlloyMat);
      key.position.set(0.614, 1.135, k * 0.038);
      key.rotation.z = 0.25;
      interiorGroup.add(key);
    }

    const centerTunnel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.26, 0.26), interiorMat);
    centerTunnel.position.set(0.26, 0.80, 0);
    const consoleTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.23), glossBlackMat);
    consoleTop.position.set(0.46, 0.94, 0);
    interiorGroup.add(centerTunnel, consoleTop);

    const shiftBoot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.095, 12), leatherWheelMat);
    shiftBoot.position.set(0.50, 0.99, -0.02);
    const shiftRod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.10, 10), satinAlloyMat);
    shiftRod.position.set(0.50, 1.06, -0.02);
    const shiftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), leatherWheelMat);
    shiftKnob.scale.set(1.0, 1.25, 0.92);
    shiftKnob.position.set(0.50, 1.115, -0.02);
    const shiftCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12), satinAlloyMat);
    shiftCap.position.set(0.50, 1.145, -0.02);
    interiorGroup.add(shiftBoot, shiftRod, shiftKnob, shiftCap);

    const handbrake = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.19, 10), blackTrimMat);
    handbrake.rotation.z = 1.15;
    handbrake.position.set(0.32, 0.99, -0.06);
    interiorGroup.add(handbrake);

    [0.34, 0.24].forEach((cx) => {
      const cup = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 8, 18), satinAlloyMat);
      cup.rotation.x = Math.PI / 2;
      cup.position.set(cx, 0.955, 0.045);
      interiorGroup.add(cup);
    });

    const armrestBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.24), dashSoftMat);
    armrestBox.position.set(-0.04, 1.01, 0);
    interiorGroup.add(armrestBox);

    const columnMount = new THREE.Group();
    columnMount.position.set(0.73, 1.17, -0.36);
    columnMount.rotation.z = -0.36;
    interiorGroup.add(columnMount);

    const colShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.20, 16), dashSoftMat);
    colShroud.rotation.z = Math.PI / 2;
    colShroud.position.set(-0.08, 0, 0);
    columnMount.add(colShroud);

    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 12), darkSteelMat);
    colShaft.rotation.z = Math.PI / 2;
    colShaft.position.set(-0.19, 0, 0);
    columnMount.add(colShaft);

    [-1, 1].forEach((stSide) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.125, 8), blackTrimMat);
      stalk.rotation.x = Math.PI / 2;
      stalk.position.set(-0.145, 0.015, stSide * 0.095);
      columnMount.add(stalk);
    });

    const steeringWheelPivot = new THREE.Group();
    steeringWheelPivot.position.set(-0.225, 0, 0);
    columnMount.add(steeringWheelPivot);

    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.0195, 14, 36), leatherWheelMat);
    wheelRim.rotation.y = Math.PI / 2;
    wheelRim.castShadow = false;
    steeringWheelPivot.add(wheelRim);

    const topMarker = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.0205, 8, 8, 0.14), satinAlloyMat);
    topMarker.rotation.y = Math.PI / 2;
    topMarker.rotation.z = Math.PI / 2 - 0.07;
    steeringWheelPivot.add(topMarker);

    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.052, 20), dashSoftMat);
    wheelHub.rotation.z = Math.PI / 2;
    wheelHub.position.set(0.012, -0.005, 0);
    const wheelEmblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0045, 8, 20), chromeMat);
    wheelEmblemRing.rotation.y = Math.PI / 2;
    wheelEmblemRing.position.set(-0.016, -0.005, 0);
    steeringWheelPivot.add(wheelHub, wheelEmblemRing);

    [-1, 1].forEach((spSide) => {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.036, 0.115), dashSoftMat);
      spoke.position.set(0.006, 0.002, spSide * 0.108);
      const btnPod = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.026, 0.042), glossBlackMat);
      btnPod.position.set(-0.007, 0.002, spSide * 0.104);
      const spokeAccent = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.009, 0.095), satinAlloyMat);
      spokeAccent.position.set(-0.006, -0.015, spSide * 0.108);
      steeringWheelPivot.add(spoke, btnPod, spokeAccent);
    });

    const botSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.115, 0.056), dashSoftMat);
    botSpoke.position.set(0.006, -0.105, 0);
    const botSilverTrim = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.095, 0.034), satinAlloyMat);
    botSilverTrim.position.set(-0.005, -0.108, 0);
    steeringWheelPivot.add(botSpoke, botSilverTrim);

    [
      { z: -0.25, w: 0.042, h: 0.095 },
      { z: -0.35, w: 0.068, h: 0.065 },
      { z: -0.46, w: 0.055, h: 0.065 }
    ].forEach((pd) => {
      const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.016, pd.h, pd.w), darkAlloyMat);
      pedal.position.set(0.95, 0.78, pd.z);
      pedal.rotation.z = -0.45;
      interiorGroup.add(pedal);
    });

    const rvStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), blackTrimMat);
    rvStem.position.set(0.65, 1.72, 0);
    const rvMirror = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.058, 0.21), glossBlackMat);
    rvMirror.position.set(0.63, 1.67, 0);
    interiorGroup.add(rvStem, rvMirror);

    [-0.36, 0.36].forEach((vz) => {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.34), headlinerMat);
      visor.position.set(0.56, 1.755, vz);
      visor.rotation.z = 0.22;
      interiorGroup.add(visor);
    });

    [-0.38, 0.38].forEach((sz) => {
      const seatG = new THREE.Group();
      seatG.position.set(0.16, 0.88, sz);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.46), seatFabricMat);
      const bolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.07), dashSoftMat);
      bolsterL.position.set(0, 0.07, -0.20);
      const bolsterR = bolsterL.clone();
      bolsterR.position.z = 0.20;

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.44), seatFabricMat);
      back.position.set(-0.20, 0.31, 0);
      back.rotation.z = 0.20;

      const backBolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.065), dashSoftMat);
      backBolsterL.position.set(-0.19, 0.31, -0.20);
      backBolsterL.rotation.z = 0.20;
      const backBolsterR = backBolsterL.clone();
      backBolsterR.position.z = 0.20;

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.16, 0.21), dashSoftMat);
      head.position.set(-0.275, 0.68, 0);
      head.rotation.z = 0.12;

      [-0.055, 0.055].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), chromeMat);
        post.position.set(-0.26, 0.59, pz);
        seatG.add(post);
      });

      seatG.add(base, bolsterL, bolsterR, back, backBolsterL, backBolsterR, head);
      interiorGroup.add(seatG);
    });

    const rearBench = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 1.38), seatFabricMat);
    rearBench.position.set(-0.34, 0.90, 0);
    const rearBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 1.38), seatFabricMat);
    rearBack.position.set(-0.56, 1.21, 0);
    rearBack.rotation.z = 0.14;
    interiorGroup.add(rearBench, rearBack);

    [-0.42, 0, 0.42].forEach((hz) => {
      const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.14, 0.20), dashSoftMat);
      rHead.position.set(-0.59, 1.54, hz);
      interiorGroup.add(rHead);
    });



    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 1.54), bedlinerMat);
    bedFloor.position.set(-1.58, 0.78, 0);
    bedFloor.receiveShadow = true;
    truckRoot.add(bedFloor);

    const bedFrontWall = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.50, 1.54), bedlinerMat);
    bedFrontWall.position.set(-0.74, 1.04, 0);
    truckRoot.add(bedFrontWall);

    const rearValance = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.21, 1.56), paintMat);
    rearValance.position.set(-2.455, 0.70, 0);
    truckRoot.add(rearValance);

    function evalTaillightPt(side, s, tv, offset = 0.012) {
      const sideFactor = smoothstep(0.56, 1.0, s);
      const yB = 0.815 + 0.032 * sideFactor;
      const yT = 1.242 - 0.016 * sideFactor;
      const y = yB + tv * (yT - yB);

      const split = 0.52;
      if (s <= split) {
        const t = s / split;
        const zIn = 0.778;
        const zOut = evalBodyZ(-2.48, y);
        const zAbs = zIn + (zOut - zIn) * t;

        const xSurf = -2.484 + 0.004 * Math.pow(t, 1.8);
        const nx = -Math.cos(t * Math.PI * 0.36);
        const nz = Math.sin(t * Math.PI * 0.36);
        return new THREE.Vector3(xSurf + nx * offset, y, side * (zAbs + nz * offset));
      } else {
        const t = (s - split) / (1.0 - split);
        const xBase = -2.480 + t * 0.165;
        const zSurf = evalBodyZ(xBase, y);
        const nx = -Math.cos(0.36 * Math.PI + t * 0.14 * Math.PI);
        const nz = Math.sin(0.36 * Math.PI + t * 0.14 * Math.PI);
        return new THREE.Vector3(xBase + nx * offset * (1.0 - t), y, side * (zSurf + nz * offset));
      }
    }

    [-1, 1].forEach((side) => {
      const innerSide = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.50, 0.06), bedlinerMat);
      innerSide.position.set(-1.58, 1.04, side * 0.75);
      truckRoot.add(innerSide);

      const innerArch = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.20), bedlinerMat);
      innerArch.position.set(REAR_AXLE_X, 0.90, side * 0.64);
      truckRoot.add(innerArch);

      const capPts = [];
      for (let i = 0; i <= 12; i++) {
        const x = -0.73 - (i / 12) * 1.74;
        const y = beltlineY(x) + 0.008;
        const z = side * (evalBodyZ(x, y) - 0.055);
        capPts.push(new THREE.Vector3(x, y, z));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(capPts), 16, 0.048, 8, false),
        blackTrimMat
      ));

      const rcGrid = [];
      for (let r = 0; r <= 12; r++) {
        const tv = r / 12;
        const y = bottomEdgeY(-2.48) + tv * (beltlineY(-2.48) - bottomEdgeY(-2.48));
        const zOut = evalBodyZ(-2.48, y);
        const zIn = 0.768;
        const row = [];
        for (let c = 0; c <= 6; c++) {
          const tc = c / 6;
          const z = side * (zOut + (zIn - zOut) * tc);
          const x = -2.480 - 0.004 * Math.pow(tc, 0.8);
          row.push(new THREE.Vector3(x, y, z));
        }
        rcGrid.push(row);
      }
      truckRoot.add(buildGridMesh(rcGrid, paintMat, side < 0));

      const buildTailSection = (v0, v1, s0, s1, offset, mat, domeAmp = 0) => {
        const g = [];
        const rSteps = 6, cSteps = 10;
        for (let r = 0; r <= rSteps; r++) {
          const tv = v0 + (v1 - v0) * (r / rSteps);
          const row = [];
          for (let c = 0; c <= cSteps; c++) {
            const s = s0 + (s1 - s0) * (c / cSteps);
            const dome = domeAmp * Math.sin((r / rSteps) * Math.PI) * Math.sin((c / cSteps) * Math.PI);
            row.push(evalTaillightPt(side, s, tv, offset + dome));
          }
          g.push(row);
        }
        const m = buildGridMesh(g, mat, side > 0);
        m.castShadow = false;
        return m;
      };

      truckRoot.add(buildTailSection(0.0, 1.0, 0.0, 1.0, 0.006, tailHousingMat));

      const tlPerim = [];
      for (let i = 0; i <= 10; i++) tlPerim.push(evalTaillightPt(side, i / 10, 0, 0.0105));
      for (let i = 1; i <= 8; i++) tlPerim.push(evalTaillightPt(side, 1, i / 8, 0.0105));
      for (let i = 1; i <= 10; i++) tlPerim.push(evalTaillightPt(side, 1 - i / 10, 1, 0.0105));
      for (let i = 1; i < 8; i++) tlPerim.push(evalTaillightPt(side, 0, 1 - i / 8, 0.0105));
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tlPerim, true), 48, 0.0055, 7, true),
        glossBlackMat
      ));

      truckRoot.add(buildTailSection(0.58, 0.96, 0.05, 0.94, 0.0095, tailRedMat));
      truckRoot.add(buildTailSection(0.36, 0.56, 0.05, 0.62, 0.0095, tailClearMat));
      truckRoot.add(buildTailSection(0.36, 0.56, 0.62, 0.94, 0.0095, amberSignalMat));
      truckRoot.add(buildTailSection(0.04, 0.34, 0.05, 0.94, 0.0095, tailRedMat));

      [
        { s: 0.16, v0: 0.62, v1: 0.90 },
        { s: 0.33, v0: 0.63, v1: 0.91 },
        { s: 0.50, v0: 0.64, v1: 0.90 },
        { s: 0.16, v0: 0.09, v1: 0.30 },
        { s: 0.33, v0: 0.09, v1: 0.30 },
        { s: 0.50, v0: 0.10, v1: 0.30 }
      ].forEach((claw) => {
        const pts = [];
        for (let k = 0; k <= 5; k++) {
          const tv = claw.v0 + (claw.v1 - claw.v0) * (k / 5);
          pts.push(evalTaillightPt(side, claw.s, tv, 0.013));
        }
        truckRoot.add(new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.0062, 6, false),
          tailLedBarMat
        ));
      });

      const sideLedPts = [];
      for (let k = 0; k <= 6; k++) {
        sideLedPts.push(evalTaillightPt(side, 0.55 + (k / 6) * 0.36, 0.76, 0.0125));
      }
      truckRoot.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sideLedPts), 10, 0.005, 6, false),
        tailLedBarMat
      ));

      truckRoot.add(buildTailSection(0.0, 1.0, 0.0, 1.0, 0.0135, tailOuterLensMat, 0.0055));

      const refl = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.11), tailRedMat);
      refl.position.set(-2.575, 0.64, side * 0.69);
      refl.rotation.y = side * -0.14;
      truckRoot.add(refl);
    });

    const rbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.30, 0.62, -0.88),
      new THREE.Vector3(-2.51, 0.62, -0.82),
      new THREE.Vector3(-2.57, 0.62, -0.50),
      new THREE.Vector3(-2.58, 0.62, 0.0),
      new THREE.Vector3(-2.57, 0.62, 0.50),
      new THREE.Vector3(-2.51, 0.62, 0.82),
      new THREE.Vector3(-2.30, 0.62, 0.88)
    ]);
    const rearBumper = new THREE.Mesh(new THREE.TubeGeometry(rbCurve, 44, 0.105, 14, false), chromeMat);
    rearBumper.scale.set(1, 0.95, 1);
    rearBumper.castShadow = true;
    truckRoot.add(rearBumper);

    const stepPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 1.24), blackTrimMat);
    stepPad.position.set(-2.57, 0.71, 0);
    truckRoot.add(stepPad);

    const tailgatePivot = new THREE.Group();
    tailgatePivot.position.set(-2.432, 0.80, 0);
    truckRoot.add(tailgatePivot);

    const tgGrid = [];
    for (let r = 0; r <= 6; r++) {
      const tv = r / 6;
      const row = [];
      for (let c = 0; c <= 14; c++) {
        const u = (c / 14) * 2 - 1;
        const z = u * 0.764;
        const y = tv * 0.486;
        const bulgeX = -(1 - u * u) * 0.016 - Math.sin(tv * Math.PI) * 0.008;
        row.push(new THREE.Vector3(-0.050 + bulgeX, y, z));
      }
      tgGrid.push(row);
    }
    tailgatePivot.add(buildGridMesh(tgGrid, paintMat, false));

    const tgCore = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.478, 1.522), paintMat);
    tgCore.position.set(-0.025, 0.24, 0);
    tgCore.castShadow = true;
    tailgatePivot.add(tgCore);

    const tgLiner = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.45, 1.46), bedlinerMat);
    tgLiner.position.set(0.008, 0.24, 0);
    tailgatePivot.add(tgLiner);

    const tgCap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.032, 1.53), blackTrimMat);
    tgCap.position.set(-0.024, 0.488, 0);

    const tgHandleBezel = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.088, 0.22), glossBlackMat);
    tgHandleBezel.position.set(-0.068, 0.405, 0);
    const tgHandle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.042, 0.175), chromeMat);
    tgHandle.position.set(-0.076, 0.415, 0);

    const tgBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.095), badgeMat);
    tgBadge.rotation.y = -Math.PI / 2;
    tgBadge.position.set(-0.076, 0.285, 0);

    const rPlateBack = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.105, 0.47), blackTrimMat);
    rPlateBack.position.set(-0.072, 0.145, 0);
    const rPlateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.455, 0.095), plateMat);
    rPlateFace.rotation.y = -Math.PI / 2;
    rPlateFace.position.set(-0.081, 0.145, 0);

    tailgatePivot.add(tgCap, tgHandleBezel, tgHandle, tgBadge, rPlateBack, rPlateFace);

    const cableGeo = new THREE.CylinderGeometry(0.007, 0.007, 1.0, 6);
    const leftCable = new THREE.Mesh(cableGeo, darkSteelMat);
    const rightCable = new THREE.Mesh(cableGeo, darkSteelMat);
    truckRoot.add(leftCable, rightCable);



    [-0.45, 0.45].forEach((zR) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.13, 0.10), chassisMat);
      rail.position.set(0.04, 0.44, zR);
      truckRoot.add(rail);
    });
    const underPlate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.06, 1.32), chassisMat);
    underPlate.position.set(0.10, 0.48, 0);
    truckRoot.add(underPlate);

    const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.58, 14), chassisMat);
    rearAxle.rotation.x = Math.PI / 2;
    rearAxle.position.set(REAR_AXLE_X, WHEEL_Y, 0);
    const diff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), chassisMat);
    diff.position.set(REAR_AXLE_X, WHEEL_Y, 0.03);
    truckRoot.add(rearAxle, diff);

    [-0.52, 0.52].forEach((zL) => {
      const leaf = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(REAR_AXLE_X - 0.55, 0.48, zL),
          new THREE.Vector3(REAR_AXLE_X, 0.37, zL),
          new THREE.Vector3(REAR_AXLE_X + 0.55, 0.48, zL)
        ]), 14, 0.025, 6, false),
        chassisMat
      );
      truckRoot.add(leaf);
    });

    const spareWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.22, 22), rubberMat);
    spareWheel.position.set(-1.98, 0.39, 0);
    truckRoot.add(spareWheel);

    const exhaust = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.1, 0.40, 0.35),
        new THREE.Vector3(-1.6, 0.48, 0.48),
        new THREE.Vector3(-2.1, 0.44, 0.64),
        new THREE.Vector3(-2.46, 0.38, 0.76)
      ]), 18, 0.032, 10, false),
      darkSteelMat
    );
    truckRoot.add(exhaust);

    const hitchCross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 1.14), chassisMat);
    hitchCross.position.set(-2.52, 0.45, 0);
    const hitchSq = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.095), chassisMat);
    hitchSq.position.set(-2.62, 0.41, 0);
    const hitchNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.11, 10), darkSteelMat);
    hitchNeck.position.set(-2.72, 0.45, 0);
    const hitchBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), chromeMat);
    hitchBall.position.set(-2.72, 0.52, 0);
    truckRoot.add(hitchCross, hitchSq, hitchNeck, hitchBall);

    [
      { x: FRONT_AXLE_X - 0.48, z: 0.78 },
      { x: FRONT_AXLE_X - 0.48, z: -0.78 },
      { x: REAR_AXLE_X - 0.48, z: 0.78 },
      { x: REAR_AXLE_X - 0.48, z: -0.78 }
    ].forEach((m) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.22, 0.24), rubberMat);
      flap.position.set(m.x, 0.35, m.z);
      flap.rotation.z = -0.06;
      truckRoot.add(flap);
    });



    const tireProfile = [];
    const halfW = 0.132;
    const rimR = 0.232;
    const pts = [
      [rimR, -halfW * 0.84],
      [rimR + 0.035, -halfW * 0.96],
      [rimR + 0.088, -halfW * 1.03],
      [WHEEL_R - 0.042, -halfW * 0.99],
      [WHEEL_R - 0.015, -halfW * 0.88],
      [WHEEL_R - 0.004, -halfW * 0.72],
      [WHEEL_R, -halfW * 0.35],
      [WHEEL_R + 0.002, 0],
      [WHEEL_R, halfW * 0.35],
      [WHEEL_R - 0.004, halfW * 0.72],
      [WHEEL_R - 0.015, halfW * 0.88],
      [WHEEL_R - 0.042, halfW * 0.99],
      [rimR + 0.088, halfW * 1.03],
      [rimR + 0.035, halfW * 0.96],
      [rimR, halfW * 0.84]
    ];
    pts.forEach(([r, y]) => tireProfile.push(new THREE.Vector2(r, y)));
    const tireGeo = new THREE.LatheGeometry(tireProfile, 56);
    tireGeo.rotateX(Math.PI / 2);

    function createRealisticWheel() {
      const wg = new THREE.Group();

      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      wg.add(tire);

      const rimBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(rimR + 0.004, rimR + 0.004, halfW * 1.64, 32),
        darkAlloyMat
      );
      rimBarrel.rotation.x = Math.PI / 2;
      wg.add(rimBarrel);

      const rimLip = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.004, 0.012, 10, 36), satinAlloyMat);
      rimLip.position.z = halfW * 0.80;
      wg.add(rimLip);

      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.024, 24), brakeDiscMat);
      rotor.rotation.x = Math.PI / 2;
      rotor.position.z = -0.02;
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.125, 0.062), caliperMat);
      caliper.position.set(0.13, 0.03, -0.01);
      wg.add(rotor, caliper);

      for (let i = 0; i < 6; i++) {
        const baseA = (i / 6) * Math.PI * 2;
        [-0.115, 0.115].forEach((off) => {
          const a = baseA + off;
          const backS = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.165, 0.030), darkAlloyMat);
          backS.position.set(Math.cos(a) * 0.138, Math.sin(a) * 0.138, halfW * 0.66);
          backS.rotation.z = a - Math.PI / 2;
          wg.add(backS);

          const faceS = new THREE.Mesh(new THREE.BoxGeometry(0.023, 0.170, 0.018), satinAlloyMat);
          faceS.position.set(Math.cos(a) * 0.138, Math.sin(a) * 0.138, halfW * 0.74);
          faceS.rotation.z = a - Math.PI / 2;
          wg.add(faceS);
        });

        const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.022, 6), chromeMat);
        lug.rotation.x = Math.PI / 2;
        lug.position.set(Math.cos(baseA) * 0.064, Math.sin(baseA) * 0.064, halfW * 0.76);
        wg.add(lug);
      }

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.034, 22), darkAlloyMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = halfW * 0.76;
      const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0055, 6, 22), chromeMat);
      hubRing.position.z = halfW * 0.81;
      wg.add(hub, hubRing);

      return wg;
    }

    const frontWheelPivots = [];
    const wheelGroups = [];
    [
      { x: FRONT_AXLE_X, z: TRACK_Z, rotY: 0, front: true },
      { x: FRONT_AXLE_X, z: -TRACK_Z, rotY: Math.PI, front: true },
      { x: REAR_AXLE_X, z: TRACK_Z, rotY: 0, front: false },
      { x: REAR_AXLE_X, z: -TRACK_Z, rotY: Math.PI, front: false }
    ].forEach((wc) => {
      const pv = new THREE.Group();
      pv.position.set(wc.x, WHEEL_Y, wc.z);
      const w = createRealisticWheel();
      w.rotation.y = wc.rotY;
      pv.add(w);
      pv.userData.suspension = {
        localX: wc.x,
        localZ: wc.z,
        restY: WHEEL_Y,
        restSteeringY: pv.rotation.y,
        radius: WHEEL_R,
        front: wc.front,
        left: wc.z < 0,
        spinGroup: w,
        spinAxis: 'z'
      };
      truckRoot.add(pv);
      wheelGroups.push(pv);
      if (wc.front) frontWheelPivots.push(pv);
    });


    const tailgateIconCanvas = document.createElement('canvas');
    tailgateIconCanvas.width = 128;
    tailgateIconCanvas.height = 128;
    const tailgateIconContext = tailgateIconCanvas.getContext('2d');
    tailgateIconContext.fillStyle = 'rgba(7, 18, 28, 0.84)';
    tailgateIconContext.beginPath();
    tailgateIconContext.arc(64, 64, 55, 0, Math.PI * 2);
    tailgateIconContext.fill();
    tailgateIconContext.strokeStyle = '#9ceaff';
    tailgateIconContext.lineWidth = 7;
    tailgateIconContext.beginPath();
    tailgateIconContext.arc(64, 64, 51, 0, Math.PI * 2);
    tailgateIconContext.stroke();
    tailgateIconContext.lineWidth = 9;
    tailgateIconContext.lineCap = 'round';
    tailgateIconContext.lineJoin = 'round';
    tailgateIconContext.beginPath();
    tailgateIconContext.moveTo(64, 31);
    tailgateIconContext.lineTo(64, 78);
    tailgateIconContext.moveTo(43, 62);
    tailgateIconContext.lineTo(64, 82);
    tailgateIconContext.lineTo(85, 62);
    tailgateIconContext.stroke();
    const tailgateIconTexture = new THREE.CanvasTexture(tailgateIconCanvas);
    const tailgateIcon = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.18),
      new THREE.MeshBasicMaterial({ map: tailgateIconTexture, transparent: true, depthWrite: false })
    );
    tailgateIcon.rotation.y = -Math.PI / 2;
    tailgateIcon.position.set(-0.09, 0.36, 0.61);
    tailgateIcon.renderOrder = 2;
    tailgateIcon.userData.isPickupTailgateIcon = true;
    tailgatePivot.add(tailgateIcon);

    function updateCable(mesh, p1, p2) {
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mesh.position.copy(mid);
      mesh.scale.set(1, p1.distanceTo(p2), 1);
      mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3().subVectors(p2, p1).normalize()
      );
    }

    let tailgateOpen = false;
    function setTailgateOpen(open) {
      tailgateOpen = open;
      const angle = open ? Math.PI / 2 : 0;
      tailgatePivot.rotation.z = angle;
      const px = -2.432, py = 0.80, arm = 0.34;
      const cableX = px - Math.sin(angle) * arm;
      const cableY = py + Math.cos(angle) * arm;
      updateCable(leftCable, new THREE.Vector3(-2.38, 1.18, 0.745), new THREE.Vector3(cableX, cableY, 0.745));
      updateCable(rightCable, new THREE.Vector3(-2.38, 1.18, -0.745), new THREE.Vector3(cableX, cableY, -0.745));
      tailgateIcon.visible = !open;
    }

    const model = {
      group: truckRoot,
      wheelGroups,
      suspensionAxes: { pitch: 'z', roll: 'x' },
      driveHeadingOffset: -Math.PI / 2,
      materials: {
        darkMetalMat: darkSteelMat,
        rubberMat,
        camoMat: paintMat,
        alloyRimMat: satinAlloyMat,
        glassMat: frontGlassMat
      },
      tailgatePivot,
      toggleTailgate() { setTailgateOpen(!tailgateOpen); },
      setTailgateOpen
    };
    truckRoot.userData.tailgatePivot = tailgatePivot;
    truckRoot.userData.toggleTailgate = model.toggleTailgate;
    setTailgateOpen(false);

    model.attachMachineGun = function (machineGun) {
      if (model.turret) return model;
      machineGun.turretBase.position.set(-1.45, 0.87, 0);
      machineGun.turretBase.rotation.y = -Math.PI / 2;
      const turret = {
        base: machineGun.turretBase,
        yaw: machineGun.turretYaw,
        pitch: machineGun.turretPitch,
        muzzle: machineGun.muzzleFlashMeshes[0],
        setAim(yawRad, pitchRad) {
          if (typeof yawRad === 'number') turret.yaw.rotation.y = yawRad;
          if (typeof pitchRad === 'number') {
            turret.pitch.rotation.x = Math.max(-0.26, Math.min(1.14, pitchRad));
          }
        }
      };
      truckRoot.userData.turret = turret;
      model.turret = turret;

      const localMinX = -2.82, localMaxX = 2.76;
      const localMinZ = -1.08, localMaxZ = 1.08;
      const localMinY = 0.12, localMaxY = 2.8;
      const localPoint = new THREE.Vector3();
      const localClosest = new THREE.Vector3();
      const localNormal = new THREE.Vector3();
      const worldQuaternion = new THREE.Quaternion();
      const resolveCollision = (position, radius) => {
        truckRoot.updateMatrixWorld(true);
        localPoint.copy(position);
        truckRoot.worldToLocal(localPoint);
        if (localPoint.y < localMinY - radius || localPoint.y > localMaxY + radius) {
          return { hit: false, normal: new THREE.Vector3() };
        }
        localClosest.set(
          THREE.MathUtils.clamp(localPoint.x, localMinX, localMaxX),
          localPoint.y,
          THREE.MathUtils.clamp(localPoint.z, localMinZ, localMaxZ)
        );
        localNormal.subVectors(localPoint, localClosest);
        let distance = localNormal.length();
        if (distance >= radius) return { hit: false, normal: new THREE.Vector3() };
        if (distance < 1e-6) {
          const toMinX = localPoint.x - localMinX;
          const toMaxX = localMaxX - localPoint.x;
          const toMinZ = localPoint.z - localMinZ;
          const toMaxZ = localMaxZ - localPoint.z;
          const nearest = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);
          if (nearest === toMinX) localNormal.set(-1, 0, 0);
          else if (nearest === toMaxX) localNormal.set(1, 0, 0);
          else if (nearest === toMinZ) localNormal.set(0, 0, -1);
          else localNormal.set(0, 0, 1);
          distance = -nearest;
        } else {
          localNormal.normalize();
        }
        localPoint.addScaledVector(localNormal, radius - distance + 0.001);
        truckRoot.localToWorld(localPoint);
        position.copy(localPoint);
        truckRoot.getWorldQuaternion(worldQuaternion);
        const worldNormal = localNormal.clone().applyQuaternion(worldQuaternion).normalize();
        return { hit: true, normal: worldNormal };
      };

      truckRoot.userData.resolveCollision = resolveCollision;
      model.resolveCollision = resolveCollision;
      return model;
    };

    return model;
  };
})(window.PVO);
