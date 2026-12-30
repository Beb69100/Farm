import { ITEMS } from '../data/items.js';
import { FOREST_TOOLS } from '../data/upgrades.js';
import { addFloatingText, getAllMachines, getAllRegisters, getAllTruckZones } from '../state.js';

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

function updateForestChopping(state, dt) {
  const p = state.player;
  const forest = state.extraZones?.forest;
  if (!forest || p.stack.length >= p.maxStack) {
    p.chopTimer = 0;
    p.chopProgress = 0;
    p.chopTargetId = null;
    return;
  }

  const tool = FOREST_TOOLS[Math.min(state.forestToolLevel, FOREST_TOOLS.length) - 1];
  let best = null;
  let bestDist = Infinity;
  for (const tree of forest.nodes) {
    if (tree.growth < 1) continue;
    const d = Math.hypot(p.x - tree.x, p.y - tree.y);
    if (d <= tool.range && d < bestDist) {
      bestDist = d;
      best = tree;
    }
  }

  if (!best) {
    p.chopTimer = 0;
    p.chopProgress = 0;
    p.chopTargetId = null;
    return;
  }

  if (p.chopTargetId !== best.id) {
    p.chopTargetId = best.id;
    p.chopTimer = 0;
  }

  p.chopTimer += dt;
  p.chopProgress = Math.min(1, p.chopTimer / tool.chopTime);
  if (p.chopTimer >= tool.chopTime) {
    best.growth = 0;
    p.stack.push('wood');
    p.chopTimer = 0;
    p.chopProgress = 0;
    p.chopTargetId = null;
    addFloatingText(state, best.x, best.y - 20, '+1 Bûche', '#d49a5a');
  }
}

function updateRiverFishing(state, dt) {
  const p = state.player;
  const river = state.extraZones?.river;
  if (!river || p.stack.length >= p.maxStack) {
    p.fishTimer = 0;
    p.fishProgress = 0;
    return;
  }

  const fz = river.fishingZone;
  if (isInRect(p.x, p.y, fz, 4)) {
    p.fishTimer += dt;
    p.fishProgress = Math.min(1, p.fishTimer / fz.interval);
    if (p.fishTimer >= fz.interval) {
      p.fishTimer = 0;
      p.fishProgress = 0;
      p.stack.push('fish');
      addFloatingText(state, p.x, p.y - 36, '+1 Poisson', '#7cc4f0');
    }
  } else {
    p.fishTimer = 0;
    p.fishProgress = 0;
  }
}

export function updateStack(state, dt) {
  const p = state.player;
  const wz = state.wheatZone;
  const cz = state.cowsZone;

  // 1. Récolte blé mûr + bidons de lait au sol
  if (p.stack.length < p.maxStack) {
    for (const plant of wz.plants) {
      if (plant.growth < 1) continue;
      if (Math.hypot(p.x - plant.x, p.y - plant.y) <= HARVEST_RADIUS) {
        plant.growth = 0;
        p.stack.push('wheat');
        addFloatingText(state, plant.x, plant.y - 16, '+1 Blé', '#ffe484');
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
        addFloatingText(state, can.x, can.y - 16, '+1 Lait', '#e8f4fd');
        if (p.stack.length >= p.maxStack) break;
      }
    }
  }

  // 2. Récolte des 6 nouveaux îlots (drops animaux + arbres fruitiers/ruches/fraises)
  if (p.stack.length < p.maxStack) {
    for (const z of Object.values(state.extraZones)) {
      if (z.drops) {
        for (let i = z.drops.length - 1; i >= 0; i--) {
          const drop = z.drops[i];
          if (Math.hypot(p.x - drop.x, p.y - drop.y) <= HARVEST_RADIUS) {
            z.drops.splice(i, 1);
            p.stack.push(z.animalDropItem);
            addFloatingText(state, drop.x, drop.y - 16, `+1 ${ITEMS[z.animalDropItem].name}`, '#fff6e0');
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
            addFloatingText(state, node.x, node.y - 18, `+1 ${ITEMS[node.itemId].name}`, '#ffe484');
            if (p.stack.length >= p.maxStack) break;
          }
        }
      }
    }
  }

  // 3. Mécaniques dédiées Forêt (outils évolutifs) & Rivière (ponton de pêche)
  updateForestChopping(state, dt);
  updateRiverFishing(state, dt);

  // 4. Dépôt sélectif et ramassage sur toutes les machines débloquées
  let inDeposit = false;
  let inPickup = false;

  for (const m of getAllMachines(state)) {
    if (!m.unlocked) continue;

    if (isInRect(p.x, p.y, m.inputZone, 8)) {
      inDeposit = true;
      p.transferTimer -= dt;
      if (p.transferTimer <= 0 && m.input.length < m.maxInput) {
        const taken = takeItemFromStack(p.stack, m.inputItem);
        if (taken) { m.input.push(taken); p.transferTimer = TRANSFER_INTERVAL; }
        else p.transferTimer = 0;
      }
    }

    if (isInRect(p.x, p.y, m.outputZone, 8)) {
      inPickup = true;
      p.pickupTimer -= dt;
      if (p.pickupTimer <= 0 && m.output.length > 0 && p.stack.length < p.maxStack) {
        const item = m.output.pop();
        p.stack.push(item);
        addFloatingText(state, p.x, p.y - 36, `+1 ${ITEMS[item]?.name || item}`, '#f4b976');
        p.pickupTimer = TRANSFER_INTERVAL;
      }
    }
  }

  // 5. Quais Camions : acceptent uniquement l'item dédié du camion
  for (const tz of getAllTruckZones(state)) {
    if (isInRect(p.x, p.y, tz.dockZone, 8)) {
      inDeposit = true;
      p.transferTimer -= dt;
      if (p.transferTimer <= 0 && tz.dockStock.length < tz.maxDock) {
        const taken = takeItemFromStack(p.stack, tz.itemId);
        if (taken) { tz.dockStock.push(taken); p.transferTimer = TRANSFER_INTERVAL; }
        else p.transferTimer = 0;
      }
    }
  }

  // 6. Dépôt au comptoir si un caissier est embauché sur l'îlot
  for (const { reg } of getAllRegisters(state)) {
    const hasCashier = state.employees.some((e) => e.islandId === reg.islandId && e.role === 'cashier');
    if (hasCashier && isInRect(p.x, p.y, reg.standZone, 6)) {
      inDeposit = true;
      p.transferTimer -= dt;
      if (p.transferTimer <= 0 && reg.stock.length < reg.maxStock) {
        let deposited = false;
        for (const itemId of reg.acceptedItems) {
          const taken = takeItemFromStack(p.stack, itemId);
          if (taken) { reg.stock.push(taken); p.transferTimer = TRANSFER_INTERVAL; deposited = true; break; }
        }
        if (!deposited) p.transferTimer = 0;
      }
    }
  }

  if (!inDeposit) p.transferTimer = 0;
  if (!inPickup) p.pickupTimer = 0;
}
