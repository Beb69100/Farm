import { drawWater, drawIsland, drawBridge } from './sprites.js';

export function renderWorld(ctx, canvas, state, camera) {
  drawWater(ctx, canvas.width, canvas.height, camera, state.time);

  ctx.save();
  ctx.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);

  for (const isl of state.islands) {
    drawIsland(ctx, isl);
  }
  for (const br of state.bridges) {
    drawBridge(ctx, br);
  }

  ctx.restore();
}
