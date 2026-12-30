import { ITEMS } from '../data/items.js';
import { addFloatingText, getAllMachines } from '../state.js';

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

export function updateStack(state, dt) {
  const p = state.player;
  const wz = state.wheatZone;
  const cz = state.cowsZone;

  // 1. Récolte automatique du blé mûr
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

  // 2. Ramassage des bidons de lait au sol dans le pré aux vaches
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

  // 3. Dépôt sélectif et ramassage sur toutes les machines débloquées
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
          p.transferTimer = TRANSFER_INTERVAL;
        } else {
          p.transferTimer = 0;
        }
      }
    }

    if (isInRect(p.x, p.y, m.outputZone, 8)) {
      inPickup = true;
      p.pickupTimer -= dt;
      if (p.pickupTimer <= 0 && m.output.length > 0 && p.stack.length < p.maxStack) {
        const item = m.output.pop();
        p.stack.push(item);
        const label = ITEMS[item]?.name || item;
        addFloatingText(state, p.x, p.y - 36, `+1 ${label}`, '#f4b976');
        p.pickupTimer = TRANSFER_INTERVAL;
      }
    }
  }

  // 4. Quai Camion : accepte uniquement les bouteilles de lait (milk_bottle)
  const tz = cz.truckZone;
  if (tz.unlocked && isInRect(p.x, p.y, tz.dockZone, 8)) {
    inDeposit = true;
    p.transferTimer -= dt;
    if (p.transferTimer <= 0 && tz.dockStock.length < tz.maxDock) {
      const taken = takeItemFromStack(p.stack, 'milk_bottle');
      if (taken) {
        tz.dockStock.push(taken);
        p.transferTimer = TRANSFER_INTERVAL;
      } else {
        p.transferTimer = 0;
      }
    }
  }

  // 5. Dépôt au comptoir si un caissier est embauché sur l'îlot
  const regs = [wz.register];
  if (cz.packMachine.unlocked) regs.push(cz.register);
  for (const reg of regs) {
    const hasCashier = state.employees.some(
      (e) => e.islandId === reg.islandId && e.role === 'cashier'
    );
    if (hasCashier && isInRect(p.x, p.y, reg.standZone, 6)) {
      inDeposit = true;
      p.transferTimer -= dt;
      if (p.transferTimer <= 0 && reg.stock.length < reg.maxStock) {
        let deposited = false;
        for (const itemId of reg.acceptedItems) {
          const taken = takeItemFromStack(p.stack, itemId);
          if (taken) {
            reg.stock.push(taken);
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
