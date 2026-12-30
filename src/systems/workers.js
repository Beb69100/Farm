import { EMPLOYEE_SPECS, MIN_MILK_RESERVE } from '../data/upgrades.js';
import { addFloatingText, saveCheckpoint } from '../state.js';

export function getActivePayrollCost(state) {
  let total = 0;
  for (const emp of state.employees) {
    if (!emp.paused) total += emp.salary;
  }
  return total;
}

function centerOf(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

function moveWorker(emp, tx, ty, speed, dt) {
  const dx = tx - emp.x;
  const dy = ty - emp.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= speed * dt || dist < 4) {
    emp.x = tx;
    emp.y = ty;
    return true;
  }
  emp.x += (dx / dist) * speed * dt;
  emp.y += (dy / dist) * speed * dt;
  emp.walkTimer += dt * 9;
  return false;
}

function updateWheatWorker(state, emp, cap, speed, dt) {
  const wz = state.wheatZone;
  const mill = wz.mill;
  const reg = wz.register;

  if (emp.stack.includes('bread')) {
    const dest = centerOf(reg.standZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length > 0 && reg.stock.length < reg.maxStock) {
        reg.stock.push(emp.stack.pop());
      }
    }
    return;
  }

  if (emp.stack.includes('wheat') && (emp.stack.length >= cap || !wz.plants.some((p) => p.growth >= 1))) {
    const dest = centerOf(mill.inputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length > 0 && mill.input.length < mill.maxInput) {
        mill.input.push(emp.stack.pop());
      }
    }
    return;
  }

  // Priorité : transporter le pain prêt vers la caisse si le comptoir manque de stock
  if (emp.stack.length === 0 && mill.output.length > 0 && reg.stock.length < reg.maxStock) {
    const dest = centerOf(mill.outputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length < cap && mill.output.length > 0) {
        emp.stack.push(mill.output.pop());
      }
    }
    return;
  }

  // Sinon récolter du blé mûr pour alimenter le Moulin
  if (emp.stack.length < cap && mill.durability > 0 && mill.input.length < mill.maxInput) {
    let best = null;
    let bestD = Infinity;
    for (const plant of wz.plants) {
      if (plant.growth < 1) continue;
      const d = Math.hypot(plant.x - emp.x, plant.y - emp.y);
      if (d < bestD) { bestD = d; best = plant; }
    }
    if (best && moveWorker(emp, best.x, best.y, speed, dt)) {
      best.growth = 0;
      emp.stack.push('wheat');
    }
  }
}

function chooseCowMilkTarget(cz) {
  const candidates = [cz.packMachine, cz.bottleMachine].filter(
    (m) => m.unlocked && m.durability > 0 && m.input.length < m.maxInput
  );
  if (candidates.length === 0) return null;
  if (cz.packMachine.unlocked && cz.packMachine.durability > 0 &&
      cz.packMachine.input.length < cz.packMachine.maxInput && cz.register.stock.length < 3) {
    return cz.packMachine;
  }
  candidates.sort((a, b) => a.input.length - b.input.length);
  return candidates[0];
}

function updateCowWorker(state, emp, cap, speed, dt) {
  const cz = state.cowsZone;
  const reg = cz.register;
  const tz = cz.truckZone;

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

  // Ramasser un produit fini à livrer en priorité
  if (cz.packMachine.unlocked && cz.packMachine.output.length > 0 && reg.stock.length < reg.maxStock) {
    const dest = centerOf(cz.packMachine.outputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length < cap && cz.packMachine.output.length > 0) emp.stack.push(cz.packMachine.output.pop());
    }
    return;
  }
  if (cz.cheesery.unlocked && cz.cheesery.output.length > 0 && reg.stock.length < reg.maxStock) {
    const dest = centerOf(cz.cheesery.outputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length < cap && cz.cheesery.output.length > 0) emp.stack.push(cz.cheesery.output.pop());
    }
    return;
  }
  if (cz.bottleMachine.unlocked && cz.bottleMachine.output.length > 0 && tz.dockStock.length < tz.maxDock) {
    const dest = centerOf(cz.bottleMachine.outputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (emp.stack.length < cap && cz.bottleMachine.output.length > 0) emp.stack.push(cz.bottleMachine.output.pop());
    }
    return;
  }

  // Sinon ramasser un bidon de lait dans le pré
  if (cz.milkCans.length > 0 && chooseCowMilkTarget(cz)) {
    const can = cz.milkCans[0];
    if (moveWorker(emp, can.x, can.y, speed, dt)) {
      const idx = cz.milkCans.indexOf(can);
      if (idx !== -1) {
        cz.milkCans.splice(idx, 1);
        emp.stack.push('milk');
      }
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

  // Respecte la réserve minimale de lait dans le pré pour ne pas bloquer la caisse
  if (ch.durability > 0 && ch.input.length < ch.maxInput && cz.milkCans.length > MIN_MILK_RESERVE) {
    const can = cz.milkCans[cz.milkCans.length - 1];
    if (moveWorker(emp, can.x, can.y, speed, dt)) {
      const idx = cz.milkCans.indexOf(can);
      if (idx !== -1 && cz.milkCans.length > MIN_MILK_RESERVE) {
        cz.milkCans.splice(idx, 1);
        emp.stack.push('milk');
      }
    }
  }
}

function updatePayroll(state, dt) {
  const cost = getActivePayrollCost(state);
  if (cost <= 0) {
    state.payroll.timer = state.payroll.interval;
    return;
  }

  state.payroll.timer -= dt;
  if (state.payroll.timer > 0) return;
  state.payroll.timer = state.payroll.interval;

  if (state.money >= cost) {
    state.money -= cost;
    saveCheckpoint(state);
    addFloatingText(state, state.player.x, state.player.y - 54, `💸 Paie : -${cost} €`, '#ffd166');
  } else {
    state.money -= cost;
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
  }
}
