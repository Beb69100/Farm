// Aménagement des 6 nouveaux îlots du Méga-Jalon 4 (structure générique)

function makeMachine(cfg) {
  return {
    ...cfg,
    input: [],
    output: [],
    processing: false,
    progress: 0,
    durability: 100,
    maxDurability: 100,
    bladeAngle: 0,
    smokeTimer: 0
  };
}

function makeRegister(cfg) {
  return {
    ...cfg,
    stock: [],
    maxStock: 10,
    customers: [],
    spawnTimer: 1.0,
    serveTimer: 0,
    cashierTimer: 0,
    serveDuration: 0.45,
    nextCustomerId: 1,
    satisfaction: 100
  };
}

function makeGridNodes(prefix, cols, rows, itemId, growthTime, kind) {
  const list = [];
  let i = 0;
  for (const y of rows) {
    for (const x of cols) {
      list.push({ id: `${prefix}_${i++}`, x, y, itemId, growth: 1, growthTime, kind });
    }
  }
  return list;
}

function makeTruckZone(cfg) {
  return {
    ...cfg,
    unlocked: false,
    dockStock: [],
    maxDock: 8,
    truck: {
      state: 'away',
      x: cfg.bay.x + cfg.bay.w / 2,
      y: cfg.exitY,
      targetY: cfg.bay.y + cfg.bay.h / 2,
      exitY: cfg.exitY,
      timer: 5
    }
  };
}

export function createExtraZones() {
  return {
    // 1. Îlot Poulailler (x: -440..40, y: 840..1200)
    coop: {
      id: 'coop',
      pen: { x: -420, y: 868, w: 190, h: 140 },
      animalKind: 'hen',
      animalDropItem: 'egg',
      animals: [],
      maxAnimals: 8,
      drops: [],
      maxDrops: 14,
      nextDropId: 1,
      machines: [
        makeMachine({
          id: 'coop_packer', name: 'Conditionnement', kind: 'coop', unlocked: false,
          inputItem: 'egg', outputItem: 'egg_carton',
          body: { x: -58, y: 864, w: 78, h: 74 },
          inputZone: { x: -116, y: 874, w: 48, h: 48 },
          outputZone: { x: -48, y: 946, w: 54, h: 44 },
          maxInput: 8, maxOutput: 8, processDuration: 1.5, wearPerCycle: 2.2, repairCost: 50
        })
      ],
      register: makeRegister({
        id: 'coop_register', islandId: 'coop', acceptedItems: ['egg_carton'],
        counter: { x: -162, y: 1028, w: 26, h: 62 },
        standZone: { x: -128, y: 1030, w: 52, h: 58 },
        moneyPile: { x: -68, y: 1032, w: 54, h: 52, amount: 0 },
        queueSlots: [{ x: -188, y: 1058 }, { x: -224, y: 1058 }, { x: -260, y: 1058 }, { x: -296, y: 1058 }],
        spawnPoint: { x: -336, y: 1094 }, maxQueue: 4
      })
    },

    // 2. Îlot Verger (x: 140..660, y: 840..1220)
    orchard: {
      id: 'orchard',
      plot: { x: 170, y: 868, w: 180, h: 136 },
      nodes: makeGridNodes('apple', [200, 260, 320], [904, 968], 'apple', 6.0, 'apple_tree'),
      machines: [
        makeMachine({
          id: 'orchard_press', name: 'Pressoir à jus', kind: 'orchard', unlocked: false,
          inputItem: 'apple', outputItem: 'apple_juice',
          body: { x: 434, y: 868, w: 80, h: 74 },
          inputZone: { x: 374, y: 882, w: 48, h: 48 },
          outputZone: { x: 446, y: 950, w: 56, h: 44 },
          maxInput: 8, maxOutput: 8, processDuration: 1.6, wearPerCycle: 2.2, repairCost: 70
        })
      ],
      register: makeRegister({
        id: 'orchard_register', islandId: 'orchard', acceptedItems: ['apple_juice'],
        counter: { x: 356, y: 1020, w: 26, h: 62 },
        standZone: { x: 390, y: 1022, w: 52, h: 58 },
        moneyPile: { x: 450, y: 1024, w: 54, h: 52, amount: 0 },
        queueSlots: [{ x: 330, y: 1050 }, { x: 292, y: 1050 }, { x: 254, y: 1050 }, { x: 216, y: 1050 }],
        spawnPoint: { x: 182, y: 1086 }, maxQueue: 4
      }),
      truckZone: makeTruckZone({
        itemId: 'apple_juice',
        dockZone: { x: 524, y: 896, w: 54, h: 50 },
        moneyPile: { x: 524, y: 960, w: 54, h: 50, amount: 0 },
        bay: { x: 588, y: 892, w: 52, h: 116 },
        exitY: 1270
      })
    },

    // 3. Îlot Forêt & Scierie (x: -220..220, y: -660..-230)
    forest: {
      id: 'forest',
      plot: { x: -186, y: -632, w: 220, h: 136 },
      nodes: makeGridNodes('tree', [-156, -104, -52, 0], [-598, -530], 'wood', 7.5, 'forest_tree'),
      harvester: { active: false, x: -140, y: -560, angle: 0, stack: [], maxStack: 6, chopTimer: 0 },
      machines: [
        makeMachine({
          id: 'forest_sawmill', name: 'Scierie', kind: 'forest', unlocked: false,
          inputItem: 'wood', outputItem: 'plank',
          body: { x: 114, y: -626, w: 84, h: 76 },
          inputZone: { x: 56, y: -608, w: 48, h: 48 },
          outputZone: { x: 126, y: -540, w: 56, h: 44 },
          maxInput: 10, maxOutput: 10, processDuration: 1.5, wearPerCycle: 2.4, repairCost: 95
        })
      ],
      truckZone: makeTruckZone({
        itemId: 'plank',
        dockZone: { x: 78, y: -468, w: 54, h: 50 },
        moneyPile: { x: 78, y: -406, w: 54, h: 50, amount: 0 },
        bay: { x: 144, y: -472, w: 54, h: 116 },
        exitY: -180
      })
    },

    // 4. Îlot Rivière (x: 320..780, y: -660..-280)
    river: {
      id: 'river',
      stream: { x: 336, y: -640, w: 196, h: 108 },
      fishingZone: { x: 392, y: -576, w: 84, h: 62, itemId: 'fish', interval: 1.1 },
      machines: [
        makeMachine({
          id: 'river_smoker', name: 'Fumoir', kind: 'river', unlocked: false,
          inputItem: 'fish', outputItem: 'smoked_fish',
          body: { x: 618, y: -630, w: 82, h: 74 },
          inputZone: { x: 558, y: -616, w: 48, h: 48 },
          outputZone: { x: 630, y: -546, w: 56, h: 44 },
          maxInput: 8, maxOutput: 8, processDuration: 1.7, wearPerCycle: 2.4, repairCost: 110
        })
      ],
      register: makeRegister({
        id: 'river_register', islandId: 'river', acceptedItems: ['smoked_fish'],
        counter: { x: 562, y: -474, w: 26, h: 62 },
        standZone: { x: 596, y: -472, w: 52, h: 58 },
        moneyPile: { x: 658, y: -470, w: 54, h: 52, amount: 0 },
        queueSlots: [{ x: 536, y: -444 }, { x: 498, y: -444 }, { x: 460, y: -444 }, { x: 422, y: -444 }],
        spawnPoint: { x: 374, y: -408 }, maxQueue: 4
      })
    },

    // 5. Îlot Rucher & Moutons (x: -800..-250, y: -180..140)
    apiary: {
      id: 'apiary',
      plot: { x: -776, y: -156, w: 144, h: 86 },
      nodes: makeGridNodes('hive', [-742, -674], [-130, -90], 'honey', 6.5, 'beehive'),
      pen: { x: -776, y: -54, w: 150, h: 112 },
      animalKind: 'sheep',
      animalDropItem: 'wool',
      animals: [],
      maxAnimals: 4,
      drops: [],
      maxDrops: 12,
      nextDropId: 1,
      machines: [
        makeMachine({
          id: 'apiary_honey', name: 'Miellerie', kind: 'honey', unlocked: false,
          inputItem: 'honey', outputItem: 'honey_jar',
          body: { x: -556, y: -162, w: 72, h: 66 },
          inputZone: { x: -612, y: -152, w: 46, h: 46 },
          outputZone: { x: -474, y: -152, w: 50, h: 46 },
          maxInput: 8, maxOutput: 8, processDuration: 1.7, wearPerCycle: 2.2, repairCost: 130
        }),
        makeMachine({
          id: 'apiary_loom', name: 'Tissage', kind: 'loom', unlocked: false,
          inputItem: 'wool', outputItem: 'fabric',
          body: { x: -556, y: -32, w: 72, h: 66 },
          inputZone: { x: -612, y: -20, w: 46, h: 46 },
          outputZone: { x: -474, y: -20, w: 50, h: 46 },
          maxInput: 8, maxOutput: 8, processDuration: 1.9, wearPerCycle: 2.4, repairCost: 150
        })
      ],
      register: makeRegister({
        id: 'apiary_register', islandId: 'apiary', acceptedItems: ['fabric', 'honey_jar'],
        counter: { x: -378, y: -102, w: 62, h: 24 },
        standZone: { x: -374, y: -156, w: 54, h: 48 },
        moneyPile: { x: -310, y: -154, w: 48, h: 48, amount: 0 },
        queueSlots: [{ x: -347, y: -56 }, { x: -347, y: -22 }, { x: -347, y: 12 }, { x: -347, y: 46 }],
        spawnPoint: { x: -347, y: 76 }, maxQueue: 4
      })
    },

    // 6. Îlot Serre (x: -820..-320, y: -660..-270)
    greenhouse: {
      id: 'greenhouse',
      plot: { x: -796, y: -632, w: 184, h: 132 },
      nodes: makeGridNodes('berry', [-760, -704, -648], [-604, -566, -528], 'strawberry', 2.2, 'strawberry'),
      machines: [
        makeMachine({
          id: 'greenhouse_jam', name: 'Confiturerie', kind: 'jam', unlocked: false,
          inputItem: 'strawberry', outputItem: 'jam',
          body: { x: -534, y: -628, w: 80, h: 74 },
          inputZone: { x: -592, y: -614, w: 48, h: 48 },
          outputZone: { x: -522, y: -544, w: 56, h: 44 },
          maxInput: 10, maxOutput: 8, processDuration: 1.4, wearPerCycle: 2.2, repairCost: 190
        })
      ],
      register: makeRegister({
        id: 'greenhouse_register', islandId: 'greenhouse', acceptedItems: ['jam'],
        counter: { x: -598, y: -468, w: 26, h: 62 },
        standZone: { x: -564, y: -466, w: 52, h: 58 },
        moneyPile: { x: -504, y: -464, w: 54, h: 52, amount: 0 },
        queueSlots: [{ x: -624, y: -438 }, { x: -662, y: -438 }, { x: -700, y: -438 }, { x: -738, y: -438 }],
        spawnPoint: { x: -774, y: -402 }, maxQueue: 4
      }),
      truckZone: makeTruckZone({
        itemId: 'jam',
        dockZone: { x: -440, y: -616, w: 52, h: 48 },
        moneyPile: { x: -440, y: -558, w: 52, h: 48, amount: 0 },
        bay: { x: -380, y: -622, w: 50, h: 112 },
        exitY: -710
      })
    }
  };
}
