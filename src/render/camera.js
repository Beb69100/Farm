export function createCamera() {
  return {
    x: 0,
    y: 0,
    lerp: 8
  };
}

export function updateCamera(camera, target, dt) {
  const factor = Math.min(1, camera.lerp * dt);
  camera.x += (target.x - camera.x) * factor;
  camera.y += (target.y - camera.y) * factor;
}
