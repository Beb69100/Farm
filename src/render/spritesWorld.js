import {
  fillRound,
  strokeRound,
  drawCircle,
  drawLabel,
  drawItemSprite
} from './spritePrimitives.js';

const SHORT_LABELS = {
  wheat: 'BLÉ',
  bread: 'PAIN',
  milk: 'LAIT',
  milk_pack: 'PACK',
  milk_bottle: 'BOUT.',
  cheese: 'FROM.'
};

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

export function drawIsland(ctx, isl, decor) {
  const { x, y, w, h, unlocked, theme } = isl;
  fillRound(ctx, x - 4, y + 8, w + 8, h + 10, 22, '#3b6d9c');
  fillRound(ctx, x, y + 6, w, h, 18, '#b98b52');
  fillRound(ctx, x, y, w, h, 18, unlocked ? '#78b856' : '#5f8556');
  strokeRound(ctx, x + 4, y + 4, w - 8, h - 8, 15, unlocked ? '#91cc6b' : '#74966b', 4);

  if (theme === 'central') {
    fillRound(ctx, x + 90, y + 80, 140, 120, 14, '#d4b483');
  } else if (theme === 'wheat' && decor) {
    fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 10, '#a87442');
    strokeRound(ctx, decor.x, decor.y, decor.w, decor.h, 10, '#7c512a', 3);
    ctx.fillStyle = '#8e5e33';
    for (let r = 0; r < 3; r++) ctx.fillRect(decor.x + 12, decor.y + 18 + r * 40, decor.w - 24, 10);
  } else if (theme === 'cows' && unlocked && decor) {
    // Pré clôturé pour les vaches
    fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 12, '#69a849');
    strokeRound(ctx, decor.x, decor.y, decor.w, decor.h, 12, '#8b5a2b', 4);
    ctx.fillStyle = '#6b4120';
    for (let px = decor.x + 16; px < decor.x + decor.w - 10; px += 36) {
      ctx.fillRect(px, decor.y - 3, 6, 8);
      ctx.fillRect(px, decor.y + decor.h - 5, 6, 8);
    }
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

export function drawPayrollBoard(ctx, pad, payrollCost) {
  fillRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, 'rgba(68, 46, 28, 0.88)');
  strokeRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, '#e9c46a', 2.5);
  drawLabel(ctx, '💼 Bilan', pad.x + pad.w / 2, pad.y + 20, '#fff6e0', 11);
  drawLabel(ctx, `${payrollCost} €/paie`, pad.x + pad.w / 2, pad.y + 38, '#ffd166', 10);
}

export function drawPad(ctx, pad, time) {
  const remaining = Math.max(0, pad.price - pad.paid);
  const ratio = pad.price > 0 ? pad.paid / pad.price : 0;
  const glow = Math.sin(time * 3.5) > 0;
  const isRepair = pad.type === 'repair';

  fillRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, isRepair ? 'rgba(130, 42, 24, 0.9)' : 'rgba(58, 38, 24, 0.86)');
  if (ratio > 0) fillRound(ctx, pad.x + 3, pad.y + 3, (pad.w - 6) * ratio, pad.h - 6, 8, 'rgba(120, 198, 90, 0.58)');
  strokeRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, isRepair ? '#ff9f43' : (glow ? '#f4d378' : '#c99b5b'), 2.5);

  const suffix = pad.repeatable && pad.level > 0 ? ` (N${pad.level + 1})` : '';
  const prefix = isRepair ? '🔧 ' : '';
  drawLabel(ctx, `${prefix}${pad.label}${suffix}`, pad.x + pad.w / 2, pad.y + 18, '#fff6e0', 10);
  drawLabel(ctx, `${remaining} €`, pad.x + pad.w / 2, pad.y + 35, '#ffe082', 12);

  fillRound(ctx, pad.x + 8, pad.y + pad.h - 10, pad.w - 16, 5, 2.5, 'rgba(255,255,255,0.2)');
  if (ratio > 0) fillRound(ctx, pad.x + 8, pad.y + pad.h - 10, (pad.w - 16) * ratio, 5, 2.5, '#7dff7d');
}

export function drawMachineFloor(ctx, m) {
  if (!m.unlocked) return;
  const iz = m.inputZone;
  fillRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, 'rgba(233, 196, 106, 0.28)');
  strokeRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, '#e9c46a', 2);
  drawLabel(ctx, `${SHORT_LABELS[m.inputItem]} ${m.input.length}/${m.maxInput}`, iz.x + iz.w / 2, iz.y + iz.h - 5, '#fff6e0', 9);
  for (let i = 0; i < Math.min(m.input.length, 4); i++) {
    drawItemSprite(ctx, m.inputItem, iz.x + iz.w / 2, iz.y + 26 - i * 5, 0.78);
  }

  const oz = m.outputZone;
  fillRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, 'rgba(217, 138, 60, 0.28)');
  strokeRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, '#f4b976', 2);
  drawLabel(ctx, `${SHORT_LABELS[m.outputItem]} ${m.output.length}/${m.maxOutput}`, oz.x + oz.w / 2, oz.y + oz.h - 5, '#fff6e0', 9);
  for (let i = 0; i < Math.min(m.output.length, 8); i++) {
    drawItemSprite(ctx, m.outputItem, oz.x + 18 + (i % 2) * 20, oz.y + 26 - Math.floor(i / 2) * 5, 0.74);
  }
}

export function drawRegisterFloor(ctx, reg) {
  const sz = reg.standZone;
  fillRound(ctx, sz.x, sz.y, sz.w, sz.h, 10, 'rgba(130, 214, 130, 0.25)');
  strokeRound(ctx, sz.x, sz.y, sz.w, sz.h, 10, '#a8f08a', 2.5);
  drawLabel(ctx, `CAISSE`, sz.x + sz.w / 2, sz.y + sz.h - 6, '#fff6e0', 9);

  if (reg.serveTimer > 0) {
    const r = Math.min(1, reg.serveTimer / reg.serveDuration);
    fillRound(ctx, sz.x + 6, sz.y + 6, sz.w - 12, 7, 3, 'rgba(40,28,18,0.75)');
    fillRound(ctx, sz.x + 8, sz.y + 7.5, (sz.w - 16) * r, 4, 2, '#7dff7d');
  }
  for (const s of reg.queueSlots) drawCircle(ctx, s.x, s.y + 4, 5, 'rgba(255, 246, 224, 0.35)');
}

export function drawMoneyPile(ctx, pile, time) {
  fillRound(ctx, pile.x, pile.y, pile.w, pile.h, 10, 'rgba(92, 184, 92, 0.2)');
  strokeRound(ctx, pile.x, pile.y, pile.w, pile.h, 10, '#6dc96d', 2);
  if (pile.amount <= 0) return;

  const stacks = Math.min(8, Math.max(1, Math.ceil(pile.amount / 20)));
  const pulse = Math.sin(time * 4) * 0.4;
  for (let i = 0; i < stacks; i++) {
    const bx = pile.x + 11 + (i % 2) * 14;
    const by = pile.y + 30 - Math.floor(i / 2) * 5 + pulse;
    fillRound(ctx, bx, by, 20, 11, 3, '#4caf50');
    strokeRound(ctx, bx, by, 20, 11, 3, '#256029', 1.5);
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(bx + 8, by + 1, 4, 9);
  }
  fillRound(ctx, pile.x + 4, pile.y + pile.h - 16, pile.w - 8, 14, 5, 'rgba(34, 58, 34, 0.88)');
  drawLabel(ctx, `${pile.amount} €`, pile.x + pile.w / 2, pile.y + pile.h - 5, '#b9ffb9', 10);
}

export function drawTruckZone(ctx, tz) {
  if (!tz.unlocked) return;
  const bay = tz.bay;
  fillRound(ctx, bay.x, bay.y, bay.w, bay.h, 8, '#6f7378');
  strokeRound(ctx, bay.x, bay.y, bay.w, bay.h, 8, '#4a4d52', 2);
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(bay.x + 6, bay.y + 8, 3, bay.h - 16);
  ctx.fillRect(bay.x + bay.w - 9, bay.y + 8, 3, bay.h - 16);

  const dz = tz.dockZone;
  fillRound(ctx, dz.x, dz.y, dz.w, dz.h, 10, 'rgba(90, 160, 214, 0.3)');
  strokeRound(ctx, dz.x, dz.y, dz.w, dz.h, 10, '#8cc8f5', 2.5);
  drawLabel(ctx, `BOUT. ${tz.dockStock.length}/${tz.maxDock}`, dz.x + dz.w / 2, dz.y + dz.h - 5, '#fff6e0', 9);
  for (let i = 0; i < tz.dockStock.length; i++) {
    drawItemSprite(ctx, 'milk_bottle', dz.x + 15 + (i % 3) * 13, dz.y + 26 - Math.floor(i / 3) * 6, 0.72);
  }
}
