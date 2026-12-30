import { getAllMachines } from '../state.js';

function updateMachine(m, dt) {
  if (!m.unlocked) return;

  if (m.durability <= 0) {
    m.smokeTimer += dt;
    return;
  }

  const speedMult = m.durability < 30 ? 0.5 : 1;
  if (m.durability < 30) m.smokeTimer += dt;

  const bladeSpeed = m.processing ? 4.2 * speedMult : 0.65;
  m.bladeAngle = (m.bladeAngle + dt * bladeSpeed) % (Math.PI * 2);

  if (!m.processing) {
    if (m.input.length > 0 && m.output.length < m.maxOutput) {
      m.input.pop();
      m.processing = true;
      m.progress = 0;
    }
    return;
  }

  m.progress += (dt * speedMult) / m.processDuration;
  if (m.progress >= 1) {
    m.output.push(m.outputItem);
    m.durability = Math.max(0, m.durability - m.wearPerCycle);
    m.processing = false;
    m.progress = 0;

    if (m.durability > 0 && m.input.length > 0 && m.output.length < m.maxOutput) {
      m.input.pop();
      m.processing = true;
    }
  }
}

function updateCows(state, dt) {
  const cz = state.cowsZone;
  if (!cz || cz.cows.length === 0) return;
  const p = cz.pasture;

  for (const cow of cz.cows) {
    // Errance douce dans le pré
    cow.wanderTimer -= dt;
    if (cow.wanderTimer <= 0) {
      cow.targetX = p.x + 28 + Math.random() * (p.w - 56);
      cow.targetY = p.y + 30 + Math.random() * (p.h - 56);
      cow.wanderTimer = 2.5 + Math.random() * 2.5;
    }

    const dx = cow.targetX - cow.x;
    const dy = cow.targetY - cow.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, 26 * dt);
      cow.x += (dx / dist) * step;
      cow.y += (dy / dist) * step;
      if (Math.abs(dx) > 1) cow.facing = dx > 0 ? 1 : -1;
    }

    // Production périodique de bidons de lait au sol
    cow.milkTimer -= dt;
    if (cow.milkTimer <= 0) {
      cow.milkTimer = cow.milkInterval;
      if (cz.milkCans.length < cz.maxMilkCans) {
        const mx = Math.max(p.x + 22, Math.min(p.x + p.w - 22, cow.x + (Math.random() * 20 - 10)));
        const my = Math.max(p.y + 24, Math.min(p.y + p.h - 20, cow.y + 10));
        cz.milkCans.push({ id: cz.nextMilkId++, x: mx, y: my });
      }
    }
  }
}

// Gestion de la repousse du blé, des vaches et de l'usure/production de toutes les machines
export function updateProduction(state, dt) {
  for (const plant of state.wheatZone.plants) {
    if (plant.growth < 1) {
      plant.growth = Math.min(1, plant.growth + dt / plant.growthTime);
    }
  }

  updateCows(state, dt);

  for (const m of getAllMachines(state)) {
    updateMachine(m, dt);
  }
}
