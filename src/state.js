import {
  INITIAL_ISLANDS,
  INITIAL_BRIDGES,
  createInitialWheatZone,
  createInitialCowsZone
} from './data/islands.js';
import {
  BASE_PLAYER_SPEED,
  BASE_MAX_STACK,
  PAYROLL_INTERVAL,
  EMPLOYEE_SPECS,
  createInitialPads,
  getUpgradePrice
} from './data/upgrades.js';

const SAVE_KEY = 'ferme_idle_save_v1';
const CHECKPOINT_KEY = 'ferme_idle_checkpoint_v1';

export function createInitialState() {
  return {
    money: 0,
    time: 0,
    currentZone: 'Place Centrale',
    stats: { totalSales: 0, cowSales: 0, totalEarned: 0 },
    player: {
      x: 0, y: 0, speed: BASE_PLAYER_SPEED, facing: 'down', walkTimer: 0,
      isMoving: false, stack: [], maxStack: BASE_MAX_STACK, transferTimer: 0, pickupTimer: 0
    },
    islands: structuredClone(INITIAL_ISLANDS),
    bridges: structuredClone(INITIAL_BRIDGES),
    wheatZone: createInitialWheatZone(),
    cowsZone: createInitialCowsZone(),
    pads: createInitialPads(),
    employees: [],
    workerLevels: { wheat: 0, cows: 0 },
    payroll: { timer: PAYROLL_INTERVAL, interval: PAYROLL_INTERVAL },
    ui: { payrollOpen: false, payrollPadInside: false },
    gameOver: null,
    effects: []
  };
}

export function getAllMachines(state) {
  return [
    state.wheatZone.mill,
    state.cowsZone.packMachine,
    state.cowsZone.bottleMachine,
    state.cowsZone.cheesery
  ];
}

export function getMachineById(state, id) {
  return getAllMachines(state).find((m) => m.id === id) || null;
}

export function getGlobalSatisfaction(state) {
  const regs = [state.wheatZone.register];
  if (state.cowsZone.packMachine.unlocked) regs.push(state.cowsZone.register);
  const sum = regs.reduce((acc, r) => acc + r.satisfaction, 0);
  return Math.round(sum / regs.length);
}

export function spawnCowEntity(cowsZone) {
  const p = cowsZone.pasture;
  const idx = cowsZone.cows.length;
  const x = p.x + 36 + ((idx * 61) % (p.w - 72));
  const y = p.y + 36 + ((idx * 47) % (p.h - 72));
  const cow = {
    id: `cow_${idx + 1}`,
    x, y, targetX: x, targetY: y,
    milkTimer: 2.5 + (idx % 3),
    milkInterval: 6.5,
    wanderTimer: 1.5 + (idx % 4),
    facing: idx % 2 === 0 ? 1 : -1
  };
  cowsZone.cows.push(cow);
  return cow;
}

export function hireEmployee(state, employeeId, paused = false) {
  if (state.employees.some((e) => e.id === employeeId)) return null;
  const spec = EMPLOYEE_SPECS[employeeId];
  if (!spec) return null;
  const emp = {
    id: spec.id, islandId: spec.islandId, role: spec.role, name: spec.name,
    salary: spec.salary, shirt: spec.shirt,
    x: spec.spawn.x, y: spec.spawn.y, paused, stack: [], walkTimer: 0, actionTimer: 0
  };
  state.employees.push(emp);
  return emp;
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

function serializeMachine(m) {
  return { unlocked: m.unlocked, durability: Math.round(m.durability), input: m.input, output: m.output };
}

function applyMachineSave(m, saved) {
  if (!saved) return;
  if (typeof saved.unlocked === 'boolean') m.unlocked = saved.unlocked;
  if (typeof saved.durability === 'number') m.durability = Math.max(0, Math.min(100, saved.durability));
  if (Array.isArray(saved.input)) m.input = saved.input.slice(0, m.maxInput);
  if (Array.isArray(saved.output)) m.output = saved.output.slice(0, m.maxOutput);
}

export function serializeState(state) {
  const padsData = {};
  for (const p of state.pads) {
    padsData[p.id] = { level: p.level, paid: p.paid, unlocked: p.unlocked, completed: p.completed, price: p.price };
  }
  const machinesData = {};
  for (const m of getAllMachines(state)) machinesData[m.id] = serializeMachine(m);

  return {
    money: Math.floor(state.money),
    stats: { ...state.stats },
    player: {
      x: Math.round(state.player.x), y: Math.round(state.player.y),
      speed: state.player.speed, maxStack: state.player.maxStack, stack: state.player.stack
    },
    unlockedIslands: state.islands.filter((i) => i.unlocked).map((i) => i.id),
    unlockedBridges: state.bridges.filter((b) => b.unlocked).map((b) => b.id),
    pads: padsData,
    machines: machinesData,
    employees: state.employees.map((e) => ({ id: e.id, paused: e.paused })),
    workerLevels: { ...state.workerLevels },
    payrollTimer: Math.round(state.payroll.timer),
    wheatReg: {
      stock: state.wheatZone.register.stock,
      moneyPile: Math.floor(state.wheatZone.register.moneyPile.amount),
      satisfaction: Math.round(state.wheatZone.register.satisfaction)
    },
    cows: {
      count: state.cowsZone.cows.length,
      regStock: state.cowsZone.register.stock,
      regMoney: Math.floor(state.cowsZone.register.moneyPile.amount),
      regSat: Math.round(state.cowsZone.register.satisfaction),
      truckUnlocked: state.cowsZone.truckZone.unlocked,
      dockStock: state.cowsZone.truckZone.dockStock,
      truckMoney: Math.floor(state.cowsZone.truckZone.moneyPile.amount)
    }
  };
}

function hydrateState(saved) {
  const fresh = createInitialState();
  if (!saved || typeof saved !== 'object') return fresh;

  fresh.money = Math.floor(saved.money ?? 0);
  if (saved.stats) fresh.stats = { ...fresh.stats, ...saved.stats };
  if (saved.player) {
    fresh.player.x = saved.player.x ?? 0;
    fresh.player.y = saved.player.y ?? 0;
    fresh.player.speed = saved.player.speed ?? BASE_PLAYER_SPEED;
    fresh.player.maxStack = saved.player.maxStack ?? BASE_MAX_STACK;
    if (Array.isArray(saved.player.stack)) fresh.player.stack = saved.player.stack.slice(0, fresh.player.maxStack);
  }

  const islSet = new Set(saved.unlockedIslands || []);
  for (const isl of fresh.islands) if (islSet.has(isl.id)) isl.unlocked = true;
  const brSet = new Set(saved.unlockedBridges || []);
  for (const br of fresh.bridges) if (brSet.has(br.id)) br.unlocked = true;

  if (saved.machines) {
    for (const m of getAllMachines(fresh)) applyMachineSave(m, saved.machines[m.id]);
  }
  if (saved.pads) {
    for (const pad of fresh.pads) {
      const sp = saved.pads[pad.id];
      if (!sp) continue;
      pad.level = sp.level ?? 0;
      pad.paid = sp.paid ?? 0;
      pad.unlocked = Boolean(sp.unlocked);
      pad.completed = Boolean(sp.completed);
      if (pad.repeatable) pad.price = getUpgradePrice(pad.basePrice, pad.priceGrowth, pad.level);
      else if (pad.type === 'repair' && sp.price) pad.price = sp.price;
      pad.paid = Math.min(pad.paid, pad.price);
    }
  }

  if (saved.workerLevels) fresh.workerLevels = { ...fresh.workerLevels, ...saved.workerLevels };
  if (typeof saved.payrollTimer === 'number') fresh.payroll.timer = Math.max(1, saved.payrollTimer);
  if (Array.isArray(saved.employees)) {
    for (const emp of saved.employees) hireEmployee(fresh, emp.id, Boolean(emp.paused));
  }

  if (saved.wheatReg) {
    const wr = fresh.wheatZone.register;
    if (Array.isArray(saved.wheatReg.stock)) wr.stock = saved.wheatReg.stock.slice(0, wr.maxStock);
    wr.moneyPile.amount = Math.max(0, Math.floor(saved.wheatReg.moneyPile ?? 0));
    wr.satisfaction = Math.max(0, Math.min(100, saved.wheatReg.satisfaction ?? 100));
  } else if (saved.wheatZone) {
    // Rétrocompatibilité Jalon 2
    fresh.wheatZone.mill.input = (saved.wheatZone.millInput || []).slice(0, fresh.wheatZone.mill.maxInput);
    fresh.wheatZone.mill.output = (saved.wheatZone.millOutput || []).slice(0, fresh.wheatZone.mill.maxOutput);
    fresh.wheatZone.register.moneyPile.amount = Math.max(0, Math.floor(saved.wheatZone.moneyPile ?? 0));
  }

  if (saved.cows) {
    const cz = fresh.cowsZone;
    const count = Math.min(cz.maxCows, Math.max(0, saved.cows.count ?? 0));
    for (let i = 0; i < count; i++) spawnCowEntity(cz);
    if (Array.isArray(saved.cows.regStock)) cz.register.stock = saved.cows.regStock.slice(0, cz.register.maxStock);
    cz.register.moneyPile.amount = Math.max(0, Math.floor(saved.cows.regMoney ?? 0));
    cz.register.satisfaction = Math.max(0, Math.min(100, saved.cows.regSat ?? 100));
    cz.truckZone.unlocked = Boolean(saved.cows.truckUnlocked || cz.bottleMachine.unlocked);
    if (Array.isArray(saved.cows.dockStock)) cz.truckZone.dockStock = saved.cows.dockStock.slice(0, cz.truckZone.maxDock);
    cz.truckZone.moneyPile.amount = Math.max(0, Math.floor(saved.cows.truckMoney ?? 0));
  }

  for (const isl of fresh.islands) {
    if (isl.unlocked && fresh.player.x >= isl.x && fresh.player.x <= isl.x + isl.w &&
        fresh.player.y >= isl.y && fresh.player.y <= isl.y + isl.h) {
      fresh.currentZone = isl.name;
      break;
    }
  }
  return fresh;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? hydrateState(JSON.parse(raw)) : createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serializeState(state)));
  } catch { /* ignore quota */ }
}

export function saveCheckpoint(state) {
  if (state.gameOver || state.money < 0 || getGlobalSatisfaction(state) < 25) return;
  try {
    localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(serializeState(state)));
  } catch { /* ignore quota */ }
}

export function restoreCheckpoint(state) {
  let restored;
  try {
    const raw = localStorage.getItem(CHECKPOINT_KEY);
    restored = raw ? hydrateState(JSON.parse(raw)) : hydrateState(serializeState(state));
  } catch {
    restored = createInitialState();
  }

  // Pécule de secours + réinitialisation douce pour repartir sans bloquer
  restored.money = Math.max(40, restored.money);
  restored.wheatZone.register.satisfaction = Math.max(70, restored.wheatZone.register.satisfaction);
  restored.cowsZone.register.satisfaction = Math.max(70, restored.cowsZone.register.satisfaction);
  for (const m of getAllMachines(restored)) {
    if (m.unlocked && m.durability < 60) m.durability = 60;
  }
  for (const emp of restored.employees) emp.paused = true;
  restored.payroll.timer = PAYROLL_INTERVAL;
  restored.gameOver = null;
  restored.player.x = 0;
  restored.player.y = 0;
  restored.currentZone = 'Place Centrale';

  Object.assign(state, restored);
  addFloatingText(state, 0, -44, '✨ Reprise au checkpoint !', '#7dff7d');
  saveState(state);
}
