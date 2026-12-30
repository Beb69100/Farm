import {
  drawWheatPlant,
  drawMill,
  drawRegister,
  drawCustomer,
  drawPlayer,
  drawFloatingText
} from './sprites.js';

export function renderEntities(ctx, canvas, state, camera) {
  ctx.save();
  ctx.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);

  const wz = state.wheatZone;
  if (wz) {
    for (const plant of wz.plants) {
      drawWheatPlant(ctx, plant, state.time);
    }
    drawMill(ctx, wz.mill);
    drawRegister(ctx, wz.register);
  }

  // Tri en profondeur (Y) des personnages (joueur + clients)
  const actors = [{ type: 'player', y: state.player.y, data: state.player }];
  if (wz) {
    for (const c of wz.register.customers) {
      actors.push({ type: 'customer', y: c.y, data: c });
    }
  }
  actors.sort((a, b) => a.y - b.y);

  for (const actor of actors) {
    if (actor.type === 'player') {
      drawPlayer(ctx, actor.data);
    } else {
      drawCustomer(ctx, actor.data);
    }
  }

  for (const fx of state.effects) {
    drawFloatingText(ctx, fx);
  }

  ctx.restore();
}
