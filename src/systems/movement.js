import { getAllMachines, getAllRegisters, getAllTruckZones } from '../state.js';

const EDGE_MARGIN = 14;
const OBSTACLE_PAD = 10;

function isInsideBox(x, y, box, pad = OBSTACLE_PAD) {
  return (
    x >= box.x - pad &&
    x <= box.x + box.w + pad &&
    y >= box.y - pad &&
    y <= box.y + box.h + pad
  );
}

function getObstacleBoxes(state) {
  const boxes = [];
  for (const m of getAllMachines(state)) {
    if (m.unlocked) boxes.push({ box: m.body, pad: OBSTACLE_PAD });
  }
  for (const { reg } of getAllRegisters(state)) {
    boxes.push({ box: reg.counter, pad: OBSTACLE_PAD });
  }
  for (const tz of getAllTruckZones(state)) {
    boxes.push({ box: tz.bay, pad: 6 });
  }
  return boxes;
}

export function isPointWalkable(x, y, state) {
  for (const { box, pad } of getObstacleBoxes(state)) {
    if (isInsideBox(x, y, box, pad)) return false;
  }

  // Sur l'Îlot Rivière, le cours d'eau bloque sauf sur le ponton en bois
  const river = state.extraZones?.river;
  if (river && isInsideBox(x, y, river.stream, -4) && !isInsideBox(x, y, river.fishingZone, 4)) {
    return false;
  }

  for (const isl of state.islands) {
    if (!isl.unlocked) continue;
    if (
      x >= isl.x + EDGE_MARGIN &&
      x <= isl.x + isl.w - EDGE_MARGIN &&
      y >= isl.y + EDGE_MARGIN &&
      y <= isl.y + isl.h - EDGE_MARGIN
    ) {
      return true;
    }
  }

  for (const br of state.bridges) {
    if (!br.unlocked) continue;
    if (x >= br.x && x <= br.x + br.w && y >= br.y && y <= br.y + br.h) {
      return true;
    }
  }
  return false;
}

function updateCurrentZone(state) {
  const p = state.player;
  for (const isl of state.islands) {
    if (
      isl.unlocked &&
      p.x >= isl.x && p.x <= isl.x + isl.w &&
      p.y >= isl.y && p.y <= isl.y + isl.h
    ) {
      state.currentZone = isl.name;
      return;
    }
  }
}

export function ensurePlayerWalkable(state) {
  const p = state.player;
  if (isPointWalkable(p.x, p.y, state)) return false;

  // 1. Si le joueur est dans un obstacle (ex. bâtiment fraîchement construit), l'éjecter au bord libre le plus proche
  let best = null;
  let bestDist = Infinity;
  for (const { box, pad } of getObstacleBoxes(state)) {
    if (!isInsideBox(p.x, p.y, box, pad)) continue;
    const margin = pad + 2;
    const left = box.x - margin;
    const right = box.x + box.w + margin;
    const top = box.y - margin;
    const bottom = box.y + box.h + margin;
    const candidates = [
      { x: left, y: p.y },
      { x: right, y: p.y },
      { x: p.x, y: top },
      { x: p.x, y: bottom },
      { x: left, y: top },
      { x: right, y: top },
      { x: left, y: bottom },
      { x: right, y: bottom }
    ];
    for (const c of candidates) {
      if (!isPointWalkable(c.x, c.y, state)) continue;
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
  }

  // 2. Sinon (coin étroit, rivière, hors îlot), recherche radiale du point marchable le plus proche
  if (!best) {
    const dirs = 24;
    for (let r = 6; r <= 180 && !best; r += 6) {
      for (let i = 0; i < dirs; i++) {
        const a = (i / dirs) * Math.PI * 2;
        const cx = p.x + Math.cos(a) * r;
        const cy = p.y + Math.sin(a) * r;
        if (isPointWalkable(cx, cy, state)) {
          best = { x: cx, y: cy };
          break;
        }
      }
    }
  }

  if (best) {
    p.x = best.x;
    p.y = best.y;
  } else {
    p.x = 0;
    p.y = 0;
    state.currentZone = 'Place Centrale';
  }
  updateCurrentZone(state);
  return true;
}

export function updateMovement(state, inputVec, dt) {
  ensurePlayerWalkable(state);

  const p = state.player;
  const moving = Math.hypot(inputVec.x, inputVec.y) > 0.05;
  p.isMoving = moving;
  if (!moving) return;

  const dx = inputVec.x * p.speed * dt;
  const dy = inputVec.y * p.speed * dt;

  if (isPointWalkable(p.x + dx, p.y, state)) p.x += dx;
  if (isPointWalkable(p.x, p.y + dy, state)) p.y += dy;

  if (Math.abs(inputVec.x) > Math.abs(inputVec.y)) {
    p.facing = inputVec.x > 0 ? 'right' : 'left';
  } else {
    p.facing = inputVec.y > 0 ? 'down' : 'up';
  }

  p.walkTimer += dt * 10;
  updateCurrentZone(state);
}
