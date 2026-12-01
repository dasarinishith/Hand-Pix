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

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getSkinWeight(r, g, b) {
  if (r <= 60 || g <= 35 || b <= 20) return 0;
  if (r <= g || r <= b) return 0;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (maxC - minC < 15) return 0;
  const rgDiff = r - g;
  if (rgDiff < 12 || rgDiff > 125) return 0;
  return smoothstep(12, 32, rgDiff) * (1 - smoothstep(95, 130, rgDiff));
}

function blendIntensity(data, origCopy, intensity) {
  if (intensity >= 0.999) return;
  const t = Math.max(0, Math.min(1, intensity));
  const inv = 1 - t;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = clampByte(origCopy[i] * inv + data[i] * t);
    data[i + 1] = clampByte(origCopy[i + 1] * inv + data[i + 1] * t);
    data[i + 2] = clampByte(origCopy[i + 2] * inv + data[i + 2] * t);
  }
}

/**
 * 1. NEON – Professional Cyberpunk Portrait
 * - Purple, electric blue & cyan lighting with subtle glowing subject edges
 * - Preserves natural facial features & skin texture without drowning the face in purple
 */
export function processNeonPixels(data, w, h, intensity = 1) {
  const t = Math.max(0, Math.min(1, intensity));
  if (t <= 0.001) return;

  const copy = new Uint8ClampedArray(data);
  const stride = w * 4;
  const lumBuf = new Float32Array(w * h);

  for (let i = 0, p = 0; i < copy.length; i += 4, p++) {
    lumBuf[p] = 0.299 * copy[i] + 0.587 * copy[i + 1] + 0.114 * copy[i + 2];
  }

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const p = y * w + x;
      const idx = p * 4;

      const r0 = copy[idx];
      const g0 = copy[idx + 1];
      const b0 = copy[idx + 2];

      const lum = lumBuf[p] / 255;
      const skin = getSkinWeight(r0, g0, b0);

      // Sobel edge glow around subject contours
      let edgeGlow = 0;
      if (x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const gx =
          -lumBuf[p - w - 1] +
          lumBuf[p - w + 1] -
          2 * lumBuf[p - 1] +
          2 * lumBuf[p + 1] -
          lumBuf[p + w - 1] +
          lumBuf[p + w + 1];
        const gy =
          -lumBuf[p - w - 1] -
          2 * lumBuf[p - w] -
          lumBuf[p - w + 1] +
          lumBuf[p + w - 1] +
          2 * lumBuf[p + w] +
          lumBuf[p + w + 1];
        edgeGlow = smoothstep(55, 220, Math.hypot(gx, gy));
      }

      // Cinematic contrast curve (gentle shoulder to protect facial highlights)
      const s = lum < 0.5 ? 2 * lum * lum : 1 - Math.pow(-2 * lum + 2, 2) / 2;
      const contrastGain = lum > 0.02 ? (lum * 0.62 + s * 0.38) / lum : 1;

      let r = r0 * contrastGain;
      let g = g0 * contrastGain;
      let b = b0 * contrastGain;

      // Night-time shadow grade (deep violet-indigo in dark regions, reduced on skin)
      const shMask = (1 - smoothstep(0.08, 0.58, lum)) * (1 - skin * 0.7);
      r = r * (1 - shMask * 0.22) + 20 * shMask;
      g = g * (1 - shMask * 0.25) + 14 * shMask;
      b = b * (1 - shMask * 0.05) + 52 * shMask;

      // Controlled purple -> electric blue -> cyan rim & edge lighting
      const diag = (nx + ny) * 0.5;
      const neonR = 178 * (1 - diag) + 28 * diag;
      const neonG = 56 * (1 - diag) + 215 * diag;
      const neonB = 250;

      // Subtle highlight & edge-contour glow (keeps face natural while glowing around contours)
      const hiMask = smoothstep(0.45, 0.96, lum) * (1 - skin * 0.62);
      const glowStrength = Math.min(0.68, hiMask * 0.38 + edgeGlow * 0.44);

      r = r + (neonR - r) * glowStrength;
      g = g + (neonG - g) * glowStrength;
      b = b + (neonB - b) * glowStrength;

      data[idx] = clampByte(r0 + (r - r0) * t);
      data[idx + 1] = clampByte(g0 + (g - g0) * t);
      data[idx + 2] = clampByte(b0 + (b - b0) * t);
    }
  }
}

/**
 * 2. ANIME – Clean Illustrated Anime Portrait
 * - Edge-preserving 3x3 bilateral smoothing (keeps eyes/hair sharp while smoothing skin)
 * - Clean tonal quantization & smooth color transitions
 * - Selective, noise-free ink outlines around facial features, hair & clothing
 */
export function processAnimePixels(data, w, h, intensity = 1) {
  const t = Math.max(0, Math.min(1, intensity));
  if (t <= 0.001) return;

  const copy = new Uint8ClampedArray(data);
  const stride = w * 4;
  const smoothLum = new Float32Array(w * h);

  // Pass 1: Edge-preserving 3x3 bilateral-style smoothing
  const smoothed = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      const r0 = copy[idx];
      const g0 = copy[idx + 1];
      const b0 = copy[idx + 2];

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let weightSum = 0;

      for (let dy = -1; dy <= 1; dy++) {
        const sy = Math.max(0, Math.min(h - 1, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const sx = Math.max(0, Math.min(w - 1, x + dx));
          const sIdx = sy * stride + sx * 4;
          const sr = copy[sIdx];
          const sg = copy[sIdx + 1];
          const sb = copy[sIdx + 2];

          const colorDiff = Math.abs(sr - r0) + Math.abs(sg - g0) + Math.abs(sb - b0);
          // Range weight preserves sharp edges (eyes, hair) & smooths flat skin/clothes
          const wgt = colorDiff < 75 ? 1 - colorDiff / 85 : 0.08;
          sumR += sr * wgt;
          sumG += sg * wgt;
          sumB += sb * wgt;
          weightSum += wgt;
        }
      }

      const br = sumR / weightSum;
      const bg = sumG / weightSum;
      const bb = sumB / weightSum;
      smoothed[idx] = br;
      smoothed[idx + 1] = bg;
      smoothed[idx + 2] = bb;
      smoothLum[p] = 0.299 * br + 0.587 * bg + 0.114 * bb;
    }
  }

  // Pass 2: Soft anime cel-quantization + selective clean ink contours
  const step = 255 / 9; // 10 smooth anime shading levels
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const idx = p * 4;

      const sr = smoothed[idx];
      const sg = smoothed[idx + 1];
      const sb = smoothed[idx + 2];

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

      // Clean cel shading blended with bilateral base for smooth skin & hair gradients
      const qr = Math.round(sr / step) * step;
      const qg = Math.round(sg / step) * step;
      const qb = Math.round(sb / step) * step;

      let r = sr * 0.45 + qr * 0.55;
      let g = sg * 0.45 + qg * 0.55;
      let b = sb * 0.45 + qb * 0.55;

      // Illustrated color vibrancy
      const avg = (r + g + b) / 3;
      r = avg + (r - avg) * 1.38;
      g = avg + (g - avg) * 1.38;
      b = avg + (b - avg) * 1.38;

      // Selective thin ink outlines (high threshold avoids noisy pixels)
      if (edgeMag > 92) {
        const ink = Math.min(0.86, (edgeMag - 92) / 110);
        r = r * (1 - ink) + 22 * ink;
        g = g * (1 - ink) + 18 * ink;
        b = b * (1 - ink) + 32 * ink;
      }

      data[idx] = clampByte(copy[idx] + (r - copy[idx]) * t);
      data[idx + 1] = clampByte(copy[idx + 1] + (g - copy[idx + 1]) * t);
      data[idx + 2] = clampByte(copy[idx + 2] + (b - copy[idx + 2]) * t);
    }
  }

  blendIntensity(data, copy, t);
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
 * 4. NOIR – Cinematic Film-Noir Black & White
 * - Portrait-tuned luminance conversion (preserves facial midtones)
 * - Controlled cinematic S-curve with lifted deep shadows (min 14, never crushed)
 * - Subtle organic film grain & gentle vignette (no excessively dark corners)
 * - Adjustable intensity (0..1)
 */
export function processNoirPixels(data, w, h, intensity = 1) {
  const t = Math.max(0, Math.min(1, intensity));
  if (t <= 0.001) return;

  const cx = w * 0.5;
  const cy = h * 0.48;
  const maxDistSq = cx * cx + cy * cy || 1;

  for (let y = 0; y < h; y++) {
    const dy = y - cy;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r0 = data[idx];
      const g0 = data[idx + 1];
      const b0 = data[idx + 2];

      // Perceptual portrait-tuned grayscale conversion
      const lum = (0.32 * r0 + 0.56 * g0 + 0.12 * b0) / 255;

      // Smooth filmic S-curve with lifted blacks (14..248) so facial details stay preserved
      const s = lum < 0.5 ? 2 * lum * lum : 1 - Math.pow(-2 * lum + 2, 2) / 2;
      const toned = 14 + (lum * 0.42 + s * 0.58) * 234;

      // Subtle midtone-weighted organic film grain
      const midtoneMask = 1 - Math.abs(lum - 0.5) * 1.6;
      const hash = ((x * 374761393 + y * 668265263) ^ (x * y)) & 15;
      const grain = (hash - 7.5) * 0.65 * Math.max(0.15, midtoneMask);

      // Gentle optical vignette (max 24% falloff at far corners)
      const dx = x - cx;
      const vig = 1 - ((dx * dx + dy * dy) / maxDistSq) * 0.24;

      const bw = clampByte((toned + grain) * vig);

      data[idx] = clampByte(r0 + (bw - r0) * t);
      data[idx + 1] = clampByte(g0 + (bw - g0) * t);
      data[idx + 2] = clampByte(b0 + (bw - b0) * t);
    }
  }
}

export function applyFilterToImageData(filterId, imgData, intensity = 1) {
  const { data, width, height } = imgData;
  switch (filterId) {
    case 'neon':
      processNeonPixels(data, width, height, intensity);
      break;
    case 'anime':
      processAnimePixels(data, width, height, intensity);
      break;
    case 'thermal':
      processThermalPixels(data);
      break;
    case 'noir':
      processNoirPixels(data, width, height, intensity);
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
    applyFilterToImageData(layer.filterId, imgData, layer.intensity ?? 1);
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
