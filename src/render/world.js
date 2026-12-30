import { PAYROLL_PAD } from '../data/islands.js';
import { getAllMachines, getAllRegisters, getAllTruckZones } from '../state.js';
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

function getIslandDecor(state, isl) {
  if (isl.id === 'wheat') return state.wheatZone.plot;
  if (isl.id === 'cows') return state.cowsZone.pasture;
  const z = state.extraZones?.[isl.id];
  if (!z) return null;
  if (isl.id === 'coop') return z.pen;
  if (isl.id === 'river') return { stream: z.stream, fishingZone: z.fishingZone };
  if (isl.id === 'apiary') return { plot: z.plot, pen: z.pen };
  return z.plot || null;
}

export function renderWorld(ctx, canvas, state, camera) {
  drawWater(ctx, canvas.width, canvas.height, camera, state.time);

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  for (const isl of state.islands) {
    drawIsland(ctx, isl, getIslandDecor(state, isl), state.time);
  }
  for (const br of state.bridges) {
    drawBridge(ctx, br);
  }

  drawPayrollBoard(ctx, PAYROLL_PAD, getActivePayrollCost(state));

  for (const pad of state.pads) {
    if (pad.unlocked && !pad.completed) drawPad(ctx, pad, state.time);
  }

  for (const m of getAllMachines(state)) {
    drawMachineFloor(ctx, m);
  }

  for (const { reg } of getAllRegisters(state)) {
    drawRegisterFloor(ctx, reg);
    drawMoneyPile(ctx, reg.moneyPile, state.time);
  }

  for (const tz of getAllTruckZones(state)) {
    drawTruckZone(ctx, tz);
    drawMoneyPile(ctx, tz.moneyPile, state.time);
  }

  ctx.restore();
}
