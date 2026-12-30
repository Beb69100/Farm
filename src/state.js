import {
  INITIAL_ISLANDS,
  INITIAL_BRIDGES,
  createInitialWheatZone
} from './data/islands.js';
import {
  BASE_PLAYER_SPEED,
  BASE_MAX_STACK,
  createInitialPads,
  getUpgradePrice
} from './data/upgrades.js';

const SAVE_KEY = 'ferme_idle_save_v1';

export function createInitialState() {
  return {
    money: 0,
    time: 0,
    currentZone: 'Place Centrale',
    stats: {
      totalSales: 0,
      totalEarned: 0
    },
    player: {
      x: 0,
      y: 0,
      speed: BASE_PLAYER_SPEED,
      facing: 'down',
      walkTimer: 0,
      isMoving: false,
      stack: [],
      maxStack: BASE_MAX_STACK,
      transferTimer: 0,
      pickupTimer: 0
    },
    islands: structuredClone(INITIAL_ISLANDS),
    bridges: structuredClone(INITIAL_BRIDGES),
    wheatZone: createInitialWheatZone(),
    pads: createInitialPads(),
    effects: []
  };
}

export function addFloatingText(state, x, y, text, color = '#fff6e0') {
  state.effects.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
}

export function updateEffects(state, dt) {
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const fx = state.effects[i];
    fx.life -= dt;
    fx.y -= 26 * dt;
    if (fx.life <= 0) state.effects.splice(i, 1);
  }
}

function isInsideBox(x, y, box, pad = 10) {
  return (
    x >= box.x - pad &&
    x <= box.x + box.w + pad &&
    y >= box.y - pad &&
    y <= box.y + box.h + pad
  );
}

export function loadState() {
  const fresh = createInitialState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fresh;
    const saved = JSON.parse(raw);

    fresh.money = Math.max(0, Math.floor(saved.money ?? 0));
    if (saved.stats) {
      fresh.stats.totalSales = saved.stats.totalSales ?? 0;
      fresh.stats.totalEarned = saved.stats.totalEarned ?? 0;
    }

    if (saved.player) {
      fresh.player.x = saved.player.x ?? 0;
      fresh.player.y = saved.player.y ?? 0;
      fresh.player.speed = saved.player.speed ?? BASE_PLAYER_SPEED;
      fresh.player.maxStack = saved.player.maxStack ?? BASE_MAX_STACK;
      if (Array.isArray(saved.player.stack)) {
        fresh.player.stack = saved.player.stack.slice(0, fresh.player.maxStack);
      }
    }

    if (Array.isArray(saved.unlockedIslands)) {
      const set = new Set(saved.unlockedIslands);
      for (const isl of fresh.islands) {
        if (set.has(isl.id)) isl.unlocked = true;
      }
    }

    if (Array.isArray(saved.unlockedBridges)) {
      const set = new Set(saved.unlockedBridges);
      for (const br of fresh.bridges) {
        if (set.has(br.id)) br.unlocked = true;
      }
    }

    if (saved.pads && typeof saved.pads === 'object') {
      for (const pad of fresh.pads) {
        const sp = saved.pads[pad.id];
        if (!sp) continue;
        pad.level = sp.level ?? 0;
        pad.paid = sp.paid ?? 0;
        pad.unlocked = Boolean(sp.unlocked);
        pad.completed = Boolean(sp.completed);
        if (pad.repeatable) {
          pad.price = getUpgradePrice(pad.basePrice, pad.priceGrowth, pad.level);
        }
        pad.paid = Math.min(pad.paid, pad.price);
      }
    }

    if (saved.wheatZone) {
      const wz = fresh.wheatZone;
      if (Array.isArray(saved.wheatZone.millInput)) {
        wz.mill.input = saved.wheatZone.millInput.slice(0, wz.mill.maxInput);
      }
      if (Array.isArray(saved.wheatZone.millOutput)) {
        wz.mill.output = saved.wheatZone.millOutput.slice(0, wz.mill.maxOutput);
      }
      if (typeof saved.wheatZone.moneyPile === 'number') {
        wz.register.moneyPile.amount = Math.max(0, Math.floor(saved.wheatZone.moneyPile));
      }
    }

    // Sécurité : éviter que le joueur apparaisse coincé dans un bâtiment
    const wz = fresh.wheatZone;
    if (
      isInsideBox(fresh.player.x, fresh.player.y, wz.mill.body) ||
      isInsideBox(fresh.player.x, fresh.player.y, wz.register.counter)
    ) {
      fresh.player.x = 0;
      fresh.player.y = 0;
    }

    for (const isl of fresh.islands) {
      if (
        isl.unlocked &&
        fresh.player.x >= isl.x && fresh.player.x <= isl.x + isl.w &&
        fresh.player.y >= isl.y && fresh.player.y <= isl.y + isl.h
      ) {
        fresh.currentZone = isl.name;
        break;
      }
    }

    return fresh;
  } catch {
    return fresh;
  }
}

export function saveState(state) {
  try {
    const padsData = {};
    for (const pad of state.pads) {
      padsData[pad.id] = {
        level: pad.level,
        paid: pad.paid,
        unlocked: pad.unlocked,
        completed: pad.completed
      };
    }

    const payload = {
      money: Math.floor(state.money),
      stats: { ...state.stats },
      player: {
        x: Math.round(state.player.x),
        y: Math.round(state.player.y),
        speed: state.player.speed,
        maxStack: state.player.maxStack,
        stack: state.player.stack
      },
      unlockedIslands: state.islands.filter((i) => i.unlocked).map((i) => i.id),
      unlockedBridges: state.bridges.filter((b) => b.unlocked).map((b) => b.id),
      pads: padsData,
      wheatZone: {
        millInput: state.wheatZone.mill.input,
        millOutput: state.wheatZone.mill.output,
        moneyPile: Math.floor(state.wheatZone.register.moneyPile.amount)
      }
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore les erreurs de quota localStorage
  }
}
