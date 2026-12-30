import { ITEMS } from '../data/items.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

export function strokeRound(ctx, x, y, w, h, r, color, lw = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

export function drawCircle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawLabel(ctx, text, x, y, color = '#fff6e0', size = 11) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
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
  } else if (itemId === 'bread') {
    fillRound(ctx, -9, -5, 18, 10, 5, item.color);
    strokeRound(ctx, -9, -5, 18, 10, 5, item.accent, 1.5);
    ctx.fillStyle = '#f5d293';
    ctx.fillRect(-5, -3, 3, 4);
    ctx.fillRect(1, -3, 3, 4);
  } else if (itemId === 'milk') {
    fillRound(ctx, -6, -7, 12, 14, 3, '#dce6f0');
    strokeRound(ctx, -6, -7, 12, 14, 3, '#6b8299', 1.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -3, 8, 6);
    fillRound(ctx, -4, -10, 8, 4, 2, '#9eb4c7');
  } else if (itemId === 'milk_pack') {
    fillRound(ctx, -7, -6, 14, 13, 2, '#ffffff');
    strokeRound(ctx, -7, -6, 14, 13, 2, '#3b82c4', 1.5);
    ctx.fillStyle = '#4da1e8';
    ctx.fillRect(-6, -1, 12, 5);
    ctx.fillStyle = '#2d6ea8';
    ctx.fillRect(-5, -8, 10, 3);
  } else if (itemId === 'milk_bottle') {
    fillRound(ctx, -4, -4, 8, 12, 3, '#f7fbff');
    strokeRound(ctx, -4, -4, 8, 12, 3, '#5aa0d6', 1.5);
    fillRound(ctx, -2.5, -9, 5, 6, 1, '#e8f4fd');
    ctx.fillStyle = '#3b82c4';
    ctx.fillRect(-3, -10, 6, 2.5);
  } else if (itemId === 'cheese') {
    drawCircle(ctx, 0, 0, 8, '#f6c844');
    ctx.strokeStyle = '#c48a16';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawCircle(ctx, -3, -2, 1.8, '#d99e26');
    drawCircle(ctx, 3, 2, 1.5, '#d99e26');
    drawCircle(ctx, 1, -3, 1.2, '#d99e26');
  }
  ctx.restore();
}

export function drawDurabilityBar(ctx, x, y, w, durability) {
  const ratio = Math.max(0, Math.min(1, durability / 100));
  const color = ratio <= 0 ? '#e53e3e' : ratio < 0.3 ? '#f6993f' : '#68d391';
  fillRound(ctx, x, y, w, 7, 3, 'rgba(32, 22, 14, 0.85)');
  if (ratio > 0) fillRound(ctx, x + 1.5, y + 1.5, Math.max(3, (w - 3) * ratio), 4, 2, color);
}

export function drawSmoke(ctx, x, y, time, broken) {
  for (let i = 0; i < 3; i++) {
    const t = (time * 1.1 + i * 0.33) % 1;
    const py = y - t * 28;
    const px = x + Math.sin(time * 3 + i * 2) * 6;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.65;
    drawCircle(ctx, px, py, 4 + t * 5, broken ? '#5a5a5a' : '#d6b48a');
    ctx.restore();
  }
}
