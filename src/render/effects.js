import { drawItemSprite, drawFloatingText } from './sprites.js';

const MAX_PARTICLES = 140;
const MAX_TRANSFERS = 40;

export function spawnParticles(state, x, y, kind = 'sparkle', count = 5) {
  if (!state.particles) return;
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
    const angle = Math.random() * Math.PI * 2;
    const speed = kind === 'dust' ? 10 + Math.random() * 14
      : kind === 'smoke' ? 8 + Math.random() * 10
      : 26 + Math.random() * 38;

    const palette = kind === 'sparkle' ? ['#ffe484', '#fff6c2', '#f4b942']
      : kind === 'heart' ? ['#ff758f', '#68d391', '#ffe066']
      : kind === 'dust' ? ['#e6d5b8', '#cbb48e']
      : ['#888888', '#b5b5b5'];

    state.particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 6,
      vx: kind === 'smoke' ? (Math.random() - 0.5) * 12 : Math.cos(angle) * speed,
      vy: kind === 'smoke' ? -22 - Math.random() * 14 : kind === 'heart' ? -32 - Math.random() * 18 : Math.sin(angle) * speed - 12,
      size: kind === 'dust' ? 3 + Math.random() * 2.5 : kind === 'smoke' ? 4.5 + Math.random() * 4 : 2.5 + Math.random() * 2.5,
      kind,
      color: palette[i % palette.length],
      life: kind === 'smoke' ? 0.9 : kind === 'dust' ? 0.35 : 0.65,
      maxLife: kind === 'smoke' ? 0.9 : kind === 'dust' ? 0.35 : 0.65
    });
  }
}

export function spawnTransfer(state, itemId, fromX, fromY, toX, toY) {
  if (!state.transfers) return;
  if (state.transfers.length >= MAX_TRANSFERS) state.transfers.shift();
  state.transfers.push({
    itemId,
    fromX,
    fromY,
    toX,
    toY,
    t: 0,
    duration: 0.24
  });
}

export function updateVisualEffects(state, dt) {
  // Poussière douce sous les pas du joueur en marche
  const p = state.player;
  if (p.isMoving) {
    p.dustTimer = (p.dustTimer || 0) - dt;
    if (p.dustTimer <= 0) {
      p.dustTimer = 0.16;
      spawnParticles(state, p.x, p.y + 4, 'dust', 2);
    }
  }

  // Textes flottants
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const fx = state.effects[i];
    fx.life -= dt;
    fx.y -= 28 * dt;
    if (fx.life <= 0) state.effects.splice(i, 1);
  }

  // Particules
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'sparkle') pt.vy += 48 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // Animations de transfert fluide (items & billets)
  for (let i = state.transfers.length - 1; i >= 0; i--) {
    const tr = state.transfers[i];
    tr.t += dt / tr.duration;
    if (tr.t >= 1) state.transfers.splice(i, 1);
  }
}

export function renderVisualEffects(ctx, state) {
  // 1. Particules
  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.kind === 'heart') {
      ctx.fillStyle = pt.color;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pt.color === '#ffe066' ? '★' : '♥', pt.x, pt.y);
    } else if (pt.kind === 'sparkle') {
      ctx.fillStyle = pt.color;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-pt.size, -pt.size, pt.size * 2, pt.size * 2);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (pt.kind === 'smoke' ? 1.5 - alpha * 0.5 : alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Items et billets en vol (courbe parabolique fluide)
  for (const tr of state.transfers) {
    const t = Math.min(1, tr.t);
    const x = tr.fromX + (tr.toX - tr.fromX) * t;
    const y = tr.fromY + (tr.toY - tr.fromY) * t - Math.sin(t * Math.PI) * 24;
    const scale = 0.78 + Math.sin(t * Math.PI) * 0.28;

    if (tr.itemId === 'cash') {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#4caf50';
      ctx.strokeStyle = '#256029';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-9, -5, 18, 10);
      ctx.strokeRect(-9, -5, 18, 10);
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(-2, -5, 4, 10);
      ctx.restore();
    } else {
      drawItemSprite(ctx, tr.itemId, x, y, scale);
    }
  }

  // 3. Textes flottants
  for (const fx of state.effects) {
    drawFloatingText(ctx, fx);
  }
}
