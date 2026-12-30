import { getAllMachines } from '../state.js';
import {
  drawWheatPlant,
  drawCow,
  drawMilkCan,
  drawMachine,
  drawRegister,
  drawCustomer,
  drawEmployee,
  drawTruck,
  drawPlayer,
  drawFloatingText
} from './sprites.js';

export function renderEntities(ctx, canvas, state, camera) {
  ctx.save();
  ctx.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);

  for (const plant of state.wheatZone.plants) {
    drawWheatPlant(ctx, plant, state.time);
  }
  for (const can of state.cowsZone.milkCans) {
    drawMilkCan(ctx, can);
  }

  for (const m of getAllMachines(state)) {
    drawMachine(ctx, m, state.time);
  }

  drawRegister(ctx, state.wheatZone.register);
  if (state.cowsZone.packMachine.unlocked) {
    drawRegister(ctx, state.cowsZone.register);
  }

  drawTruck(ctx, state.cowsZone.truckZone);

  // Tri en profondeur (Y) : joueur, clients, vaches et employés
  const actors = [{ type: 'player', y: state.player.y, data: state.player }];
  for (const c of state.wheatZone.register.customers) actors.push({ type: 'customer', y: c.y, data: c });
  for (const c of state.cowsZone.register.customers) actors.push({ type: 'customer', y: c.y, data: c });
  for (const cow of state.cowsZone.cows) actors.push({ type: 'cow', y: cow.y, data: cow });
  for (const emp of state.employees) actors.push({ type: 'employee', y: emp.y, data: emp });

  actors.sort((a, b) => a.y - b.y);

  for (const a of actors) {
    if (a.type === 'player') drawPlayer(ctx, a.data);
    else if (a.type === 'customer') drawCustomer(ctx, a.data);
    else if (a.type === 'cow') drawCow(ctx, a.data, state.time);
    else if (a.type === 'employee') drawEmployee(ctx, a.data);
  }

  for (const fx of state.effects) {
    drawFloatingText(ctx, fx);
  }

  ctx.restore();
}
