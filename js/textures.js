window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  function hash2D(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function valueNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2D(ix, iy);
    const b = hash2D(ix + 1, iy);
    const c = hash2D(ix, iy + 1);
    const d = hash2D(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, octaves = 4) {
    let v = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) {
      v += amp * valueNoise(x * freq, y * freq);
      freq *= 2.02;
      amp *= 0.5;
    }
    return v;
  }

  function createCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    return { tex, canvas: c };
  }

  function generateNormalFromCanvas(srcCanvas, strength = 2.0, repeatX = 1, repeatY = 1) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const sctx = srcCanvas.getContext('2d');
    const src = sctx.getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    const dst = octx.createImageData(w, h);
    const d = dst.data;

    const lum = (x, y) => {
      const xx = (x + w) % w, yy = (y + h) % h;
      const i = (yy * w + xx) * 4;
      return (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114) / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
        const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
        const dz = 1.0;
        const len = Math.hypot(dx, dy, dz);
        const idx = (y * w + x) * 4;
        d[idx]     = ((-dx / len) * 0.5 + 0.5) * 255;
        d[idx + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
        d[idx + 2] = ((dz / len)  * 0.5 + 0.5) * 255;
        d[idx + 3] = 255;
      }
    }
    octx.putImageData(dst, 0, 0);
    const tex = new THREE.CanvasTexture(out);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  PVO.createCanvasTex = createCanvasTex;

  PVO.buildProceduralTextures = function () {
    const terrainDiff = createCanvasTex(1024, 1024, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const data = img.data;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w, v = y / h;
          const n1 = fbm(u * 10, v * 10, 4);
          const n2 = fbm(u * 38 + 11.3, v * 38 + 7.1, 3);
          const fine = hash2D(x * 1.3, y * 1.3);

          const trackDist = Math.abs(Math.sin((u + Math.sin(v * Math.PI * 2) * 0.08) * Math.PI * 2));
          const rut = Math.max(0, 1 - Math.abs(trackDist - 0.16) * 26) + Math.max(0, 1 - Math.abs(trackDist - 0.24) * 26);

          let r = 68 + n1 * 48 + n2 * 22 + fine * 14;
          let g = 86 + n1 * 42 + n2 * 20 + fine * 12;
          let b = 42 + n1 * 20 + n2 * 12 + fine * 8;

          if (n1 > 0.56) {
            const t = Math.min(1, (n1 - 0.56) * 3.5);
            r = r * (1 - t) + 124 * t;
            g = g * (1 - t) + 112 * t;
            b = b * (1 - t) + 64 * t;
          }
          if (rut > 0.05) {
            const t = Math.min(0.85, rut * 0.75);
            r = r * (1 - t) + 84 * t;
            g = g * (1 - t) + 66 * t;
            b = b * (1 - t) + 46 * t;
          }

          const idx = (y * w + x) * 4;
          data[idx] = Math.min(255, Math.max(0, r));
          data[idx + 1] = Math.min(255, Math.max(0, g));
          data[idx + 2] = Math.min(255, Math.max(0, b));
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, 24, 24, true);

    const terrainNormal = generateNormalFromCanvas(terrainDiff.canvas, 3.2, 24, 24);

    const camoDiff = createCanvasTex(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#3d4a35';
      ctx.fillRect(0, 0, w, h);
      const colors = ['#2b3526', '#565c3b', '#3a3326', '#22291f', '#635c41'];
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        const cx = hash2D(i, 1.1) * w;
        const cy = hash2D(i, 2.3) * h;
        const rx = 50 + hash2D(i, 3.7) * 140;
        const ry = 40 + hash2D(i, 4.9) * 120;
        for (let a = 0; a < Math.PI * 2; a += 0.45) {
          const rad = 0.75 + hash2D(i * 13 + a, a * 7) * 0.55;
          const px = cx + Math.cos(a) * rx * rad;
          const py = cy + Math.sin(a) * ry * rad;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(15,18,14,0.45)';
      ctx.lineWidth = 3;
      for (let p = 128; p < w; p += 256) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
      }
      for (let i = 0; i < 420; i++) {
        const x = hash2D(i, 9.1) * w;
        const y = hash2D(i, 11.4) * h;
        const len = 8 + hash2D(i, 12.7) * 45;
        const ang = hash2D(i, 14.2) * Math.PI * 2;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(190,196,192,0.35)' : 'rgba(65,45,30,0.28)';
        ctx.lineWidth = 1 + hash2D(i, 15.1) * 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
    }, 2, 2, true);
    const camoNormal = generateNormalFromCanvas(camoDiff.canvas, 1.8, 2, 2);

    const metalDiff = createCanvasTex(512, 512, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#32373b');
      grad.addColorStop(0.5, '#222629');
      grad.addColorStop(1, '#3a4045');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) {
        const y = hash2D(i, 1.7) * h;
        const x = hash2D(i, 2.9) * w;
        const l = 20 + hash2D(i, 3.1) * 110;
        const v = Math.floor(32 + hash2D(i, 4.4) * 78);
        ctx.fillStyle = `rgba(${v},${v + 3},${v + 5},0.18)`;
        ctx.fillRect(x, y, l, 1.2);
      }
    }, 1, 1, true);
    const metalNormal = generateNormalFromCanvas(metalDiff.canvas, 1.6, 1, 1);

    const crateDiff = createCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#475238';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = y % 128 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.04)';
        ctx.fillRect(0, y, w, 62);
        ctx.fillStyle = '#23291b';
        ctx.fillRect(0, y + 61, w, 3);
      }
      ctx.strokeStyle = '#1f231e';
      ctx.lineWidth = 24;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = 'rgba(225, 220, 180, 0.72)';
      ctx.font = 'bold 48px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('12.7x108', w / 2, h / 2 - 14);
      ctx.font = 'bold 30px monospace';
      ctx.fillText('БЗТ / ТРАССЕР', w / 2, h / 2 + 34);
    }, 1, 1, true);

    const droneDiff = createCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#383d3f';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(20,22,24,0.55)';
      ctx.lineWidth = 2;
      for (let i = 64; i < w; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(210,205,190,0.45)';
      ctx.font = 'bold 28px monospace';
      ctx.fillText('M-214', 40, 260);
    }, 1, 1, true);

    const reticleTex = createCanvasTex(512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      ctx.shadowColor = '#ff2a1a';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(255, 62, 46, 0.94)';
      ctx.fillStyle = 'rgba(255, 78, 56, 1)';
      ctx.lineWidth = 3.5;

      ctx.beginPath();
      ctx.arc(cx, cy, 110, 0, Math.PI * 2);
      ctx.stroke();

      const ticks = [
        [cx - 150, cy, cx - 92, cy],
        [cx + 92, cy, cx + 150, cy],
        [cx, cy - 150, cx, cy - 92],
        [cx, cy + 92, cx, cy + 150],
        [cx - 52, cy - 6, cx - 52, cy + 6],
        [cx + 52, cy - 6, cx + 52, cy + 6],
        [cx - 12, cy + 36, cx + 12, cy + 36],
        [cx - 9, cy + 66, cx + 9, cy + 66]
      ];
      ticks.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }, 1, 1, true);

    return {
      terrainDiff: terrainDiff.tex,
      terrainNormal,
      camoDiff: camoDiff.tex,
      camoNormal,
      metalDiff: metalDiff.tex,
      metalNormal,
      crateDiff: crateDiff.tex,
      droneDiff: droneDiff.tex,
      reticleTex: reticleTex.tex
    };
  };
})(window.PVO);
