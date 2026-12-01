import { describe, expect, it } from 'vitest';
import { TwoHandGestureEngine } from './gestureEngine';

function makeHandLandmarks({ pinching = false, open = false, offsetX = 0.5, offsetY = 0.5 }) {
  const lm = Array.from({ length: 21 }, () => ({ x: offsetX, y: offsetY, z: 0 }));

  // Wrist & MCPs for palmSize ~ 0.2
  lm[0] = { x: offsetX, y: offsetY + 0.15, z: 0 };
  lm[5] = { x: offsetX - 0.06, y: offsetY, z: 0 };
  lm[9] = { x: offsetX, y: offsetY - 0.05, z: 0 };
  lm[17] = { x: offsetX + 0.06, y: offsetY, z: 0 };

  if (pinching) {
    lm[4] = { x: offsetX - 0.01, y: offsetY - 0.12, z: 0 };
    lm[8] = { x: offsetX + 0.01, y: offsetY - 0.12, z: 0 };
  } else if (open) {
    // Wide thumb + all 4 fingers extended far above PIPs
    lm[4] = { x: offsetX - 0.14, y: offsetY - 0.04, z: 0 };
    lm[6] = { x: offsetX - 0.05, y: offsetY - 0.04, z: 0 };
    lm[8] = { x: offsetX - 0.05, y: offsetY - 0.18, z: 0 };
    lm[10] = { x: offsetX, y: offsetY - 0.06, z: 0 };
    lm[12] = { x: offsetX, y: offsetY - 0.20, z: 0 };
    lm[14] = { x: offsetX + 0.04, y: offsetY - 0.05, z: 0 };
    lm[16] = { x: offsetX + 0.04, y: offsetY - 0.18, z: 0 };
    lm[18] = { x: offsetX + 0.08, y: offsetY - 0.02, z: 0 };
    lm[20] = { x: offsetX + 0.08, y: offsetY - 0.14, z: 0 };
  } else {
    // Neutral relaxed hand
    lm[4] = { x: offsetX - 0.08, y: offsetY - 0.05, z: 0 };
    lm[8] = { x: offsetX, y: offsetY - 0.12, z: 0 };
  }

  return lm;
}

describe('TwoHandGestureEngine', () => {
  it('emits open_hold_confirm after 2000ms and enforces 2500ms cooldown', () => {
    const engine = new TwoHandGestureEngine();
    const openLm = makeHandLandmarks({ open: true });
    const results = {
      landmarks: [openLm],
      handednesses: [[{ categoryName: 'Right' }]],
    };

    // t = 0: start hold
    let out = engine.update(results, 1000);
    expect(out.events).toHaveLength(0);
    expect(out.hands.right.mode).toBe('open');

    // t = 1900ms: not yet confirmed
    out = engine.update(results, 2900);
    expect(out.events.some((e) => e.type === 'open_hold_confirm')).toBe(false);

    // t = 2050ms: confirmed!
    out = engine.update(results, 3050);
    expect(out.events.some((e) => e.type === 'open_hold_confirm')).toBe(true);

    // Immediately after (within 2500ms cooldown), holding open hand should NOT re-trigger
    out = engine.update(results, 5200);
    expect(out.events.some((e) => e.type === 'open_hold_confirm')).toBe(false);
  });

  it('emits two_hand_transform when both hands pinch and single_hand_move for one hand', () => {
    const engine = new TwoHandGestureEngine();
    const leftPinch = makeHandLandmarks({ pinching: true, offsetX: 0.35, offsetY: 0.4 });
    const rightPinch = makeHandLandmarks({ pinching: true, offsetX: 0.65, offsetY: 0.5 });

    // Single hand pinch
    let out = engine.update(
      { landmarks: [leftPinch], handednesses: [[{ categoryName: 'Left' }]] },
      1000
    );
    expect(out.events.some((e) => e.type === 'single_hand_move')).toBe(true);

    // Both hands pinching
    out = engine.update(
      {
        landmarks: [leftPinch, rightPinch],
        handednesses: [[{ categoryName: 'Left' }], [{ categoryName: 'Right' }]],
      },
      1050
    );
    const transform = out.events.find((e) => e.type === 'two_hand_transform');
    expect(transform).toBeDefined();
    expect(typeof transform.tiltDeg).toBe('number');
  });
});
