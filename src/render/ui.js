import { getGlobalSatisfaction, restoreCheckpoint, saveState } from '../state.js';
import { getActivePayrollCost } from '../systems/workers.js';

export function createUI(state) {
  const moneyEl = document.getElementById('money-val');
  const stackEl = document.getElementById('stack-val');
  const satEl = document.getElementById('sat-val');
  const satPill = document.getElementById('hud-sat');
  const payrollBtn = document.getElementById('hud-payroll');
  const payrollVal = document.getElementById('payroll-val');
  const zoneEl = document.getElementById('zone-val');

  const payrollModal = document.getElementById('modal-payroll');
  const payrollSummary = document.getElementById('payroll-summary');
  const payrollList = document.getElementById('payroll-list');
  const payrollClose = document.getElementById('payroll-close');

  const gameOverModal = document.getElementById('modal-gameover');
  const gameOverTitle = document.getElementById('gameover-title');
  const gameOverMsg = document.getElementById('gameover-msg');
  const resumeBtn = document.getElementById('gameover-resume');

  let lastListSig = null;

  payrollBtn.addEventListener('click', () => {
    if (state.gameOver) return;
    state.ui.payrollOpen = !state.ui.payrollOpen;
  });

  payrollClose.addEventListener('click', () => {
    state.ui.payrollOpen = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.ui.payrollOpen) state.ui.payrollOpen = false;
  });

  resumeBtn.addEventListener('click', () => {
    restoreCheckpoint(state);
    state.ui.payrollOpen = false;
    lastListSig = '';
  });

  function renderPayrollList() {
    if (state.employees.length === 0) {
      payrollList.innerHTML = '<p class="modal-empty">Aucun employé embauché pour le moment.</p>';
      return;
    }

    const groups = [
      { id: 'wheat', title: '🌾 Îlot Blé' },
      { id: 'cows', title: '🐄 Îlot Vaches' },
      { id: 'coop', title: '🐔 Îlot Poulailler' },
      { id: 'orchard', title: '🍎 Îlot Verger' },
      { id: 'forest', title: '🌲 Îlot Forêt' },
      { id: 'river', title: '🐟 Îlot Rivière' },
      { id: 'apiary', title: '🐝 Îlot Rucher & Moutons' },
      { id: 'greenhouse', title: '🍓 Îlot Serre' }
    ];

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
        btn.addEventListener('click', () => {
          emp.paused = !emp.paused;
          saveState(state);
          lastListSig = '';
        });

        row.appendChild(info);
        row.appendChild(btn);
        payrollList.appendChild(row);
      }
    }
  }

  return {
    update() {
      const sat = getGlobalSatisfaction(state);
      const cost = getActivePayrollCost(state);
      const secs = Math.ceil(state.payroll.timer);

      moneyEl.textContent = Math.floor(state.money);
      stackEl.textContent = `${state.player.stack.length}/${state.player.maxStack}`;
      satEl.textContent = `${sat}%`;
      satPill.dataset.level = sat < 35 ? 'low' : sat < 65 ? 'mid' : 'high';
      payrollVal.textContent = cost > 0 ? `${secs}s (-${cost} €)` : '0 €';
      zoneEl.textContent = state.currentZone;

      // Modale Bilan / Paie
      if (state.ui.payrollOpen && !state.gameOver) {
        payrollModal.classList.remove('hidden');
        payrollSummary.textContent =
          `Trésorerie : ${Math.floor(state.money)} €  •  Prochaine paie : ${cost} € (${secs}s)  •  Satisfaction : ${sat}%`;
        const sig = state.employees.map((e) => `${e.id}:${e.paused ? 1 : 0}`).join('|');
        if (sig !== lastListSig) {
          lastListSig = sig;
          renderPayrollList();
        }
      } else {
        payrollModal.classList.add('hidden');
      }

      // Modale Game Over doux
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
