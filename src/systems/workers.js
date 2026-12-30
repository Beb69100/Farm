import { EMPLOYEE_SPECS, MIN_MILK_RESERVE } from '../data/upgrades.js';
import { addFloatingText, saveCheckpoint } from '../state.js';
import { playAlert } from './audio.js';

export function getActivePayrollCost(state) {
  let total = 0;
  for (const emp of state.employees) if (!emp.paused) total += emp.salary;
  return total;
}

function centerOf(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

function moveWorker(emp, tx, ty, speed, dt) {
  const dx = tx - emp.x;
  const dy = ty - emp.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= speed * dt || dist < 4) { emp.x = tx; emp.y = ty; return true; }
  emp.x += (dx / dist) * speed * dt;
  emp.y += (dy / dist) * speed * dt;
  emp.walkTimer += dt * 9;
  return false;
}

function updateWheatWorker(state, emp, cap, speed, dt) {
  const { mill, register: reg, plants } = state.wheatZone;

  if (emp.stack.includes('bread')) {
    const dest = centerOf(reg.standZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length > 0 && reg.stock.length < reg.maxStock) reg.stock.push(emp.stack.pop());
    }
    return;
  }
  if (emp.stack.includes('wheat') && (emp.stack.length >= cap || !plants.some((p) => p.growth >= 1))) {
    const dest = centerOf(mill.inputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length > 0 && mill.input.length < mill.maxInput) mill.input.push(emp.stack.pop());
    }
    return;
  }
  if (emp.stack.length === 0 && mill.output.length > 0 && reg.stock.length < reg.maxStock) {
    const dest = centerOf(mill.outputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length < cap && mill.output.length > 0) emp.stack.push(mill.output.pop());
    }
    return;
  }
  if (emp.stack.length < cap && mill.durability > 0 && mill.input.length < mill.maxInput) {
    const best = plants.filter((p) => p.growth >= 1).sort((a, b) => Math.hypot(a.x - emp.x, a.y - emp.y) - Math.hypot(b.x - emp.x, b.y - emp.y))[0];
    if (best && moveWorker(emp, best.x, best.y, speed, dt)) { best.growth = 0; emp.stack.push('wheat'); }
  }
}

function chooseCowMilkTarget(cz) {
  const list = [cz.packMachine, cz.bottleMachine].filter((m) => m.unlocked && m.durability > 0 && m.input.length < m.maxInput);
  if (list.length === 0) return null;
  if (cz.packMachine.unlocked && cz.packMachine.durability > 0 && cz.packMachine.input.length < cz.packMachine.maxInput && cz.register.stock.length < 3) {
    return cz.packMachine;
  }
  return list.sort((a, b) => a.input.length - b.input.length)[0];
}

function updateCowWorker(state, emp, cap, speed, dt) {
  const cz = state.cowsZone;
  const { register: reg, truckZone: tz } = cz;

  if (emp.stack.includes('milk_pack') || emp.stack.includes('cheese')) {
    const dest = centerOf(reg.standZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length > 0 && reg.stock.length < reg.maxStock) reg.stock.push(emp.stack.pop());
    }
    return;
  }
  if (emp.stack.includes('milk_bottle')) {
    const dest = centerOf(tz.dockZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length > 0 && tz.dockStock.length < tz.maxDock) tz.dockStock.push(emp.stack.pop());
    }
    return;
  }
  if (emp.stack.includes('milk')) {
    const targetM = chooseCowMilkTarget(cz);
    if (targetM) {
      const dest = centerOf(targetM.inputZone);
      if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
        while (emp.stack.length > 0 && targetM.input.length < targetM.maxInput) targetM.input.push(emp.stack.pop());
      }
    }
    return;
  }

  if (cz.packMachine.unlocked && cz.packMachine.output.length > 0 && reg.stock.length < reg.maxStock) {
    const d = centerOf(cz.packMachine.outputZone);
    if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length < cap && cz.packMachine.output.length > 0) emp.stack.push(cz.packMachine.output.pop());
    return;
  }
  if (cz.cheesery.unlocked && cz.cheesery.output.length > 0 && reg.stock.length < reg.maxStock) {
    const d = centerOf(cz.cheesery.outputZone);
    if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length < cap && cz.cheesery.output.length > 0) emp.stack.push(cz.cheesery.output.pop());
    return;
  }
  if (cz.bottleMachine.unlocked && cz.bottleMachine.output.length > 0 && tz.dockStock.length < tz.maxDock) {
    const d = centerOf(cz.bottleMachine.outputZone);
    if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length < cap && cz.bottleMachine.output.length > 0) emp.stack.push(cz.bottleMachine.output.pop());
    return;
  }
  if (cz.milkCans.length > 0 && chooseCowMilkTarget(cz)) {
    const can = cz.milkCans[0];
    if (moveWorker(emp, can.x, can.y, speed, dt)) {
      const idx = cz.milkCans.indexOf(can);
      if (idx !== -1) { cz.milkCans.splice(idx, 1); emp.stack.push('milk'); }
    }
  }
}

function updateCheesemaker(state, emp, cap, speed, dt) {
  const cz = state.cowsZone;
  const ch = cz.cheesery;
  if (!ch.unlocked) return;

  if (emp.stack.length > 0) {
    const dest = centerOf(ch.inputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length > 0 && ch.input.length < ch.maxInput) ch.input.push(emp.stack.pop());
    }
    return;
  }
  if (ch.durability > 0 && ch.input.length < ch.maxInput && cz.milkCans.length > MIN_MILK_RESERVE) {
    const can = cz.milkCans[cz.milkCans.length - 1];
    if (moveWorker(emp, can.x, can.y, speed, dt)) {
      const idx = cz.milkCans.indexOf(can);
      if (idx !== -1 && cz.milkCans.length > MIN_MILK_RESERVE) { cz.milkCans.splice(idx, 1); emp.stack.push('milk'); }
    }
  }
}

// Ouvrier générique pour les 6 nouveaux îlots (Poulailler, Verger, Forêt, Rivière, Rucher, Serre)
function updateExtraWorker(zone, emp, cap, speed, dt) {
  const reg = zone.register;
  const tz = zone.truckZone;

  // 1. Livraison d'un produit fini porté
  if (emp.stack.length > 0) {
    const top = emp.stack[0];
    const isOutput = zone.machines.some((m) => m.outputItem === top);
    if (isOutput) {
      const sendToTruck = tz?.unlocked && tz.itemId === top && tz.dockStock.length < tz.maxDock && (!reg || reg.stock.length >= 4);
      if (sendToTruck) {
        const d = centerOf(tz.dockZone);
        if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length > 0 && tz.dockStock.length < tz.maxDock) tz.dockStock.push(emp.stack.pop());
      } else if (reg && reg.stock.length < reg.maxStock) {
        const d = centerOf(reg.standZone);
        if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length > 0 && reg.stock.length < reg.maxStock) reg.stock.push(emp.stack.pop());
      }
      return;
    }

    // Dépôt de ressource brute dans sa machine dédiée
    const targetM = zone.machines.find((m) => m.unlocked && m.inputItem === top && m.input.length < m.maxInput);
    if (targetM) {
      const d = centerOf(targetM.inputZone);
      if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length > 0 && targetM.input.length < targetM.maxInput) targetM.input.push(emp.stack.pop());
    }
    return;
  }

  // 2. Récupération prioritaire d'un produit fini en sortie de machine
  for (const m of zone.machines) {
    if (!m.unlocked || m.output.length === 0) continue;
    const canDeliver = (reg && reg.stock.length < reg.maxStock) || (tz?.unlocked && tz.itemId === m.outputItem && tz.dockStock.length < tz.maxDock);
    if (!canDeliver) continue;
    const d = centerOf(m.outputZone);
    if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length < cap && m.output.length > 0) emp.stack.push(m.output.pop());
    return;
  }

  // 3. Récolte de ressources brutes (drops animaux, arbres/cultures/ruches ou ponton de pêche)
  const needy = zone.machines.find((m) => m.unlocked && m.durability > 0 && m.input.length < m.maxInput);
  if (!needy) return;

  if (zone.drops?.length > 0 && zone.animalDropItem === needy.inputItem) {
    const drop = zone.drops[0];
    if (moveWorker(emp, drop.x, drop.y, speed, dt)) {
      const idx = zone.drops.indexOf(drop);
      if (idx !== -1) { zone.drops.splice(idx, 1); emp.stack.push(zone.animalDropItem); }
    }
    return;
  }
  if (zone.nodes) {
    const node = zone.nodes.find((n) => n.growth >= 1 && n.itemId === needy.inputItem);
    if (node && moveWorker(emp, node.x, node.y, speed, dt)) {
      emp.actionTimer += dt;
      const delay = zone.id === 'forest' ? 0.55 : 0.05;
      if (emp.actionTimer >= delay) { emp.actionTimer = 0; node.growth = 0; emp.stack.push(node.itemId); }
    }
    return;
  }
  if (zone.fishingZone) {
    const d = centerOf(zone.fishingZone);
    if (moveWorker(emp, d.x, d.y, speed, dt)) {
      emp.actionTimer += dt;
      if (emp.actionTimer >= zone.fishingZone.interval) { emp.actionTimer = 0; emp.stack.push('fish'); }
    }
  }
}

function updatePayroll(state, dt) {
  const cost = getActivePayrollCost(state);
  if (cost <= 0) { state.payroll.timer = state.payroll.interval; return; }

  state.payroll.timer -= dt;
  if (state.payroll.timer > 0) return;
  state.payroll.timer = state.payroll.interval;

  if (state.money >= cost) {
    state.money -= cost;
    saveCheckpoint(state);
    addFloatingText(state, state.player.x, state.player.y - 54, `💸 Paie : -${cost} €`, '#ffd166');
  } else {
    state.money -= cost;
    playAlert();
    state.gameOver = {
      reason: 'bankruptcy',
      title: 'Faillite !',
      message: `Impossible de régler ${cost} € de salaires. Reprends au dernier checkpoint avec un pécule de secours.`
    };
  }
}

export function updateWorkers(state, dt) {
  updatePayroll(state, dt);
  if (state.gameOver) return;

  for (const emp of state.employees) {
    if (emp.paused || emp.role === 'cashier') continue;
    const spec = EMPLOYEE_SPECS[emp.id];
    if (!spec) continue;
    const lvl = state.workerLevels[emp.islandId] || 0;
    const cap = spec.baseCap + lvl;
    const speed = spec.baseSpeed * (1 + 0.18 * lvl);

    if (emp.role === 'cheesemaker') updateCheesemaker(state, emp, cap, speed, dt);
    else if (emp.islandId === 'wheat') updateWheatWorker(state, emp, cap, speed, dt);
    else if (emp.islandId === 'cows') updateCowWorker(state, emp, cap, speed, dt);
    else if (state.extraZones[emp.islandId]) updateExtraWorker(state.extraZones[emp.islandId], emp, cap, speed, dt);
  }
}
