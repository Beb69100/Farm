import {
  BASE_PLAYER_SPEED,
  BASE_MAX_STACK,
  getUpgradePrice
} from '../data/upgrades.js';
import { addFloatingText, saveState } from '../state.js';
import { isInRect } from './stack.js';

function checkReveal(pad, state) {
  if (pad.unlocked || pad.completed) return;
  const rule = pad.revealRule || {};
  const salesOk = rule.minSales == null || state.stats.totalSales >= rule.minSales;
  const earnedOk = rule.minEarned == null || state.stats.totalEarned >= rule.minEarned;

  if (salesOk && earnedOk) {
    pad.unlocked = true;
    const offsetY = pad.stat === 'maxStack' ? -66 : -48;
    addFloatingText(state, state.player.x, state.player.y + offsetY, `✨ ${pad.label} !`, '#ffe484');
  }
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

    if (pad.level >= pad.maxLevel) {
      pad.completed = true;
    } else {
      pad.paid = 0;
      pad.price = getUpgradePrice(pad.basePrice, pad.priceGrowth, pad.level);
      pad.cooldown = 0.85;
    }
  } else if (pad.type === 'bridge') {
    const br = state.bridges.find((b) => b.id === pad.bridgeId);
    const isl = state.islands.find((i) => i.id === pad.islandId);
    if (br) br.unlocked = true;
    if (isl) isl.unlocked = true;
    pad.completed = true;
    addFloatingText(state, pad.x + pad.w / 2, pad.y - 14, '🌉 Pont Vaches débloqué !', '#7dff7d');
  }

  saveState(state);
}

export function updatePads(state, dt) {
  const p = state.player;

  for (const pad of state.pads) {
    checkReveal(pad, state);
    if (!pad.unlocked || pad.completed) continue;

    if (pad.cooldown > 0) {
      pad.cooldown = Math.max(0, pad.cooldown - dt);
    }

    const standing = isInRect(p.x, p.y, pad, 4);
    if (!standing) {
      pad.payAcc = 0;
      pad.cooldown = 0;
      continue;
    }

    if (pad.cooldown > 0 || state.money < 1) continue;

    // Débit fluide en euros entiers jusqu'à 0 € restant
    const remaining = pad.price - pad.paid;
    const rate = Math.max(45, pad.price / 1.15);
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
