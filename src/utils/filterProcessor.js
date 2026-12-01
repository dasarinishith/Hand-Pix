// Reusable offscreen canvas to avoid per-frame allocations
let scratchCanvas = null;
let scratchCtx = null;

function getScratchContext(w, h) {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  return scratchCtx;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * 1. NEON – Full-Window Cyberpunk Purple & Electric Blue (no skin protection)
 */
export function processNeonPixels(data, w, h) {
  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const idx = (y * w + x) * 4;
      const r0 = data[idx];
      const g0 = data[idx + 1];
      const b0 = data[idx + 2];

      const lum = (0.299 * r0 + 0.587 * g0 + 0.114 * b0) / 255;
      // High-contrast cyber curve
      const s = lum < 0.5 ? 2 * lum * lum : 1 - Math.pow(-2 * lum + 2, 2) / 2;

      // Blend from electric purple (top-left) to electric cyan-blue (bottom-right)
      const mix = (nx + ny) * 0.5;
      const tintR = 192 * (1 - mix) + 34 * mix;
      const tintG = 48 * (1 - mix) + 211 * mix;
      const tintB = 252;

      const r = r0 * 0.45 + s * tintR * 0.65;
      const g = g0 * 0.35 + s * tintG * 0.65;
      const b = b0 * 0.50 + s * tintB * 0.72 + 18;

      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
    }
  }
}

/**
 * 2. ANIME – Cel-Shaded Cartoon & Bold Ink Outlines (no skin protection)
 */
export function processAnimePixels(data, w, h) {
  const copy = new Uint8ClampedArray(data);
  const stride = w * 4;

  const smoothLum = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * stride + x * 4;
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const sIdx = idx + dy * stride + dx * 4;
          sum += 0.299 * copy[sIdx] + 0.587 * copy[sIdx + 1] + 0.114 * copy[sIdx + 2];
        }
      }
      smoothLum[y * w + x] = sum / 9;
    }
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const idx = p * 4;

      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const sIdx = idx + dy * stride + dx * 4;
          sr += copy[sIdx];
          sg += copy[sIdx + 1];
          sb += copy[sIdx + 2];
        }
      }
      sr /= 9;
      sg /= 9;
      sb /= 9;

      const gx =
        -smoothLum[p - w - 1] +
        smoothLum[p - w + 1] -
        2 * smoothLum[p - 1] +
        2 * smoothLum[p + 1] -
        smoothLum[p + w - 1] +
        smoothLum[p + w + 1];
      const gy =
        -smoothLum[p - w - 1] -
        2 * smoothLum[p - w] -
        smoothLum[p - w + 1] +
        smoothLum[p + w - 1] +
        2 * smoothLum[p + w] +
        smoothLum[p + w + 1];
      const edgeMag = Math.hypot(gx, gy);

      const step = 255 / 7;
      const qr = Math.round(sr / step) * step;
      const qg = Math.round(sg / step) * step;
      const qb = Math.round(sb / step) * step;

      let r = sr * 0.42 + qr * 0.58;
      let g = sg * 0.42 + qg * 0.58;
      let b = sb * 0.42 + qb * 0.58;

      const avg = (r + g + b) / 3;
      r = avg + (r - avg) * 1.58;
      g = avg + (g - avg) * 1.58;
      b = avg + (b - avg) * 1.58;

      if (edgeMag > 74) {
        const ink = Math.min(0.92, (edgeMag - 74) / 88);
        r = r * (1 - ink) + 16 * ink;
        g = g * (1 - ink) + 12 * ink;
        b = b * (1 - ink) + 26 * ink;
      }

      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
    }
  }
}

/**
 * 3. THERMAL – Infrared Heat-Vision Spectrum (no skin protection)
 */
export function processThermalPixels(data) {
  for (let i = 0; i < data.length; i += 4) {
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    const t = Math.max(0, Math.min(1, (lum - 0.1) / 0.8));

    let r, g, b;
    if (t < 0.25) {
      const k = t / 0.25;
      r = 18 + k * 96;
      g = 10 + k * 12;
      b = 96 + k * 114;
    } else if (t < 0.55) {
      const k = (t - 0.25) / 0.3;
      r = 114 + k * 124;
      g = 22 + k * 28;
      b = 210 - k * 115;
    } else if (t < 0.82) {
      const k = (t - 0.55) / 0.27;
      r = 238 + k * 17;
      g = 50 + k * 145;
      b = 95 - k * 78;
    } else {
      const k = (t - 0.82) / 0.18;
      r = 255;
      g = 195 + k * 60;
      b = 17 + k * 195;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }
}

/**
 * 4. NOIR – High-Contrast Studio Monochrome (no skin protection)
 */
export function processNoirPixels(data, w, h) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const maxDistSq = cx * cx + cy * cy || 1;

  for (let y = 0; y < h; y++) {
    const dy = y - cy;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
      const s = lum < 0.5 ? 2 * lum * lum : 1 - Math.pow(-2 * lum + 2, 2) / 2;
      const toned = 10 + (lum * 0.35 + s * 0.65) * 240;

      const dx = x - cx;
      const vig = 1 - ((dx * dx + dy * dy) / maxDistSq) * 0.24;
      const val = clampByte(toned * vig);

      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
    }
  }
}

export function applyFilterToImageData(filterId, imgData) {
  const { data, width, height } = imgData;
  switch (filterId) {
    case 'neon':
      processNeonPixels(data, width, height);
      break;
    case 'anime':
      processAnimePixels(data, width, height);
      break;
    case 'thermal':
      processThermalPixels(data);
      break;
    case 'noir':
      processNoirPixels(data, width, height);
      break;
    default:
      break;
  }
}

function traceShapePath(ctx, shape, w, h, fullFrame) {
  ctx.beginPath();
  if (fullFrame) {
    ctx.rect(-w / 2, -h / 2, w, h);
    return;
  }

  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (shape === 'triangle') {
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
  } else if (ctx.roundRect) {
    ctx.roundRect(-w / 2, -h / 2, w, h, 16);
  } else {
    ctx.rect(-w / 2, -h / 2, w, h);
  }
}

/**
 * Renders the mirrored live video frame and applies all enabled filter layers
 * in stack order (bottom to top) clipped to each layer's geometric shape.
 */
export function renderFilteredFrame(ctx, video, width, height, layers, bypassFilters = false) {
  if (!video || video.readyState < 2) return;

  ctx.save();
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();

  if (bypassFilters || !layers || layers.length === 0) return;

  for (const layer of layers) {
    if (!layer.enabled) continue;

    const rx = layer.fullFrame ? 0 : Math.round(layer.region.x * width);
    const ry = layer.fullFrame ? 0 : Math.round(layer.region.y * height);
    const rw = layer.fullFrame ? width : Math.max(16, Math.round(layer.region.width * width));
    const rh = layer.fullFrame ? height : Math.max(16, Math.round(layer.region.height * height));

    const clampedX = Math.max(0, Math.min(width - 1, rx));
    const clampedY = Math.max(0, Math.min(height - 1, ry));
    const clampedW = Math.min(width - clampedX, rw);
    const clampedH = Math.min(height - clampedY, rh);
    if (clampedW < 8 || clampedH < 8) continue;

    const tiltRad = layer.fullFrame ? 0 : ((layer.region.tiltDeg || 0) * Math.PI) / 180;
    const cx = clampedX + clampedW / 2;
    const cy = clampedY + clampedH / 2;

    const cos = Math.abs(Math.cos(tiltRad));
    const sin = Math.abs(Math.sin(tiltRad));
    const rawBoundW = Math.ceil(clampedW * cos + clampedH * sin);
    const rawBoundH = Math.ceil(clampedW * sin + clampedH * cos);

    const boundX = Math.max(0, Math.round(cx - rawBoundW / 2));
    const boundY = Math.max(0, Math.round(cy - rawBoundH / 2));
    const boundW = Math.min(width - boundX, rawBoundW);
    const boundH = Math.min(height - boundY, rawBoundH);
    if (boundW < 4 || boundH < 4) continue;

    const maxProcessW = 720;
    const scale = boundW > maxProcessW ? maxProcessW / boundW : 1;
    const pw = Math.max(4, Math.round(boundW * scale));
    const ph = Math.max(4, Math.round(boundH * scale));

    const sCtx = getScratchContext(pw, ph);
    sCtx.drawImage(ctx.canvas, boundX, boundY, boundW, boundH, 0, 0, pw, ph);

    const imgData = sCtx.getImageData(0, 0, pw, ph);
    applyFilterToImageData(layer.filterId, imgData);
    sCtx.putImageData(imgData, 0, 0);

    ctx.save();
    ctx.translate(cx, cy);
    if (tiltRad !== 0) {
      ctx.rotate(tiltRad);
    }
    traceShapePath(ctx, layer.shape || 'rectangle', clampedW, clampedH, layer.fullFrame);
    ctx.clip();
    if (tiltRad !== 0) {
      ctx.rotate(-tiltRad);
    }
    ctx.translate(-cx, -cy);
    ctx.drawImage(scratchCanvas, 0, 0, pw, ph, boundX, boundY, boundW, boundH);
    ctx.restore();
  }
}

export function stampPhotoWatermark(ctx, width, height) {
  const pad = Math.round(width * 0.022);
  const badgeW = 196;
  const badgeH = 34;
  const x = width - badgeW - pad;
  const y = height - badgeH - pad;

  ctx.save();
  ctx.fillStyle = 'rgba(7, 7, 13, 0.72)';
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, badgeW, badgeH, 10);
  } else {
    ctx.rect(x, y, badgeW, badgeH);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 13px "Space Grotesk", Inter, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('HANDPIX', x + 14, y + badgeH / 2);

  ctx.fillStyle = '#c084fc';
  ctx.font = '600 11px Inter, sans-serif';
  ctx.fillText('• GESTURE STUDIO', x + 80, y + badgeH / 2);
  ctx.restore();
}
