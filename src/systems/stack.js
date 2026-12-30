import { addFloatingText } from '../state.js';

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
  if (!wz) return;

  // 1. Récolte automatique du blé mûr au passage
  if (p.stack.length < p.maxStack) {
    for (const plant of wz.plants) {
      if (plant.growth < 1) continue;
      const dist = Math.hypot(p.x - plant.x, p.y - plant.y);
      if (dist <= HARVEST_RADIUS) {
        plant.growth = 0;
        p.stack.push('wheat');
        addFloatingText(state, plant.x, plant.y - 16, '+1 Blé', '#ffe484');
        if (p.stack.length >= p.maxStack) break;
      }
    }
  }

  // 2. Dépôt sélectif du blé dans la zone d'entrée du Moulin
  const mill = wz.mill;
  if (isInRect(p.x, p.y, mill.inputZone, 8)) {
    p.transferTimer -= dt;
    if (p.transferTimer <= 0 && mill.input.length < mill.maxInput) {
      const taken = takeItemFromStack(p.stack, 'wheat');
      if (taken) {
        mill.input.push(taken);
        p.transferTimer = TRANSFER_INTERVAL;
      } else {
        p.transferTimer = 0;
      }
    }
  } else {
    p.transferTimer = 0;
  }

  // 3. Ramassage automatique du pain dans la zone de sortie du Moulin
  if (isInRect(p.x, p.y, mill.outputZone, 8)) {
    p.pickupTimer -= dt;
    if (p.pickupTimer <= 0 && mill.output.length > 0 && p.stack.length < p.maxStack) {
      const item = mill.output.pop();
      p.stack.push(item);
      addFloatingText(state, p.x, p.y - 36, '+1 Pain', '#f4b976');
      p.pickupTimer = TRANSFER_INTERVAL;
    }
  } else {
    p.pickupTimer = 0;
  }
}
