import { PAYROLL_PAD } from '../data/islands.js';
import {
  BASE_PLAYER_SPEED,
  BASE_MAX_STACK,
  getUpgradePrice
} from '../data/upgrades.js';
import {
  addFloatingText,
  getMachineById,
  hireEmployee,
  saveCheckpoint,
  saveState,
  spawnCowEntity
} from '../state.js';
import { isInRect } from './stack.js';

function checkReveal(pad, state) {
  if (pad.type === 'repair') {
    const m = getMachineById(state, pad.machineId);
    if (!m || !m.unlocked) {
      pad.unlocked = false;
      return;
    }
    if (m.durability < 70) {
      if (!pad.unlocked) {
        pad.unlocked = true;
        pad.completed = false;
        pad.paid = 0;
        const missing = (100 - m.durability) / 100;
        pad.price = Math.max(10, Math.round(m.repairCost * missing));
      }
    } else {
      pad.unlocked = false;
      pad.paid = 0;
    }
    return;
  }

  if (pad.unlocked || pad.completed) return;
  const r = pad.revealRule || {};
  if (r.minSales != null && state.stats.totalSales < r.minSales) return;
  if (r.minCowSales != null && state.stats.cowSales < r.minCowSales) return;
  if (r.minEarned != null && state.stats.totalEarned < r.minEarned) return;
  if (r.requiresIsland && !state.islands.some((i) => i.id === r.requiresIsland && i.unlocked)) return;
  if (r.requiresEmployee && !state.employees.some((e) => e.id === r.requiresEmployee)) return;
  if (r.requiresMachine && !getMachineById(state, r.requiresMachine)?.unlocked) return;
  if (r.minCows != null && state.cowsZone.cows.length < r.minCows) return;

  pad.unlocked = true;
  const offsetY = pad.stat === 'maxStack' ? -66 : -48;
  addFloatingText(state, state.player.x, state.player.y + offsetY, `✨ ${pad.label} !`, '#ffe484');
}

function completePad(pad, state) {
  if (pad.type === 'upgrade') {
    pad.level += 1;
    if (pad.stat === 'speed') {
      state.player.speed = Math.round(BASE_PLAYER_SPEED * (1 + 0.2 * pad.level));
      addFloatingText(state, state.player.x, state.player.y - 44, '⚡ Vitesse +20% !', '#ffe484');
    } else if (pad.stat === 'maxStack') {
      state.player.maxStack = BASE_MAX_STACK + 3 * pad.level;
      addFloatingText(state, state.player.x, state.player.y - 44, `🎒 Pile max ${state.player.maxStack} !`, '#ffe484');
    }
    advanceRepeatable(pad);
  } else if (pad.type === 'bridge') {
    const br = state.bridges.find((b) => b.id === pad.bridgeId);
    const isl = state.islands.find((i) => i.id === pad.islandId);
    if (br) br.unlocked = true;
    if (isl) isl.unlocked = true;
    pad.completed = true;
    addFloatingText(state, pad.x + pad.w / 2, pad.y - 14, '🌉 Pont Vaches débloqué !', '#7dff7d');
  } else if (pad.type === 'hire') {
    const emp = hireEmployee(state, pad.employeeId);
    pad.completed = true;
    if (emp) addFloatingText(state, pad.x + pad.w / 2, pad.y - 14, `👷 ${emp.name} embauché !`, '#7dff7d');
  } else if (pad.type === 'workerCap') {
    pad.level += 1;
    state.workerLevels[pad.islandId] = pad.level;
    addFloatingText(state, pad.x + pad.w / 2, pad.y - 14, `⚡ Ouvriers Niv.${pad.level + 1} !`, '#ffe484');
    advanceRepeatable(pad);
  } else if (pad.type === 'cow') {
    pad.level += 1;
    spawnCowEntity(state.cowsZone);
    addFloatingText(state, pad.x + pad.w / 2, pad.y - 14, `🐄 Vache #${state.cowsZone.cows.length} !`, '#ffe484');
    advanceRepeatable(pad);
  } else if (pad.type === 'machine') {
    const m = getMachineById(state, pad.machineId);
    if (m) m.unlocked = true;
    if (pad.machineId === 'bottle_machine') state.cowsZone.truckZone.unlocked = true;
    if (pad.machineId === 'cheesery') hireEmployee(state, 'cow_cheesemaker');
    pad.completed = true;
    addFloatingText(state, pad.x + pad.w / 2, pad.y - 14, `🏭 ${pad.label} actif !`, '#7dff7d');
  } else if (pad.type === 'repair') {
    const m = getMachineById(state, pad.machineId);
    if (m) {
      m.durability = 100;
      addFloatingText(state, m.body.x + m.body.w / 2, m.body.y - 12, `🔧 ${m.name} réparé !`, '#7dff7d');
    }
    pad.paid = 0;
    pad.unlocked = false;
  }

  saveState(state);
  if (pad.type !== 'repair') saveCheckpoint(state);
}

function advanceRepeatable(pad) {
  if (pad.level >= pad.maxLevel) {
    pad.completed = true;
  } else {
    pad.paid = 0;
    pad.price = getUpgradePrice(pad.basePrice, pad.priceGrowth, pad.level);
    pad.cooldown = 0.8;
  }
}

export function updatePads(state, dt) {
  const p = state.player;

  // Pad Bilan / Paie sur la Place Centrale
  const onPayroll = isInRect(p.x, p.y, PAYROLL_PAD, 4);
  if (onPayroll && !state.ui.payrollPadInside) {
    state.ui.payrollOpen = true;
  }
  state.ui.payrollPadInside = onPayroll;

  for (const pad of state.pads) {
    checkReveal(pad, state);
    if (!pad.unlocked || pad.completed) continue;

    if (pad.cooldown > 0) pad.cooldown = Math.max(0, pad.cooldown - dt);

    const standing = isInRect(p.x, p.y, pad, 4);
    if (!standing) {
      pad.payAcc = 0;
      pad.cooldown = 0;
      continue;
    }

    if (pad.cooldown > 0 || state.money < 1) continue;

    const remaining = pad.price - pad.paid;
    const rate = Math.max(55, pad.price / 1.05);
    pad.payAcc += rate * dt;

    if (pad.payAcc >= 1) {
      const step = Math.min(Math.floor(pad.payAcc), Math.floor(state.money), remaining);
      if (step > 0) {
        pad.payAcc -= step;
        state.money -= step;
        pad.paid += step;
        if (pad.paid >= pad.price) {
          pad.payAcc = 0;
          completePad(pad, state);
        }
      }
    }
  }
}
