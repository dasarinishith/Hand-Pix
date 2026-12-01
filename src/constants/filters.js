import { applyFilterToImageData } from '../utils/filterProcessor';

export const FILTERS = [
  {
    id: 'neon',
    name: 'Neon',
    description: 'Cyberpunk purple, blue & cyan portrait',
    accent: '#a855f7',
    secondaryAccent: '#38bdf8',
    badge: 'SQUARE',
    shape: 'square',
  },
  {
    id: 'anime',
    name: 'Anime',
    description: 'Clean illustrated anime portrait',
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
    description: 'Cinematic film-noir monochrome',
    accent: '#e2e8f0',
    secondaryAccent: '#94a3b8',
    badge: 'CIRCLE',
    shape: 'circle',
  },
];

export const FILTER_MAP = Object.fromEntries(FILTERS.map((f) => [f.id, f]));

/**
 * Draws a consistent studio sample portrait onto a 240x140 canvas
 * so every filter thumbnail accurately demonstrates the real pixel processor.
 */
function drawSamplePortraitScene(ctx, w, h) {
  // Studio backdrop with warm/cool lighting gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1e293b');
  bg.addColorStop(0.55, '#334155');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft studio key light behind subject
  const keyLight = ctx.createRadialGradient(w * 0.65, h * 0.35, 8, w * 0.65, h * 0.35, w * 0.6);
  keyLight.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
  keyLight.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = keyLight;
  ctx.fillRect(0, 0, w, h);

  // Shoulders / jacket
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.moveTo(52, h);
  ctx.quadraticCurveTo(60, 92, 120, 92);
  ctx.quadraticCurveTo(180, 92, 188, h);
  ctx.closePath();
  ctx.fill();

  // Shirt collar highlight
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(100, 96);
  ctx.lineTo(120, 122);
  ctx.lineTo(140, 96);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.fillStyle = '#d99b78';
  ctx.fillRect(108, 76, 24, 24);

  // Hair back
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(120, 50, 31, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();

  // Face (natural warm skin gradient)
  const skinGrad = ctx.createRadialGradient(114, 52, 6, 120, 58, 32);
  skinGrad.addColorStop(0, '#f3c2a2');
  skinGrad.addColorStop(0.7, '#dfa07c');
  skinGrad.addColorStop(1, '#b87654');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(120, 58, 25, 31, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair bangs
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.moveTo(95, 50);
  ctx.quadraticCurveTo(108, 24, 144, 42);
  ctx.quadraticCurveTo(124, 38, 95, 50);
  ctx.fill();

  // Eyes & brows
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(110, 55, 2.6, 0, Math.PI * 2);
  ctx.arc(130, 55, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(104, 49);
  ctx.quadraticCurveTo(110, 46, 115, 49);
  ctx.moveTo(125, 49);
  ctx.quadraticCurveTo(130, 46, 136, 49);
  ctx.stroke();

  // Subtle smile
  ctx.strokeStyle = '#9a4f3b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(113, 72);
  ctx.quadraticCurveTo(120, 77, 127, 72);
  ctx.stroke();
}

/**
 * Generates a real preview thumbnail by running the actual filter processor
 * on the shared sample portrait.
 */
export function createFilterThumbnail(filterId) {
  const w = 240;
  const h = 140;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  drawSamplePortraitScene(ctx, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  applyFilterToImageData(filterId, imgData, 1);
  ctx.putImageData(imgData, 0, 0);

  return canvas.toDataURL('image/png');
}
