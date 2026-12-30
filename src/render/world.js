import {
  drawWater,
  drawIsland,
  drawBridge,
  drawPad,
  drawMillFloor,
  drawRegisterFloor,
  drawMoneyPile
} from './sprites.js';

export function renderWorld(ctx, canvas, state, camera) {
  drawWater(ctx, canvas.width, canvas.height, camera, state.time);

  ctx.save();
  ctx.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);

  const wheatPlot = state.wheatZone?.plot;
  for (const isl of state.islands) {
    drawIsland(ctx, isl, isl.id === 'wheat' ? wheatPlot : null);
  }
  for (const br of state.bridges) {
    drawBridge(ctx, br);
  }

  // Pads d'achat révélés au sol
  for (const pad of state.pads) {
    if (pad.unlocked && !pad.completed) {
      drawPad(ctx, pad, state.time);
    }
  }

  // Zones au sol de l'Îlot Blé
  if (state.wheatZone) {
    drawMillFloor(ctx, state.wheatZone.mill);
    drawRegisterFloor(ctx, state.wheatZone.register);
    drawMoneyPile(ctx, state.wheatZone.register.moneyPile, state.time);
  }

  ctx.restore();
}
