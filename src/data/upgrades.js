// Coûts, capacités, salaires, outils forestiers et pads au sol (tous les îlots)
export const BASE_PLAYER_SPEED = 185;
export const BASE_MAX_STACK = 6;
export const PAYROLL_INTERVAL = 45;
export const MIN_MILK_RESERVE = 2;

// 5 niveaux d'outils forestiers évolutifs (Îlot Forêt)
export const FOREST_TOOLS = [
  { level: 1, name: 'Hache', chopTime: 1.4, range: 34, price: 0 },
  { level: 2, name: 'Scie manuelle', chopTime: 0.9, range: 38, price: 450 },
  { level: 3, name: 'Tronç. thermique', chopTime: 0.5, range: 42, price: 950 },
  { level: 4, name: 'Tronç. électrique', chopTime: 0.25, range: 62, price: 1800 },
  { level: 5, name: 'Camion coupeur', chopTime: 0.22, range: 66, price: 3500, harvester: true }
];

function emp(id, islandId, role, name, salary, baseSpeed, baseCap, shirt, x, y) {
  return { id, islandId, role, name, salary, baseSpeed, baseCap, shirt, spawn: { x, y } };
}

export const EMPLOYEE_SPECS = {
  central_mechanic: emp('central_mechanic', 'central', 'mechanic', 'Technicien', 18, 150, 0, '#e67e22', -98, 60),
  central_collector: emp('central_collector', 'central', 'collector', 'Collecteur', 26, 165, 0, '#2e9e64', -98, 102),

  wheat_worker_1: emp('wheat_worker_1', 'wheat', 'worker', 'Ouvrier Blé #1', 12, 92, 2, '#4f8fc0', 352, 12),
  wheat_worker_2: emp('wheat_worker_2', 'wheat', 'worker', 'Ouvrier Blé #2', 16, 92, 2, '#3e7ca8', 400, 12),
  wheat_cashier: emp('wheat_cashier', 'wheat', 'cashier', 'Caissier Blé', 20, 0, 0, '#56a868', 546, 92),

  cow_worker_1: emp('cow_worker_1', 'cows', 'worker', 'Ouvrier Vaches #1', 18, 96, 2, '#8d6eb8', -160, 390),
  cow_worker_2: emp('cow_worker_2', 'cows', 'worker', 'Ouvrier Vaches #2', 22, 96, 2, '#70529e', -120, 390),
  cow_cashier: emp('cow_cashier', 'cows', 'cashier', 'Caissier Vaches', 28, 0, 0, '#4ca674', 44, 440),
  cow_cheesemaker: emp('cow_cheesemaker', 'cows', 'cheesemaker', 'Fromager', 25, 95, 2, '#e3b341', -308, 492),

  coop_worker_1: emp('coop_worker_1', 'coop', 'worker', 'Ouvrier Poules #1', 28, 98, 2, '#d98a4a', -170, 960),
  coop_worker_2: emp('coop_worker_2', 'coop', 'worker', 'Ouvrier Poules #2', 34, 98, 2, '#bf6e30', -140, 960),
  coop_cashier: emp('coop_cashier', 'coop', 'cashier', 'Caissier Poules', 40, 0, 0, '#56a868', -96, 1046),

  orchard_worker_1: emp('orchard_worker_1', 'orchard', 'worker', 'Ouvrier Verger #1', 42, 102, 2, '#6fa84e', 340, 960),
  orchard_worker_2: emp('orchard_worker_2', 'orchard', 'worker', 'Ouvrier Verger #2', 52, 102, 2, '#4e8532', 380, 960),
  orchard_cashier: emp('orchard_cashier', 'orchard', 'cashier', 'Caissier Verger', 65, 0, 0, '#4ca674', 422, 1040),

  forest_worker_1: emp('forest_worker_1', 'forest', 'worker', 'Bûcheron #1', 68, 104, 2, '#a85a32', -40, -470),
  forest_worker_2: emp('forest_worker_2', 'forest', 'worker', 'Bûcheron #2', 85, 104, 2, '#82401f', 10, -470),

  river_worker_1: emp('river_worker_1', 'river', 'worker', 'Pêcheur #1', 95, 106, 2, '#3b82c4', 490, -520),
  river_worker_2: emp('river_worker_2', 'river', 'worker', 'Pêcheur #2', 115, 106, 2, '#27618c', 520, -520),
  river_cashier: emp('river_cashier', 'river', 'cashier', 'Caissier Rivière', 130, 0, 0, '#56a868', 628, -456),

  apiary_worker_1: emp('apiary_worker_1', 'apiary', 'worker', 'Apiculteur #1', 140, 108, 2, '#d9a426', -460, -70),
  apiary_worker_2: emp('apiary_worker_2', 'apiary', 'worker', 'Apiculteur #2', 170, 108, 2, '#b07f12', -430, -70),
  apiary_cashier: emp('apiary_cashier', 'apiary', 'cashier', 'Caissier Rucher', 195, 0, 0, '#4ca674', -340, -138),

  greenhouse_worker_1: emp('greenhouse_worker_1', 'greenhouse', 'worker', 'Jardinier #1', 210, 112, 3, '#c94a6a', -590, -510),
  greenhouse_worker_2: emp('greenhouse_worker_2', 'greenhouse', 'worker', 'Jardinier #2', 260, 112, 3, '#9e324d', -540, -510),
  greenhouse_cashier: emp('greenhouse_cashier', 'greenhouse', 'cashier', 'Caissier Serre', 300, 0, 0, '#56a868', -532, -450)
};

export function getUpgradePrice(basePrice, growth, level) {
  const raw = basePrice * Math.pow(growth, level);
  return Math.max(basePrice, Math.round(raw / 5) * 5);
}

function makePad(cfg) {
  return {
    paid: 0, level: 0, maxLevel: 1, priceGrowth: 1, repeatable: false,
    unlocked: false, completed: false, payAcc: 0, holdTimer: 0, cooldown: 0,
    price: cfg.basePrice, ...cfg
  };
}

function makeTeamPads(islandId, reqMachine, rowY, xs, w, prices, hasCashier = true) {
  const [p1, p2, pCap, pCash] = prices;
  const list = [
    makePad({ id: `hire_${islandId}_w1`, type: 'hire', employeeId: `${islandId}_worker_1`, label: 'Ouvrier 1', x: xs[0], y: rowY, w, h: 48, basePrice: p1, revealRule: { requiresMachine: reqMachine } }),
    makePad({ id: `hire_${islandId}_w2`, type: 'hire', employeeId: `${islandId}_worker_2`, label: 'Ouvrier 2', x: xs[1], y: rowY, w, h: 48, basePrice: p2, revealRule: { requiresEmployee: `${islandId}_worker_1` } }),
    makePad({ id: `cap_${islandId}_w`, type: 'workerCap', islandId, label: 'Cap. Ouv.', x: xs[2], y: rowY, w, h: 48, basePrice: pCap, priceGrowth: 1.65, repeatable: true, maxLevel: 5, revealRule: { requiresEmployee: `${islandId}_worker_1` } })
  ];
  if (hasCashier) {
    list.push(makePad({ id: `hire_${islandId}_cash`, type: 'hire', employeeId: `${islandId}_cashier`, label: 'Caissier', x: xs[3], y: rowY, w, h: 48, basePrice: pCash, revealRule: { requiresEmployee: `${islandId}_worker_1`, requiresMachine: reqMachine } }));
  }
  return list;
}

export function createInitialPads() {
  return [
    // --- Place Centrale (Améliorations, Services globaux & 3 ponts) ---
    makePad({ id: 'upgrade_speed', type: 'upgrade', stat: 'speed', label: 'Vitesse +20%', x: -144, y: -116, w: 92, h: 54, basePrice: 50, priceGrowth: 1.6, repeatable: true, maxLevel: 8, revealRule: { minSales: 1 } }),
    makePad({ id: 'upgrade_stack', type: 'upgrade', stat: 'maxStack', label: 'Pile +3', x: 52, y: -116, w: 92, h: 54, basePrice: 60, priceGrowth: 1.6, repeatable: true, maxLevel: 8, revealRule: { minSales: 1 } }),
    makePad({ id: 'hire_central_mechanic', type: 'hire', employeeId: 'central_mechanic', label: '🔧 Technicien', x: -146, y: 42, w: 94, h: 38, basePrice: 120, revealRule: { minSales: 4 } }),
    makePad({ id: 'hire_central_collector', type: 'hire', employeeId: 'central_collector', label: '💰 Collecteur', x: -146, y: 86, w: 94, h: 38, basePrice: 320, revealRule: { requiresIsland: 'cows' } }),
    makePad({ id: 'bridge_central_cows', type: 'bridge', bridgeId: 'central_cows', islandId: 'cows', label: 'Pont Vaches', x: -44, y: 74, w: 88, h: 50, basePrice: 250, revealRule: { minEarned: 100 } }),
    makePad({ id: 'bridge_central_forest', type: 'bridge', bridgeId: 'central_forest', islandId: 'forest', label: 'Pont Forêt', x: -44, y: -126, w: 88, h: 50, basePrice: 2500, revealRule: { requiresIsland: 'orchard' } }),
    makePad({ id: 'bridge_central_apiary', type: 'bridge', bridgeId: 'central_apiary', islandId: 'apiary', label: 'Pont Rucher', x: -146, y: -26, w: 84, h: 52, basePrice: 7500, revealRule: { requiresIsland: 'river' } }),

    // --- Îlot Blé ---
    makePad({ id: 'hire_wheat_worker_1', type: 'hire', employeeId: 'wheat_worker_1', label: 'Ouvrier Blé 1', x: 266, y: 170, w: 92, h: 52, basePrice: 80, revealRule: { minSales: 3 } }),
    makePad({ id: 'hire_wheat_worker_2', type: 'hire', employeeId: 'wheat_worker_2', label: 'Ouvrier Blé 2', x: 368, y: 170, w: 92, h: 52, basePrice: 160, revealRule: { requiresEmployee: 'wheat_worker_1' } }),
    makePad({ id: 'cap_wheat_workers', type: 'workerCap', islandId: 'wheat', label: 'Cap. Ouv. Blé', x: 470, y: 170, w: 96, h: 52, basePrice: 110, priceGrowth: 1.65, repeatable: true, maxLevel: 5, revealRule: { requiresEmployee: 'wheat_worker_1' } }),
    makePad({ id: 'hire_wheat_cashier', type: 'hire', employeeId: 'wheat_cashier', label: 'Caissier Blé', x: 576, y: 170, w: 90, h: 52, basePrice: 220, revealRule: { requiresEmployee: 'wheat_worker_1', minEarned: 200 } }),
    makePad({ id: 'repair_mill', type: 'repair', machineId: 'mill', label: 'Réparer', x: 462, y: -56, w: 74, h: 48, basePrice: 25 }),
    makePad({ id: 'bridge_wheat_river', type: 'bridge', bridgeId: 'wheat_river', islandId: 'river', label: 'Pont Rivière', x: 438, y: -182, w: 84, h: 48, basePrice: 4500, revealRule: { requiresIsland: 'forest' } }),

    // --- Îlot Vaches (couloirs pont central & pont poules dégagés) ---
    makePad({ id: 'buy_cow', type: 'cow', label: '+1 Vache', x: -134, y: 356, w: 86, h: 46, basePrice: 60, priceGrowth: 1.28, repeatable: true, maxLevel: 10, revealRule: { requiresIsland: 'cows' } }),
    makePad({ id: 'unlock_pack_machine', type: 'machine', machineId: 'pack_machine', label: 'Machine Packs', x: 24, y: 274, w: 108, h: 58, basePrice: 120, revealRule: { requiresIsland: 'cows', minCows: 1 } }),
    makePad({ id: 'unlock_bottle_machine', type: 'machine', machineId: 'bottle_machine', label: 'Bouteilles+Camion', x: -56, y: 524, w: 120, h: 58, basePrice: 220, revealRule: { requiresMachine: 'pack_machine', minCowSales: 2 } }),
    makePad({ id: 'unlock_cheesery', type: 'machine', machineId: 'cheesery', label: 'Fromagerie', x: -424, y: 466, w: 112, h: 58, basePrice: 340, revealRule: { requiresMachine: 'bottle_machine' } }),
    makePad({ id: 'hire_cow_worker_1', type: 'hire', employeeId: 'cow_worker_1', label: 'Ouvrier 1', x: -436, y: 678, w: 94, h: 48, basePrice: 140, revealRule: { requiresMachine: 'pack_machine' } }),
    makePad({ id: 'hire_cow_worker_2', type: 'hire', employeeId: 'cow_worker_2', label: 'Ouvrier 2', x: -334, y: 678, w: 94, h: 48, basePrice: 240, revealRule: { requiresEmployee: 'cow_worker_1' } }),
    makePad({ id: 'cap_cow_workers', type: 'workerCap', islandId: 'cows', label: 'Cap. Ouv.', x: -108, y: 678, w: 88, h: 48, basePrice: 160, priceGrowth: 1.65, repeatable: true, maxLevel: 5, revealRule: { requiresEmployee: 'cow_worker_1' } }),
    makePad({ id: 'hire_cow_cashier', type: 'hire', employeeId: 'cow_cashier', label: 'Caissier', x: -12, y: 678, w: 88, h: 48, basePrice: 300, revealRule: { requiresEmployee: 'cow_worker_1', requiresMachine: 'pack_machine' } }),
    makePad({ id: 'repair_pack', type: 'repair', machineId: 'pack_machine', label: 'Réparer', x: -22, y: 336, w: 68, h: 44, basePrice: 35 }),
    makePad({ id: 'repair_bottle', type: 'repair', machineId: 'bottle_machine', label: 'Réparer', x: -44, y: 598, w: 74, h: 42, basePrice: 45 }),
    makePad({ id: 'repair_cheesery', type: 'repair', machineId: 'cheesery', label: 'Réparer', x: -426, y: 538, w: 80, h: 42, basePrice: 55 }),
    makePad({ id: 'bridge_cows_coop', type: 'bridge', bridgeId: 'cows_coop', islandId: 'coop', label: 'Pont Poules', x: -222, y: 676, w: 96, h: 52, basePrice: 600, revealRule: { requiresIsland: 'cows' } }),

    // --- 1. Îlot Poulailler (sortie pont dégagée) ---
    makePad({ id: 'buy_hen', type: 'animal', zoneId: 'coop', label: '+1 Poule', x: -420, y: 1020, w: 84, h: 46, basePrice: 90, priceGrowth: 1.3, repeatable: true, maxLevel: 8, revealRule: { requiresIsland: 'coop' } }),
    makePad({ id: 'unlock_coop_packer', type: 'machine', machineId: 'coop_packer', label: 'Atelier Œufs', x: -64, y: 874, w: 92, h: 54, basePrice: 260, revealRule: { requiresIsland: 'coop', minZoneAnimals: { zone: 'coop', count: 1 } } }),
    makePad({ id: 'repair_coop', type: 'repair', machineId: 'coop_packer', label: 'Réparer', x: -124, y: 940, w: 64, h: 42, basePrice: 50 }),
    makePad({ id: 'bridge_coop_orchard', type: 'bridge', bridgeId: 'coop_orchard', islandId: 'orchard', label: 'Pont Verger', x: -56, y: 1126, w: 84, h: 48, basePrice: 1200, revealRule: { requiresIsland: 'coop' } }),
    ...makeTeamPads('coop', 'coop_packer', 1134, [-424, -336, -248, -158], 82, [220, 360, 260, 420]),

    // --- 2. Îlot Verger ---
    makePad({ id: 'unlock_orchard_press', type: 'machine', machineId: 'orchard_press', label: 'Pressoir+Camion', x: 420, y: 876, w: 108, h: 56, basePrice: 480, revealRule: { requiresIsland: 'orchard' } }),
    makePad({ id: 'repair_orchard', type: 'repair', machineId: 'orchard_press', label: 'Réparer', x: 366, y: 944, w: 66, h: 42, basePrice: 70 }),
    ...makeTeamPads('orchard', 'orchard_press', 1146, [248, 344, 440, 540], 88, [380, 620, 440, 720]),

    // --- 3. Îlot Forêt & Scierie (couloir central du pont dégagé) ---
    makePad({ id: 'unlock_forest_sawmill', type: 'machine', machineId: 'forest_sawmill', label: 'Scierie+Camion', x: 102, y: -616, w: 104, h: 56, basePrice: 750, revealRule: { requiresIsland: 'forest' } }),
    makePad({ id: 'upgrade_forest_tool', type: 'forestTool', label: 'Scie manuelle', x: -186, y: -396, w: 116, h: 54, basePrice: 450, repeatable: true, maxLevel: 4, revealRule: { requiresIsland: 'forest' } }),
    makePad({ id: 'repair_forest', type: 'repair', machineId: 'forest_sawmill', label: 'Réparer', x: 52, y: -546, w: 66, h: 42, basePrice: 95 }),
    makePad({ id: 'bridge_forest_greenhouse', type: 'bridge', bridgeId: 'forest_greenhouse', islandId: 'greenhouse', label: 'Pont Serre', x: -206, y: -484, w: 88, h: 52, basePrice: 12000, revealRule: { requiresIsland: 'apiary' } }),
    makePad({ id: 'hire_forest_w1', type: 'hire', employeeId: 'forest_worker_1', label: 'Ouvrier 1', x: -206, y: -302, w: 74, h: 46, basePrice: 650, revealRule: { requiresMachine: 'forest_sawmill' } }),
    makePad({ id: 'hire_forest_w2', type: 'hire', employeeId: 'forest_worker_2', label: 'Ouvrier 2', x: -126, y: -302, w: 74, h: 46, basePrice: 1050, revealRule: { requiresEmployee: 'forest_worker_1' } }),
    makePad({ id: 'cap_forest_w', type: 'workerCap', islandId: 'forest', label: 'Cap. Ouv.', x: 56, y: -302, w: 84, h: 46, basePrice: 750, priceGrowth: 1.65, repeatable: true, maxLevel: 5, revealRule: { requiresEmployee: 'forest_worker_1' } }),

    // --- 4. Îlot Rivière (couloir pont dégagé) ---
    makePad({ id: 'unlock_river_smoker', type: 'machine', machineId: 'river_smoker', label: 'Fumoir', x: 612, y: -620, w: 94, h: 54, basePrice: 1200, revealRule: { requiresIsland: 'river' } }),
    makePad({ id: 'repair_river', type: 'repair', machineId: 'river_smoker', label: 'Réparer', x: 554, y: -552, w: 66, h: 42, basePrice: 110 }),
    makePad({ id: 'hire_river_w1', type: 'hire', employeeId: 'river_worker_1', label: 'Ouvrier 1', x: 336, y: -350, w: 92, h: 46, basePrice: 950, revealRule: { requiresMachine: 'river_smoker' } }),
    makePad({ id: 'hire_river_w2', type: 'hire', employeeId: 'river_worker_2', label: 'Ouvrier 2', x: 530, y: -350, w: 74, h: 46, basePrice: 1500, revealRule: { requiresEmployee: 'river_worker_1' } }),
    makePad({ id: 'cap_river_w', type: 'workerCap', islandId: 'river', label: 'Cap. Ouv.', x: 610, y: -350, w: 74, h: 46, basePrice: 1100, priceGrowth: 1.65, repeatable: true, maxLevel: 5, revealRule: { requiresEmployee: 'river_worker_1' } }),
    makePad({ id: 'hire_river_cash', type: 'hire', employeeId: 'river_cashier', label: 'Caissier', x: 690, y: -350, w: 74, h: 46, basePrice: 1750, revealRule: { requiresEmployee: 'river_worker_1', requiresMachine: 'river_smoker' } }),

    // --- 5. Îlot Rucher & Moutons ---
    makePad({ id: 'buy_sheep', type: 'animal', zoneId: 'apiary', label: '+1 Mouton', x: -626, y: 36, w: 66, h: 42, basePrice: 600, priceGrowth: 1.4, repeatable: true, maxLevel: 4, revealRule: { requiresIsland: 'apiary' } }),
    makePad({ id: 'unlock_apiary_honey', type: 'machine', machineId: 'apiary_honey', label: 'Miellerie', x: -562, y: -156, w: 84, h: 52, basePrice: 1600, revealRule: { requiresIsland: 'apiary' } }),
    makePad({ id: 'unlock_apiary_loom', type: 'machine', machineId: 'apiary_loom', label: 'Tissage', x: -562, y: -26, w: 84, h: 52, basePrice: 2000, revealRule: { requiresMachine: 'apiary_honey', minZoneAnimals: { zone: 'apiary', count: 1 } } }),
    makePad({ id: 'repair_honey', type: 'repair', machineId: 'apiary_honey', label: 'Réparer', x: -556, y: -88, w: 72, h: 38, basePrice: 130 }),
    makePad({ id: 'repair_loom', type: 'repair', machineId: 'apiary_loom', label: 'Réparer', x: -556, y: 40, w: 72, h: 38, basePrice: 150 }),
    ...makeTeamPads('apiary', 'apiary_honey', 84, [-782, -680, -578, -474], 94, [1500, 2300, 1800, 2600]),

    // --- 6. Îlot Serre ---
    makePad({ id: 'unlock_greenhouse_jam', type: 'machine', machineId: 'greenhouse_jam', label: 'Confiturerie', x: -544, y: -618, w: 100, h: 54, basePrice: 3200, revealRule: { requiresIsland: 'greenhouse' } }),
    makePad({ id: 'repair_jam', type: 'repair', machineId: 'greenhouse_jam', label: 'Réparer', x: -596, y: -550, w: 66, h: 42, basePrice: 190 }),
    ...makeTeamPads('greenhouse', 'greenhouse_jam', -336, [-796, -684, -572, -458], 102, [2400, 3600, 2800, 4200])
  ];
}
