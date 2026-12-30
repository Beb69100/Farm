import {
  fillRound, strokeRound, drawCircle, drawLabel, drawItemSprite
} from './spritePrimitives.js';

const OUTLINE = '#3a2618';
const SHORT_LABELS = {
  wheat: 'BLÉ', bread: 'PAIN', milk: 'LAIT', milk_pack: 'PACK',
  milk_bottle: 'BOUT.', cheese: 'FROM.', egg: 'ŒUF', egg_carton: 'BOÎTE',
  apple: 'POM.', apple_juice: 'JUS', wood: 'BOIS', plank: 'PL.',
  fish: 'POIS.', smoked_fish: 'FUMÉ', honey: 'MIEL', honey_jar: 'POT',
  wool: 'LAINE', fabric: 'TISSU', strawberry: 'FRAI.', jam: 'CONF.'
};

export function drawWater(ctx, width, height, camera, time) {
  ctx.fillStyle = '#4e91cc';
  ctx.fillRect(0, 0, width, height);
  const s = 84;
  const sx = -((camera.x % s) + s) % s;
  const sy = -((camera.y % s) + s) % s;
  for (let x = sx; x < width + s; x += s) {
    for (let y = sy; y < height + s; y += s) {
      const wave = Math.sin(time * 2.1 + (x + camera.x) * 0.02 + y * 0.01) * 6;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(x + wave, y, 20, 3.5);
      ctx.fillStyle = 'rgba(30, 82, 130, 0.16)';
      ctx.fillRect(x + wave + 8, y + 7, 14, 2.5);
    }
  }
}

function drawDirtPath(ctx, x, y, w, h) {
  fillRound(ctx, x, y, w, h, 10, '#d8b786');
  strokeRound(ctx, x, y, w, h, 10, '#b5915b', 2);
  ctx.fillStyle = 'rgba(145, 104, 54, 0.22)';
  ctx.fillRect(x + 8, y + 6, 8, 4);
  ctx.fillRect(x + w - 18, y + h - 10, 10, 4);
}

function drawFencePen(ctx, pen, fill = '#67a647') {
  fillRound(ctx, pen.x, pen.y, pen.w, pen.h, 12, fill);
  strokeRound(ctx, pen.x, pen.y, pen.w, pen.h, 12, '#8b5a2b', 4);
  strokeRound(ctx, pen.x - 1, pen.y - 1, pen.w + 2, pen.h + 2, 13, OUTLINE, 1.4);
  ctx.fillStyle = '#5c361a';
  for (let px = pen.x + 14; px < pen.x + pen.w - 10; px += 34) {
    ctx.fillRect(px, pen.y - 4, 6, 9);
    ctx.fillRect(px, pen.y + pen.h - 5, 6, 9);
  }
}

function drawNatureDetails(ctx, isl) {
  const { x, y, w, h, unlocked } = isl;
  const flowerColors = ['#ffe066', '#ff99ac', '#a8d8ff', '#fff6e0'];
  for (let i = 0; i < 12; i++) {
    const gx = x + 22 + (((i * 97 + Math.abs(x)) % Math.max(24, w - 44)));
    const gy = y + 22 + (((i * 67 + Math.abs(y)) % Math.max(24, h - 44)));
    if (i % 3 === 0) {
      // Petite fleur sauvage
      if (!unlocked) continue;
      drawCircle(ctx, gx, gy, 2.5, flowerColors[i % flowerColors.length]);
      drawCircle(ctx, gx, gy, 1, '#f4a226');
    } else if (i % 3 === 1) {
      // Touffe d'herbe
      ctx.fillStyle = unlocked ? '#56943a' : '#4a6b43';
      ctx.fillRect(gx, gy, 6, 3);
      ctx.fillRect(gx + 3, gy - 3, 3, 4);
    } else {
      // Petit caillou clair
      drawCircle(ctx, gx, gy, 2.2, unlocked ? '#9bb08c' : '#657d60');
    }
  }
}

export function drawIsland(ctx, isl, decor, time = 0) {
  const { x, y, w, h, unlocked, theme } = isl;
  const foam = Math.sin(time * 2.4 + x * 0.01) * 2.2;

  // Écume animée + ombre falaise dans l'eau
  fillRound(ctx, x - 9 - foam * 0.5, y - 4, w + 18 + foam, h + 24 + foam * 0.5, 26, 'rgba(225, 246, 255, 0.36)');
  fillRound(ctx, x - 4, y + 10, w + 8, h + 10, 22, '#2e5d8a');

  // Falaise terre/roche texturée + contour doux
  fillRound(ctx, x, y + 8, w, h + 4, 18, '#8f6036');
  fillRound(ctx, x, y + 6, w, h, 18, '#b5844e');
  ctx.fillStyle = '#734a26';
  for (let cx = x + 26; cx < x + w - 26; cx += 46) {
    ctx.fillRect(cx, y + h - 4, 12, 8);
  }
  strokeRound(ctx, x, y + 6, w, h + 5, 18, OUTLINE, 2.2);

  // Pelouse principale + variations
  const grass = !unlocked ? '#5c7f54' : theme === 'forest' ? '#589c46' : theme === 'greenhouse' ? '#6db864' : '#76b554';
  fillRound(ctx, x, y, w, h, 18, grass);
  fillRound(ctx, x + 14, y + 12, w - 28, h * 0.35, 14, unlocked ? 'rgba(170, 225, 118, 0.16)' : 'rgba(255,255,255,0.04)');
  strokeRound(ctx, x + 3, y + 3, w - 6, h - 6, 15, unlocked ? '#93cf6c' : '#709168', 3);
  strokeRound(ctx, x, y, w, h, 18, OUTLINE, 2.2);

  // Chemins en terre battue reliant les zones clés
  if (unlocked) {
    if (theme === 'central') {
      drawDirtPath(ctx, x + 86, y + 76, 148, 128);
      drawDirtPath(ctx, x + 144, y + 8, 32, h - 16);
      drawDirtPath(ctx, x + 8, y + 124, w - 16, 32);
    } else if (theme === 'wheat') {
      drawDirtPath(ctx, x + 10, y + 174, 340, 32);
      drawDirtPath(ctx, x + 276, y + 174, 34, 130);
    } else if (theme === 'cows') {
      drawDirtPath(ctx, x + 320, y + 14, 32, 230);
      drawDirtPath(ctx, x + 200, y + 210, 270, 30);
    } else if (theme === 'orchard' || theme === 'greenhouse' || theme === 'coop') {
      drawDirtPath(ctx, x + 24, y + h * 0.48, w - 48, 28);
    }
  }

  // Décors thématiques
  if (theme === 'wheat' && decor) {
    fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 10, '#a36e3d');
    strokeRound(ctx, decor.x, decor.y, decor.w, decor.h, 10, OUTLINE, 2.5);
    ctx.fillStyle = '#85562c';
    for (let r = 0; r < 3; r++) ctx.fillRect(decor.x + 12, decor.y + 18 + r * 40, decor.w - 24, 10);
  } else if (unlocked && decor) {
    if (theme === 'cows' || theme === 'coop') drawFencePen(ctx, decor);
    else if (theme === 'orchard') {
      fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 12, '#67a64a');
      strokeRound(ctx, decor.x, decor.y, decor.w, decor.h, 12, '#4a7d34', 2);
    } else if (theme === 'forest') {
      fillRound(ctx, decor.x, decor.y, decor.w, decor.h, 14, '#468238');
    } else if (theme === 'river') {
      const st = decor.stream;
      fillRound(ctx, st.x, st.y, st.w, st.h, 16, '#488fc7');
      strokeRound(ctx, st.x, st.y, st.w, st.h, 16, '#9c7c4e', 3);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(st.x + 22 + Math.sin(time * 2) * 8, st.y + 28, 24, 4);
      ctx.fillRect(st.x + 120 - Math.sin(time * 2) * 8, st.y + 56, 20, 4);
      const fz = decor.fishingZone;
      fillRound(ctx, fz.x, fz.y, fz.w, fz.h, 6, '#a96f3e');
      strokeRound(ctx, fz.x, fz.y, fz.w, fz.h, 6, OUTLINE, 2.5);
      drawLabel(ctx, '🎣 PÊCHE', fz.x + fz.w / 2, fz.y + fz.h - 8, '#fff6e0', 10);
    } else if (theme === 'apiary') {
      fillRound(ctx, decor.plot.x, decor.plot.y, decor.plot.w, decor.plot.h, 10, '#82bf56');
      drawFencePen(ctx, decor.pen, '#68a348');
    } else if (theme === 'greenhouse') {
      const p = decor;
      fillRound(ctx, p.x, p.y, p.w, p.h, 10, '#8f5e36');
      fillRound(ctx, p.x - 4, p.y - 4, p.w + 8, p.h + 8, 12, 'rgba(205, 244, 255, 0.32)');
      strokeRound(ctx, p.x - 4, p.y - 4, p.w + 8, p.h + 8, 12, '#e0f7ff', 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + p.w / 3, p.y - 4); ctx.lineTo(p.x + p.w / 3, p.y + p.h + 4);
      ctx.moveTo(p.x + (p.w * 2) / 3, p.y - 4); ctx.lineTo(p.x + (p.w * 2) / 3, p.y + p.h + 4);
      ctx.stroke();
    }
  }

  drawNatureDetails(ctx, isl);

  if (!unlocked) {
    fillRound(ctx, x + w / 2 - 78, y + h / 2 - 20, 156, 40, 10, 'rgba(40, 28, 18, 0.78)');
    strokeRound(ctx, x + w / 2 - 78, y + h / 2 - 20, 156, 40, 10, '#c99b5b', 2);
    drawLabel(ctx, `🔒 ${isl.name}`, x + w / 2, y + h / 2 + 5, '#fff6e0', 14);
  }
}

export function drawBridge(ctx, br) {
  const { x, y, w, h, orientation, unlocked, price } = br;
  ctx.fillStyle = 'rgba(22, 48, 76, 0.38)'; ctx.fillRect(x, y + 7, w, h);
  ctx.fillStyle = unlocked ? '#a96f3e' : '#786250'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#855228';
  if (orientation === 'horizontal') {
    for (let px = x + 12; px < x + w - 6; px += 16) ctx.fillRect(px, y + 4, 3, h - 8);
    ctx.fillStyle = '#6b4120';
    ctx.fillRect(x, y, w, 5); ctx.fillRect(x, y + h - 5, w, 5);
  } else {
    for (let py = y + 12; py < y + h - 6; py += 16) ctx.fillRect(x + 4, py, w - 8, 3);
    ctx.fillStyle = '#6b4120';
    ctx.fillRect(x, y, 5, h); ctx.fillRect(x + w - 5, y, 5, h);
  }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4; ctx.strokeRect(x, y, w, h);

  if (!unlocked) {
    fillRound(ctx, x + w / 2 - 44, y + h / 2 - 16, 88, 32, 8, 'rgba(58, 38, 24, 0.94)');
    strokeRound(ctx, x + w / 2 - 44, y + h / 2 - 16, 88, 32, 8, '#e9c46a', 2);
    drawLabel(ctx, `🔒 ${price} €`, x + w / 2, y + h / 2 + 5, '#fff6e0', 12);
  }
}

export function drawPayrollBoard(ctx, pad, payrollCost) {
  fillRound(ctx, pad.x + 2, pad.y + 4, pad.w, pad.h, 10, 'rgba(0,0,0,0.22)');
  fillRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, 'rgba(68, 46, 28, 0.92)');
  strokeRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, '#e9c46a', 2.5);
  drawLabel(ctx, '💼 Bilan', pad.x + pad.w / 2, pad.y + 20, '#fff6e0', 11);
  drawLabel(ctx, `${payrollCost} €/paie`, pad.x + pad.w / 2, pad.y + 38, '#ffd166', 10);
}

export function drawPad(ctx, pad, time) {
  const remaining = Math.max(0, pad.price - pad.paid);
  const ratio = pad.price > 0 ? pad.paid / pad.price : 0;
  const glow = Math.sin(time * 3.5) > 0;
  const isRepair = pad.type === 'repair';

  fillRound(ctx, pad.x + 2, pad.y + 3, pad.w, pad.h, 10, 'rgba(0,0,0,0.2)');
  fillRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, isRepair ? 'rgba(130, 42, 24, 0.92)' : 'rgba(54, 34, 20, 0.9)');
  if (ratio > 0) fillRound(ctx, pad.x + 3, pad.y + 3, (pad.w - 6) * ratio, pad.h - 6, 8, 'rgba(120, 198, 90, 0.58)');
  strokeRound(ctx, pad.x, pad.y, pad.w, pad.h, 10, isRepair ? '#ff9f43' : (glow ? '#f4d378' : '#c99b5b'), 2.5);

  const suffix = pad.repeatable && pad.type !== 'forestTool' && pad.level > 0 ? ` (N${pad.level + 1})` : '';
  const prefix = isRepair ? '🔧 ' : pad.type === 'forestTool' ? '🪓 ' : '';
  const compact = pad.h <= 40;
  drawLabel(ctx, `${prefix}${pad.label}${suffix}`, pad.x + pad.w / 2, pad.y + (compact ? 14 : 18), '#fff6e0', compact ? 9 : 9.5);
  drawLabel(ctx, `${remaining} €`, pad.x + pad.w / 2, pad.y + (compact ? 26 : 34), '#ffe082', compact ? 10.5 : 11.5);
  fillRound(ctx, pad.x + 8, pad.y + pad.h - 8, pad.w - 16, 4, 2, 'rgba(255,255,255,0.2)');
  if (ratio > 0) {
    fillRound(ctx, pad.x + 8, pad.y + pad.h - 8, (pad.w - 16) * ratio, 4, 2, '#7dff7d');
  } else if (pad.holdTimer > 0) {
    const holdRatio = Math.min(1, pad.holdTimer / 0.22);
    fillRound(ctx, pad.x + 8, pad.y + pad.h - 8, (pad.w - 16) * holdRatio, 4, 2, '#ffe082');
  }
}

export function drawMachineFloor(ctx, m) {
  if (!m.unlocked) return;
  const iz = m.inputZone;
  fillRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, 'rgba(233, 196, 106, 0.3)');
  strokeRound(ctx, iz.x, iz.y, iz.w, iz.h, 10, '#e9c46a', 2);
  drawLabel(ctx, `${SHORT_LABELS[m.inputItem] || ''} ${m.input.length}/${m.maxInput}`, iz.x + iz.w / 2, iz.y + iz.h - 5, '#fff6e0', 8.5);
  for (let i = 0; i < Math.min(m.input.length, 4); i++) drawItemSprite(ctx, m.inputItem, iz.x + iz.w / 2, iz.y + 24 - i * 5, 0.74);

  const oz = m.outputZone;
  fillRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, 'rgba(217, 138, 60, 0.3)');
  strokeRound(ctx, oz.x, oz.y, oz.w, oz.h, 10, '#f4b976', 2);
  drawLabel(ctx, `${SHORT_LABELS[m.outputItem] || ''} ${m.output.length}/${m.maxOutput}`, oz.x + oz.w / 2, oz.y + oz.h - 5, '#fff6e0', 8.5);
  for (let i = 0; i < Math.min(m.output.length, 8); i++) drawItemSprite(ctx, m.outputItem, oz.x + 17 + (i % 2) * 20, oz.y + 24 - Math.floor(i / 2) * 5, 0.72);
}

export function drawRegisterFloor(ctx, reg) {
  const sz = reg.standZone;
  fillRound(ctx, sz.x, sz.y, sz.w, sz.h, 10, 'rgba(130, 214, 130, 0.28)');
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
  fillRound(ctx, pile.x, pile.y, pile.w, pile.h, 10, 'rgba(92, 184, 92, 0.22)');
  strokeRound(ctx, pile.x, pile.y, pile.w, pile.h, 10, '#6dc96d', 2);
  if (pile.amount <= 0) return;
  const stacks = Math.min(8, Math.max(1, Math.ceil(pile.amount / 30)));
  const pulse = Math.sin(time * 4) * 0.5;
  for (let i = 0; i < stacks; i++) {
    const bx = pile.x + 10 + (i % 2) * 14;
    const by = pile.y + 28 - Math.floor(i / 2) * 5 + pulse;
    fillRound(ctx, bx, by, 19, 10, 3, '#4caf50');
    strokeRound(ctx, bx, by, 19, 10, 3, '#256029', 1.5);
    ctx.fillStyle = '#e9c46a'; ctx.fillRect(bx + 7.5, by + 1, 4, 8);
  }
  fillRound(ctx, pile.x + 3, pile.y + pile.h - 15, pile.w - 6, 13, 4, 'rgba(34, 58, 34, 0.9)');
  drawLabel(ctx, `${pile.amount} €`, pile.x + pile.w / 2, pile.y + pile.h - 5, '#b9ffb9', 9.5);
}

export function drawTruckZone(ctx, tz) {
  if (!tz.unlocked) return;
  const bay = tz.bay;
  fillRound(ctx, bay.x, bay.y, bay.w, bay.h, 8, '#666b70');
  strokeRound(ctx, bay.x, bay.y, bay.w, bay.h, 8, OUTLINE, 2);
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(bay.x + 6, bay.y + 8, 3, bay.h - 16);
  ctx.fillRect(bay.x + bay.w - 9, bay.y + 8, 3, bay.h - 16);

  const dz = tz.dockZone;
  fillRound(ctx, dz.x, dz.y, dz.w, dz.h, 10, 'rgba(90, 160, 214, 0.3)');
  strokeRound(ctx, dz.x, dz.y, dz.w, dz.h, 10, '#8cc8f5', 2.5);
  drawLabel(ctx, `${SHORT_LABELS[tz.itemId] || 'LOT'} ${tz.dockStock.length}/${tz.maxDock}`, dz.x + dz.w / 2, dz.y + dz.h - 5, '#fff6e0', 8.5);
  for (let i = 0; i < tz.dockStock.length; i++) drawItemSprite(ctx, tz.itemId, dz.x + 14 + (i % 3) * 13, dz.y + 24 - Math.floor(i / 3) * 6, 0.7);
}
