import { PAYROLL_PAD } from '../data/islands.js';
import { getAllMachines } from '../state.js';
import { getActivePayrollCost } from '../systems/workers.js';
import {
  drawWater,
  drawIsland,
  drawBridge,
  drawPayrollBoard,
  drawPad,
  drawMachineFloor,
  drawRegisterFloor,
  drawMoneyPile,
  drawTruckZone
} from './sprites.js';

export function renderWorld(ctx, canvas, state, camera) {
  drawWater(ctx, canvas.width, canvas.height, camera, state.time);

  ctx.save();
  ctx.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);

  for (const isl of state.islands) {
    const decor = isl.id === 'wheat' ? state.wheatZone.plot
      : isl.id === 'cows' ? state.cowsZone.pasture : null;
    drawIsland(ctx, isl, decor);
  }
  for (const br of state.bridges) {
    drawBridge(ctx, br);
  }

  // Panneau Bilan / Paie sur la Place Centrale
  drawPayrollBoard(ctx, PAYROLL_PAD, getActivePayrollCost(state));

  // Pads d'achat & réparation visibles au sol
  for (const pad of state.pads) {
    if (pad.unlocked && !pad.completed) {
      drawPad(ctx, pad, state.time);
    }
  }

  // Zones au sol des machines débloquées
  for (const m of getAllMachines(state)) {
    drawMachineFloor(ctx, m);
  }

  // Zones caisses & billets au sol
  drawRegisterFloor(ctx, state.wheatZone.register);
  drawMoneyPile(ctx, state.wheatZone.register.moneyPile, state.time);

  if (state.cowsZone.packMachine.unlocked) {
    drawRegisterFloor(ctx, state.cowsZone.register);
    drawMoneyPile(ctx, state.cowsZone.register.moneyPile, state.time);
  }

  if (state.cowsZone.truckZone.unlocked) {
    drawTruckZone(ctx, state.cowsZone.truckZone);
    drawMoneyPile(ctx, state.cowsZone.truckZone.moneyPile, state.time);
  }

  ctx.restore();
}
