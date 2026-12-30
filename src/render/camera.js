export function createCamera() {
  return {
    x: 0,
    y: 0,
    zoom: 1,
    lerp: 8
  };
}

export function updateCamera(camera, target, dt, overview = false) {
  const factor = Math.min(1, camera.lerp * dt);
  const tx = overview ? -20 : target.x;
  const ty = overview ? 240 : target.y;
  const tz = overview ? 0.36 : 1;

  camera.x += (tx - camera.x) * factor;
  camera.y += (ty - camera.y) * factor;
  camera.zoom += (tz - camera.zoom) * factor;
}
