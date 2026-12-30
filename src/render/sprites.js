import { ITEMS } from '../data/items.js';

// Approche hybride : rendu cozy style Stardew Valley en Canvas 2D.
// Tout le dessin passe par ce fichier pour faciliter un futur tileset pixel art.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fillRound(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

function strokeRound(ctx, x, y, w, h, r, color, lw = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function drawCircle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawLabel(ctx, text, x, y, color = '#fff6e0', size = 11) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

export function drawWater(ctx, width, height, camera, time) {
  ctx.fillStyle = '#5b9bd5';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  const s = 80;
  const sx = -((camera.x % s) + s) % s;
  const sy = -((camera.y % s) + s) % s;
  for (let x = sx; x < width + s; x += s) {
    for (let y = sy; y < height + s; y += s) {
      ctx.fillRect(x + Math.sin(time * 2 + (x + camera.x) * 0.02) * 5, y, 18, 4);
    }
  }
}

export function drawIsland(ctx, isl, wheatPlot) {
  const { x, y, w, h, unlocked, theme } = isl;
  fillRound(ctx, x - 4, y + 8, w + 8, h + 10, 22, '#3b6d9c');
  fillRound(ctx, x, y + 6, w, h, 18, '#b98b52');
  fillRound(ctx, x, y, w, h, 18, unlocked ? '#78b856' : '#5f8556');
  strokeRound(ctx, x + 4, y + 4, w - 8, h - 8, 15, unlocked ? '#91cc6b' : '#74966b', 4);

  if (theme === 'central') {
    fillRound(ctx, x + 90, y + 80, 140, 120, 14, '#d4b483');
  } else if (theme === 'wheat' && wheatPlot) {
    const p = wheatPlot;
    fillRound(ctx, p.x, p.y, p.w, p.h, 10, '#a87442');
    strokeRound(ctx, p.x, p.y, p.w, p.h, 10, '#7c512a', 3);
    ctx.fillStyle = '#8e5e33';
    for (let r = 0; r < 3; r++) ctx.fillRect(p.x + 12, p.y + 18 + r * 40, p.w - 24, 10);
  }

  ctx.fillStyle = unlocked ? '#5e9c40' : '#4d6e46';
  for (let i = 0; i < 6; i++) {
    const gx = x + 28 + ((i * 73) % (w - 56));
    const gy = y + 28 + ((i * 59) % (h - 56));
    ctx.fillRect(gx, gy, 6, 4);
    ctx.fillRect(gx + 4, gy - 3, 4, 4);
  }

  if (!unlocked) {
    fillRound(ctx, x + w / 2 - 75, y + h / 2 - 20, 150, 40, 10, 'rgba(40, 28, 18, 0.72)');
    drawLabel(ctx, `🔒 ${isl.name}`, x + w / 2, y + h / 2 + 5, '#fff6e0', 15);
  }
}

export function drawBridge(ctx, br) {
  const { x, y, w, h, orientation, unlocked, price } = br;
  ctx.fillStyle = 'rgba(30, 60, 90, 0.35)';
  ctx.fillRect(x, y + 6, w, h);
  ctx.fillStyle = unlocked ? '#a96f3e' : '#7a6452';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6b4120';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = '#855228';
  if (orientation === 'horizontal') {
    for (let px = x + 12; px < x + w - 6; px += 16) ctx.fillRect(px, y + 2, 3, h - 4);
  } else {
    for (let py = y + 12; py < y + h - 6; py += 16) ctx.fillRect(x + 2, py, w - 4, 3);
  }

  if (!unlocked) {
    fillRound(ctx, x + w / 2 - 42, y + h / 2 - 16, 84, 32, 8, 'rgba(58, 38, 24, 0.92)');
    strokeRound(ctx, x + w / 2 - 42, y + h / 2 - 16, 84, 32, 8, '#e9c46a', 2);
    drawLabel(ctx, `🔒 ${price} €`, x + w / 2, y + h / 2 + 5, '#fff6e0', 13);
  }
}

export function drawItemSprite(ctx, itemId, x, y, scale = 1) {
  const item = ITEMS[itemId] || ITEMS.wheat;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (itemId === 'wheat') {
    fillRound(ctx, -9, -4, 18, 8, 3, item.color);
    strokeRound(ctx, -9, -4, 18, 8, 3, item.accent, 1.5);
    ctx.fillStyle = '#c84b31';
    ctx.fillRect(-2, -4, 4, 8);
  } else {
    fillRound(ctx, -9, -5, 18, 10, 5, item.color);
    strokeRound(ctx, -9, -5, 18, 10, 5, item.accent, 1.5);
    ctx.fillStyle = '#f5d293';
    ctx.fillRect(-5, -3, 3, 4);
    ctx.fillRect(1, -3, 3, 4);
  }
  ctx.restore();
}

export function drawWheatPlant(ctx, plant, time) {
  const { x, y, growth } = plant;
  ctx.save();
  ctx.translate(x, y);
  if (growth < 0.35) {
    ctx.fillStyle = '#68a842';
    ctx.fillRect(-6, -3, 3, 6);
    ctx.fillRect(2, -4, 3, 7);
  } else if (growth < 1) {
    const h = 8 + growth * 10;
    ctx.fillStyle = '#9ec947';
    for (let i = -1; i <= 1; i++) ctx.fillRect(i * 6 - 2, -h + 4, 4, h);
  } else {
    const sway = Math.sin(time * 3 + x * 0.1) * 2;
    for (let i = -1; i <= 1; i++) {
      const sx = i * 6 + sway * 0.6;
      ctx.fillStyle = '#c9972b';
      ctx.fillRect(i * 6 - 1.5, -14, 3, 18);
      fillRound(ctx, sx - 3.5, -21, 7, 10, 3, '#f4cc52');
      ctx.fillStyle = '#fff0a6';
      ctx.fillRect(sx - 1.5, -19, 2, 5);
    }
  }
  ctx.restore();
}

export function drawMillFloor(ctx, mill) {
  const iz = mill.inputZone;
  fillRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, 'rgba(233, 196, 106, 0.28)');
  strokeRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, '#e9c46a', 2.5);
  drawLabel(ctx, `BLÉ ${mill.input.length}/${mill.maxInput}`, iz.x + iz.w / 2, iz.y + iz.h - 5, '#fff6e0', 10);
  for (let i = 0; i < Math.min(mill.input.length, 4); i++) {
    drawItemSprite(ctx, 'wheat', iz.x + iz.w / 2, iz.y + 30 - i * 5, 0.8);
  }

  const oz = mill.outputZone;
  fillRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, 'rgba(217, 138, 60, 0.28)');
  strokeRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, '#f4b976', 2.5);
  drawLabel(ctx, `PAIN ${mill.output.length}/${mill.maxOutput}`, oz.x + oz.w / 2, oz.y + oz.h - 5, '#fff6e0', 10);
  for (let i = 0; i < mill.output.length; i++) {
    drawItemSprite(ctx, 'bread', oz.x + 19 + (i % 2) * 20, oz.y + 30 - Math.floor(i / 2) * 6, 0.78);
  }
}

export function drawMill(ctx, mill) {
  const { x, y, w, h } = mill.body;
  fillRound(ctx, x + 4, y + 8, w, h, 12, 'rgba(0,0,0,0.22)');
  fillRound(ctx, x, y, w, h, 12, '#d6c3a5');
  strokeRound(ctx, x, y, w, h, 12, '#7b5b3e', 3);
  fillRound(ctx, x - 4, y - 6, w + 8, 28, 10, '#b94e3c');
  strokeRound(ctx, x - 4, y - 6, w + 8, 28, 10, '#782c20', 2.5);
  fillRound(ctx, x + w / 2 - 14, y + h - 30, 28, 30, 8, mill.processing ? '#ff9d3b' : '#5e432c');
  strokeRound(ctx, x + w / 2 - 14, y + h - 30, 28, 30, 8, '#4a321f', 2);

  ctx.save();
  ctx.translate(x + w / 2, y + 36);
  ctx.rotate(mill.bladeAngle);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    fillRound(ctx, -3, 2, 6, 26, 2, '#f5e6c8');
    strokeRound(ctx, -3, 2, 6, 26, 2, '#7b5b3e', 1.5);
  }
  drawCircle(ctx, 0, 0, 5, '#6b4120');
  ctx.restore();

  if (mill.processing) {
    const bw = 64, bx = x + (w - bw) / 2, by = y - 18;
    fillRound(ctx, bx, by, bw, 10, 5, 'rgba(42, 28, 18, 0.85)');
    fillRound(ctx, bx + 2, by + 2, Math.max(4, (bw - 4) * mill.progress), 6, 3, '#f2c94c');
  }
}

export function drawRegisterFloor(ctx, reg) {
  const sz = reg.standZone;
  fillRound(ctx, sz.x, sz.y, sz.w, sz.h, 10, 'rgba(130, 214, 130, 0.25)');
  strokeRound(ctx, sz.x, sz.y, sz.w, sz.h, 10, '#a8f08a', 2.5);
  drawLabel(ctx, 'CAISSE', sz.x + sz.w / 2, sz.y + sz.h - 6, '#fff6e0', 10);
  if (reg.serveTimer > 0) {
    const r = Math.min(1, reg.serveTimer / reg.serveDuration);
    fillRound(ctx, sz.x + 6, sz.y + 6, sz.w - 12, 8, 4, 'rgba(40,28,18,0.75)');
    fillRound(ctx, sz.x + 8, sz.y + 8, (sz.w - 16) * r, 4, 2, '#7dff7d');
  }
  for (const s of reg.queueSlots) drawCircle(ctx, s.x, s.y + 4, 5, 'rgba(255, 246, 224, 0.35)');
}

export function drawRegister(ctx, reg) {
  const c = reg.counter;
  fillRound(ctx, c.x + 3, c.y + 5, c.w, c.h, 6, 'rgba(0,0,0,0.22)');
  fillRound(ctx, c.x, c.y, c.w, c.h, 6, '#a96f3e');
  strokeRound(ctx, c.x, c.y, c.w, c.h, 6, '#5c361a', 2.5);
  fillRound(ctx, c.x + 5, c.y + 22, 18, 22, 4, '#d4a84b');
  strokeRound(ctx, c.x + 5, c.y + 22, 18, 22, 4, '#6b4d16', 1.5);
}

export function drawCustomer(ctx, c) {
  const bob = c.state !== 'waiting' ? Math.abs(Math.sin(c.walkTimer)) * 3.5 : 0;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  fillRound(ctx, -9, -18 - bob, 18, 16, 5, c.shirt);
  drawCircle(ctx, 0, -24 - bob, 9, '#f5cba7');
  fillRound(ctx, -9, -33 - bob, 18, 7, 4, c.hair);
  fillRound(ctx, -13, -55 - bob, 26, 18, 6, 'rgba(255, 250, 240, 0.94)');
  strokeRound(ctx, -13, -55 - bob, 26, 18, 6, '#7b5b3e', 1.5);
  if (c.happy) drawLabel(ctx, '♥', 0, -42 - bob, '#38a169', 12);
  else drawItemSprite(ctx, 'bread', 0, -46 - bob, 0.72);
  ctx.restore();
}

export function drawMoneyPile(ctx, pile, time) {
  fillRound(ctx, pile.x, pile.y, pile.w, pile.h, 10, 'rgba(92, 184, 92, 0.2)');
  strokeRound(ctx, pile.x, pile.y, pile.w, pile.h, 10, '#6dc96d', 2);
  if (pile.amount <= 0) return;
  const stacks = Math.min(8, Math.max(1, Math.ceil(pile.amount / 15)));
  const pulse = Math.sin(time * 4) * 0.4;
  for (let i = 0; i < stacks; i++) {
    const bx = pile.x + 12 + (i % 2) * 14;
    const by = pile.y + 32 - Math.floor(i / 2) * 5 + pulse;
    fillRound(ctx, bx, by, 20, 11, 3, '#4caf50');
    strokeRound(ctx, bx, by, 20, 11, 3, '#256029', 1.5);
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(bx + 8, by + 1, 4, 9);
  }
  fillRound(ctx, pile.x + 4, pile.y + pile.h - 17, pile.w - 8, 15, 5, 'rgba(34, 58, 34, 0.88)');
  drawLabel(ctx, `${pile.amount} €`, pile.x + pile.w / 2, pile.y + pile.h - 6, '#b9ffb9', 11);
}

export function drawPad(ctx, pad, time) {
  const remaining = Math.max(0, pad.price - pad.paid);
  const ratio = pad.price > 0 ? pad.paid / pad.price : 0;
  const glow = Math.sin(time * 3.5) > 0;
  fillRound(ctx, pad.x, pad.y, pad.w, pad.h, 12, 'rgba(58, 38, 24, 0.86)');
  if (ratio > 0) fillRound(ctx, pad.x + 3, pad.y + 3, (pad.w - 6) * ratio, pad.h - 6, 9, 'rgba(120, 198, 90, 0.58)');
  strokeRound(ctx, pad.x, pad.y, pad.w, pad.h, 12, glow ? '#f4d378' : '#c99b5b', 3);
  const title = pad.level > 0 ? `${pad.label} (N${pad.level + 1})` : pad.label;
  drawLabel(ctx, title, pad.x + pad.w / 2, pad.y + 22, '#fff6e0', 11);
  drawLabel(ctx, `${remaining} €`, pad.x + pad.w / 2, pad.y + 42, '#ffe082', 13);
  fillRound(ctx, pad.x + 10, pad.y + pad.h - 12, pad.w - 20, 6, 3, 'rgba(255,255,255,0.2)');
  if (ratio > 0) fillRound(ctx, pad.x + 10, pad.y + pad.h - 12, (pad.w - 20) * ratio, 6, 3, '#7dff7d');
}

export function drawPlayer(ctx, p) {
  const bob = p.isMoving ? Math.abs(Math.sin(p.walkTimer)) * 4 : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  fillRound(ctx, -10, -20 - bob, 20, 14, 5, '#e85d4a');
  fillRound(ctx, -10, -11 - bob, 20, 12, 4, '#3d6cb9');
  drawCircle(ctx, 0, -26 - bob, 10, '#f5cba7');
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(0, -32 - bob, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -39 - bob, 16, 7);
  ctx.fillStyle = '#c84b31';
  ctx.fillRect(-8, -34 - bob, 16, 3);

  if (p.stack.length > 0) {
    const backX = p.facing === 'right' ? -14 : p.facing === 'left' ? 14 : 0;
    const baseY = p.facing === 'left' || p.facing === 'right' ? -16 : -45;
    for (let i = 0; i < p.stack.length; i++) {
      drawItemSprite(ctx, p.stack[i], backX, baseY - i * 7 - bob, 0.9);
    }
  }
  ctx.restore();
}

export function drawFloatingText(ctx, fx) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(42, 26, 14, 0.9)';
  ctx.strokeText(fx.text, fx.x, fx.y);
  ctx.fillStyle = fx.color;
  ctx.fillText(fx.text, fx.x, fx.y);
  ctx.restore();
}
