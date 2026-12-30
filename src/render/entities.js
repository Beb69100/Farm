import { getAllMachines, getAllRegisters, getAllTruckZones } from '../state.js';
import { renderVisualEffects } from './effects.js';
import {
  drawWheatPlant,
  drawZoneNode,
  drawCow,
  drawZoneAnimal,
  drawGroundDrop,
  drawMilkCan,
  drawMachine,
  drawRegister,
  drawCustomer,
  drawEmployee,
  drawTruck,
  drawHarvester,
  drawPlayer
} from './sprites.js';

export function renderEntities(ctx, canvas, state, camera) {
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  const unlockedSet = new Set(state.islands.filter((i) => i.unlocked).map((i) => i.id));

  for (const plant of state.wheatZone.plants) drawWheatPlant(ctx, plant, state.time);
  for (const can of state.cowsZone.milkCans) drawMilkCan(ctx, can);

  for (const z of Object.values(state.extraZones)) {
    if (!unlockedSet.has(z.id)) continue;
    if (z.drops) {
      for (const drop of z.drops) drawGroundDrop(ctx, drop, z.animalDropItem);
    }
    if (z.nodes) {
      for (const node of z.nodes) drawZoneNode(ctx, node, state.time);
    }
  }

  for (const m of getAllMachines(state)) drawMachine(ctx, m, state.time);
  for (const { reg } of getAllRegisters(state)) drawRegister(ctx, reg);
  for (const tz of getAllTruckZones(state)) drawTruck(ctx, tz);
  drawHarvester(ctx, state.extraZones.forest.harvester, state.time);

  // Tri en profondeur (Y) : joueur, clients, animaux et employés
  const actors = [{ type: 'player', y: state.player.y, data: state.player }];
  for (const { reg } of getAllRegisters(state)) {
    for (const c of reg.customers) actors.push({ type: 'customer', y: c.y, data: c });
  }
  for (const cow of state.cowsZone.cows) actors.push({ type: 'cow', y: cow.y, data: cow });
  for (const z of Object.values(state.extraZones)) {
    if (z.animals) {
      for (const a of z.animals) actors.push({ type: 'animal', y: a.y, data: a });
    }
  }
  for (const emp of state.employees) actors.push({ type: 'employee', y: emp.y, data: emp });

  actors.sort((a, b) => a.y - b.y);

  for (const a of actors) {
    if (a.type === 'player') drawPlayer(ctx, a.data, state.forestToolLevel, state.currentZone);
    else if (a.type === 'customer') drawCustomer(ctx, a.data);
    else if (a.type === 'cow') drawCow(ctx, a.data, state.time);
    else if (a.type === 'animal') drawZoneAnimal(ctx, a.data, state.time);
    else if (a.type === 'employee') drawEmployee(ctx, a.data);
  }

  renderVisualEffects(ctx, state);

  ctx.restore();
}
