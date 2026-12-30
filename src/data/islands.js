// Configuration des îlots et des ponts (coordonnées monde en pixels)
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
