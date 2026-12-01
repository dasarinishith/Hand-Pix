export const FILTERS = [
  {
    id: 'neon',
    name: 'Neon',
    description: 'Vibrant purple & blue cyber glow',
    accent: '#a855f7',
    secondaryAccent: '#38bdf8',
    badge: 'CYBER',
  },
  {
    id: 'golden',
    name: 'Golden',
    description: 'Warm sunset portrait glow',
    accent: '#f59e0b',
    secondaryAccent: '#fb7185',
    badge: 'WARM',
  },
  {
    id: 'noir',
    name: 'Noir',
    description: 'Crisp studio black & white',
    accent: '#e2e8f0',
    secondaryAccent: '#94a3b8',
    badge: 'B&W',
  },
  {
    id: 'prism',
    name: 'Prism',
    description: 'Cool cinematic teal & lavender',
    accent: '#22d3ee',
    secondaryAccent: '#c084fc',
    badge: 'CINE',
  },
];

export const FILTER_MAP = Object.fromEntries(FILTERS.map((f) => [f.id, f]));

/**
 * Generates an attractive procedural Canvas preview thumbnail (data URL)
 * for each of the four studio filters.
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
  } else if (filterId === 'golden') {
    sky.addColorStop(0, '#451a03');
    sky.addColorStop(0.5, '#d97706');
    sky.addColorStop(1, '#fb7185');
  } else if (filterId === 'noir') {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.55, '#475569');
    sky.addColorStop(1, '#cbd5e1');
  } else {
    // prism
    sky.addColorStop(0, '#083344');
    sky.addColorStop(0.5, '#0e7490');
    sky.addColorStop(1, '#7e22ce');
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
  } else if (filterId === 'golden') {
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 22;
  } else if (filterId === 'noir') {
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 12;
  } else {
    ctx.fillStyle = '#67e8f9';
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 20;
  }
  ctx.fill();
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

  if (filterId === 'neon') {
    ctx.fillStyle = '#140826';
    ctx.fill();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (filterId === 'golden') {
    ctx.fillStyle = '#78350f';
    ctx.fill();
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (filterId === 'noir') {
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#164e63';
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Portrait silhouette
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
  } else if (filterId === 'golden') {
    ctx.fillStyle = '#451a03';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (filterId === 'noir') {
    ctx.fillStyle = '#020617';
    ctx.fill();
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
}
