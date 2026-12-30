import { loadState, saveState, saveCheckpoint } from './state.js';
import { createInput } from './input.js';
import { initAudio } from './systems/audio.js';
import { updateMovement, ensurePlayerWalkable } from './systems/movement.js';
import { updateStack } from './systems/stack.js';
import { updateProduction } from './systems/production.js';
import { updateSales } from './systems/sales.js';
import { updateWorkers } from './systems/workers.js';
import { updatePads } from './systems/pads.js';
import { createCamera, updateCamera } from './render/camera.js';
import { renderWorld } from './render/world.js';
import { renderEntities } from './render/entities.js';
import { updateVisualEffects } from './render/effects.js';
import { createUI, renderOffscreenAlerts } from './render/ui.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const state = loadState();
if (ensurePlayerWalkable(state)) saveState(state);
initAudio(state.settings?.muted);
const input = createInput(canvas);
const camera = createCamera();
const ui = createUI(state);
camera.x = state.player.x;
camera.y = state.player.y;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

// Enregistrement du Service Worker pour la PWA (rechargement auto si une nouvelle version s'active)
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) {
      reloaded = true;
      window.location.reload();
    }
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
}

// Sauvegarde auto toutes les 5s et checkpoint sain toutes les 30s
setInterval(() => saveState(state), 5000);
setInterval(() => saveCheckpoint(state), 30000);
window.addEventListener('beforeunload', () => saveState(state));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !state.gameOver) {
    state.ui.paused = true;
    saveState(state);
  }
});

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  const isPaused = state.ui.paused || state.ui.payrollOpen || state.ui.settingsOpen;
  if (!state.gameOver && !isPaused) {
    state.time += dt;
    const vec = input.getVector();
    updateMovement(state, vec, dt);
    updateStack(state, dt);
    updateProduction(state, dt);
    updateSales(state, dt);
    updateWorkers(state, dt);
    updatePads(state, dt);
    updateVisualEffects(state, dt);
  }

  updateCamera(camera, state.player, dt, state.ui.overview);
  renderWorld(ctx, canvas, state, camera);
  renderEntities(ctx, canvas, state, camera);
  renderOffscreenAlerts(ctx, canvas, state, camera);
  ui.update();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
