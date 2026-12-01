// Reusable offscreen canvas for full-resolution, hardware-accelerated region processing
let scratchCanvas = null;
let scratchCtx = null;

function getScratchContext(w, h) {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d');
  }
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  return scratchCtx;
}

/**
 * 1. NEON: Crisp HD image with vibrant purple & electric blue cyber glow
 * Keeps face sharp and recognizable while adding neon color grading.
 */
function applyNeon(sCtx, w, h) {
  sCtx.save();
  sCtx.filter = 'contrast(1.18) saturate(1.42) brightness(1.04)';
  sCtx.drawImage(sCtx.canvas, 0, 0);
  sCtx.filter = 'none';

  const grad = sCtx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(168, 85, 247, 0.36)');
  grad.addColorStop(0.5, 'rgba(124, 58, 237, 0.24)');
  grad.addColorStop(1, 'rgba(14, 165, 233, 0.36)');

  sCtx.globalCompositeOperation = 'soft-light';
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, w, h);

  // Subtle neon edge glow leaving center face crystal clear
  sCtx.globalCompositeOperation = 'screen';
  const rim = sCtx.createRadialGradient(w * 0.5, h * 0.5, w * 0.22, w * 0.5, h * 0.5, w * 0.72);
  rim.addColorStop(0, 'rgba(56, 189, 248, 0)');
  rim.addColorStop(1, 'rgba(192, 132, 252, 0.28)');
  sCtx.fillStyle = rim;
  sCtx.fillRect(0, 0, w, h);
  sCtx.restore();
}

/**
 * 2. GOLDEN: Flattering Golden-Hour sunset portrait glow
 * Enhances natural skin tones with warm amber-peach sunlight.
 */
function applyGolden(sCtx, w, h) {
  sCtx.save();
  sCtx.filter = 'contrast(1.1) saturate(1.25) brightness(1.06)';
  sCtx.drawImage(sCtx.canvas, 0, 0);
  sCtx.filter = 'none';

  const warm = sCtx.createLinearGradient(0, 0, w, h);
  warm.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
  warm.addColorStop(0.6, 'rgba(249, 115, 22, 0.2)');
  warm.addColorStop(1, 'rgba(244, 114, 182, 0.22)');
  sCtx.globalCompositeOperation = 'soft-light';
  sCtx.fillStyle = warm;
  sCtx.fillRect(0, 0, w, h);

  // Soft corner sunlight bloom
  sCtx.globalCompositeOperation = 'screen';
  const sun = sCtx.createRadialGradient(w * 0.14, h * 0.14, 4, w * 0.14, h * 0.14, w * 0.6);
  sun.addColorStop(0, 'rgba(253, 224, 71, 0.26)');
  sun.addColorStop(1, 'rgba(251, 146, 60, 0)');
  sCtx.fillStyle = sun;
  sCtx.fillRect(0, 0, w, h);
  sCtx.restore();
}

/**
 * 3. NOIR: Razor-sharp Studio Black & White with gentle portrait vignette
 */
function applyNoir(sCtx, w, h) {
  sCtx.save();
  sCtx.filter = 'grayscale(1) contrast(1.28) brightness(1.04)';
  sCtx.drawImage(sCtx.canvas, 0, 0);
  sCtx.filter = 'none';

  sCtx.globalCompositeOperation = 'multiply';
  const vig = sCtx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.78);
  vig.addColorStop(0, 'rgba(255, 255, 255, 1)');
  vig.addColorStop(1, 'rgba(130, 135, 148, 0.85)');
  sCtx.fillStyle = vig;
  sCtx.fillRect(0, 0, w, h);
  sCtx.restore();
}

/**
 * 4. PRISM: Crisp Cool Cinematic Teal & Lavender light-leak
 */
function applyPrism(sCtx, w, h) {
  sCtx.save();
  sCtx.filter = 'contrast(1.14) saturate(1.3) brightness(1.04)';
  sCtx.drawImage(sCtx.canvas, 0, 0);
  sCtx.filter = 'none';

  const cine = sCtx.createLinearGradient(0, 0, w, h);
  cine.addColorStop(0, 'rgba(34, 211, 238, 0.3)');
  cine.addColorStop(0.5, 'rgba(99, 102, 241, 0.18)');
  cine.addColorStop(1, 'rgba(192, 132, 252, 0.32)');
  sCtx.globalCompositeOperation = 'soft-light';
  sCtx.fillStyle = cine;
  sCtx.fillRect(0, 0, w, h);

  // Subtle pastel prism flare on outer corners
  sCtx.globalCompositeOperation = 'screen';
  const flare = sCtx.createRadialGradient(w * 0.86, h * 0.18, 4, w * 0.86, h * 0.18, w * 0.55);
  flare.addColorStop(0, 'rgba(103, 232, 249, 0.22)');
  flare.addColorStop(1, 'rgba(192, 132, 252, 0)');
  sCtx.fillStyle = flare;
  sCtx.fillRect(0, 0, w, h);
  sCtx.restore();
}

/**
 * Renders the mirrored live video frame at full native resolution
 * and applies all enabled filter layers in stack order.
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

  // 2. Apply each enabled layer at full native resolution (zero downscaling)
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

    const sCtx = getScratchContext(boundW, boundH);
    sCtx.drawImage(ctx.canvas, boundX, boundY, boundW, boundH, 0, 0, boundW, boundH);

    switch (layer.filterId) {
      case 'neon':
        applyNeon(sCtx, boundW, boundH);
        break;
      case 'golden':
        applyGolden(sCtx, boundW, boundH);
        break;
      case 'noir':
        applyNoir(sCtx, boundW, boundH);
        break;
      case 'prism':
        applyPrism(sCtx, boundW, boundH);
        break;
      default:
        break;
    }

    ctx.save();
    ctx.translate(cx, cy);
    if (tiltRad !== 0) {
      ctx.rotate(tiltRad);
    }
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(-clampedW / 2, -clampedH / 2, clampedW, clampedH, layer.fullFrame ? 0 : 16);
    } else {
      ctx.rect(-clampedW / 2, -clampedH / 2, clampedW, clampedH);
    }
    ctx.clip();
    if (tiltRad !== 0) {
      ctx.rotate(-tiltRad);
    }
    ctx.translate(-cx, -cy);
    ctx.drawImage(scratchCanvas, 0, 0, boundW, boundH, boundX, boundY, boundW, boundH);
    ctx.restore();
  }
}

/**
 * Stamps a clean, subtle HANDPIX exhibition badge onto the captured photo canvas.
 */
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
