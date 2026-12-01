/**
 * Finds the interactive [data-pinch-target] element under normalized screen coords (0..1).
 */
export function findPinchTargetAt(normX, normY) {
  const clientX = normX * window.innerWidth;
  const clientY = normY * window.innerHeight;

  const targets = document.querySelectorAll('[data-pinch-target]');
  for (let i = targets.length - 1; i >= 0; i--) {
    const el = targets[i];
    const rect = el.getBoundingClientRect();
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      return {
        element: el,
        id: el.getAttribute('data-pinch-target'),
        rect,
      };
    }
  }
  return null;
}
