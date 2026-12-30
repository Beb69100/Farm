import { drawPlayer } from './sprites.js';

export function renderEntities(ctx, canvas, state, camera) {
  ctx.save();
  ctx.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);

  drawPlayer(ctx, state.player);

  ctx.restore();
}
