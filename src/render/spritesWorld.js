import {
  fillRound,
  strokeRound,
  drawCircle,
  drawLabel,
  drawItemSprite
} from './spritePrimitives.js';

const SHORT_LABELS = {
  wheat: 'BLÉ', bread: 'PAIN', milk: 'LAIT', milk_pack: 'PACK',
  milk_bottle: 'BOUT.', cheese: 'FROM.', egg: 'ŒUF', egg_carton: 'BOÎTE',
  apple: 'POM.', apple_juice: 'JUS', wood: 'BOIS', plank: 'PL.',
  fish: 'POIS.', smoked_fish: 'FUMÉ', honey: 'MIEL', honey_jar: 'POT',
  wool: 'LAINE', fabric: 'TISSU', strawberry: 'FRAI.', jam: 'CONF.'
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

function drawFencePen(ctx, pen, fill = '#69a849') {
  fillRound(ctx, pen.x, pen.y, pen.w, pen.h, 12, fill);
  strokeRound(ctx, pen.x, pen.y, pen.w, pen.h, 12, '#8b5a2b', 4);
  ctx.fillStyle = '#6b4120';
  for (let px = pen.x + 16; px < pen.x + pen.w - 10; px += 36) {
    ctx.fillRect(px, pen.y - 3, 6, 8);
    ctx.fillRect(px, pen.y + pen.h - 5, 6, 8);
  }
}

export function drawIsland(ctx, isl, decor, time = 0) {
  const { x, y, w, h, unlocked, theme } = isl;
  fillRound(ctx, x - 4, y + 8, w + 8, h + 10, 22, '#3b6d9c');
  fillRound(ctx, x, y + 6, w, h, 18, '#b98b52');
  const grass = !unlocked ? '#5f8556' : theme === 'forest' ? '#5ea14c' : theme === 'greenhouse' ? '#6ebd65' : '#78b856';
  fillRound(ctx, x, y, w, h, 18, grass);
  strokeRound(ctx, x + 4, y + 4, w - 8, h - 8, 15, unlocked ? '#91cc6b' : '#74966b', 4);

  if (theme === 'central') {
    fillRound(ctx, x + 90, y + 80, 140, 120, 14, '#d4b483');
  } else if (theme === 'wheat' && decor) {
    fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 10, '#a87442');
    strokeRound(ctx, decor.x, decor.y, decor.w, decor.h, 10, '#7c512a', 3);
    ctx.fillStyle = '#8e5e33';
    for (let r = 0; r < 3; r++) ctx.fillRect(decor.x + 12, decor.y + 18 + r * 40, decor.w - 24, 10);
  } else if (unlocked && decor) {
    if (theme === 'cows' || theme === 'coop') drawFencePen(ctx, decor);
    else if (theme === 'orchard') {
      fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 12, '#6baa4e');
      strokeRound(ctx, decor.x, decor.y, decor.w, decor.h, 12, '#518739', 2);
    } else if (theme === 'forest') {
      fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 14, '#4c8a3d');
    } else if (theme === 'river') {
      const st = decor.stream;
      fillRound(ctx, st.x, st.y, st.w, st.h, 16, '#4c94cc');
      strokeRound(ctx, st.x, st.y, st.w, st.h, 16, '#a9895b', 3);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(st.x + 22 + Math.sin(time * 2) * 8, st.y + 28, 24, 4);
      ctx.fillRect(st.x + 120 - Math.sin(time * 2) * 8, st.y + 56, 20, 4);
      // Ponton de pêche en bois
      const fz = decor.fishingZone;
      fillRound(ctx, fz.x, fz.y, fz.w, fz.h, 6, '#a96f3e');
      strokeRound(ctx, fz.x, fz.y, fz.w, fz.h, 6, '#5c361a', 2.5);
      drawLabel(ctx, '🎣 PÊCHE', fz.x + fz.w / 2, fz.y + fz.h - 8, '#fff6e0', 10);
    } else if (theme === 'apiary') {
      fillRound(ctx, decor.plot.x, decor.plot.y, decor.plot.w, decor.plot.h, 10, '#84c257');
      drawFencePen(ctx, decor.pen, '#6da84c');
    } else if (theme === 'greenhouse') {
      const p = decor;
      fillRound(ctx, p.x, p.y, p.w, p.h, 10, '#96653b');
      fillRound(ctx, p.x - 4, p.y - 4, p.w + 8, p.h + 8, 12, 'rgba(200, 242, 255, 0.28)');
      strokeRound(ctx, p.x - 4, p.y - 4, p.w + 8, p.h + 8, 12, '#d8f3ff', 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + p.w / 3, p.y - 4); ctx.lineTo(p.x + p.w / 3, p.y + p.h + 4);
      ctx.moveTo(p.x + (p.w * 2) / 3, p.y - 4); ctx.lineTo(p.x + (p.w * 2) / 3, p.y + p.h + 4);
      ctx.stroke();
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
    fillRound(ctx, x + w / 2 - 78, y + h / 2 - 20, 156, 40, 10, 'rgba(40, 28, 18, 0.74)');
    drawLabel(ctx, `🔒 ${isl.name}`, x + w / 2, y + h / 2 + 5, '#fff6e0', 14);
  }
}

export function drawBridge(ctx, br) {
  const { x, y, w, h, orientation, unlocked, price } = br;
  ctx.fillStyle = 'rgba(30, 60, 90, 0.35)'; ctx.fillRect(x, y + 6, w, h);
  ctx.fillStyle = unlocked ? '#a96f3e' : '#7a6452'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6b4120'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = '#855228';
  if (orientation === 'horizontal') {
    for (let px = x + 12; px < x + w - 6; px += 16) ctx.fillRect(px, y + 2, 3, h - 4);
  } else {
    for (let py = y + 12; py < y + h - 6; py += 16) ctx.fillRect(x + 2, py, w - 4, 3);
  }

  if (!unlocked) {
    fillRound(ctx, x + w / 2 - 44, y + h / 2 - 16, 88, 32, 8, 'rgba(58, 38, 24, 0.92)');
    strokeRound(ctx, x + w / 2 - 44, y + h / 2 - 16, 88, 32, 8, '#e9c46a', 2);
    drawLabel(ctx, `🔒 ${price} €`, x + w / 2, y + h / 2 + 5, '#fff6e0', 12);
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

  const suffix = pad.repeatable && pad.type !== 'forestTool' && pad.level > 0 ? ` (N${pad.level + 1})` : '';
  const prefix = isRepair ? '🔧 ' : pad.type === 'forestTool' ? '🪓 ' : '';
  drawLabel(ctx, `${prefix}${pad.label}${suffix}`, pad.x + pad.w / 2, pad.y + 18, '#fff6e0', 9.5);
  drawLabel(ctx, `${remaining} €`, pad.x + pad.w / 2, pad.y + 34, '#ffe082', 11.5);
  fillRound(ctx, pad.x + 8, pad.y + pad.h - 9, pad.w - 16, 4.5, 2, 'rgba(255,255,255,0.2)');
  if (ratio > 0) fillRound(ctx, pad.x + 8, pad.y + pad.h - 9, (pad.w - 16) * ratio, 4.5, 2, '#7dff7d');
}

export function drawMachineFloor(ctx, m) {
  if (!m.unlocked) return;
  const iz = m.inputZone;
  fillRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, 'rgba(233, 196, 106, 0.28)');
  strokeRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, '#e9c46a', 2);
  drawLabel(ctx, `${SHORT_LABELS[m.inputItem] || ''} ${m.input.length}/${m.maxInput}`, iz.x + iz.w / 2, iz.y + iz.h - 5, '#fff6e0', 8.5);
  for (let i = 0; i < Math.min(m.input.length, 4); i++) {
    drawItemSprite(ctx, m.inputItem, iz.x + iz.w / 2, iz.y + 24 - i * 5, 0.74);
  }

  const oz = m.outputZone;
  fillRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, 'rgba(217, 138, 60, 0.28)');
  strokeRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, '#f4b976', 2);
  drawLabel(ctx, `${SHORT_LABELS[m.outputItem] || ''} ${m.output.length}/${m.maxOutput}`, oz.x + oz.w / 2, oz.y + oz.h - 5, '#fff6e0', 8.5);
  for (let i = 0; i < Math.min(m.output.length, 8); i++) {
    drawItemSprite(ctx, m.outputItem, oz.x + 17 + (i % 2) * 20, oz.y + 24 - Math.floor(i / 2) * 5, 0.72);
  }
}

export function drawRegisterFloor(ctx, reg) {
  const sz = reg.standZone;
  fillRound(ctx, sz.x, sz.y, sz.w, sz.h, 10, 'rgba(130, 214, 130, 0.25)');
  strokeRound(ctx, sz.x, sz.y, sz.w, sz.h, 10, '#a8f08a', 2.5);
  drawLabel(ctx, 'CAISSE', sz.x + sz.w / 2, sz.y + sz.h - 6, '#fff6e0', 9);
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
  const stacks = Math.min(8, Math.max(1, Math.ceil(pile.amount / 30)));
  const pulse = Math.sin(time * 4) * 0.4;
  for (let i = 0; i < stacks; i++) {
    const bx = pile.x + 10 + (i % 2) * 14;
    const by = pile.y + 28 - Math.floor(i / 2) * 5 + pulse;
    fillRound(ctx, bx, by, 19, 10, 3, '#4caf50');
    strokeRound(ctx, bx, by, 19, 10, 3, '#256029', 1.4);
    ctx.fillStyle = '#e9c46a'; ctx.fillRect(bx + 7.5, by + 1, 4, 8);
  }
  fillRound(ctx, pile.x + 3, pile.y + pile.h - 15, pile.w - 6, 13, 4, 'rgba(34, 58, 34, 0.88)');
  drawLabel(ctx, `${pile.amount} €`, pile.x + pile.w / 2, pile.y + pile.h - 5, '#b9ffb9', 9.5);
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
  drawLabel(ctx, `${SHORT_LABELS[tz.itemId] || 'LOT'} ${tz.dockStock.length}/${tz.maxDock}`, dz.x + dz.w / 2, dz.y + dz.h - 5, '#fff6e0', 8.5);
  for (let i = 0; i < tz.dockStock.length; i++) {
    drawItemSprite(ctx, tz.itemId, dz.x + 14 + (i % 3) * 13, dz.y + 24 - Math.floor(i / 3) * 6, 0.7);
  }
}
