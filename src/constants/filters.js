export const FILTERS = [
  {
    id: 'neon',
    name: 'Neon',
    description: 'Cyberpunk purple & electric blue',
    accent: '#a855f7',
    secondaryAccent: '#38bdf8',
    badge: 'SQUARE',
    shape: 'square',
  },
  {
    id: 'anime',
    name: 'Anime',
    description: 'Cel-shaded cartoon & bold ink',
    accent: '#ec4899',
    secondaryAccent: '#f472b6',
    badge: 'RECT',
    shape: 'rectangle',
  },
  {
    id: 'thermal',
    name: 'Thermal',
    description: 'Infrared heat-vision spectrum',
    accent: '#f97316',
    secondaryAccent: '#facc15',
    badge: 'TRIANGLE',
    shape: 'triangle',
  },
  {
    id: 'noir',
    name: 'Noir',
    description: 'High-contrast studio monochrome',
    accent: '#e2e8f0',
    secondaryAccent: '#94a3b8',
    badge: 'CIRCLE',
    shape: 'circle',
  },
];

export const FILTER_MAP = Object.fromEntries(FILTERS.map((f) => [f.id, f]));

/**
 * Generates an attractive procedural Canvas preview thumbnail (data URL)
 * for each of the four filters.
 */
export function createFilterThumbnail(filterId) {
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 240, 140);
  if (filterId === 'neon') {
    sky.addColorStop(0, '#1e0b36');
    sky.addColorStop(0.55, '#6d28d9');
    sky.addColorStop(1, '#0284c7');
  } else if (filterId === 'anime') {
    sky.addColorStop(0, '#831843');
    sky.addColorStop(0.55, '#db2777');
    sky.addColorStop(1, '#38bdf8');
  } else if (filterId === 'thermal') {
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.5, '#be185d');
    sky.addColorStop(1, '#f97316');
  } else {
    // noir
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.55, '#475569');
    sky.addColorStop(1, '#cbd5e1');
  }

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 240, 140);

  // Shape emblem in thumbnail corner
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  if (filterId === 'neon') {
    ctx.strokeRect(168, 22, 34, 34);
  } else if (filterId === 'anime') {
    ctx.strokeRect(156, 26, 48, 28);
  } else if (filterId === 'thermal') {
    ctx.beginPath();
    ctx.moveTo(185, 20);
    ctx.lineTo(205, 56);
    ctx.lineTo(165, 56);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(185, 39, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Horizon wave
  ctx.beginPath();
  ctx.moveTo(0, 110);
  ctx.lineTo(55, 68);
  ctx.lineTo(110, 96);
  ctx.lineTo(165, 58);
  ctx.lineTo(240, 102);
  ctx.lineTo(240, 140);
  ctx.lineTo(0, 140);
  ctx.closePath();
  ctx.fillStyle =
    filterId === 'neon'
      ? '#140826'
      : filterId === 'anime'
        ? '#500724'
        : filterId === 'thermal'
          ? '#7c2d12'
          : '#0f172a';
  ctx.fill();

  // Portrait silhouette
  ctx.save();
  ctx.beginPath();
  ctx.arc(82, 74, 17, 0, Math.PI * 2);
  ctx.moveTo(50, 140);
  ctx.quadraticCurveTo(52, 98, 82, 98);
  ctx.quadraticCurveTo(112, 98, 114, 140);
  ctx.closePath();
  ctx.fillStyle = filterId === 'thermal' ? '#facc15' : '#09090b';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  return canvas.toDataURL('image/png');
}
