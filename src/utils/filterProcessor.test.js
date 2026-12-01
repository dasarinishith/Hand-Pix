import { describe, expect, it } from 'vitest';
import { applyFilterToImageData } from './filterProcessor';

function createSyntheticPortrait(width = 80, height = 60) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const inCenterFace = x >= 25 && x <= 55 && y >= 15 && y <= 45;
      if (inCenterFace) {
        data[idx] = 205;
        data[idx + 1] = 158;
        data[idx + 2] = 130;
      } else if (y < 20) {
        data[idx] = 225;
        data[idx + 1] = 228;
        data[idx + 2] = 232;
      } else {
        data[idx] = 48;
        data[idx + 1] = 52;
        data[idx + 2] = 60;
      }
      data[idx + 3] = 255;
    }
  }
  return { data, width, height };
}

function meanAbsDelta(a, b) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < a.length; i += 4) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    count += 3;
  }
  return sum / count;
}

describe('FilterProcessor Acceptance Tests (NEON, ANIME, THERMAL, NOIR)', () => {
  const filterIds = ['neon', 'anime', 'thermal', 'noir'];

  for (const filterId of filterIds) {
    it(`${filterId}: visibly transforms image at 100% intensity`, () => {
      const original = createSyntheticPortrait();
      const filtered = createSyntheticPortrait();

      applyFilterToImageData(filterId, filtered, 1);

      const delta = meanAbsDelta(original.data, filtered.data);
      expect(delta).toBeGreaterThan(5);
    });
  }

  for (const filterId of ['neon', 'anime', 'noir']) {
    it(`${filterId}: supports adjustable 0% to 100% intensity`, () => {
      const original = createSyntheticPortrait();
      const zero = createSyntheticPortrait();
      const half = createSyntheticPortrait();
      const full = createSyntheticPortrait();

      applyFilterToImageData(filterId, zero, 0);
      applyFilterToImageData(filterId, half, 0.5);
      applyFilterToImageData(filterId, full, 1);

      expect(meanAbsDelta(original.data, zero.data)).toBe(0);
      const halfDelta = meanAbsDelta(original.data, half.data);
      const fullDelta = meanAbsDelta(original.data, full.data);
      expect(halfDelta).toBeGreaterThan(0);
      expect(fullDelta).toBeGreaterThan(halfDelta);
    });
  }
});
