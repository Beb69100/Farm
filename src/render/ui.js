import { FOREST_TOOLS } from '../data/upgrades.js';
import {
  getAllMachines,
  getAllRegisters,
  getGlobalSatisfaction,
  resetGameState,
  restoreCheckpoint,
  saveState
} from '../state.js';
import { setAudioMuted } from '../systems/audio.js';
import { getActivePayrollCost } from '../systems/workers.js';

const MAP_BOUNDS = { minX: -880, maxX: 840, minY: -720, maxY: 1280 };

function collectAlerts(state) {
  const alerts = [];
  for (const m of getAllMachines(state)) {
    if (!m.unlocked) continue;
    if (m.durability <= 0) {
      alerts.push({ x: m.body.x + m.body.w / 2, y: m.body.y + m.body.h / 2, icon: '🔧', color: '#e53e3e' });
    } else if (m.durability < 30) {
      alerts.push({ x: m.body.x + m.body.w / 2, y: m.body.y + m.body.h / 2, icon: '⚠', color: '#ed8936' });
    }
  }
  for (const { reg } of getAllRegisters(state)) {
    if (reg.satisfaction < 35) {
      alerts.push({ x: reg.counter.x, y: reg.counter.y, icon: '😠', color: '#e53e3e' });
    }
  }
  return alerts;
}

export function renderOffscreenAlerts(ctx, canvas, state, camera) {
  const alerts = collectAlerts(state);
  if (alerts.length === 0) return;

  const hw = canvas.width / 2;
  const hh = canvas.height / 2;
  const margin = 46;

  for (const al of alerts) {
    const sx = hw + (al.x - camera.x) * camera.zoom;
    const sy = hh + (al.y - camera.y) * camera.zoom;
    if (sx >= 24 && sx <= canvas.width - 24 && sy >= 64 && sy <= canvas.height - 24) continue;

    const angle = Math.atan2(sy - hh, sx - hw);
    const ix = Math.max(margin, Math.min(canvas.width - margin, sx));
    const iy = Math.max(76, Math.min(canvas.height - margin, sy));

    ctx.save();
    ctx.translate(ix, iy);
    // Flèche directionnelle vers l'îlot concerné
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = al.color;
    ctx.beginPath();
    ctx.moveTo(22, 0); ctx.lineTo(12, -7); ctx.lineTo(12, 7); ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(42, 26, 14, 0.92)';
    ctx.strokeStyle = al.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff6e0';
    ctx.fillText(al.icon, 0, 1);
    ctx.restore();
  }
}

function drawMinimap(mmCtx, canvas, state, alerts) {
  const w = canvas.width, h = canvas.height;
  const spanX = MAP_BOUNDS.maxX - MAP_BOUNDS.minX;
  const spanY = MAP_BOUNDS.maxY - MAP_BOUNDS.minY;
  const scale = Math.min((w - 12) / spanX, (h - 12) / spanY);
  const ox = (w - spanX * scale) / 2 - MAP_BOUNDS.minX * scale;
  const oy = (h - spanY * scale) / 2 - MAP_BOUNDS.minY * scale;

  mmCtx.fillStyle = '#3b7bb8';
  mmCtx.fillRect(0, 0, w, h);

  for (const br of state.bridges) {
    mmCtx.fillStyle = br.unlocked ? '#b87d45' : '#6c5a4c';
    mmCtx.fillRect(ox + br.x * scale, oy + br.y * scale, Math.max(2, br.w * scale), Math.max(2, br.h * scale));
  }
  for (const isl of state.islands) {
    mmCtx.fillStyle = isl.unlocked ? '#78b856' : '#4f6e49';
    mmCtx.fillRect(ox + isl.x * scale, oy + isl.y * scale, Math.max(4, isl.w * scale), Math.max(4, isl.h * scale));
  }
  for (const al of alerts) {
    mmCtx.fillStyle = al.color;
    mmCtx.beginPath();
    mmCtx.arc(ox + al.x * scale, oy + al.y * scale, 3, 0, Math.PI * 2);
    mmCtx.fill();
  }

  // Point lumineux joueur
  mmCtx.fillStyle = '#ffe066';
  mmCtx.strokeStyle = '#3a2618';
  mmCtx.lineWidth = 1.5;
  mmCtx.beginPath();
  mmCtx.arc(ox + state.player.x * scale, oy + state.player.y * scale, 3.5, 0, Math.PI * 2);
  mmCtx.fill();
  mmCtx.stroke();
}

export function createUI(state) {
  const moneyEl = document.getElementById('money-val');
  const stackEl = document.getElementById('stack-val');
  const satEl = document.getElementById('sat-val');
  const satPill = document.getElementById('hud-sat');
  const payrollBtn = document.getElementById('hud-payroll');
  const payrollVal = document.getElementById('payroll-val');
  const pauseBtn = document.getElementById('hud-pause');
  const muteBtn = document.getElementById('hud-mute');
  const settingsBtn = document.getElementById('hud-settings');
  const zoneEl = document.getElementById('zone-val');

  const mmCanvas = document.getElementById('minimap-canvas');
  const mmCtx = mmCanvas ? mmCanvas.getContext('2d') : null;
  const overviewBtn = document.getElementById('btn-overview');

  const pauseModal = document.getElementById('modal-pause');
  const pauseResumeBtn = document.getElementById('pause-resume-btn');
  const pausePayrollBtn = document.getElementById('pause-payroll-btn');

  const payrollModal = document.getElementById('modal-payroll');
  const payrollSummary = document.getElementById('payroll-summary');
  const payrollList = document.getElementById('payroll-list');
  const payrollClose = document.getElementById('payroll-close');

  const settingsModal = document.getElementById('modal-settings');
  const settingsStats = document.getElementById('settings-stats');
  const settingsSoundBtn = document.getElementById('settings-sound-btn');
  const resetBtn = document.getElementById('settings-reset-btn');
  const resetConfirmBox = document.getElementById('reset-confirm-box');
  const resetConfirmYes = document.getElementById('reset-confirm-yes');
  const resetConfirmNo = document.getElementById('reset-confirm-no');
  const settingsClose = document.getElementById('settings-close');

  const gameOverModal = document.getElementById('modal-gameover');
  const gameOverTitle = document.getElementById('gameover-title');
  const gameOverMsg = document.getElementById('gameover-msg');
  const resumeBtn = document.getElementById('gameover-resume');

  let lastListSig = null;

  function togglePause() {
    if (state.gameOver) return;
    state.ui.payrollOpen = false;
    state.ui.settingsOpen = false;
    resetConfirmBox.classList.add('hidden');
    state.ui.paused = !state.ui.paused;
    if (state.ui.paused) saveState(state);
  }

  function toggleMute() {
    state.settings.muted = !state.settings.muted;
    setAudioMuted(state.settings.muted);
    saveState(state);
  }

  pauseBtn.addEventListener('click', togglePause);
  pauseResumeBtn.addEventListener('click', () => { state.ui.paused = false; });
  pausePayrollBtn.addEventListener('click', () => {
    state.ui.paused = false;
    state.ui.payrollOpen = true;
  });

  muteBtn.addEventListener('click', toggleMute);
  settingsSoundBtn.addEventListener('click', toggleMute);

  payrollBtn.addEventListener('click', () => {
    if (state.gameOver) return;
    state.ui.paused = false;
    state.ui.settingsOpen = false;
    state.ui.payrollOpen = !state.ui.payrollOpen;
  });

  settingsBtn.addEventListener('click', () => {
    if (state.gameOver) return;
    state.ui.paused = false;
    state.ui.payrollOpen = false;
    state.ui.settingsOpen = !state.ui.settingsOpen;
    resetConfirmBox.classList.add('hidden');
  });

  payrollClose.addEventListener('click', () => { state.ui.payrollOpen = false; });
  settingsClose.addEventListener('click', () => {
    state.ui.settingsOpen = false;
    resetConfirmBox.classList.add('hidden');
  });

  const toggleOverview = () => {
    state.ui.overview = !state.ui.overview;
  };
  overviewBtn.addEventListener('click', toggleOverview);
  if (mmCanvas) mmCanvas.addEventListener('click', toggleOverview);

  resetBtn.addEventListener('click', () => resetConfirmBox.classList.remove('hidden'));
  resetConfirmNo.addEventListener('click', () => resetConfirmBox.classList.add('hidden'));
  resetConfirmYes.addEventListener('click', () => {
    resetGameState(state);
    resetConfirmBox.classList.add('hidden');
    state.ui.settingsOpen = false;
    state.ui.paused = false;
    lastListSig = null;
  });

  window.addEventListener('keydown', (e) => {
    if (state.gameOver) return;
    if (e.key === 'Escape') {
      if (state.ui.payrollOpen || state.ui.settingsOpen) {
        state.ui.payrollOpen = false;
        state.ui.settingsOpen = false;
        resetConfirmBox.classList.add('hidden');
      } else {
        togglePause();
      }
    } else if (e.key === 'p' || e.key === 'P') {
      togglePause();
    }
  });

  resumeBtn.addEventListener('click', () => {
    restoreCheckpoint(state);
    state.ui.payrollOpen = false;
    state.ui.paused = false;
    lastListSig = null;
  });

  function renderPayrollList() {
    if (state.employees.length === 0) {
      payrollList.innerHTML = '<p class="modal-empty">Aucun employé embauché pour le moment.</p>';
      return;
    }
    const groups = [
      { id: 'central', title: '🏡 Services de la Ferme' },
      { id: 'wheat', title: '🌾 Îlot Blé' },
      { id: 'cows', title: '🐄 Îlot Vaches' },
      { id: 'coop', title: '🐔 Îlot Poulailler' },
      { id: 'orchard', title: '🍎 Îlot Verger' },
      { id: 'forest', title: '🌲 Îlot Forêt' },
      { id: 'river', title: '🐟 Îlot Rivière' },
      { id: 'apiary', title: '🐝 Îlot Rucher & Moutons' },
      { id: 'greenhouse', title: '🍓 Îlot Serre' }
    ];
    const prevScroll = payrollList.scrollTop;
    payrollList.innerHTML = '';
    for (const g of groups) {
      const list = state.employees.filter((e) => e.islandId === g.id);
      if (list.length === 0) continue;
      const heading = document.createElement('div');
      heading.className = 'payroll-group-title';
      heading.textContent = g.title;
      payrollList.appendChild(heading);

      for (const emp of list) {
        const row = document.createElement('div');
        row.className = `payroll-row${emp.paused ? ' is-paused' : ''}`;
        const info = document.createElement('div');
        info.innerHTML = `<strong>${emp.name}</strong><span class="payroll-sal">${emp.paused ? 'En pause (0 €)' : `${emp.salary} € / paie`}</span>`;
        const btn = document.createElement('button');
        btn.className = emp.paused ? 'btn-resume' : 'btn-pause';
        btn.textContent = emp.paused ? 'Réactiver' : 'Pause';
        btn.addEventListener('click', () => { emp.paused = !emp.paused; saveState(state); lastListSig = null; });
        row.appendChild(info); row.appendChild(btn);
        payrollList.appendChild(row);
      }
    }
    payrollList.scrollTop = prevScroll;
  }

  return {
    update() {
      const sat = getGlobalSatisfaction(state);
      const cost = getActivePayrollCost(state);
      const secs = Math.ceil(state.payroll.timer);
      const muted = Boolean(state.settings?.muted);

      moneyEl.textContent = Math.floor(state.money);
      stackEl.textContent = `${state.player.stack.length}/${state.player.maxStack}`;
      satEl.textContent = `${sat}%`;
      satPill.dataset.level = sat < 35 ? 'low' : sat < 65 ? 'mid' : 'high';
      payrollVal.textContent = cost > 0 ? `${secs}s (-${cost} €)` : '0 €';
      pauseBtn.textContent = state.ui.paused ? '▶️' : '⏸️';
      pauseBtn.classList.toggle('is-paused', Boolean(state.ui.paused));
      muteBtn.textContent = muted ? '🔇' : '🔊';
      overviewBtn.textContent = state.ui.overview ? '🎯 Centrer' : '🗺️ Carte';
      zoneEl.textContent = state.currentZone;

      if (mmCtx) drawMinimap(mmCtx, mmCanvas, state, collectAlerts(state));

      const showPause = state.ui.paused && !state.gameOver && !state.ui.payrollOpen && !state.ui.settingsOpen;
      pauseModal.classList.toggle('hidden', !showPause);

      if (state.ui.payrollOpen && !state.gameOver) {
        payrollModal.classList.remove('hidden');
        payrollSummary.textContent =
          `Trésorerie : ${Math.floor(state.money)} €  •  Prochaine paie : ${cost} € (${secs}s)  •  Satisfaction : ${sat}%`;
        const sig = state.employees.map((e) => `${e.id}:${e.paused ? 1 : 0}`).join('|');
        if (sig !== lastListSig) { lastListSig = sig; renderPayrollList(); }
      } else {
        payrollModal.classList.add('hidden');
      }

      if (state.ui.settingsOpen && !state.gameOver) {
        settingsModal.classList.remove('hidden');
        settingsSoundBtn.textContent = muted ? '🔇 Son coupé (Cliquer pour activer)' : '🔊 Son activé (Cliquer pour couper)';
        const unlockedCount = state.islands.filter((i) => i.unlocked).length;
        const tool = FOREST_TOOLS[Math.min(state.forestToolLevel, FOREST_TOOLS.length) - 1];
        settingsStats.innerHTML =
          `<div>🏝️ Îlots débloqués : <strong>${unlockedCount} / ${state.islands.length}</strong></div>` +
          `<div>🛍️ Ventes totales : <strong>${state.stats.totalSales}</strong> • Revenus : <strong>${Math.floor(state.stats.totalEarned)} €</strong></div>` +
          `<div>💼 Paie active : <strong>${cost} € / 45s</strong> • Employés : <strong>${state.employees.length}</strong></div>` +
          `<div>🪓 Outil Forêt : <strong>Niv.${tool.level}/5 (${tool.name})</strong></div>`;
      } else {
        settingsModal.classList.add('hidden');
      }

      if (state.gameOver) {
        gameOverTitle.textContent = state.gameOver.title;
        gameOverMsg.textContent = state.gameOver.message;
        gameOverModal.classList.remove('hidden');
      } else {
        gameOverModal.classList.add('hidden');
      }
    }
  };
}
