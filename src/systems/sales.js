import { ITEMS } from '../data/items.js';
import { addFloatingText } from '../state.js';
import { isInRect, takeItemFromStack } from './stack.js';

const CUSTOMER_SPEED = 78;
const CUSTOMER_COLORS = [
  { shirt: '#6c8ebf', hair: '#5a3a22' },
  { shirt: '#d97b93', hair: '#d4a348' },
  { shirt: '#7ab87a', hair: '#3b281c' },
  { shirt: '#b689c0', hair: '#8b4513' },
  { shirt: '#e09f5a', hair: '#2c2420' }
];

function spawnCustomer(reg, slotIndex) {
  const palette = CUSTOMER_COLORS[reg.nextCustomerId % CUSTOMER_COLORS.length];
  reg.customers.push({
    id: reg.nextCustomerId++,
    x: reg.spawnPoint.x,
    y: reg.spawnPoint.y,
    slotIndex,
    state: 'entering',
    happy: false,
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

export function updateSales(state, dt) {
  const reg = state.wheatZone?.register;
  if (!reg) return;

  // 1. Apparition des clients jusqu'à la file max (4)
  const activeQueue = reg.customers.filter((c) => c.state !== 'leaving');
  if (activeQueue.length < reg.maxQueue) {
    reg.spawnTimer -= dt;
    if (reg.spawnTimer <= 0) {
      spawnCustomer(reg, activeQueue.length);
      reg.spawnTimer = 2.6 + Math.random() * 1.1;
    }
  }

  // 2. Déplacement des clients dans la file et vers la sortie
  for (let i = reg.customers.length - 1; i >= 0; i--) {
    const c = reg.customers[i];
    if (c.state === 'leaving') {
      const done = moveToward(c, reg.spawnPoint.x, reg.spawnPoint.y, CUSTOMER_SPEED * 1.15, dt);
      if (done) reg.customers.splice(i, 1);
      continue;
    }

    const target = reg.queueSlots[c.slotIndex];
    if (!target) continue;
    const arrived = moveToward(c, target.x, target.y, CUSTOMER_SPEED, dt);
    c.state = arrived ? 'waiting' : 'entering';
  }

  // 3. Vente stationnaire à la caisse
  const p = state.player;
  const onStand = isInRect(p.x, p.y, reg.standZone, 6);
  const frontCustomer = reg.customers.find((c) => c.state === 'waiting' && c.slotIndex === 0);
  const hasBread = reg.stock.length > 0 || p.stack.includes('bread');

  if (onStand && !p.isMoving && frontCustomer && hasBread) {
    reg.serveTimer += dt;
    if (reg.serveTimer >= reg.serveDuration) {
      reg.serveTimer = 0;

      if (reg.stock.length > 0) {
        reg.stock.pop();
      } else {
        takeItemFromStack(p.stack, 'bread');
      }

      frontCustomer.state = 'leaving';
      frontCustomer.happy = true;
      frontCustomer.slotIndex = -1;

      // Décale le reste de la file vers l'avant
      for (const c of reg.customers) {
        if (c.state !== 'leaving' && c.slotIndex > 0) {
          c.slotIndex -= 1;
          c.state = 'entering';
        }
      }

      const price = ITEMS.bread.sellPrice;
      reg.moneyPile.amount += price;
      state.stats.totalSales += 1;
      addFloatingText(state, frontCustomer.x, frontCustomer.y - 34, `+${price} €`, '#a8f08a');
    }
  } else {
    reg.serveTimer = 0;
  }

  // 4. Ramassage des billets au sol
  const pile = reg.moneyPile;
  if (pile.amount > 0 && isInRect(p.x, p.y, pile, 12)) {
    pile.collectTimer = (pile.collectTimer || 0) - dt;
    if (pile.collectTimer <= 0) {
      const take = Math.min(pile.amount, ITEMS.bread.sellPrice);
      pile.amount -= take;
      state.money += take;
      state.stats.totalEarned += take;
      pile.collectTimer = 0.07;
      addFloatingText(state, p.x, p.y - 40, `+${take} €`, '#7dff7d');
    }
  } else {
    pile.collectTimer = 0;
  }
}
