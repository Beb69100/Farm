// Définition pure de toutes les ressources brutes et produits transformés
export const ITEMS = {
  // Îlot Blé
  wheat: { id: 'wheat', name: 'Blé', color: '#f2c94c', accent: '#b8861e', sellPrice: 0 },
  bread: { id: 'bread', name: 'Pain', color: '#d98a3c', accent: '#8c4b1e', sellPrice: 15 },

  // Îlot Vaches
  milk: { id: 'milk', name: 'Lait', color: '#f7f9fc', accent: '#8fa8bf', sellPrice: 0 },
  milk_pack: { id: 'milk_pack', name: 'Pack de lait', color: '#e8f4fd', accent: '#3b82c4', sellPrice: 25 },
  milk_bottle: { id: 'milk_bottle', name: 'Bouteille', color: '#ffffff', accent: '#5aa0d6', sellPrice: 45 },
  cheese: { id: 'cheese', name: 'Fromage', color: '#f6c844', accent: '#c48a16', sellPrice: 70 },

  // Îlot Poulailler
  egg: { id: 'egg', name: 'Œuf', color: '#fff4e0', accent: '#c7a983', sellPrice: 0 },
  egg_carton: { id: 'egg_carton', name: 'Boîte œufs', color: '#d9c29c', accent: '#8c6d46', sellPrice: 65 },

  // Îlot Verger
  apple: { id: 'apple', name: 'Pomme', color: '#e0483e', accent: '#8f241e', sellPrice: 0 },
  apple_juice: { id: 'apple_juice', name: 'Jus pomme', color: '#f0b63a', accent: '#9e6914', sellPrice: 110 },

  // Îlot Forêt & Scierie
  wood: { id: 'wood', name: 'Bûche', color: '#8f5932', accent: '#543018', sellPrice: 0 },
  plank: { id: 'plank', name: 'Planche', color: '#d49a5a', accent: '#855326', sellPrice: 180 },

  // Îlot Rivière
  fish: { id: 'fish', name: 'Poisson', color: '#58a6d8', accent: '#27618c', sellPrice: 0 },
  smoked_fish: { id: 'smoked_fish', name: 'Poisson fumé', color: '#d97a4a', accent: '#7d3a1b', sellPrice: 280 },

  // Îlot Rucher & Moutons
  honey: { id: 'honey', name: 'Miel brut', color: '#f7b924', accent: '#b37608', sellPrice: 0 },
  honey_jar: { id: 'honey_jar', name: 'Pot de miel', color: '#ffc93c', accent: '#a8690a', sellPrice: 420 },
  wool: { id: 'wool', name: 'Laine', color: '#f5f2eb', accent: '#b5afa2', sellPrice: 0 },
  fabric: { id: 'fabric', name: 'Tissu', color: '#9c6ade', accent: '#593391', sellPrice: 480 },

  // Îlot Serre
  strawberry: { id: 'strawberry', name: 'Fraise', color: '#e63956', accent: '#91192e', sellPrice: 0 },
  jam: { id: 'jam', name: 'Confiture', color: '#c92a49', accent: '#731426', sellPrice: 750 }
};
