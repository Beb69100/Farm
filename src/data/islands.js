export { createExtraZones } from './extraIslands.js';

// Carte complète : 9 îlots reliés par 8 ponts sans chevauchement (eau 80–100px)
export const INITIAL_ISLANDS = [
  { id: 'central', name: 'Place Centrale', x: -160, y: -140, w: 320, h: 280, unlocked: true, theme: 'central' },
  { id: 'wheat', name: 'Îlot Blé', x: 240, y: -190, w: 440, h: 430, unlocked: true, theme: 'wheat' },
  { id: 'cows', name: 'Îlot Vaches', x: -460, y: 220, w: 640, h: 530, unlocked: false, theme: 'cows' },
  { id: 'coop', name: 'Îlot Poulailler', x: -440, y: 840, w: 480, h: 360, unlocked: false, theme: 'coop' },
  { id: 'orchard', name: 'Îlot Verger', x: 140, y: 840, w: 520, h: 380, unlocked: false, theme: 'orchard' },
  { id: 'forest', name: 'Îlot Forêt', x: -220, y: -660, w: 440, h: 430, unlocked: false, theme: 'forest' },
  { id: 'river', name: 'Îlot Rivière', x: 320, y: -660, w: 460, h: 380, unlocked: false, theme: 'river' },
  { id: 'apiary', name: 'Îlot Rucher', x: -800, y: -180, w: 550, h: 320, unlocked: false, theme: 'apiary' },
  { id: 'greenhouse', name: 'Îlot Serre', x: -820, y: -660, w: 500, h: 390, unlocked: false, theme: 'greenhouse' }
];

// Ponts (chevauchement de 20px de chaque côté pour une traversée fluide)
export const INITIAL_BRIDGES = [
  { id: 'central_wheat', x: 140, y: -36, w: 120, h: 72, orientation: 'horizontal', unlocked: true, price: 0, targetIsland: 'wheat', label: 'Blé' },
  { id: 'central_cows', x: -36, y: 120, w: 72, h: 120, orientation: 'vertical', unlocked: false, price: 250, targetIsland: 'cows', label: 'Vaches' },
  { id: 'cows_coop', x: -210, y: 730, w: 72, h: 130, orientation: 'vertical', unlocked: false, price: 600, targetIsland: 'coop', label: 'Poulailler' },
  { id: 'coop_orchard', x: 20, y: 1110, w: 140, h: 72, orientation: 'horizontal', unlocked: false, price: 1200, targetIsland: 'orchard', label: 'Verger' },
  { id: 'central_forest', x: -36, y: -250, w: 72, h: 130, orientation: 'vertical', unlocked: false, price: 2500, targetIsland: 'forest', label: 'Forêt' },
  { id: 'wheat_river', x: 444, y: -300, w: 72, h: 130, orientation: 'vertical', unlocked: false, price: 4500, targetIsland: 'river', label: 'Rivière' },
  { id: 'central_apiary', x: -270, y: -36, w: 130, h: 72, orientation: 'horizontal', unlocked: false, price: 7500, targetIsland: 'apiary', label: 'Rucher' },
  { id: 'forest_greenhouse', x: -340, y: -496, w: 140, h: 72, orientation: 'horizontal', unlocked: false, price: 12000, targetIsland: 'greenhouse', label: 'Serre' }
];

// Panneau Bilan / Paie sur la Place Centrale (angle sud-est, libre autour des 4 ponts)
export const PAYROLL_PAD = {
  x: 68,
  y: 66,
  w: 76,
  h: 52,
  label: 'Bilan / Paie'
};

function createWheatPlants() {
  const plants = [];
  const cols = [306, 352, 398];
  const rows = [-140, -100, -60];
  let id = 0;
  for (const y of rows) {
    for (const x of cols) {
      plants.push({ id: `wheat_${id++}`, x, y, growth: 1, growthTime: 5.0 });
    }
  }
  return plants;
}

function createMachine(cfg) {
  return {
    ...cfg,
    input: [], output: [], processing: false, progress: 0,
    durability: 100, maxDurability: 100, bladeAngle: 0, smokeTimer: 0
  };
}

function createRegister(cfg) {
  return {
    ...cfg,
    stock: [], maxStock: 10, customers: [], spawnTimer: 0.6,
    serveTimer: 0, cashierTimer: 0, serveDuration: 0.45,
    nextCustomerId: 1, satisfaction: 100
  };
}

export function createInitialWheatZone() {
  return {
    plot: { x: 274, y: -162, w: 156, h: 124 },
    plants: createWheatPlants(),
    mill: createMachine({
      id: 'mill', name: 'Moulin', kind: 'mill', unlocked: true,
      inputItem: 'wheat', outputItem: 'bread',
      body: { x: 530, y: -158, w: 92, h: 92 },
      inputZone: { x: 462, y: -130, w: 54, h: 56 },
      outputZone: { x: 548, y: -52, w: 58, h: 50 },
      maxInput: 10, maxOutput: 8, processDuration: 1.2, wearPerCycle: 2, repairCost: 25
    }),
    register: createRegister({
      id: 'wheat_register', islandId: 'wheat', acceptedItems: ['bread'],
      counter: { x: 468, y: 72, w: 28, h: 72 },
      standZone: { x: 508, y: 74, w: 58, h: 68 },
      moneyPile: { x: 578, y: 80, w: 58, h: 56, amount: 0 },
      queueSlots: [{ x: 442, y: 108 }, { x: 400, y: 108 }, { x: 358, y: 108 }, { x: 316, y: 108 }],
      spawnPoint: { x: 264, y: 138 }, maxQueue: 4
    })
  };
}

export function createInitialCowsZone() {
  return {
    pasture: { x: -430, y: 254, w: 290, h: 170 },
    cows: [], maxCows: 10, milkCans: [], maxMilkCans: 16, nextMilkId: 1,
    packMachine: createMachine({
      id: 'pack_machine', name: 'Emballeuse', kind: 'pack', unlocked: false,
      inputItem: 'milk', outputItem: 'milk_pack',
      body: { x: 42, y: 256, w: 80, h: 78 },
      inputZone: { x: -18, y: 276, w: 50, h: 50 },
      outputZone: { x: 54, y: 344, w: 56, h: 48 },
      maxInput: 8, maxOutput: 8, processDuration: 1.4, wearPerCycle: 2.2, repairCost: 35
    }),
    bottleMachine: createMachine({
      id: 'bottle_machine', name: 'Embouteilleuse', kind: 'bottle', unlocked: false,
      inputItem: 'milk', outputItem: 'milk_bottle',
      body: { x: -44, y: 516, w: 78, h: 74 },
      inputZone: { x: -102, y: 534, w: 50, h: 50 },
      outputZone: { x: -102, y: 594, w: 54, h: 46 },
      maxInput: 8, maxOutput: 8, processDuration: 1.8, wearPerCycle: 2.5, repairCost: 45
    }),
    cheesery: createMachine({
      id: 'cheesery', name: 'Fromagerie', kind: 'cheese', unlocked: false,
      inputItem: 'milk', outputItem: 'cheese',
      body: { x: -428, y: 452, w: 86, h: 78 },
      inputZone: { x: -332, y: 468, w: 48, h: 48 },
      outputZone: { x: -332, y: 526, w: 54, h: 46 },
      maxInput: 6, maxOutput: 6, processDuration: 2.5, wearPerCycle: 2.8, repairCost: 55
    }),
    register: createRegister({
      id: 'cows_register', islandId: 'cows', acceptedItems: ['cheese', 'milk_pack'],
      counter: { x: -24, y: 422, w: 26, h: 66 },
      standZone: { x: 10, y: 424, w: 54, h: 62 },
      moneyPile: { x: 74, y: 428, w: 56, h: 54, amount: 0 },
      queueSlots: [{ x: -50, y: 455 }, { x: -88, y: 455 }, { x: -126, y: 455 }, { x: -164, y: 455 }],
      spawnPoint: { x: -192, y: 504 }, maxQueue: 4
    }),
    truckZone: {
      itemId: 'milk_bottle',
      unlocked: false,
      dockZone: { x: 52, y: 520, w: 56, h: 52 },
      moneyPile: { x: 52, y: 584, w: 56, h: 52, amount: 0 },
      bay: { x: 116, y: 522, w: 52, h: 112 },
      dockStock: [], maxDock: 8,
      truck: { state: 'away', x: 142, y: 740, targetY: 576, exitY: 740, timer: 5 }
    }
  };
}
