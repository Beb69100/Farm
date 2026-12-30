const EDGE_MARGIN = 14;
const OBSTACLE_PAD = 10;

function isInsideObstacle(x, y, box) {
  return (
    x >= box.x - OBSTACLE_PAD &&
    x <= box.x + box.w + OBSTACLE_PAD &&
    y >= box.y - OBSTACLE_PAD &&
    y <= box.y + box.h + OBSTACLE_PAD
  );
}

function isPointWalkable(x, y, state) {
  const wz = state.wheatZone;
  if (wz) {
    if (isInsideObstacle(x, y, wz.mill.body)) return false;
    if (isInsideObstacle(x, y, wz.register.counter)) return false;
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

export function updateMovement(state, inputVec, dt) {
  const p = state.player;
  const moving = Math.hypot(inputVec.x, inputVec.y) > 0.05;
  p.isMoving = moving;

  if (!moving) return;

  const dx = inputVec.x * p.speed * dt;
  const dy = inputVec.y * p.speed * dt;

  // Déplacement avec glissement propre le long des bords et obstacles
  if (isPointWalkable(p.x + dx, p.y, state)) p.x += dx;
  if (isPointWalkable(p.x, p.y + dy, state)) p.y += dy;

  // Direction du personnage
  if (Math.abs(inputVec.x) > Math.abs(inputVec.y)) {
    p.facing = inputVec.x > 0 ? 'right' : 'left';
  } else {
    p.facing = inputVec.y > 0 ? 'down' : 'up';
  }

  p.walkTimer += dt * 10;

  // Mise à jour du nom de la zone courante
  for (const isl of state.islands) {
    if (
      isl.unlocked &&
      p.x >= isl.x && p.x <= isl.x + isl.w &&
      p.y >= isl.y && p.y <= isl.y + isl.h
    ) {
      state.currentZone = isl.name;
      break;
    }
  }
}
