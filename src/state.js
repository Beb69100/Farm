import {
  INITIAL_ISLANDS,
  INITIAL_BRIDGES,
  createInitialWheatZone,
  createInitialCowsZone,
  createExtraZones
} from './data/islands.js';
import {
  BASE_PLAYER_SPEED,
  BASE_MAX_STACK,
  PAYROLL_INTERVAL,
  EMPLOYEE_SPECS,
  FOREST_TOOLS,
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
      isMoving: false, stack: [], maxStack: BASE_MAX_STACK,
      transferTimer: 0, pickupTimer: 0, chopTimer: 0, chopTargetId: null, fishTimer: 0
    },
    forestToolLevel: 1,
    islands: structuredClone(INITIAL_ISLANDS),
    bridges: structuredClone(INITIAL_BRIDGES),
    wheatZone: createInitialWheatZone(),
    cowsZone: createInitialCowsZone(),
    extraZones: createExtraZones(),
    pads: createInitialPads(),
    employees: [],
    workerLevels: {
      wheat: 0, cows: 0, coop: 0, orchard: 0, forest: 0, river: 0, apiary: 0, greenhouse: 0
    },
    payroll: { timer: PAYROLL_INTERVAL, interval: PAYROLL_INTERVAL },
    settings: { muted: false },
    ui: { payrollOpen: false, payrollPadInside: false, settingsOpen: false, overview: false, paused: false },
    gameOver: null,
    effects: [],
    particles: [],
    transfers: []
  };
}

export function getAllMachines(state) {
  const list = [
    state.wheatZone.mill,
    state.cowsZone.packMachine,
    state.cowsZone.bottleMachine,
    state.cowsZone.cheesery
  ];
  for (const z of Object.values(state.extraZones)) {
    for (const m of z.machines) list.push(m);
  }
  return list;
}

export function getMachineById(state, id) {
  return getAllMachines(state).find((m) => m.id === id) || null;
}

export function getAllRegisters(state) {
  const list = [{ reg: state.wheatZone.register, primaryMachine: state.wheatZone.mill }];
  if (state.cowsZone.packMachine.unlocked) {
    list.push({ reg: state.cowsZone.register, primaryMachine: state.cowsZone.packMachine });
  }
  for (const z of Object.values(state.extraZones)) {
    if (z.register && z.machines.some((m) => m.unlocked)) {
      list.push({ reg: z.register, primaryMachine: z.machines[0] });
    }
  }
  return list;
}

export function getAllTruckZones(state) {
  const list = [];
  if (state.cowsZone.truckZone.unlocked) list.push(state.cowsZone.truckZone);
  for (const z of Object.values(state.extraZones)) {
    if (z.truckZone?.unlocked) list.push(z.truckZone);
  }
  return list;
}

export function getGlobalSatisfaction(state) {
  const regs = getAllRegisters(state);
  const sum = regs.reduce((acc, r) => acc + r.reg.satisfaction, 0);
  return Math.round(sum / Math.max(1, regs.length));
}

export function spawnCowEntity(cowsZone) {
  const p = cowsZone.pasture;
  const idx = cowsZone.cows.length;
  const x = p.x + 36 + ((idx * 61) % (p.w - 72));
  const y = p.y + 36 + ((idx * 47) % (p.h - 72));
  const cow = {
    id: `cow_${idx + 1}`, x, y, targetX: x, targetY: y,
    milkTimer: 2.5 + (idx % 3), milkInterval: 6.5, wanderTimer: 1.5 + (idx % 4), facing: idx % 2 ? -1 : 1
  };
  cowsZone.cows.push(cow);
  return cow;
}

export function spawnZoneAnimal(zone) {
  if (!zone?.pen || zone.animals.length >= zone.maxAnimals) return null;
  const p = zone.pen;
  const idx = zone.animals.length;
  const x = p.x + 24 + ((idx * 49) % Math.max(20, p.w - 48));
  const y = p.y + 24 + ((idx * 37) % Math.max(20, p.h - 48));
  const animal = {
    id: `${zone.animalKind}_${idx + 1}`, kind: zone.animalKind,
    x, y, targetX: x, targetY: y,
    dropTimer: 2.2 + (idx % 3), dropInterval: zone.animalKind === 'hen' ? 5.5 : 6.8,
    wanderTimer: 1.4 + (idx % 3), facing: idx % 2 ? -1 : 1
  };
  zone.animals.push(animal);
  return animal;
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

export function serializeState(state) {
  const padsData = {};
  for (const p of state.pads) {
    padsData[p.id] = { level: p.level, paid: p.paid, unlocked: p.unlocked, completed: p.completed, price: p.price };
  }
  const machinesData = {};
  for (const m of getAllMachines(state)) {
    machinesData[m.id] = { unlocked: m.unlocked, durability: Math.round(m.durability), input: m.input, output: m.output };
  }
  const extraData = {};
  for (const [id, z] of Object.entries(state.extraZones)) {
    extraData[id] = {
      animals: z.animals ? z.animals.length : 0,
      regStock: z.register ? z.register.stock : [],
      regMoney: z.register ? Math.floor(z.register.moneyPile.amount) : 0,
      regSat: z.register ? Math.round(z.register.satisfaction) : 100,
      truckUnlocked: Boolean(z.truckZone?.unlocked),
      dockStock: z.truckZone ? z.truckZone.dockStock : [],
      truckMoney: z.truckZone ? Math.floor(z.truckZone.moneyPile.amount) : 0
    };
  }

  return {
    money: Math.floor(state.money),
    stats: { ...state.stats },
    forestToolLevel: state.forestToolLevel,
    settings: { muted: Boolean(state.settings?.muted) },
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
    },
    extraZones: extraData
  };
}

function hydrateState(saved) {
  const fresh = createInitialState();
  if (!saved || typeof saved !== 'object') return fresh;

  fresh.money = Math.floor(saved.money ?? 0);
  if (saved.stats) fresh.stats = { ...fresh.stats, ...saved.stats };
  if (saved.settings) fresh.settings.muted = Boolean(saved.settings.muted);
  fresh.forestToolLevel = Math.max(1, Math.min(FOREST_TOOLS.length, saved.forestToolLevel ?? 1));
  if (fresh.forestToolLevel >= 5) fresh.extraZones.forest.harvester.active = true;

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
    for (const m of getAllMachines(fresh)) {
      const sm = saved.machines[m.id];
      if (!sm) continue;
      if (typeof sm.unlocked === 'boolean') m.unlocked = sm.unlocked;
      if (typeof sm.durability === 'number') m.durability = Math.max(0, Math.min(100, sm.durability));
      if (Array.isArray(sm.input)) m.input = sm.input.slice(0, m.maxInput);
      if (Array.isArray(sm.output)) m.output = sm.output.slice(0, m.maxOutput);
    }
  }

  if (saved.pads) {
    for (const pad of fresh.pads) {
      const sp = saved.pads[pad.id];
      if (!sp) continue;
      pad.level = sp.level ?? 0;
      pad.paid = sp.paid ?? 0;
      pad.unlocked = Boolean(sp.unlocked);
      pad.completed = Boolean(sp.completed);
      if (pad.type === 'forestTool') {
        const nextTool = FOREST_TOOLS[fresh.forestToolLevel];
        if (nextTool) { pad.label = nextTool.name; pad.price = nextTool.price; }
        else pad.completed = true;
      } else if (pad.repeatable) pad.price = getUpgradePrice(pad.basePrice, pad.priceGrowth, pad.level);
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
  }

  if (saved.cows) {
    const cz = fresh.cowsZone;
    for (let i = 0; i < Math.min(cz.maxCows, Math.max(0, saved.cows.count ?? 0)); i++) spawnCowEntity(cz);
    if (Array.isArray(saved.cows.regStock)) cz.register.stock = saved.cows.regStock.slice(0, cz.register.maxStock);
    cz.register.moneyPile.amount = Math.max(0, Math.floor(saved.cows.regMoney ?? 0));
    cz.register.satisfaction = Math.max(0, Math.min(100, saved.cows.regSat ?? 100));
    cz.truckZone.unlocked = Boolean(saved.cows.truckUnlocked || cz.bottleMachine.unlocked);
    if (Array.isArray(saved.cows.dockStock)) cz.truckZone.dockStock = saved.cows.dockStock.slice(0, cz.truckZone.maxDock);
    cz.truckZone.moneyPile.amount = Math.max(0, Math.floor(saved.cows.truckMoney ?? 0));
  }

  if (saved.extraZones) {
    for (const [id, sz] of Object.entries(saved.extraZones)) {
      const z = fresh.extraZones[id];
      if (!z || !sz) continue;
      for (let i = 0; i < Math.min(z.maxAnimals || 0, Math.max(0, sz.animals ?? 0)); i++) spawnZoneAnimal(z);
      if (z.register) {
        if (Array.isArray(sz.regStock)) z.register.stock = sz.regStock.slice(0, z.register.maxStock);
        z.register.moneyPile.amount = Math.max(0, Math.floor(sz.regMoney ?? 0));
        z.register.satisfaction = Math.max(0, Math.min(100, sz.regSat ?? 100));
      }
      if (z.truckZone) {
        z.truckZone.unlocked = Boolean(sz.truckUnlocked || z.machines.some((m) => m.unlocked));
        if (Array.isArray(sz.dockStock)) z.truckZone.dockStock = sz.dockStock.slice(0, z.truckZone.maxDock);
        z.truckZone.moneyPile.amount = Math.max(0, Math.floor(sz.truckMoney ?? 0));
      }
    }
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

  restored.money = Math.max(40, restored.money);
  for (const { reg } of getAllRegisters(restored)) reg.satisfaction = Math.max(70, reg.satisfaction);
  for (const m of getAllMachines(restored)) if (m.unlocked && m.durability < 60) m.durability = 60;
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

export function resetGameState(state) {
  const muted = Boolean(state.settings?.muted);
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(CHECKPOINT_KEY);
  } catch { /* ignore */ }
  const fresh = createInitialState();
  fresh.settings.muted = muted;
  Object.assign(state, fresh);
  saveState(state);
}
