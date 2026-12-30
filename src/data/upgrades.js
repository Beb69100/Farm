// Coûts, capacités, salaires périodiques et pads d'achat au sol
export const BASE_PLAYER_SPEED = 185;
export const BASE_MAX_STACK = 6;
export const PAYROLL_INTERVAL = 45;
export const MIN_MILK_RESERVE = 2;

export const EMPLOYEE_SPECS = {
  wheat_worker_1: {
    id: 'wheat_worker_1',
    islandId: 'wheat',
    role: 'worker',
    name: 'Ouvrier Blé #1',
    salary: 12,
    baseSpeed: 92,
    baseCap: 2,
    shirt: '#4f8fc0',
    spawn: { x: 352, y: 12 }
  },
  wheat_worker_2: {
    id: 'wheat_worker_2',
    islandId: 'wheat',
    role: 'worker',
    name: 'Ouvrier Blé #2',
    salary: 16,
    baseSpeed: 92,
    baseCap: 2,
    shirt: '#3e7ca8',
    spawn: { x: 400, y: 12 }
  },
  wheat_cashier: {
    id: 'wheat_cashier',
    islandId: 'wheat',
    role: 'cashier',
    name: 'Caissier Blé',
    salary: 20,
    baseSpeed: 0,
    baseCap: 0,
    shirt: '#56a868',
    spawn: { x: 546, y: 92 }
  },
  cow_worker_1: {
    id: 'cow_worker_1',
    islandId: 'cows',
    role: 'worker',
    name: 'Ouvrier Vaches #1',
    salary: 18,
    baseSpeed: 96,
    baseCap: 2,
    shirt: '#8d6eb8',
    spawn: { x: -160, y: 390 }
  },
  cow_worker_2: {
    id: 'cow_worker_2',
    islandId: 'cows',
    role: 'worker',
    name: 'Ouvrier Vaches #2',
    salary: 22,
    baseSpeed: 96,
    baseCap: 2,
    shirt: '#70529e',
    spawn: { x: -120, y: 390 }
  },
  cow_cashier: {
    id: 'cow_cashier',
    islandId: 'cows',
    role: 'cashier',
    name: 'Caissier Vaches',
    salary: 28,
    baseSpeed: 0,
    baseCap: 0,
    shirt: '#4ca674',
    spawn: { x: 44, y: 440 }
  },
  cow_cheesemaker: {
    id: 'cow_cheesemaker',
    islandId: 'cows',
    role: 'cheesemaker',
    name: 'Fromager',
    salary: 25,
    baseSpeed: 95,
    baseCap: 2,
    shirt: '#e3b341',
    spawn: { x: -308, y: 492 }
  }
};

export function getUpgradePrice(basePrice, growth, level) {
  const raw = basePrice * Math.pow(growth, level);
  return Math.max(basePrice, Math.round(raw / 5) * 5);
}

function makePad(cfg) {
  return {
    paid: 0,
    level: 0,
    maxLevel: 1,
    priceGrowth: 1,
    repeatable: false,
    unlocked: false,
    completed: false,
    payAcc: 0,
    cooldown: 0,
    price: cfg.basePrice,
    ...cfg
  };
}

export function createInitialPads() {
  return [
    // --- Place Centrale ---
    makePad({
      id: 'upgrade_speed', type: 'upgrade', stat: 'speed', label: 'Vitesse +20%',
      x: -132, y: -112, w: 112, h: 64, basePrice: 50, priceGrowth: 1.6,
      repeatable: true, maxLevel: 8, revealRule: { minSales: 1 }
    }),
    makePad({
      id: 'upgrade_stack', type: 'upgrade', stat: 'maxStack', label: 'Taille Pile +3',
      x: 20, y: -112, w: 112, h: 64, basePrice: 60, priceGrowth: 1.6,
      repeatable: true, maxLevel: 8, revealRule: { minSales: 1 }
    }),
    makePad({
      id: 'bridge_central_cows', type: 'bridge', bridgeId: 'central_cows', islandId: 'cows',
      label: 'Pont Vaches', x: -48, y: 54, w: 96, h: 60, basePrice: 250,
      revealRule: { minEarned: 100 }
    }),

    // --- Équipe & Réparation Îlot Blé ---
    makePad({
      id: 'hire_wheat_worker_1', type: 'hire', employeeId: 'wheat_worker_1',
      label: 'Ouvrier Blé 1', x: 266, y: 170, w: 92, h: 52, basePrice: 80,
      revealRule: { minSales: 3 }
    }),
    makePad({
      id: 'hire_wheat_worker_2', type: 'hire', employeeId: 'wheat_worker_2',
      label: 'Ouvrier Blé 2', x: 368, y: 170, w: 92, h: 52, basePrice: 160,
      revealRule: { requiresEmployee: 'wheat_worker_1' }
    }),
    makePad({
      id: 'cap_wheat_workers', type: 'workerCap', islandId: 'wheat',
      label: 'Cap. Ouv. Blé', x: 470, y: 170, w: 96, h: 52, basePrice: 110,
      priceGrowth: 1.65, repeatable: true, maxLevel: 5,
      revealRule: { requiresEmployee: 'wheat_worker_1' }
    }),
    makePad({
      id: 'hire_wheat_cashier', type: 'hire', employeeId: 'wheat_cashier',
      label: 'Caissier Blé', x: 576, y: 170, w: 90, h: 52, basePrice: 220,
      revealRule: { requiresEmployee: 'wheat_worker_1', minEarned: 200 }
    }),
    makePad({
      id: 'repair_mill', type: 'repair', machineId: 'mill',
      label: 'Réparer', x: 462, y: -56, w: 74, h: 48, basePrice: 25
    }),

    // --- Progression & Machines Îlot Vaches ---
    makePad({
      id: 'buy_cow', type: 'cow', label: '+1 Vache',
      x: -124, y: 258, w: 94, h: 54, basePrice: 60, priceGrowth: 1.28,
      repeatable: true, maxLevel: 10, revealRule: { requiresIsland: 'cows' }
    }),
    makePad({
      id: 'unlock_pack_machine', type: 'machine', machineId: 'pack_machine',
      label: 'Machine Packs', x: 24, y: 274, w: 108, h: 58, basePrice: 120,
      revealRule: { requiresIsland: 'cows', minCows: 1 }
    }),
    makePad({
      id: 'unlock_bottle_machine', type: 'machine', machineId: 'bottle_machine',
      label: 'Bouteilles+Camion', x: -56, y: 524, w: 120, h: 58, basePrice: 220,
      revealRule: { requiresMachine: 'pack_machine', minCowSales: 2 }
    }),
    makePad({
      id: 'unlock_cheesery', type: 'machine', machineId: 'cheesery',
      label: 'Fromagerie', x: -424, y: 466, w: 112, h: 58, basePrice: 340,
      revealRule: { requiresMachine: 'bottle_machine' }
    }),

    // --- Équipe Îlot Vaches ---
    makePad({
      id: 'hire_cow_worker_1', type: 'hire', employeeId: 'cow_worker_1',
      label: 'Ouvrier 1', x: -436, y: 612, w: 74, h: 50, basePrice: 140,
      revealRule: { requiresMachine: 'pack_machine' }
    }),
    makePad({
      id: 'hire_cow_worker_2', type: 'hire', employeeId: 'cow_worker_2',
      label: 'Ouvrier 2', x: -356, y: 612, w: 74, h: 50, basePrice: 240,
      revealRule: { requiresEmployee: 'cow_worker_1' }
    }),
    makePad({
      id: 'cap_cow_workers', type: 'workerCap', islandId: 'cows',
      label: 'Cap. Ouv.', x: -276, y: 612, w: 74, h: 50, basePrice: 160,
      priceGrowth: 1.65, repeatable: true, maxLevel: 5,
      revealRule: { requiresEmployee: 'cow_worker_1' }
    }),
    makePad({
      id: 'hire_cow_cashier', type: 'hire', employeeId: 'cow_cashier',
      label: 'Caissier', x: -196, y: 612, w: 74, h: 50, basePrice: 300,
      revealRule: { requiresEmployee: 'cow_worker_1', requiresMachine: 'pack_machine' }
    }),

    // --- Réparations Îlot Vaches ---
    makePad({
      id: 'repair_pack', type: 'repair', machineId: 'pack_machine',
      label: 'Réparer', x: -22, y: 336, w: 68, h: 44, basePrice: 35
    }),
    makePad({
      id: 'repair_bottle', type: 'repair', machineId: 'bottle_machine',
      label: 'Réparer', x: -44, y: 598, w: 74, h: 42, basePrice: 45
    }),
    makePad({
      id: 'repair_cheesery', type: 'repair', machineId: 'cheesery',
      label: 'Réparer', x: -426, y: 538, w: 80, h: 42, basePrice: 55
    })
  ];
}
