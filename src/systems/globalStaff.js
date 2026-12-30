import { EMPLOYEE_SPECS } from '../data/upgrades.js';
import {
  addFloatingText,
  getAllMachines,
  getAllRegisters,
  getAllTruckZones
} from '../state.js';
import { spawnParticles } from '../render/effects.js';
import { playCoin, playRepair } from './audio.js';

// Connexions bidirectionnelles des 8 ponts entre les 9 îlots
const BRIDGE_LINKS = {
  central_wheat: ['central', 'wheat'],
  central_cows: ['central', 'cows'],
  cows_coop: ['cows', 'coop'],
  coop_orchard: ['coop', 'orchard'],
  central_forest: ['central', 'forest'],
  wheat_river: ['wheat', 'river'],
  central_apiary: ['central', 'apiary'],
  forest_greenhouse: ['forest', 'greenhouse']
};

function centerOf(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

function findIslandId(state, x, y) {
  for (const isl of state.islands) {
    if (x >= isl.x && x <= isl.x + isl.w && y >= isl.y && y <= isl.y + isl.h) {
      return isl.id;
    }
  }
  let bestId = 'central';
  let bestDist = Infinity;
  for (const isl of state.islands) {
    const cx = Math.max(isl.x, Math.min(isl.x + isl.w, x));
    const cy = Math.max(isl.y, Math.min(isl.y + isl.h, y));
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestDist) { bestDist = d; bestId = isl.id; }
  }
  return bestId;
}

function findFirstBridge(state, fromId, toId) {
  if (fromId === toId) return null;
  const visited = new Set([fromId]);
  const queue = [{ id: fromId, first: null }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const br of state.bridges) {
      if (!br.unlocked) continue;
      const pair = BRIDGE_LINKS[br.id];
      if (!pair) continue;
      const next = pair[0] === cur.id ? pair[1] : pair[1] === cur.id ? pair[0] : null;
      if (!next || visited.has(next)) continue;
      const first = cur.first || { br, to: next };
      if (next === toId) return first;
      visited.add(next);
      queue.push({ id: next, first });
    }
  }
  return null;
}

function stepToward(emp, tx, ty, speed, dt) {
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

// Déplace un employé global entre îlots en passant par les ponts débloqués
function moveAcrossIslands(state, emp, tx, ty, speed, dt) {
  const fromId = findIslandId(state, emp.x, emp.y);
  const toId = findIslandId(state, tx, ty);
  if (fromId === toId) return stepToward(emp, tx, ty, speed, dt);

  const hop = findFirstBridge(state, fromId, toId);
  if (!hop) return stepToward(emp, tx, ty, speed, dt);

  const { br, to } = hop;
  const nextIsl = state.islands.find((i) => i.id === to);
  const cx = br.x + br.w / 2;
  const cy = br.y + br.h / 2;

  if (br.orientation === 'horizontal') {
    const goRight = nextIsl.x + nextIsl.w / 2 > cx;
    const entryX = goRight ? br.x + 4 : br.x + br.w - 4;
    const exitX = goRight ? br.x + br.w + 10 : br.x - 10;
    const aligned = Math.abs(emp.y - cy) <= 18 && (goRight ? emp.x >= entryX - 8 : emp.x <= entryX + 8);
    stepToward(emp, aligned ? exitX : entryX, cy, speed, dt);
  } else {
    const goDown = nextIsl.y + nextIsl.h / 2 > cy;
    const entryY = goDown ? br.y + 4 : br.y + br.h - 4;
    const exitY = goDown ? br.y + br.h + 10 : br.y - 10;
    const aligned = Math.abs(emp.x - cx) <= 18 && (goDown ? emp.y >= entryY - 8 : emp.y <= entryY + 8);
    stepToward(emp, cx, aligned ? exitY : entryY, speed, dt);
  }
  return false;
}

function getAllMoneySources(state) {
  const list = [];
  for (const { reg } of getAllRegisters(state)) {
    list.push({ id: `reg_${reg.id}`, pile: reg.moneyPile });
  }
  for (const tz of getAllTruckZones(state)) {
    list.push({ id: `truck_${tz.itemId}`, pile: tz.moneyPile });
  }
  return list;
}

export function updateMechanic(state, emp, speed, dt) {
  const machines = getAllMachines(state).filter((m) => m.unlocked);
  const broken = machines.filter((m) => m.durability <= 0);
  const worn = machines.filter((m) => m.durability < 80);

  let target = machines.find((m) => m.id === emp.targetId && m.durability < 95) || null;
  if (broken.length > 0 && (!target || target.durability > 0)) {
    target = broken.sort((a, b) =>
      Math.hypot(a.body.x - emp.x, a.body.y - emp.y) - Math.hypot(b.body.x - emp.x, b.body.y - emp.y)
    )[0];
  } else if (!target && worn.length > 0) {
    target = worn.sort((a, b) => {
      const da = Math.hypot(a.body.x - emp.x, a.body.y - emp.y);
      const db = Math.hypot(b.body.x - emp.x, b.body.y - emp.y);
      return (a.durability + da * 0.015) - (b.durability + db * 0.015);
    })[0];
  }

  if (!target) {
    emp.targetId = null;
    emp.actionTimer = 0;
    const home = EMPLOYEE_SPECS[emp.id]?.spawn || { x: -98, y: 60 };
    moveAcrossIslands(state, emp, home.x, home.y, speed, dt);
    return;
  }

  emp.targetId = target.id;
  const spot = centerOf(target.inputZone);
  if (moveAcrossIslands(state, emp, spot.x, spot.y, speed, dt)) {
    emp.actionTimer += dt;
    if (emp.actionTimer >= 1.0) {
      emp.actionTimer = 0;
      target.durability = 100;
      emp.targetId = null;
      playRepair();
      spawnParticles(state, target.body.x + target.body.w / 2, target.body.y + 12, 'sparkle', 7);
      addFloatingText(state, target.body.x + target.body.w / 2, target.body.y - 14, `🔧 ${target.name} OK !`, '#7dff7d');
    }
  } else {
    emp.actionTimer = 0;
  }
}

export function updateCollector(state, emp, speed, dt) {
  const sources = getAllMoneySources(state).filter((s) => s.pile.amount > 0);
  let target = sources.find((s) => s.id === emp.targetId) || null;
  if (!target && sources.length > 0) {
    target = sources.sort((a, b) => {
      const ca = centerOf(a.pile);
      const cb = centerOf(b.pile);
      const sa = a.pile.amount / (1 + Math.hypot(ca.x - emp.x, ca.y - emp.y) / 450);
      const sb = b.pile.amount / (1 + Math.hypot(cb.x - emp.x, cb.y - emp.y) / 450);
      return sb - sa;
    })[0];
  }

  if (!target) {
    emp.targetId = null;
    emp.actionTimer = 0;
    const home = EMPLOYEE_SPECS[emp.id]?.spawn || { x: -98, y: 102 };
    moveAcrossIslands(state, emp, home.x, home.y, speed, dt);
    return;
  }

  emp.targetId = target.id;
  const spot = centerOf(target.pile);
  if (moveAcrossIslands(state, emp, spot.x, spot.y, speed, dt)) {
    emp.actionTimer += dt;
    if (emp.actionTimer >= 0.2) {
      emp.actionTimer = 0;
      const amount = Math.floor(target.pile.amount);
      if (amount > 0) {
        target.pile.amount -= amount;
        state.money += amount;
        state.stats.totalEarned += amount;
        playCoin();
        spawnParticles(state, spot.x, spot.y - 10, 'sparkle', 5);
        addFloatingText(state, spot.x, spot.y - 24, `💰 +${amount} €`, '#7dff7d');
      }
      emp.targetId = null;
    }
  } else {
    emp.actionTimer = 0;
  }
}
