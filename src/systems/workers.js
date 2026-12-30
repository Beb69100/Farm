import { EMPLOYEE_SPECS, MIN_MILK_RESERVE } from '../data/upgrades.js';
import { addFloatingText, saveCheckpoint } from '../state.js';
import { playAlert } from './audio.js';
import { updateCollector, updateMechanic } from './globalStaff.js';
import { takeItemFromStack } from './stack.js';

export function getActivePayrollCost(state) {
  let total = 0;
  for (const emp of state.employees) if (!emp.paused) total += emp.salary;
  return total;
}

const centerOf = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const distTo = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function moveWorker(emp, tx, ty, speed, dt) {
  const dx = tx - emp.x, dy = ty - emp.y, dist = Math.hypot(dx, dy);
  if (dist <= speed * dt || dist < 4) { emp.x = tx; emp.y = ty; return true; }
  emp.x += (dx / dist) * speed * dt;
  emp.y += (dy / dist) * speed * dt;
  emp.walkTimer += dt * 9;
  return false;
}

// Représentation uniforme d'un îlot (Blé, Vaches ou îlot extra)
function getZoneContext(state, islandId) {
  if (islandId === 'wheat') {
    const wz = state.wheatZone;
    return {
      machines: [wz.mill], register: wz.register, truckZone: null,
      nodes: wz.plants.map((p) => ({ ref: p, itemId: 'wheat', delay: 0 }))
    };
  }
  if (islandId === 'cows') {
    const cz = state.cowsZone;
    return {
      machines: [cz.packMachine, cz.bottleMachine, cz.cheesery],
      harvestMachines: [cz.packMachine, cz.bottleMachine],
      register: cz.register, truckZone: cz.truckZone, drops: cz.milkCans, dropItem: 'milk'
    };
  }
  const z = state.extraZones[islandId];
  if (!z) return null;
  return {
    machines: z.machines, register: z.register || null, truckZone: z.truckZone || null,
    drops: z.drops || null, dropItem: z.animalDropItem || null, fishingZone: z.fishingZone || null,
    nodes: z.nodes ? z.nodes.map((n) => ({ ref: n, itemId: n.itemId, delay: z.id === 'forest' ? 0.55 : 0 })) : null
  };
}

function getDeliveryTarget(ctx, itemId) {
  const { register: reg, truckZone: tz } = ctx;
  const regOk = reg && reg.acceptedItems.includes(itemId) && reg.stock.length < reg.maxStock;
  const truckOk = tz?.unlocked && tz.itemId === itemId && tz.dockStock.length < tz.maxDock;
  if (regOk && (!truckOk || reg.stock.length < 4)) return { kind: 'reg', dest: centerOf(reg.standZone), reg };
  if (truckOk) return { kind: 'truck', dest: centerOf(tz.dockZone), tz };
  return regOk ? { kind: 'reg', dest: centerOf(reg.standZone), reg } : null;
}

function tryDeliverFinished(emp, ctx, speed, dt) {
  const outputs = new Set(ctx.machines.map((m) => m.outputItem));
  const item = emp.stack.find((id) => outputs.has(id) && getDeliveryTarget(ctx, id));
  const target = item ? getDeliveryTarget(ctx, item) : null;
  if (!target) return false;
  if (moveWorker(emp, target.dest.x, target.dest.y, speed, dt)) {
    const ids = target.kind === 'reg' ? target.reg.acceptedItems : [target.tz.itemId];
    const destArr = target.kind === 'reg' ? target.reg.stock : target.tz.dockStock;
    const maxLen = target.kind === 'reg' ? target.reg.maxStock : target.tz.maxDock;
    for (const id of ids) {
      while (destArr.length < maxLen) {
        const taken = takeItemFromStack(emp.stack, id);
        if (!taken) break;
        destArr.push(taken);
      }
    }
  }
  return true;
}

function pickInputMachine(ctx, itemId) {
  const pool = (ctx.harvestMachines || ctx.machines).filter(
    (m) => m.unlocked && m.inputItem === itemId && m.input.length < m.maxInput
  );
  if (pool.length === 0) return null;
  const reg = ctx.register;
  return pool.sort((a, b) => {
    const brk = (a.durability <= 0 ? 1 : 0) - (b.durability <= 0 ? 1 : 0);
    if (brk !== 0) return brk;
    const aNeed = reg && reg.acceptedItems.includes(a.outputItem) && reg.stock.length < 3 ? -1 : 0;
    const bNeed = reg && reg.acceptedItems.includes(b.outputItem) && reg.stock.length < 3 ? -1 : 0;
    return (aNeed - bNeed) || (a.input.length - b.input.length);
  })[0];
}

function tryDepositRaw(emp, ctx, speed, dt) {
  const rawSet = new Set((ctx.harvestMachines || ctx.machines).map((m) => m.inputItem));
  for (const itemId of emp.stack) {
    if (!rawSet.has(itemId)) continue;
    const m = pickInputMachine(ctx, itemId);
    if (!m) continue;
    const dest = centerOf(m.inputZone);
    if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
      while (m.input.length < m.maxInput) {
        const taken = takeItemFromStack(emp.stack, m.inputItem);
        if (!taken) break;
        m.input.push(taken);
      }
    }
    return true;
  }
  return false;
}

function pickOutputMachine(emp, ctx) {
  const reg = ctx.register;
  const cands = ctx.machines.filter((m) => m.unlocked && m.output.length > 0 && getDeliveryTarget(ctx, m.outputItem));
  if (cands.length === 0) return null;

  // Conserver la cible pendant le trajet pour éviter les allers-retours à vide
  const locked = cands.find((m) => m.id === emp.pickupTargetId);
  if (locked) {
    const starving = reg && reg.stock.length <= 1 && !reg.acceptedItems.includes(locked.outputItem)
      && cands.some((m) => reg.acceptedItems.includes(m.outputItem));
    if (!starving) return locked;
  }
  return cands.sort((a, b) => {
    const aUrg = reg && reg.acceptedItems.includes(a.outputItem) && reg.stock.length <= 3 ? 1 : 0;
    const bUrg = reg && reg.acceptedItems.includes(b.outputItem) && reg.stock.length <= 3 ? 1 : 0;
    if (aUrg !== bUrg) return bUrg - aUrg;
    const ta = getDeliveryTarget(ctx, a.outputItem), tb = getDeliveryTarget(ctx, b.outputItem);
    const fA = ta.kind === 'reg' ? ta.reg.stock.length / ta.reg.maxStock : ta.tz.dockStock.length / ta.tz.maxDock;
    const fB = tb.kind === 'reg' ? tb.reg.stock.length / tb.reg.maxStock : tb.tz.dockStock.length / tb.tz.maxDock;
    return Math.abs(fA - fB) > 0.15 ? fA - fB : b.output.length - a.output.length;
  })[0];
}

function tryPickupOutput(emp, ctx, cap, speed, dt) {
  const m = pickOutputMachine(emp, ctx);
  if (!m) { emp.pickupTargetId = null; return false; }
  // Tolérance +2 anti-deadlock si la pile est pleine de matières premières non déposables
  const maxCap = emp.stack.length >= cap ? cap + 2 : cap;
  if (emp.stack.length >= maxCap) return false;
  emp.pickupTargetId = m.id;
  const dest = centerOf(m.outputZone);
  if (moveWorker(emp, dest.x, dest.y, speed, dt)) {
    while (emp.stack.length < maxCap && m.output.length > 0) emp.stack.push(m.output.pop());
    emp.pickupTargetId = null;
  }
  return true;
}

function countRawInStack(emp, ctx) {
  const rawSet = new Set((ctx.harvestMachines || ctx.machines).map((m) => m.inputItem));
  return emp.stack.filter((id) => rawSet.has(id)).length;
}

function tryHarvestRaw(emp, ctx, cap, speed, dt) {
  if (emp.stack.length >= cap) return false;
  const needy = (ctx.harvestMachines || ctx.machines).filter((m) => m.unlocked && m.durability > 0 && m.input.length < m.maxInput);
  if (needy.length === 0) return false;
  const freeSlots = needy.reduce((sum, m) => sum + (m.maxInput - m.input.length), 0);
  if (countRawInStack(emp, ctx) >= freeSlots) return false;

  const wanted = new Set(needy.map((m) => m.inputItem));
  if (ctx.drops?.length > 0 && wanted.has(ctx.dropItem)) {
    const drop = ctx.drops.reduce((a, b) => (distTo(a, emp) < distTo(b, emp) ? a : b));
    if (moveWorker(emp, drop.x, drop.y, speed, dt)) {
      const idx = ctx.drops.indexOf(drop);
      if (idx !== -1) { ctx.drops.splice(idx, 1); emp.stack.push(ctx.dropItem); }
    }
    return true;
  }
  if (ctx.nodes) {
    const ready = ctx.nodes.filter((n) => n.ref.growth >= 1 && wanted.has(n.itemId));
    if (ready.length > 0) {
      const best = ready.reduce((a, b) => (distTo(a.ref, emp) < distTo(b.ref, emp) ? a : b));
      if (moveWorker(emp, best.ref.x, best.ref.y, speed, dt)) {
        if (best.delay <= 0 || (emp.actionTimer += dt) >= best.delay) {
          emp.actionTimer = 0; best.ref.growth = 0; emp.stack.push(best.itemId);
        }
      }
      return true;
    }
  }
  if (ctx.fishingZone && wanted.has(ctx.fishingZone.itemId)) {
    const d = centerOf(ctx.fishingZone);
    if (moveWorker(emp, d.x, d.y, speed, dt) && (emp.actionTimer += dt) >= ctx.fishingZone.interval) {
      emp.actionTimer = 0; emp.stack.push(ctx.fishingZone.itemId);
    }
    return true;
  }
  return false;
}

// Répartition : avec 2 ouvriers, #1 priorise la livraison (sorties -> caisse/camion), #2 la récolte
function updateIslandWorker(state, emp, cap, speed, dt, slotIndex, teamSize) {
  const ctx = getZoneContext(state, emp.islandId);
  if (!ctx || tryDeliverFinished(emp, ctx, speed, dt)) return;

  const regUrgent = ctx.register && ctx.register.stock.length <= 1 && Boolean(pickOutputMachine(emp, ctx));
  const rawCount = countRawInStack(emp, ctx);
  if (teamSize <= 1 || slotIndex === 0 || regUrgent) {
    if (tryPickupOutput(emp, ctx, cap, speed, dt)) return;
    if (rawCount >= cap && tryDepositRaw(emp, ctx, speed, dt)) return;
    if (tryHarvestRaw(emp, ctx, cap, speed, dt)) return;
    if (rawCount > 0) tryDepositRaw(emp, ctx, speed, dt);
  } else {
    if (rawCount >= cap && tryDepositRaw(emp, ctx, speed, dt)) return;
    if (tryHarvestRaw(emp, ctx, cap, speed, dt)) return;
    if (rawCount > 0 && tryDepositRaw(emp, ctx, speed, dt)) return;
    tryPickupOutput(emp, ctx, cap, speed, dt);
  }
}

function updateCheesemaker(state, emp, cap, speed, dt) {
  const cz = state.cowsZone, ch = cz.cheesery;
  if (!ch.unlocked) return;
  if (emp.stack.length > 0 && ch.input.length < ch.maxInput) {
    const d = centerOf(ch.inputZone);
    if (moveWorker(emp, d.x, d.y, speed, dt)) while (emp.stack.length > 0 && ch.input.length < ch.maxInput) ch.input.push(emp.stack.pop());
    return;
  }
  if (emp.stack.length < cap && ch.durability > 0 && ch.input.length < ch.maxInput && cz.milkCans.length > MIN_MILK_RESERVE) {
    const can = cz.milkCans[cz.milkCans.length - 1];
    if (moveWorker(emp, can.x, can.y, speed, dt)) {
      const idx = cz.milkCans.indexOf(can);
      if (idx !== -1 && cz.milkCans.length > MIN_MILK_RESERVE) { cz.milkCans.splice(idx, 1); emp.stack.push('milk'); }
    }
  }
}

function updatePayroll(state, dt) {
  const cost = getActivePayrollCost(state);
  if (cost <= 0) { state.payroll.timer = state.payroll.interval; return; }
  if ((state.payroll.timer -= dt) > 0) return;
  state.payroll.timer = state.payroll.interval;

  if (state.money >= cost) {
    state.money -= cost;
    saveCheckpoint(state);
    addFloatingText(state, state.player.x, state.player.y - 54, `💸 Paie : -${cost} €`, '#ffd166');
  } else {
    state.money -= cost;
    playAlert();
    state.gameOver = {
      reason: 'bankruptcy', title: 'Faillite !',
      message: `Impossible de régler ${cost} € de salaires. Reprends au dernier checkpoint avec un pécule de secours.`
    };
  }
}

export function updateWorkers(state, dt) {
  updatePayroll(state, dt);
  if (state.gameOver) return;

  const activeByIsland = {};
  for (const emp of state.employees) {
    if (!emp.paused && emp.role === 'worker') (activeByIsland[emp.islandId] ||= []).push(emp);
  }
  for (const emp of state.employees) {
    if (emp.paused || emp.role === 'cashier') continue;
    const spec = EMPLOYEE_SPECS[emp.id];
    if (!spec) continue;
    if (emp.role === 'mechanic') { updateMechanic(state, emp, spec.baseSpeed, dt); continue; }
    if (emp.role === 'collector') { updateCollector(state, emp, spec.baseSpeed, dt); continue; }

    const lvl = state.workerLevels[emp.islandId] || 0;
    const cap = spec.baseCap + lvl;
    const speed = spec.baseSpeed * (1 + 0.18 * lvl);
    if (emp.role === 'cheesemaker') updateCheesemaker(state, emp, cap, speed, dt);
    else {
      const team = activeByIsland[emp.islandId] || [emp];
      updateIslandWorker(state, emp, cap, speed, dt, team.indexOf(emp), team.length);
    }
  }
}
