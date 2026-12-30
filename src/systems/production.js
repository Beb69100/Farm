import { addFloatingText, getAllMachines } from '../state.js';
import { spawnParticles } from '../render/effects.js';
import { playAlert } from './audio.js';

function updateMachine(state, m, dt) {
  if (!m.unlocked) return;

  if (m.durability <= 0) {
    m.smokeTimer += dt;
    if (m.smokeTimer >= 0.45) {
      m.smokeTimer = 0;
      spawnParticles(state, m.body.x + m.body.w - 12, m.body.y - 14, 'smoke', 2);
    }
    return;
  }

  const speedMult = m.durability < 30 ? 0.5 : 1;
  if (m.durability < 30) {
    m.smokeTimer += dt;
    if (m.smokeTimer >= 0.6) {
      m.smokeTimer = 0;
      spawnParticles(state, m.body.x + m.body.w - 12, m.body.y - 14, 'smoke', 1);
    }
  }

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
    const prevDur = m.durability;
    m.durability = Math.max(0, m.durability - m.wearPerCycle);
    if (prevDur > 0 && m.durability <= 0) {
      playAlert();
      spawnParticles(state, m.body.x + m.body.w / 2, m.body.y, 'smoke', 6);
      addFloatingText(state, m.body.x + m.body.w / 2, m.body.y - 18, `⚠ ${m.name} en panne !`, '#ff6b6b');
    }
    m.processing = false;
    m.progress = 0;

    if (m.durability > 0 && m.input.length > 0 && m.output.length < m.maxOutput) {
      m.input.pop();
      m.processing = true;
    }
  }
}

function updatePenAnimals(animals, pen, drops, maxDrops, nextDropRef, speed, dt) {
  for (const a of animals) {
    a.wanderTimer -= dt;
    if (a.wanderTimer <= 0) {
      a.targetX = pen.x + 22 + Math.random() * Math.max(10, pen.w - 44);
      a.targetY = pen.y + 24 + Math.random() * Math.max(10, pen.h - 46);
      a.wanderTimer = 2.2 + Math.random() * 2.4;
    }
    const dx = a.targetX - a.x;
    const dy = a.targetY - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, speed * dt);
      a.x += (dx / dist) * step;
      a.y += (dy / dist) * step;
      if (Math.abs(dx) > 1) a.facing = dx > 0 ? 1 : -1;
    }

    const timerKey = a.milkTimer != null ? 'milkTimer' : 'dropTimer';
    const intervalKey = a.milkInterval != null ? 'milkInterval' : 'dropInterval';
    a[timerKey] -= dt;
    if (a[timerKey] <= 0) {
      a[timerKey] = a[intervalKey];
      if (drops.length < maxDrops) {
        const mx = Math.max(pen.x + 18, Math.min(pen.x + pen.w - 18, a.x + (Math.random() * 18 - 9)));
        const my = Math.max(pen.y + 20, Math.min(pen.y + pen.h - 16, a.y + 8));
        drops.push({ id: nextDropRef.next(), x: mx, y: my });
      }
    }
  }
}

// Véhicule autonome de niveau 5 sur l'Îlot Forêt : coupe et livre le bois à la Scierie
function updateForestHarvester(state, dt) {
  const forest = state.extraZones?.forest;
  const hv = forest?.harvester;
  if (!hv || !hv.active) return;

  const mill = forest.machines[0];
  const speed = 138;

  const moveTo = (tx, ty) => {
    const dx = tx - hv.x;
    const dy = ty - hv.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) hv.angle = Math.atan2(dy, dx);
    if (dist <= speed * dt || dist < 6) { hv.x = tx; hv.y = ty; return true; }
    hv.x += (dx / dist) * speed * dt;
    hv.y += (dy / dist) * speed * dt;
    return false;
  };

  // Livrer à la scierie si plein ou plus d'arbres mûrs
  const hasTree = forest.nodes.some((n) => n.growth >= 1);
  if (hv.stack.length > 0 && (hv.stack.length >= hv.maxStack || !hasTree)) {
    if (mill.unlocked && mill.input.length < mill.maxInput) {
      const tx = mill.inputZone.x + mill.inputZone.w / 2;
      const ty = mill.inputZone.y + mill.inputZone.h / 2;
      if (moveTo(tx, ty)) {
        while (hv.stack.length > 0 && mill.input.length < mill.maxInput) {
          mill.input.push(hv.stack.pop());
        }
      }
    }
    return;
  }

  // Patrouiller vers l'arbre mûr le plus proche et couper en masse
  if (hv.stack.length < hv.maxStack) {
    let best = null;
    let bestD = Infinity;
    for (const tree of forest.nodes) {
      if (tree.growth < 1) continue;
      const d = Math.hypot(tree.x - hv.x, tree.y - hv.y);
      if (d < bestD) { bestD = d; best = tree; }
    }
    if (best && moveTo(best.x, best.y)) {
      hv.chopTimer += dt;
      if (hv.chopTimer >= 0.18) {
        hv.chopTimer = 0;
        best.growth = 0;
        hv.stack.push('wood');
      }
    }
  }
}

export function updateProduction(state, dt) {
  for (const plant of state.wheatZone.plants) {
    if (plant.growth < 1) plant.growth = Math.min(1, plant.growth + dt / plant.growthTime);
  }

  const cz = state.cowsZone;
  if (cz.cows.length > 0) {
    updatePenAnimals(cz.cows, cz.pasture, cz.milkCans, cz.maxMilkCans, { next: () => cz.nextMilkId++ }, 26, dt);
  }

  for (const z of Object.values(state.extraZones)) {
    if (z.nodes) {
      for (const n of z.nodes) {
        if (n.growth < 1) n.growth = Math.min(1, n.growth + dt / n.growthTime);
      }
    }
    if (z.animals?.length > 0) {
      updatePenAnimals(z.animals, z.pen, z.drops, z.maxDrops, { next: () => z.nextDropId++ }, 24, dt);
    }
  }

  updateForestHarvester(state, dt);

  for (const m of getAllMachines(state)) {
    updateMachine(state, m, dt);
  }
}
