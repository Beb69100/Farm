// Définition des pads d'achat au sol et règles de révélation progressive
export const BASE_PLAYER_SPEED = 185;
export const BASE_MAX_STACK = 6;

export function getUpgradePrice(basePrice, growth, level) {
  const raw = basePrice * Math.pow(growth, level);
  return Math.max(basePrice, Math.round(raw / 5) * 5);
}

export function createInitialPads() {
  return [
    {
      id: 'upgrade_speed',
      type: 'upgrade',
      stat: 'speed',
      label: 'Vitesse +20%',
      x: -132,
      y: -112,
      w: 112,
      h: 64,
      basePrice: 50,
      price: 50,
      priceGrowth: 1.6,
      paid: 0,
      level: 0,
      maxLevel: 8,
      repeatable: true,
      unlocked: false,
      completed: false,
      payAcc: 0,
      cooldown: 0,
      revealRule: { minSales: 1 }
    },
    {
      id: 'upgrade_stack',
      type: 'upgrade',
      stat: 'maxStack',
      label: 'Taille Pile +3',
      x: 20,
      y: -112,
      w: 112,
      h: 64,
      basePrice: 60,
      price: 60,
      priceGrowth: 1.6,
      paid: 0,
      level: 0,
      maxLevel: 8,
      repeatable: true,
      unlocked: false,
      completed: false,
      payAcc: 0,
      cooldown: 0,
      revealRule: { minSales: 1 }
    },
    {
      id: 'bridge_central_cows',
      type: 'bridge',
      bridgeId: 'central_cows',
      islandId: 'cows',
      label: 'Pont Vaches',
      x: -48,
      y: 54,
      w: 96,
      h: 60,
      basePrice: 250,
      price: 250,
      priceGrowth: 1,
      paid: 0,
      level: 0,
      maxLevel: 1,
      repeatable: false,
      unlocked: false,
      completed: false,
      payAcc: 0,
      cooldown: 0,
      revealRule: { minEarned: 100 }
    }
  ];
}
