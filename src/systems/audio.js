// Audio procédural cozy via Web Audio API (zéro asset externe, 100 % PWA offline)

let ctx = null;
let muted = false;
let lastTickTime = 0;
let lastAlertTime = 0;

function ensureContext() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function initAudio(isMuted = false) {
  muted = Boolean(isMuted);
  const unlock = () => {
    if (!muted) ensureContext();
  };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

export function setAudioMuted(flag) {
  muted = Boolean(flag);
  if (!muted) ensureContext();
}

export function isAudioMuted() {
  return muted;
}

function playTone(freq, endFreq, duration, type = 'sine', vol = 0.08, delay = 0) {
  const c = ensureContext();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// Pop doux à la récolte
export function playHarvest() {
  playTone(360, 590, 0.075, 'triangle', 0.07);
}

// Clink clair de pièce / billet ramassé
export function playCoin() {
  playTone(880, 980, 0.08, 'sine', 0.065, 0);
  playTone(1320, 1480, 0.11, 'sine', 0.055, 0.05);
}

// Son de caisse enregistreuse douce
export function playRegister() {
  playTone(587, 587, 0.09, 'triangle', 0.06, 0);
  playTone(880, 880, 0.12, 'sine', 0.065, 0.06);
  playTone(1174, 1220, 0.16, 'sine', 0.055, 0.12);
}

// Petit tick boisé pendant le débit sur un pad au sol
export function playPayTick() {
  const now = performance.now();
  if (now - lastTickTime < 95) return;
  lastTickTime = now;
  playTone(460, 520, 0.04, 'triangle', 0.04);
}

// Carillon chaleureux au déblocage / achat
export function playUnlock() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => playTone(n, n, 0.18, 'triangle', 0.07, i * 0.075));
}

// Réparation réussie
export function playRepair() {
  playTone(440, 520, 0.07, 'triangle', 0.06, 0);
  playTone(660, 880, 0.14, 'sine', 0.07, 0.08);
}

// Alerte douce de panne ou crise (anti-spam 2.5s)
export function playAlert() {
  const now = performance.now();
  if (now - lastAlertTime < 2500) return;
  lastAlertTime = now;
  playTone(340, 290, 0.14, 'triangle', 0.075, 0);
  playTone(280, 230, 0.18, 'triangle', 0.075, 0.16);
}
