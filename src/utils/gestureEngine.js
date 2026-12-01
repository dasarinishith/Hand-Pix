const PINCH_ENTER_RATIO = 0.40;
const PINCH_EXIT_RATIO = 0.54;
const PINCH_CLICK_HOLD_MS = 650; // For modal button clicks (Save / Share / New Session)
const OPEN_HAND_HOLD_MS = 2000; // 2.0 seconds open-hand hold to lock & advance to next filter
const NEW_FILTER_COOLDOWN_MS = 2500; // Minimum 2.5s before next open-hand hold can start
const OPEN_HAND_MIN_PINCH_RATIO = 0.55;
const OPEN_FLICKER_GRACE_MS = 260;
const HAND_LOSS_GRACE_MS = 320;
const CURSOR_EMA_ALPHA = 0.45;
const ACTIVE_ZONE_MIN = 0.12;
const ACTIVE_ZONE_MAX = 0.88;

function remapToScreen(normVal) {
  const mapped = (normVal - ACTIVE_ZONE_MIN) / (ACTIVE_ZONE_MAX - ACTIVE_ZONE_MIN);
  return Math.max(0.02, Math.min(0.98, mapped));
}

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerExtended(landmarks, tipIdx, pipIdx, factor = 1.08) {
  const wrist = landmarks[0];
  const tip = landmarks[tipIdx];
  const pip = landmarks[pipIdx];
  return dist2D(tip, wrist) > dist2D(pip, wrist) * factor;
}

function detectOpenHand(landmarks, pinchRatio) {
  if (pinchRatio < OPEN_HAND_MIN_PINCH_RATIO) return false;
  let extendedCount = 0;
  if (isFingerExtended(landmarks, 8, 6, 1.08)) extendedCount++;
  if (isFingerExtended(landmarks, 12, 10, 1.08)) extendedCount++;
  if (isFingerExtended(landmarks, 16, 14, 1.08)) extendedCount++;
  if (isFingerExtended(landmarks, 20, 18, 1.06)) extendedCount++;
  return extendedCount >= 3;
}

function createInitialHandState(handKey) {
  return {
    id: handKey,
    detected: false,
    visible: false,
    x: 0.5,
    y: 0.5,
    mode: 'idle', // 'idle' | 'pinch' | 'open'
    isPinching: false,
    pinchStartAt: 0,
    pinchClickedInCycle: false,
    openHoldStartAt: 0,
    openLastValidAt: 0,
    openHoldProgress: 0,
    pinchRatio: 1,
    lastSeenAt: 0,
  };
}

export class TwoHandGestureEngine {
  constructor() {
    this.hands = {
      left: createInitialHandState('left'),
      right: createInitialHandState('right'),
    };
    this.prevTwoHandSpan = null;
    this.smoothedTiltDeg = 0;
    this.advanceCooldownUntil = 0;
  }

  reset() {
    this.hands.left = createInitialHandState('left');
    this.hands.right = createInitialHandState('right');
    this.prevTwoHandSpan = null;
    this.smoothedTiltDeg = 0;
    this.advanceCooldownUntil = 0;
  }

  update(results, now = performance.now()) {
    const events = [];
    const landmarksList = results?.landmarks || [];
    const handednessList = results?.handednesses || [];

    const assignedSlots = new Set();
    const mappedDetections = [];

    for (let i = 0; i < landmarksList.length && i < 2; i++) {
      const landmarks = landmarksList[i];
      const rawLabel = handednessList[i]?.[0]?.categoryName?.toLowerCase() || '';
      let slot = rawLabel === 'left' ? 'left' : rawLabel === 'right' ? 'right' : null;

      if (!slot || assignedSlots.has(slot)) {
        const remaining = ['left', 'right'].filter((s) => !assignedSlots.has(s));
        slot = remaining[0];
      }

      if (slot) {
        assignedSlots.add(slot);
        mappedDetections.push({ slot, landmarks });
      }
    }

    let triggeredAdvanceThisFrame = false;

    for (const { slot, landmarks } of mappedDetections) {
      const state = this.hands[slot];
      const wrist = landmarks[0];
      const indexMcp = landmarks[5];
      const middleMcp = landmarks[9];
      const pinkyMcp = landmarks[17];
      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];

      const palmSize = Math.max(
        dist2D(wrist, middleMcp),
        dist2D(indexMcp, pinkyMcp) * 1.25,
        0.04
      );
      const pinchDist = dist2D(thumbTip, indexTip);
      const pinchRatio = pinchDist / palmSize;

      const rawCursorX = remapToScreen(1 - indexTip.x);
      const rawCursorY = remapToScreen(indexTip.y);

      if (!state.detected) {
        state.x = rawCursorX;
        state.y = rawCursorY;
      } else {
        state.x += CURSOR_EMA_ALPHA * (rawCursorX - state.x);
        state.y += CURSOR_EMA_ALPHA * (rawCursorY - state.y);
      }

      state.detected = true;
      state.visible = true;
      state.lastSeenAt = now;
      state.pinchRatio = pinchRatio;

      // 1. Pinch detection (1-hand move / 2-hand resize & tilt / modal click)
      if (!state.isPinching && pinchRatio < PINCH_ENTER_RATIO) {
        state.isPinching = true;
        state.pinchStartAt = now;
        state.pinchClickedInCycle = false;
        state.openHoldStartAt = 0;
        state.openHoldProgress = 0;
        state.mode = 'pinch';
      } else if (state.isPinching && pinchRatio <= PINCH_EXIT_RATIO) {
        state.mode = 'pinch';
        if (!state.pinchClickedInCycle && now - state.pinchStartAt >= PINCH_CLICK_HOLD_MS) {
          state.pinchClickedInCycle = true;
          events.push({
            type: 'pinch_click',
            hand: slot,
            x: state.x,
            y: state.y,
            timestamp: now,
          });
        }
      } else if (state.isPinching && pinchRatio > PINCH_EXIT_RATIO) {
        state.isPinching = false;
        state.pinchStartAt = 0;
        state.pinchClickedInCycle = false;
        state.mode = 'idle';
      }

      // 2. Open-hand 2-second hold detection (blocked during 2.5s new-filter cooldown)
      if (!state.isPinching) {
        const inCooldown = now < this.advanceCooldownUntil || triggeredAdvanceThisFrame;
        const isOpen = !inCooldown && detectOpenHand(landmarks, pinchRatio);

        if (isOpen) {
          state.mode = 'open';
          state.openLastValidAt = now;

          if (!state.openHoldStartAt) {
            state.openHoldStartAt = now;
            state.openHoldProgress = 0;
          } else {
            const elapsed = now - state.openHoldStartAt;
            state.openHoldProgress = Math.min(1, elapsed / OPEN_HAND_HOLD_MS);

            if (elapsed >= OPEN_HAND_HOLD_MS) {
              triggeredAdvanceThisFrame = true;
              this.advanceCooldownUntil = now + NEW_FILTER_COOLDOWN_MS;
              events.push({
                type: 'open_hold_confirm',
                hand: slot,
                timestamp: now,
              });
            }
          }
        } else if (
          !inCooldown &&
          state.openHoldStartAt &&
          now - state.openLastValidAt < OPEN_FLICKER_GRACE_MS
        ) {
          state.mode = 'open';
        } else {
          state.openHoldStartAt = 0;
          state.openHoldProgress = 0;
          state.mode = 'idle';
        }
      }
    }

    // If we just advanced to a new filter, reset open-hand hold state on BOTH hands
    if (triggeredAdvanceThisFrame) {
      for (const slot of ['left', 'right']) {
        this.hands[slot].openHoldStartAt = 0;
        this.hands[slot].openHoldProgress = 0;
        if (this.hands[slot].mode === 'open') {
          this.hands[slot].mode = 'idle';
        }
      }
    }

    // Handle temporary hand loss gracefully
    for (const slot of ['left', 'right']) {
      if (!assignedSlots.has(slot)) {
        const state = this.hands[slot];
        state.detected = false;

        if (state.visible && now - state.lastSeenAt > HAND_LOSS_GRACE_MS) {
          state.visible = false;
          state.isPinching = false;
          state.openHoldStartAt = 0;
          state.openHoldProgress = 0;
          state.mode = 'idle';
        }
      }
    }

    // 3. Pinching transforms:
    //    - Both hands pinching -> Resize + Tilt + Move
    //    - One hand pinching   -> Move active filter window
    const left = this.hands.left;
    const right = this.hands.right;
    const leftPinch = left.visible && left.isPinching;
    const rightPinch = right.visible && right.isPinching;

    if (leftPinch && rightPinch) {
      const pA = left.x <= right.x ? left : right;
      const pB = left.x <= right.x ? right : left;

      const span = Math.hypot(pB.x - pA.x, pB.y - pA.y);
      const rawTiltDeg = (Math.atan2(pB.y - pA.y, Math.max(0.05, pB.x - pA.x)) * 180) / Math.PI;
      const clampedTilt = Math.max(-35, Math.min(35, rawTiltDeg));
      this.smoothedTiltDeg += 0.3 * (clampedTilt - this.smoothedTiltDeg);

      const dSpan = this.prevTwoHandSpan !== null ? span - this.prevTwoHandSpan : 0;
      this.prevTwoHandSpan = span;

      events.push({
        type: 'two_hand_transform',
        dSpan: Math.abs(dSpan) > 0.002 ? dSpan : 0,
        tiltDeg: this.smoothedTiltDeg,
        centerX: (left.x + right.x) / 2,
        centerY: (left.y + right.y) / 2,
        timestamp: now,
      });
    } else {
      this.prevTwoHandSpan = null;
      if (leftPinch || rightPinch) {
        const activePinch = leftPinch ? left : right;
        events.push({
          type: 'single_hand_move',
          centerX: activePinch.x,
          centerY: activePinch.y,
          timestamp: now,
        });
      }
    }

    return {
      hands: {
        left: { ...this.hands.left },
        right: { ...this.hands.right },
      },
      events,
    };
  }
}
