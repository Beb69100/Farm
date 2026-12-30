export function createInput(canvas) {
  const keys = new Set();
  const baseEl = document.getElementById('joystick-base');
  const knobEl = document.getElementById('joystick-knob');

  const joy = {
    active: false,
    pointerId: null,
    ox: 0,
    oy: 0,
    dx: 0,
    dy: 0,
    maxRadius: 46
  };

  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('pointerdown', (e) => {
    if (joy.active) return;
    joy.active = true;
    joy.pointerId = e.pointerId;
    joy.ox = e.clientX;
    joy.oy = e.clientY;
    joy.dx = 0;
    joy.dy = 0;

    baseEl.style.left = `${joy.ox}px`;
    baseEl.style.top = `${joy.oy}px`;
    knobEl.style.transform = 'translate(0px, 0px)';
    baseEl.classList.remove('hidden');
  });

  window.addEventListener('pointermove', (e) => {
    if (!joy.active || e.pointerId !== joy.pointerId) return;
    const vx = e.clientX - joy.ox;
    const vy = e.clientY - joy.oy;
    const dist = Math.hypot(vx, vy);
    const clamped = Math.min(dist, joy.maxRadius);
    const angle = Math.atan2(vy, vx);

    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    knobEl.style.transform = `translate(${kx}px, ${ky}px)`;

    joy.dx = dist > 6 ? kx / joy.maxRadius : 0;
    joy.dy = dist > 6 ? ky / joy.maxRadius : 0;
  });

  const endJoy = (e) => {
    if (!joy.active || e.pointerId !== joy.pointerId) return;
    joy.active = false;
    joy.pointerId = null;
    joy.dx = 0;
    joy.dy = 0;
    baseEl.classList.add('hidden');
  };

  window.addEventListener('pointerup', endJoy);
  window.addEventListener('pointercancel', endJoy);

  return {
    getVector() {
      let x = joy.dx;
      let y = joy.dy;

      // Support clavier AZERTY (ZQSD), QWERTY (WASD) et flèches
      if (keys.has('arrowleft') || keys.has('q') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('z') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;

      const mag = Math.hypot(x, y);
      if (mag > 1) {
        x /= mag;
        y /= mag;
      }
      return { x, y };
    }
  };
}
