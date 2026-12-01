// Reusable offscreen canvas for full-resolution, hardware-accelerated region processing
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
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * 1. NEON: Vibrant Cyberpunk Purple & Electric Blue glow
 */
function applyNeon(sCtx, w, h) {
  sCtx.save();
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.filter = 'contrast(1.38) saturate(1.85) brightness(1.06)';
  sCtx.drawImage(sCtx.canvas, 0, 0);
  sCtx.filter = 'none';

  const grad = sCtx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(168, 85, 247, 0.58)');
  grad.addColorStop(0.5, 'rgba(124, 58, 237, 0.45)');
  grad.addColorStop(1, 'rgba(14, 165, 233, 0.58)');

  sCtx.globalCompositeOperation = 'hard-light';
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, w, h);

  sCtx.globalCompositeOperation = 'screen';
  const rim = sCtx.createRadialGradient(w * 0.5, h * 0.5, w * 0.15, w * 0.5, h * 0.5, w * 0.72);
  rim.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
  rim.addColorStop(1, 'rgba(192, 132, 252, 0.32)');
  sCtx.fillStyle = rim;
  sCtx.fillRect(0, 0, w, h);
  sCtx.restore();
}

/**
 * 2. THERMAL: Infrared heat-vision spectrum (deep indigo -> magenta -> fiery orange -> bright yellow)
 */
function applyThermal(sCtx, w, h) {
  const imgData = sCtx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    // Boost contrast slightly for richer heat separation
    const t = Math.max(0, Math.min(1, (lum - 0.12) / 0.78));

    let r, g, b;
    if (t < 0.25) {
      // Deep blue -> violet
      const k = t / 0.25;
      r = 16 + k * 95;
      g = 12 + k * 10;
      b = 90 + k * 110;
    } else if (t < 0.55) {
      // Violet -> crimson/magenta
      const k = (t - 0.25) / 0.3;
      r = 111 + k * 125;
      g = 22 + k * 24;
      b = 200 - k * 110;
    } else if (t < 0.82) {
      // Crimson -> bright orange
      const k = (t - 0.55) / 0.27;
      r = 236 + k * 19;
      g = 46 + k * 145;
      b = 90 - k * 75;
    } else {
      // Orange -> hot yellow-white
      const k = (t - 0.82) / 0.18;
      r = 255;
      g = 191 + k * 64;
      b = 15 + k * 185;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }

  sCtx.putImageData(imgData, 0, 0);
}

/**
 * 3. GLITCH: Cyberpunk RGB Chromatic Aberration + animated horizontal glitch slices
 */
function applyGlitch(sCtx, w, h) {
  sCtx.save();
  sCtx.filter = 'contrast(1.32) saturate(1.45)';
  sCtx.drawImage(sCtx.canvas, 0, 0);
  sCtx.filter = 'none';
  sCtx.restore();

  const imgData = sCtx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const copy = new Uint8ClampedArray(data);
  const shift = Math.max(4, Math.round(w * 0.018));
  const phase = Math.floor(performance.now() / 110);

  for (let y = 0; y < h; y++) {
    // Occasional horizontal glitch band displacement
    const bandHash = ((y >> 3) + phase) % 19;
    const bandOffset = bandHash === 0 ? shift * 2 : bandHash === 7 ? -shift : 0;

    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const rx = Math.max(0, Math.min(w - 1, x - shift + bandOffset));
      const bx = Math.max(0, Math.min(w - 1, x + shift + bandOffset));
      const gx = Math.max(0, Math.min(w - 1, x + bandOffset));

      data[idx] = copy[(y * w + rx) * 4];
      data[idx + 1] = copy[(y * w + gx) * 4 + 1];
      data[idx + 2] = copy[(y * w + bx) * 4 + 2];

      // Subtle CRT scanline every 4px
      if ((y & 3) === 0) {
        data[idx] = clampByte(data[idx] * 0.82);
        data[idx + 1] = clampByte(data[idx + 1] * 0.82);
        data[idx + 2] = clampByte(data[idx + 2] * 0.88);
      }
    }
  }

  sCtx.putImageData(imgData, 0, 0);
}

/**
 * 4. HOLOGRAM: Sci-fi Electric Cyan Holographic Projection with scanlines & glow
 */
function applyHologram(sCtx, w, h) {
  sCtx.save();
  sCtx.filter = 'grayscale(1) contrast(1.42) brightness(1.08)';
  sCtx.drawImage(sCtx.canvas, 0, 0);
  sCtx.filter = 'none';

  // Electric cyan/teal hologram color tint
  sCtx.globalCompositeOperation = 'hard-light';
  const holoGrad = sCtx.createLinearGradient(0, 0, 0, h);
  holoGrad.addColorStop(0, 'rgba(34, 211, 238, 0.72)');
  holoGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.62)');
  holoGrad.addColorStop(1, 'rgba(56, 189, 248, 0.72)');
  sCtx.fillStyle = holoGrad;
  sCtx.fillRect(0, 0, w, h);

  // Bright holographic scanlines
  sCtx.globalCompositeOperation = 'screen';
  sCtx.fillStyle = 'rgba(165, 243, 252, 0.16)';
  for (let y = 0; y < h; y += 5) {
    sCtx.fillRect(0, y, w, 1.5);
  }

  // Animated sweeping holo beam
  const sweepY = ((performance.now() * 0.12) % (h + 80)) - 40;
  const beam = sCtx.createLinearGradient(0, sweepY - 35, 0, sweepY + 35);
  beam.addColorStop(0, 'rgba(103, 232, 249, 0)');
  beam.addColorStop(0.5, 'rgba(165, 243, 252, 0.32)');
  beam.addColorStop(1, 'rgba(103, 232, 249, 0)');
  sCtx.fillStyle = beam;
  sCtx.fillRect(0, Math.max(0, sweepY - 35), w, 70);
  sCtx.restore();
}

/**
 * Renders the mirrored live video frame and applies all enabled filter layers
 * in stack order (bottom to top) to their respective regions.
 */
export function renderFilteredFrame(ctx, video, width, height, layers) {
  if (!video || video.readyState < 2) return;

  // 1. Draw mirrored live webcam feed
  ctx.save();
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();

  if (!layers || layers.length === 0) return;

  // 2. Apply each enabled layer in stack order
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
    const boundW = Math.min(width, Math.ceil(clampedW * cos + clampedH * sin));
    const boundH = Math.min(height, Math.ceil(clampedW * sin + clampedH * cos));
    const boundX = Math.max(0, Math.min(width - boundW, Math.round(cx - boundW / 2)));
    const boundY = Math.max(0, Math.min(height - boundH, Math.round(cy - boundH / 2)));

    // Thermal & Glitch use fast pixel passes (cap at 520px for 60fps); Neon & Hologram run full-res GPU
    const maxW = layer.filterId === 'thermal' || layer.filterId === 'glitch' ? 520 : boundW;
    const scale = boundW > maxW ? maxW / boundW : 1;
    const pw = Math.max(8, Math.round(boundW * scale));
    const ph = Math.max(8, Math.round(boundH * scale));

    const sCtx = getScratchContext(pw, ph);
    sCtx.drawImage(ctx.canvas, boundX, boundY, boundW, boundH, 0, 0, pw, ph);

    switch (layer.filterId) {
      case 'neon':
        applyNeon(sCtx, pw, ph);
        break;
      case 'thermal':
        applyThermal(sCtx, pw, ph);
        break;
      case 'glitch':
        applyGlitch(sCtx, pw, ph);
        break;
      case 'hologram':
        applyHologram(sCtx, pw, ph);
        break;
      default:
        break;
    }

    if (tiltRad !== 0) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tiltRad);
      ctx.beginPath();
      ctx.rect(-clampedW / 2, -clampedH / 2, clampedW, clampedH);
      ctx.clip();
      ctx.rotate(-tiltRad);
      ctx.translate(-cx, -cy);
      ctx.drawImage(scratchCanvas, 0, 0, pw, ph, boundX, boundY, boundW, boundH);
      ctx.restore();
    } else {
      ctx.drawImage(scratchCanvas, 0, 0, pw, ph, boundX, boundY, boundW, boundH);
    }
  }
}
