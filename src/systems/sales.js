import { ITEMS } from '../data/items.js';
import {
  addFloatingText,
  getAllRegisters,
  getAllTruckZones,
  getGlobalSatisfaction
} from '../state.js';
import { spawnParticles, spawnTransfer } from '../render/effects.js';
import { playAlert, playCoin, playRegister } from './audio.js';
import { isInRect, takeItemFromStack } from './stack.js';

const CUSTOMER_SPEED = 78;
const MAX_PATIENCE = 24;
const CUSTOMER_COLORS = [
  { shirt: '#6c8ebf', hair: '#5a3a22' },
  { shirt: '#d97b93', hair: '#d4a348' },
  { shirt: '#7ab87a', hair: '#3b281c' },
  { shirt: '#b689c0', hair: '#8b4513' },
  { shirt: '#e09f5a', hair: '#2c2420' }
];

function spawnCustomer(reg, slotIndex) {
  const palette = CUSTOMER_COLORS[reg.nextCustomerId % CUSTOMER_COLORS.length];
  const id = reg.nextCustomerId++;
  // Affiche dans la bulle un produit réellement vendu (ex. fromage si en stock)
  const inStock = reg.acceptedItems.filter((item) => reg.stock.includes(item));
  const wantItem = inStock.length > 0
    ? inStock[id % inStock.length]
    : reg.acceptedItems[reg.acceptedItems.length - 1];
  reg.customers.push({
    id,
    x: reg.spawnPoint.x,
    y: reg.spawnPoint.y,
    slotIndex,
    state: 'entering',
    happy: false,
    angry: false,
    patience: MAX_PATIENCE,
    maxPatience: MAX_PATIENCE,
    wantItem,
    walkTimer: 0,
    shirt: palette.shirt,
    hair: palette.hair
  });
}

function moveToward(entity, tx, ty, speed, dt) {
  const dx = tx - entity.x;
  const dy = ty - entity.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= speed * dt || dist < 1) {
    entity.x = tx;
    entity.y = ty;
    return true;
  }
  entity.x += (dx / dist) * speed * dt;
  entity.y += (dy / dist) * speed * dt;
  entity.walkTimer += dt * 9;
  return false;
}

function advanceQueue(reg, departedSlot) {
  for (const c of reg.customers) {
    if (c.state !== 'leaving' && c.slotIndex > departedSlot) {
      c.slotIndex -= 1;
      c.state = 'entering';
    }
  }
}

function pickSellableItem(reg, playerStack, allowPlayer) {
  // Priorité stricte à l'ordre de reg.acceptedItems (ex. fromage 70 € avant pack 25 €),
  // en stock caisse ou directement depuis le dos du joueur
  for (const id of reg.acceptedItems) {
    const idx = reg.stock.lastIndexOf(id);
    if (idx !== -1) { reg.stock.splice(idx, 1); return id; }
    if (allowPlayer) {
      const taken = takeItemFromStack(playerStack, id);
      if (taken) return taken;
    }
  }
  return null;
}

function hasSellableItem(reg, playerStack, allowPlayer) {
  for (const id of reg.acceptedItems) {
    if (reg.stock.includes(id)) return true;
    if (allowPlayer && playerStack.includes(id)) return true;
  }
  return false;
}

function completeSale(state, reg, frontCustomer, itemId) {
  const quickService = frontCustomer.patience > frontCustomer.maxPatience * 0.55;
  frontCustomer.state = 'leaving';
  frontCustomer.happy = true;
  const oldSlot = frontCustomer.slotIndex;
  frontCustomer.slotIndex = -1;
  advanceQueue(reg, oldSlot);

  const price = ITEMS[itemId]?.sellPrice || 15;
  reg.moneyPile.amount += price;
  reg.satisfaction = Math.min(100, reg.satisfaction + 4);
  state.stats.totalSales += 1;
  if (reg.islandId === 'cows') state.stats.cowSales += 1;
  playRegister();
  if (quickService) spawnParticles(state, frontCustomer.x, frontCustomer.y - 28, 'heart', 5);
  addFloatingText(state, frontCustomer.x, frontCustomer.y - 34, `+${price} €`, '#a8f08a');
}

function collectMoneyPile(state, pile, dt) {
  const p = state.player;
  if (pile.amount > 0 && isInRect(p.x, p.y, pile, 12)) {
    pile.collectTimer = (pile.collectTimer || 0) - dt;
    if (pile.collectTimer <= 0) {
      const chunk = Math.max(15, Math.ceil(pile.amount / 4));
      const take = Math.min(pile.amount, chunk);
      pile.amount -= take;
      state.money += take;
      state.stats.totalEarned += take;
      pile.collectTimer = 0.06;
      playCoin();
      spawnTransfer(state, 'cash', pile.x + pile.w / 2, pile.y + pile.h / 2, p.x, p.y - 24);
      spawnParticles(state, p.x, p.y - 24, 'sparkle', 3);
      addFloatingText(state, p.x, p.y - 40, `+${take} €`, '#7dff7d');
    }
  } else {
    pile.collectTimer = 0;
  }
}

function updateRegister(state, reg, primaryMachine, dt) {
  const activeMax = reg.satisfaction < 25 ? 2 : reg.satisfaction < 55 ? 3 : reg.maxQueue;
  const activeQueue = reg.customers.filter((c) => c.state !== 'leaving');
  if (activeQueue.length < activeMax) {
    reg.spawnTimer -= dt;
    if (reg.spawnTimer <= 0) {
      spawnCustomer(reg, activeQueue.length);
      reg.spawnTimer = 2.6 + (100 - reg.satisfaction) * 0.06 + Math.random();
    }
  }

  const drainMult = primaryMachine && primaryMachine.durability <= 0 ? 1.35 : 1;

  for (let i = reg.customers.length - 1; i >= 0; i--) {
    const c = reg.customers[i];
    if (c.state === 'leaving') {
      if (moveToward(c, reg.spawnPoint.x, reg.spawnPoint.y, CUSTOMER_SPEED * 1.15, dt)) {
        reg.customers.splice(i, 1);
      }
      continue;
    }

    const target = reg.queueSlots[c.slotIndex];
    if (!target) continue;
    const arrived = moveToward(c, target.x, target.y, CUSTOMER_SPEED, dt);
    c.state = arrived ? 'waiting' : 'entering';

    if (c.state === 'waiting') {
      c.patience -= dt * drainMult;
      if (c.patience <= 0) {
        c.state = 'leaving';
        c.angry = true;
        const oldSlot = c.slotIndex;
        c.slotIndex = -1;
        advanceQueue(reg, oldSlot);
        reg.satisfaction = Math.max(0, reg.satisfaction - 14);
        playAlert();
        addFloatingText(state, c.x, c.y - 36, '😠 Trop long !', '#ff7b7b');
      }
    }
  }

  const p = state.player;
  const front = reg.customers.find((c) => c.state === 'waiting' && c.slotIndex === 0);
  const onStand = isInRect(p.x, p.y, reg.standZone, 6);
  const cashier = state.employees.find(
    (e) => e.islandId === reg.islandId && e.role === 'cashier' && !e.paused
  );

  if (onStand && !p.isMoving && front && hasSellableItem(reg, p.stack, true)) {
    reg.serveTimer += dt;
    if (reg.serveTimer >= reg.serveDuration) {
      reg.serveTimer = 0;
      const item = pickSellableItem(reg, p.stack, true);
      if (item) completeSale(state, reg, front, item);
    }
  } else {
    reg.serveTimer = 0;
  }

  if (cashier && front && reg.stock.length > 0 && reg.serveTimer === 0) {
    reg.cashierTimer += dt;
    if (reg.cashierTimer >= 0.65) {
      reg.cashierTimer = 0;
      const item = pickSellableItem(reg, p.stack, false);
      if (item) completeSale(state, reg, front, item);
    }
  } else {
    reg.cashierTimer = 0;
  }

  collectMoneyPile(state, reg.moneyPile, dt);
}

function updateTruck(state, tz, dt) {
  const tr = tz.truck;
  const exitY = tr.exitY ?? 740;
  const dir = Math.sign(tr.targetY - exitY) || -1;

  if (tr.state === 'away') {
    tr.timer -= dt;
    if (tr.timer <= 0) {
      tr.state = 'arriving';
      tr.y = exitY;
    }
  } else if (tr.state === 'arriving') {
    tr.y += dir * 115 * dt;
    if ((dir < 0 && tr.y <= tr.targetY) || (dir > 0 && tr.y >= tr.targetY)) {
      tr.y = tr.targetY;
      tr.state = 'parked';
      tr.timer = 5.5;
    }
  } else if (tr.state === 'parked') {
    if (tz.dockStock.length > 0) {
      const count = tz.dockStock.length;
      const unit = ITEMS[tz.itemId]?.sellPrice || 45;
      const bonus = count >= 3 ? 1.1 : 1;
      const payout = Math.round(count * unit * bonus);
      tz.dockStock.length = 0;
      tz.moneyPile.amount += payout;
      state.stats.totalSales += count;
      if (tz.itemId === 'milk_bottle') state.stats.cowSales += count;
      playRegister();
      spawnParticles(state, tr.x - 16, tr.y - 20, 'sparkle', 8);
      addFloatingText(state, tr.x - 20, tr.y - 40, `🚚 +${payout} € !`, '#ffe484');
    }
    tr.timer -= dt;
    if (tr.timer <= 0) tr.state = 'leaving';
  } else if (tr.state === 'leaving') {
    tr.y -= dir * 120 * dt;
    if ((dir < 0 && tr.y >= exitY) || (dir > 0 && tr.y <= exitY)) {
      tr.state = 'away';
      tr.timer = 13;
    }
  }

  collectMoneyPile(state, tz.moneyPile, dt);
}

export function updateSales(state, dt) {
  for (const { reg, primaryMachine } of getAllRegisters(state)) {
    updateRegister(state, reg, primaryMachine, dt);
  }
  for (const tz of getAllTruckZones(state)) {
    updateTruck(state, tz, dt);
  }

  if (!state.gameOver && getGlobalSatisfaction(state) <= 0) {
    state.gameOver = {
      reason: 'satisfaction',
      title: 'Clients mécontents !',
      message: 'La satisfaction globale est tombée à 0 %. Reprends au dernier checkpoint pour relancer la ferme.'
    };
  }
}
