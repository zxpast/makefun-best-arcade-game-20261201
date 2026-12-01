// Keyboard and mouse: WASD or arrows to move, mouse to face, click or
// Space to pulse, Enter to start, R to kindle again, 1/2/3 to pick a
// blessing. Every press answers in the same frame it is read.
export function makeInput(canvas) {
  const input = {
    mx: 0, my: 0, aimX: 480, aimY: 300, pulse: false,
    keys: {},
    onKey: null, onClick: null,
  };
  const keys = input.keys;
  function keyDir() {
    let x = 0; let y = 0;
    if (keys.a || keys.arrowleft) x -= 1;
    if (keys.d || keys.arrowright) x += 1;
    if (keys.w || keys.arrowup) y -= 1;
    if (keys.s || keys.arrowdown) y += 1;
    input.mx = x; input.my = y;
  }
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    keys[k] = true;
    if (k === ' ') { input.pulse = true; ev.preventDefault(); }
    keyDir();
    if (typeof input.onKey === 'function') input.onKey(k);
  });
  window.addEventListener('keyup', (ev) => {
    keys[ev.key.toLowerCase()] = false;
    keyDir();
  });
  canvas.addEventListener('mousemove', (ev) => {
    const r = canvas.getBoundingClientRect();
    input.aimX = ((ev.clientX - r.left) / r.width) * canvas.width;
    input.aimY = ((ev.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (ev) => {
    const r = canvas.getBoundingClientRect();
    input.aimX = ((ev.clientX - r.left) / r.width) * canvas.width;
    input.aimY = ((ev.clientY - r.top) / r.height) * canvas.height;
    input.pulse = true;
    if (typeof input.onClick === 'function') input.onClick();
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    input.mx = 0; input.my = 0;
  });
  return input;
}
