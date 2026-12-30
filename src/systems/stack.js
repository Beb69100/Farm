import { ITEMS } from '../data/items.js';
import { FOREST_TOOLS } from '../data/upgrades.js';
import { addFloatingText, getAllMachines, getAllRegisters, getAllTruckZones } from '../state.js';
import { spawnParticles, spawnTransfer } from '../render/effects.js';
import { playHarvest } from './audio.js';

const HARVEST_RADIUS = 26;
const TRANSFER_INTERVAL = 0.15;

export function isInRect(x, y, rect, pad = 6) {
  return (
    x >= rect.x - pad &&
    x <= rect.x + rect.w + pad &&
    y >= rect.y - pad &&
    y <= rect.y + rect.h + pad
  );
}

// Retire l'item le plus haut correspondant au type demandé dans la pile mixte
export function takeItemFromStack(stack, itemId) {
  const idx = stack.lastIndexOf(itemId);
  if (idx === -1) return null;
  stack.splice(idx, 1);
  return itemId;
}

function onHarvestFeedback(state, x, y, itemId, label, color) {
  const p = state.player;
  playHarvest();
  spawnParticles(state, x, y - 8, 'sparkle', 5);
  spawnTransfer(state, itemId, x, y - 8, p.x, p.y - 28);
  addFloatingText(state, x, y - 16, `+1 ${label}`, color);
}

function updateForestChopping(state, dt) {
  const p = state.player;
  const forest = state.extraZones?.forest;
  if (!forest || p.stack.length >= p.maxStack) {
    p.chopTimer = 0; p.chopProgress = 0; p.chopTargetId = null;
    return;
  }

  const tool = FOREST_TOOLS[Math.min(state.forestToolLevel, FOREST_TOOLS.length) - 1];
  let best = null, bestDist = Infinity;
  for (const tree of forest.nodes) {
    if (tree.growth < 1) continue;
    const d = Math.hypot(p.x - tree.x, p.y - tree.y);
    if (d <= tool.range && d < bestDist) { bestDist = d; best = tree; }
  }

  if (!best) { p.chopTimer = 0; p.chopProgress = 0; p.chopTargetId = null; return; }
  if (p.chopTargetId !== best.id) { p.chopTargetId = best.id; p.chopTimer = 0; }

  p.chopTimer += dt;
  p.chopProgress = Math.min(1, p.chopTimer / tool.chopTime);
  if (p.chopTimer >= tool.chopTime) {
    best.growth = 0;
    p.stack.push('wood');
    p.chopTimer = 0; p.chopProgress = 0; p.chopTargetId = null;
    onHarvestFeedback(state, best.x, best.y, 'wood', 'Bûche', '#d49a5a');
  }
}

function updateRiverFishing(state, dt) {
  const p = state.player;
  const river = state.extraZones?.river;
  if (!river || p.stack.length >= p.maxStack) { p.fishTimer = 0; p.fishProgress = 0; return; }

  const fz = river.fishingZone;
  if (isInRect(p.x, p.y, fz, 4)) {
    p.fishTimer += dt;
    p.fishProgress = Math.min(1, p.fishTimer / fz.interval);
    if (p.fishTimer >= fz.interval) {
      p.fishTimer = 0; p.fishProgress = 0;
      p.stack.push('fish');
      onHarvestFeedback(state, p.x, p.y - 16, 'fish', 'Poisson', '#7cc4f0');
    }
  } else {
    p.fishTimer = 0; p.fishProgress = 0;
  }
}

export function updateStack(state, dt) {
  const p = state.player;
  const wz = state.wheatZone;
  const cz = state.cowsZone;

  if (p.stack.length < p.maxStack) {
    for (const plant of wz.plants) {
      if (plant.growth < 1) continue;
      if (Math.hypot(p.x - plant.x, p.y - plant.y) <= HARVEST_RADIUS) {
        plant.growth = 0;
        p.stack.push('wheat');
        onHarvestFeedback(state, plant.x, plant.y, 'wheat', 'Blé', '#ffe484');
        if (p.stack.length >= p.maxStack) break;
      }
    }
  }

  if (p.stack.length < p.maxStack && cz.milkCans.length > 0) {
    for (let i = cz.milkCans.length - 1; i >= 0; i--) {
      const can = cz.milkCans[i];
      if (Math.hypot(p.x - can.x, p.y - can.y) <= HARVEST_RADIUS) {
        cz.milkCans.splice(i, 1);
        p.stack.push('milk');
        onHarvestFeedback(state, can.x, can.y, 'milk', 'Lait', '#e8f4fd');
        if (p.stack.length >= p.maxStack) break;
      }
    }
  }

  if (p.stack.length < p.maxStack) {
    for (const z of Object.values(state.extraZones)) {
      if (z.drops) {
        for (let i = z.drops.length - 1; i >= 0; i--) {
          const drop = z.drops[i];
          if (Math.hypot(p.x - drop.x, p.y - drop.y) <= HARVEST_RADIUS) {
            z.drops.splice(i, 1);
            p.stack.push(z.animalDropItem);
            onHarvestFeedback(state, drop.x, drop.y, z.animalDropItem, ITEMS[z.animalDropItem].name, '#fff6e0');
            if (p.stack.length >= p.maxStack) break;
          }
        }
      }
      if (z.nodes && z.id !== 'forest' && p.stack.length < p.maxStack) {
        for (const node of z.nodes) {
          if (node.growth < 1) continue;
          if (Math.hypot(p.x - node.x, p.y - node.y) <= HARVEST_RADIUS) {
            node.growth = 0;
            p.stack.push(node.itemId);
            onHarvestFeedback(state, node.x, node.y, node.itemId, ITEMS[node.itemId].name, '#ffe484');
            if (p.stack.length >= p.maxStack) break;
          }
        }
      }
    }
  }

  updateForestChopping(state, dt);
  updateRiverFishing(state, dt);

  let inDeposit = false;
  let inPickup = false;

  for (const m of getAllMachines(state)) {
    if (!m.unlocked) continue;
    if (isInRect(p.x, p.y, m.inputZone, 8)) {
      inDeposit = true;
      p.transferTimer -= dt;
      if (p.transferTimer <= 0 && m.input.length < m.maxInput) {
        const taken = takeItemFromStack(p.stack, m.inputItem);
        if (taken) {
          m.input.push(taken);
          spawnTransfer(state, taken, p.x, p.y - 28, m.inputZone.x + m.inputZone.w / 2, m.inputZone.y + m.inputZone.h / 2);
          playHarvest();
          p.transferTimer = TRANSFER_INTERVAL;
        } else p.transferTimer = 0;
      }
    }
    if (isInRect(p.x, p.y, m.outputZone, 8)) {
      inPickup = true;
      p.pickupTimer -= dt;
      if (p.pickupTimer <= 0 && m.output.length > 0 && p.stack.length < p.maxStack) {
        const item = m.output.pop();
        p.stack.push(item);
        spawnTransfer(state, item, m.outputZone.x + m.outputZone.w / 2, m.outputZone.y + m.outputZone.h / 2, p.x, p.y - 28);
        playHarvest();
        addFloatingText(state, p.x, p.y - 36, `+1 ${ITEMS[item]?.name || item}`, '#f4b976');
        p.pickupTimer = TRANSFER_INTERVAL;
      }
    }
  }

  for (const tz of getAllTruckZones(state)) {
    if (isInRect(p.x, p.y, tz.dockZone, 8)) {
      inDeposit = true;
      p.transferTimer -= dt;
      if (p.transferTimer <= 0 && tz.dockStock.length < tz.maxDock) {
        const taken = takeItemFromStack(p.stack, tz.itemId);
        if (taken) {
          tz.dockStock.push(taken);
          spawnTransfer(state, taken, p.x, p.y - 28, tz.dockZone.x + tz.dockZone.w / 2, tz.dockZone.y + tz.dockZone.h / 2);
          playHarvest();
          p.transferTimer = TRANSFER_INTERVAL;
        } else p.transferTimer = 0;
      }
    }
  }

  for (const { reg } of getAllRegisters(state)) {
    const hasCashier = state.employees.some((e) => e.islandId === reg.islandId && e.role === 'cashier');
    if (hasCashier && isInRect(p.x, p.y, reg.standZone, 6)) {
      inDeposit = true;
      p.transferTimer -= dt;
      if (p.transferTimer <= 0 && reg.stock.length < reg.maxStock) {
        let deposited = false;
        for (const itemId of reg.acceptedItems) {
          const taken = takeItemFromStack(p.stack, itemId);
          if (taken) {
            reg.stock.push(taken);
            spawnTransfer(state, taken, p.x, p.y - 28, reg.counter.x + reg.counter.w / 2, reg.counter.y + reg.counter.h / 2);
            playHarvest();
            p.transferTimer = TRANSFER_INTERVAL;
            deposited = true;
            break;
          }
        }
        if (!deposited) p.transferTimer = 0;
      }
    }
  }

  if (!inDeposit) p.transferTimer = 0;
  if (!inPickup) p.pickupTimer = 0;
}
