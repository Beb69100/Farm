// Configuration des îlots, des ponts et de l'aménagement de l'Îlot Blé
export const INITIAL_ISLANDS = [
  {
    id: 'central',
    name: 'Place Centrale',
    x: -160,
    y: -140,
    w: 320,
    h: 280,
    unlocked: true,
    theme: 'central'
  },
  {
    id: 'wheat',
    name: 'Îlot Blé',
    x: 240,
    y: -190,
    w: 440,
    h: 380,
    unlocked: true,
    theme: 'wheat'
  },
  {
    id: 'cows',
    name: 'Îlot Vaches',
    x: -200,
    y: 220,
    w: 400,
    h: 340,
    unlocked: false,
    theme: 'cows'
  }
];

// Les ponts chevauchent légèrement les îlots (20px) pour une collision fluide
export const INITIAL_BRIDGES = [
  {
    id: 'central_wheat',
    x: 140,
    y: -36,
    w: 120,
    h: 72,
    orientation: 'horizontal',
    unlocked: true,
    price: 0,
    targetIsland: 'wheat',
    label: 'Blé'
  },
  {
    id: 'central_cows',
    x: -36,
    y: 120,
    w: 72,
    h: 120,
    orientation: 'vertical',
    unlocked: false,
    price: 250,
    targetIsland: 'cows',
    label: 'Vaches'
  }
];

// Génère la grille 3x3 de plants de blé sur la parcelle labourée
function createWheatPlants() {
  const plants = [];
  const cols = [306, 352, 398];
  const rows = [-140, -100, -60];
  let id = 0;
  for (const y of rows) {
    for (const x of cols) {
      plants.push({
        id: `wheat_${id++}`,
        x,
        y,
        growth: 1,
        growthTime: 5.0
      });
    }
  }
  return plants;
}

// Aménagement complet de l'Îlot Blé (trajets courts entre champ, moulin et caisse)
export function createInitialWheatZone() {
  return {
    plot: { x: 274, y: -162, w: 156, h: 124 },
    plants: createWheatPlants(),
    mill: {
      body: { x: 530, y: -158, w: 92, h: 92 },
      inputZone: { x: 462, y: -130, w: 54, h: 56 },
      outputZone: { x: 548, y: -52, w: 58, h: 50 },
      input: [],
      maxInput: 10,
      output: [],
      maxOutput: 8,
      processing: false,
      progress: 0,
      processDuration: 1.2,
      bladeAngle: 0
    },
    register: {
      counter: { x: 468, y: 72, w: 28, h: 72 },
      standZone: { x: 508, y: 74, w: 58, h: 68 },
      moneyPile: { x: 578, y: 80, w: 58, h: 56, amount: 0 },
      stock: [],
      queueSlots: [
        { x: 442, y: 108 },
        { x: 400, y: 108 },
        { x: 358, y: 108 },
        { x: 316, y: 108 }
      ],
      spawnPoint: { x: 272, y: 162 },
      maxQueue: 4,
      customers: [],
      spawnTimer: 0.4,
      serveTimer: 0,
      serveDuration: 0.45,
      nextCustomerId: 1
    }
  };
}
