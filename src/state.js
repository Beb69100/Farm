import { INITIAL_ISLANDS, INITIAL_BRIDGES } from './data/islands.js';

const SAVE_KEY = 'ferme_idle_save_v1';

export function createInitialState() {
  return {
    money: 0,
    time: 0,
    currentZone: 'Place Centrale',
    player: {
      x: 0,
      y: 0,
      speed: 185,
      facing: 'down',
      walkTimer: 0,
      isMoving: false,
      stack: [],
      maxStack: 6
    },
    islands: structuredClone(INITIAL_ISLANDS),
    bridges: structuredClone(INITIAL_BRIDGES)
  };
}

export function loadState() {
  const fresh = createInitialState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fresh;
    const saved = JSON.parse(raw);
    return {
      ...fresh,
      money: saved.money ?? fresh.money,
      player: { ...fresh.player, ...(saved.player || {}) }
    };
  } catch {
    return fresh;
  }
}

export function saveState(state) {
  try {
    const payload = {
      money: state.money,
      player: {
        x: Math.round(state.player.x),
        y: Math.round(state.player.y),
        speed: state.player.speed,
        maxStack: state.player.maxStack
      }
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore les erreurs de quota localStorage
  }
}
