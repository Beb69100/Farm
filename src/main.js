import { loadState, saveState, updateEffects } from './state.js';
import { createInput } from './input.js';
import { updateMovement } from './systems/movement.js';
import { updateStack } from './systems/stack.js';
import { updateProduction } from './systems/production.js';
import { updateSales } from './systems/sales.js';
import { updatePads } from './systems/pads.js';
import { createCamera, updateCamera } from './render/camera.js';
import { renderWorld } from './render/world.js';
import { renderEntities } from './render/entities.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const moneyEl = document.getElementById('money-val');
const stackEl = document.getElementById('stack-val');
const zoneEl = document.getElementById('zone-val');

const state = loadState();
const input = createInput(canvas);
const camera = createCamera();
camera.x = state.player.x;
camera.y = state.player.y;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

// Enregistrement du Service Worker pour la PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Sauvegarde auto toutes les 5 secondes et à la fermeture
setInterval(() => saveState(state), 5000);
window.addEventListener('beforeunload', () => saveState(state));

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  state.time += dt;

  const vec = input.getVector();
  updateMovement(state, vec, dt);
  updateStack(state, dt);
  updateProduction(state, dt);
  updateSales(state, dt);
  updatePads(state, dt);
  updateEffects(state, dt);
  updateCamera(camera, state.player, dt);

  renderWorld(ctx, canvas, state, camera);
  renderEntities(ctx, canvas, state, camera);

  moneyEl.textContent = Math.floor(state.money);
  stackEl.textContent = `${state.player.stack.length}/${state.player.maxStack}`;
  zoneEl.textContent = state.currentZone;

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
