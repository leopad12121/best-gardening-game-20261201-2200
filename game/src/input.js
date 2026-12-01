// Keyboard + mouse input: edge-triggered actions and a click queue the game
// consumes once per frame, so a key press never fires twice and a click is
// never lost between frames.
export function createInput(canvas) {
  const keysDown = new Set();
  const pressed = []; // key strings, in order, consumed by the game each frame
  const clicks = [];  // {x, y, button} in canvas coordinates
  let mouse = { x: -100, y: -100 };

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    keysDown.add(k);
    pressed.push(k);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.key.length === 1 ? e.key.toUpperCase() : e.key);
  });
  canvas.addEventListener('mousemove', (e) => { mouse = toCanvas(e); });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    mouse = p;
    clicks.push({ x: p.x, y: p.y, button: e.button });
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    mouse: () => mouse,
    isDown(k) { return keysDown.has(k); },
    // Drain this frame's pressed keys (each returned once).
    takePressed() { const out = pressed.splice(0, pressed.length); return out; },
    takeClicks() { const out = clicks.splice(0, clicks.length); return out; },
    clear() { pressed.length = 0; clicks.length = 0; },
  };
}
