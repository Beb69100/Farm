// Point d'entrée unique de tout le rendu Canvas 2D (style cozy Stardew Valley).
// Configuration hybride prête pour brancher des spritesheets PNG externes (ex. ./assets/)
// sans modifier la logique métier du jeu.

export const SPRITE_CONFIG = {
  useExternalSheets: false,
  basePath: './assets/',
  outlineColor: '#3a2618',
  sheets: {
    terrain: null,
    buildings: null,
    characters: null,
    items: null
  }
};

export { drawItemSprite, drawDurabilityBar, drawSmoke } from './spritePrimitives.js';

export {
  drawWater,
  drawIsland,
  drawBridge,
  drawPayrollBoard,
  drawPad,
  drawMachineFloor,
  drawRegisterFloor,
  drawMoneyPile,
  drawTruckZone
} from './spritesWorld.js';

export {
  drawWheatPlant,
  drawZoneNode,
  drawCow,
  drawZoneAnimal,
  drawGroundDrop,
  drawMilkCan,
  drawMachine,
  drawRegister,
  drawCustomer,
  drawEmployee,
  drawTruck,
  drawHarvester,
  drawPlayer,
  drawFloatingText
} from './spritesActors.js';
