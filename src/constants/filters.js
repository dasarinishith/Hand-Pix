export const FILTERS = [
  {
    id: 'neon',
    name: 'Neon',
    description: 'Glowing purple & electric blue',
    accent: '#a855f7',
    secondaryAccent: '#38bdf8',
    badge: 'CYBER',
  },
  {
    id: 'thermal',
    name: 'Thermal',
    description: 'Infrared heat-vision spectrum',
    accent: '#f97316',
    secondaryAccent: '#facc15',
    badge: 'HEAT',
  },
  {
    id: 'glitch',
    name: 'Glitch',
    description: 'RGB chromatic split & scanlines',
    accent: '#ec4899',
    secondaryAccent: '#22d3ee',
    badge: 'RGB',
  },
  {
    id: 'hologram',
    name: 'Hologram',
    description: 'Sci-fi cyan holographic projection',
    accent: '#06b6d4',
    secondaryAccent: '#67e8f9',
    badge: 'HOLO',
  },
];

export const FILTER_MAP = Object.fromEntries(FILTERS.map((f) => [f.id, f]));

/**
 * Generates an attractive procedural Canvas preview thumbnail (data URL)
 * for each of the four futuristic filters.
 */
export function createFilterThumbnail(filterId) {
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 240, 140);
  if (filterId === 'neon') {
    sky.addColorStop(0, '#1e0b36');
    sky.addColorStop(0.55, '#4c1d95');
    sky.addColorStop(1, '#0284c7');
  } else if (filterId === 'thermal') {
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.5, '#be185d');
    sky.addColorStop(1, '#f97316');
  } else if (filterId === 'glitch') {
    sky.addColorStop(0, '#09090b');
    sky.addColorStop(0.5, '#3b0764');
    sky.addColorStop(1, '#083344');
  } else {
    // hologram
    sky.addColorStop(0, '#042f2e');
    sky.addColorStop(0.55, '#0e7490');
    sky.addColorStop(1, '#083344');
  }

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 240, 140);

  // Sun / orb
  ctx.save();
  ctx.beginPath();
  ctx.arc(178, 42, 24, 0, Math.PI * 2);
  if (filterId === 'neon') {
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 22;
  } else if (filterId === 'thermal') {
    ctx.fillStyle = '#fef08a';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 24;
  } else if (filterId === 'glitch') {
    ctx.fillStyle = '#ec4899';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 16;
  } else {
    ctx.fillStyle = '#67e8f9';
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 22;
  }
  ctx.fill();
  ctx.restore();

  // Stylized mountain / horizon wave
  ctx.beginPath();
  ctx.moveTo(0, 110);
  ctx.lineTo(55, 68);
  ctx.lineTo(110, 96);
  ctx.lineTo(165, 58);
  ctx.lineTo(240, 102);
  ctx.lineTo(240, 140);
  ctx.lineTo(0, 140);
  ctx.closePath();

  if (filterId === 'neon') {
    ctx.fillStyle = '#140826';
    ctx.fill();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (filterId === 'thermal') {
    ctx.fillStyle = '#7c2d12';
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (filterId === 'glitch') {
    ctx.fillStyle = '#18181b';
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#083344';
    ctx.fill();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Foreground portrait silhouette
  ctx.save();
  ctx.beginPath();
  ctx.arc(82, 74, 17, 0, Math.PI * 2);
  ctx.moveTo(50, 140);
  ctx.quadraticCurveTo(52, 98, 82, 98);
  ctx.quadraticCurveTo(112, 98, 114, 140);
  ctx.closePath();

  if (filterId === 'neon') {
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (filterId === 'thermal') {
    ctx.fillStyle = '#f97316';
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (filterId === 'glitch') {
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
    ctx.fill();
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Scanlines for glitch & hologram
  if (filterId === 'glitch' || filterId === 'hologram') {
    ctx.fillStyle = filterId === 'hologram' ? 'rgba(103, 232, 249, 0.16)' : 'rgba(255, 255, 255, 0.1)';
    for (let y = 0; y < 140; y += 6) {
      ctx.fillRect(0, y, 240, 1.5);
    }
  }

  return canvas.toDataURL('image/png');
}
