import {
  fillRound, strokeRound, drawCircle, drawLabel,
  drawItemSprite, drawDurabilityBar, drawSmoke
} from './spritePrimitives.js';

const OUTLINE = '#3a2618';

function drawShadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(28, 20, 12, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWheatPlant(ctx, plant, time) {
  const { x, y, growth } = plant;
  ctx.save(); ctx.translate(x, y);
  if (growth < 0.35) { ctx.fillStyle = '#68a842'; ctx.fillRect(-6, -3, 3, 6); ctx.fillRect(2, -4, 3, 7); }
  else if (growth < 1) {
    const h = 8 + growth * 10; ctx.fillStyle = '#9ec947';
    for (let i = -1; i <= 1; i++) ctx.fillRect(i * 6 - 2, -h + 4, 4, h);
  } else {
    const sway = Math.sin(time * 3 + x * 0.1) * 2;
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#c9972b'; ctx.fillRect(i * 6 - 1.5, -14, 3, 18);
      fillRound(ctx, i * 6 + sway * 0.6 - 3.5, -21, 7, 10, 3, '#f4cc52');
      strokeRound(ctx, i * 6 + sway * 0.6 - 3.5, -21, 7, 10, 3, '#9e7018', 1);
    }
  }
  ctx.restore();
}

export function drawZoneNode(ctx, node, time) {
  const { x, y, growth, kind } = node;
  ctx.save(); ctx.translate(x, y);
  drawShadow(ctx, 0, 6, 13, 5);
  if (kind === 'apple_tree') {
    fillRound(ctx, -4, -6, 8, 14, 2, '#7d4e2a');
    strokeRound(ctx, -4, -6, 8, 14, 2, OUTLINE, 1.3);
    drawCircle(ctx, 0, -14, 15, '#468f3b');
    drawCircle(ctx, -5, -17, 10, '#62b34f');
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -14, 15, 0, Math.PI * 2); ctx.stroke();
    if (growth >= 1) {
      drawCircle(ctx, -6, -13, 3.5, '#e0483e');
      drawCircle(ctx, 6, -15, 3.5, '#e0483e');
      drawCircle(ctx, 1, -8, 3.5, '#e0483e');
    }
  } else if (kind === 'forest_tree') {
    fillRound(ctx, -5, -3, 10, 10, 2, '#7d4e2a');
    strokeRound(ctx, -5, -3, 10, 10, 2, OUTLINE, 1.4);
    if (growth >= 1) {
      const sway = Math.sin(time * 2 + x) * 1.5;
      drawCircle(ctx, sway, -14, 16, '#2b6633');
      drawCircle(ctx, sway - 4, -22, 12, '#3d8746');
      drawCircle(ctx, sway - 6, -24, 6, '#56a85a');
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(sway, -14, 16, 0, Math.PI * 2); ctx.stroke();
    } else {
      drawCircle(ctx, 0, -2, 5, '#d6ac80');
      drawCircle(ctx, 0, -2, 2.2, '#a37548');
    }
  } else if (kind === 'beehive') {
    fillRound(ctx, -11, -14, 22, 20, 5, '#e8b339');
    strokeRound(ctx, -11, -14, 22, 20, 5, OUTLINE, 2);
    ctx.fillStyle = '#c48d1a'; ctx.fillRect(-9, -8, 18, 2); ctx.fillRect(-9, -3, 18, 2);
    ctx.fillStyle = '#4a3008'; ctx.fillRect(-3, 0, 6, 5);
    if (growth >= 1) {
      const bx = Math.sin(time * 6 + x) * 12;
      drawCircle(ctx, bx, -18 + Math.cos(time * 5) * 4, 2.5, '#ffe066');
      drawCircle(ctx, -bx * 0.7, -21, 2.2, '#2c1e14');
    }
  } else if (kind === 'strawberry') {
    drawCircle(ctx, 0, -2, 10, '#44913d');
    drawCircle(ctx, -3, -4, 6, '#5cb550');
    if (growth >= 1) {
      drawCircle(ctx, -4, -3, 3, '#e63956');
      drawCircle(ctx, 4, -1, 3, '#e63956');
      drawCircle(ctx, 0, -7, 3, '#e63956');
    }
  }
  ctx.restore();
}

export function drawCow(ctx, cow, time) {
  const bob = Math.sin(time * 3.2 + cow.x * 0.05) * 1.4;
  ctx.save(); ctx.translate(cow.x, cow.y); ctx.scale(cow.facing, 1);
  drawShadow(ctx, 0, 6, 15, 6);
  ctx.fillStyle = '#4a3c34'; ctx.fillRect(-10, 0, 4, 6); ctx.fillRect(5, 0, 4, 6);
  fillRound(ctx, -14, -12 + bob, 26, 16, 7, '#f8f8f5');
  strokeRound(ctx, -14, -12 + bob, 26, 16, 7, OUTLINE, 1.8);
  drawCircle(ctx, -4, -6 + bob, 4, '#3a3532'); drawCircle(ctx, 5, -3 + bob, 3.2, '#3a3532');
  fillRound(ctx, 9, -15 + bob, 11, 11, 4, '#f8f8f5');
  strokeRound(ctx, 9, -15 + bob, 11, 11, 4, OUTLINE, 1.6);
  fillRound(ctx, 13, -9 + bob, 8, 6, 3, '#f3b6c0');
  drawCircle(ctx, 14, -12 + bob, 1.4, '#222');
  ctx.restore();
}

export function drawZoneAnimal(ctx, a, time) {
  const bob = Math.sin(time * 4.2 + a.x) * 1.4;
  ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.facing, 1);
  drawShadow(ctx, 0, 5, 10, 4.5);
  if (a.kind === 'hen') {
    fillRound(ctx, -8, -8 + bob, 15, 11, 5, '#fff8eb');
    strokeRound(ctx, -8, -8 + bob, 15, 11, 5, OUTLINE, 1.6);
    drawCircle(ctx, 6, -10 + bob, 4.5, '#fff8eb');
    ctx.fillStyle = '#e0483e'; ctx.fillRect(5, -16 + bob, 4, 3);
    ctx.fillStyle = '#f2b632'; ctx.fillRect(9, -10 + bob, 4, 2.5);
  } else {
    drawCircle(ctx, -4, -6 + bob, 8, '#f7f5f0');
    drawCircle(ctx, 4, -6 + bob, 8, '#ffffff');
    drawCircle(ctx, 0, -10 + bob, 7.5, '#f7f5f0');
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -7 + bob, 10.5, 0, Math.PI * 2); ctx.stroke();
    drawCircle(ctx, 9, -7 + bob, 5, '#423b35');
    drawCircle(ctx, 11, -8 + bob, 1.2, '#fff');
  }
  ctx.restore();
}

export function drawGroundDrop(ctx, drop, itemId) {
  drawShadow(ctx, drop.x, drop.y + 6, 7, 3.5);
  drawItemSprite(ctx, itemId, drop.x, drop.y, 0.9);
}

export const drawMilkCan = (ctx, can) => drawGroundDrop(ctx, can, 'milk');

const ROOF_COLORS = {
  mill: ['#b94e3c', '#782c20'], pack: ['#3b82c4', '#23517d'], bottle: ['#4ba3a8', '#2a6669'],
  cheese: ['#e0a726', '#94680d'], coop: ['#d97b43', '#8c441c'], orchard: ['#65a844', '#396923'],
  forest: ['#8c5432', '#522c14'], river: ['#4a82b5', '#274d70'], honey: ['#e8ad25', '#96680c'],
  loom: ['#8d61c7', '#533180'], jam: ['#cc3b5b', '#7d1b31']
};

export function drawMachine(ctx, m, time) {
  if (!m.unlocked) return;
  const { x, y, w, h } = m.body;
  const [roof, roofEdge] = ROOF_COLORS[m.kind] || ROOF_COLORS.mill;

  fillRound(ctx, x + 5, y + 9, w, h, 12, 'rgba(28, 20, 12, 0.28)');
  // Cheminée briques
  fillRound(ctx, x + w - 18, y - 16, 12, 16, 3, '#8f4738');
  strokeRound(ctx, x + w - 18, y - 16, 12, 16, 3, OUTLINE, 1.8);
  // Corps bâtiment
  fillRound(ctx, x, y, w, h, 12, '#decbb0');
  strokeRound(ctx, x, y, w, h, 12, OUTLINE, 2.6);
  // Toit en tuiles texturé
  fillRound(ctx, x - 5, y - 7, w + 10, 25, 10, roof);
  ctx.fillStyle = roofEdge;
  ctx.fillRect(x - 1, y + 4, w + 2, 2.5);
  ctx.fillRect(x - 1, y + 11, w + 2, 2.5);
  strokeRound(ctx, x - 5, y - 7, w + 10, 25, 10, OUTLINE, 2.4);

  const doorColor = m.durability <= 0 ? '#3a2d28' : (m.processing ? '#ff9d3b' : '#5e432c');
  fillRound(ctx, x + w / 2 - 11, y + h - 24, 22, 24, 6, doorColor);
  strokeRound(ctx, x + w / 2 - 11, y + h - 24, 22, 24, 6, OUTLINE, 2);

  if (m.kind === 'mill') {
    ctx.save(); ctx.translate(x + w / 2, y + 36); ctx.rotate(m.bladeAngle);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      fillRound(ctx, -3, 2, 6, 25, 2, '#f5e6c8');
      strokeRound(ctx, -3, 2, 6, 25, 2, OUTLINE, 1.5);
    }
    drawCircle(ctx, 0, 0, 5, '#6b4120'); ctx.restore();
  } else {
    drawItemSprite(ctx, m.outputItem, x + w / 2, y + 33, 1.08);
  }

  drawDurabilityBar(ctx, x + 8, y + h - 10, w - 16, m.durability);
  if (m.durability < 30) {
    drawCircle(ctx, x + w - 10, y + 6, 5, m.durability <= 0 ? '#e53e3e' : (Math.sin(time * 8) > 0 ? '#ff9f43' : '#c05621'));
    drawSmoke(ctx, x + w - 12, y - 16, time, m.durability <= 0);
  }
  if (m.durability <= 0) drawLabel(ctx, 'PANNE !', x + w / 2, y - 12, '#ff6b6b', 11);
  if (m.processing && m.durability > 0) {
    const bw = 56, bx = x + (w - bw) / 2, by = y - 18;
    fillRound(ctx, bx, by, bw, 9, 4, 'rgba(42, 28, 18, 0.88)');
    fillRound(ctx, bx + 2, by + 2, Math.max(4, (bw - 4) * m.progress), 5, 2.5, '#f2c94c');
  }
}

export function drawRegister(ctx, reg) {
  const c = reg.counter;
  fillRound(ctx, c.x + 3, c.y + 5, c.w, c.h, 6, 'rgba(28, 20, 12, 0.28)');
  fillRound(ctx, c.x, c.y, c.w, c.h, 6, '#a96f3e');
  strokeRound(ctx, c.x, c.y, c.w, c.h, 6, OUTLINE, 2.4);
  fillRound(ctx, c.x + Math.min(5, c.w / 4), c.y + Math.min(18, c.h / 4), 16, 14, 4, '#d4a84b');
  strokeRound(ctx, c.x + Math.min(5, c.w / 4), c.y + Math.min(18, c.h / 4), 16, 14, 4, OUTLINE, 1.4);
  for (let i = 0; i < Math.min(reg.stock.length, 4); i++) {
    drawItemSprite(ctx, reg.stock[i], c.x + c.w / 2, c.y + c.h - 10 - i * 6, 0.7);
  }
}

function drawBoots(ctx, walkTimer, moving) {
  const step = moving ? Math.sin(walkTimer) * 3 : 0;
  fillRound(ctx, -7, -1 + step, 6, 5, 2, '#4a2f1d');
  fillRound(ctx, 1, -1 - step, 6, 5, 2, '#4a2f1d');
}

export function drawCustomer(ctx, c) {
  const moving = c.state !== 'waiting';
  const bob = moving ? Math.abs(Math.sin(c.walkTimer)) * 3.5 : 0;
  ctx.save(); ctx.translate(c.x, c.y);
  drawShadow(ctx, 0, 4, 12, 5.5);
  drawBoots(ctx, c.walkTimer, moving);
  fillRound(ctx, -9, -18 - bob, 18, 16, 5, c.shirt);
  strokeRound(ctx, -9, -18 - bob, 18, 16, 5, OUTLINE, 1.7);
  drawCircle(ctx, 0, -24 - bob, 9, '#f5cba7');
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -24 - bob, 9, 0, Math.PI * 2); ctx.stroke();
  fillRound(ctx, -9, -33 - bob, 18, 7, 4, c.hair);
  drawCircle(ctx, -3, -24 - bob, 1.2, '#2c1e14'); drawCircle(ctx, 3, -24 - bob, 1.2, '#2c1e14');

  const ratio = c.patience / c.maxPatience;
  const border = c.angry || ratio < 0.28 ? '#e53e3e' : (ratio < 0.58 ? '#ed8936' : OUTLINE);
  fillRound(ctx, -14, -56 - bob, 28, 19, 6, 'rgba(255, 250, 240, 0.96)');
  strokeRound(ctx, -14, -56 - bob, 28, 19, 6, border, 1.8);
  if (c.happy) drawLabel(ctx, '♥', 0, -42 - bob, '#38a169', 12);
  else if (c.angry) drawLabel(ctx, '😠', 0, -42 - bob, '#e53e3e', 11);
  else {
    drawItemSprite(ctx, c.wantItem || 'bread', 0, -46 - bob, 0.7);
    if (ratio < 0.58) fillRound(ctx, -10, -61 - bob, 20 * Math.max(0.1, ratio), 3, 1.5, border);
  }
  ctx.restore();
}

export function drawEmployee(ctx, emp) {
  const moving = emp.role !== 'cashier' && !emp.paused;
  const bob = moving ? Math.abs(Math.sin(emp.walkTimer)) * 3 : 0;
  ctx.save(); ctx.translate(emp.x, emp.y);
  drawShadow(ctx, 0, 4, 12, 5.5);
  drawBoots(ctx, emp.walkTimer, moving);
  fillRound(ctx, -9, -18 - bob, 18, 16, 5, emp.shirt);
  strokeRound(ctx, -9, -18 - bob, 18, 16, 5, OUTLINE, 1.7);
  drawCircle(ctx, 0, -24 - bob, 8.5, '#f5cba7');
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -24 - bob, 8.5, 0, Math.PI * 2); ctx.stroke();
  if (emp.role === 'cheesemaker') {
    fillRound(ctx, -8, -38 - bob, 16, 10, 4, '#fff'); strokeRound(ctx, -8, -38 - bob, 16, 10, 4, OUTLINE, 1.4);
  } else if (emp.role === 'mechanic') {
    // Casque de maintenance jaune + clé à molette
    fillRound(ctx, -10, -34 - bob, 20, 7, 4, '#f6c343');
    strokeRound(ctx, -10, -34 - bob, 20, 7, 4, OUTLINE, 1.4);
    fillRound(ctx, 9, -16 - bob, 4, 10, 1.5, '#cbd5e0');
    strokeRound(ctx, 9, -16 - bob, 4, 10, 1.5, OUTLINE, 1.1);
  } else if (emp.role === 'collector') {
    // Casquette dorée + sacoche d'argent
    fillRound(ctx, -9, -33 - bob, 18, 6, 3, '#d4a017');
    strokeRound(ctx, -9, -33 - bob, 18, 6, 3, OUTLINE, 1.4);
    fillRound(ctx, 7, -14 - bob, 8, 8, 2.5, '#e9c46a');
    strokeRound(ctx, 7, -14 - bob, 8, 8, 2.5, OUTLINE, 1.2);
  } else {
    fillRound(ctx, -9, -33 - bob, 18, 6, 3, emp.role === 'cashier' ? '#2f855a' : '#2c5282');
    strokeRound(ctx, -9, -33 - bob, 18, 6, 3, OUTLINE, 1.4);
  }
  for (let i = 0; i < emp.stack.length; i++) drawItemSprite(ctx, emp.stack[i], -12, -16 - i * 7 - bob, 0.8);
  if (emp.paused) drawLabel(ctx, '⏸', 0, -40, '#ffd166', 12);
  ctx.restore();
}

export function drawTruck(ctx, tz) {
  if (!tz.unlocked || tz.truck.state === 'away') return;
  const tr = tz.truck;
  ctx.save(); ctx.translate(tr.x, tr.y);
  fillRound(ctx, -20, -44, 42, 88, 8, 'rgba(28, 20, 12, 0.28)');
  fillRound(ctx, -18, -16, 36, 58, 6, '#f6f1e3');
  strokeRound(ctx, -18, -16, 36, 58, 6, OUTLINE, 2.2);
  drawItemSprite(ctx, tz.itemId || 'milk_bottle', 0, 12, 1.2);
  fillRound(ctx, -16, -44, 32, 28, 7, '#3f8f5c');
  strokeRound(ctx, -16, -44, 32, 28, 7, OUTLINE, 2.2);
  fillRound(ctx, -11, -38, 22, 10, 3, '#a8dcfa');
  ctx.restore();
}

export function drawHarvester(ctx, hv, time) {
  if (!hv?.active) return;
  ctx.save(); ctx.translate(hv.x, hv.y); ctx.rotate(hv.angle);
  fillRound(ctx, -24, -15, 48, 30, 6, '#f0a224');
  strokeRound(ctx, -24, -15, 48, 30, 6, OUTLINE, 2.2);
  fillRound(ctx, 6, -11, 14, 22, 4, '#2f3e46');
  drawCircle(ctx, 26, 0, 8, Math.sin(time * 24) > 0 ? '#d9e3ea' : '#9eb1bf');
  for (let i = 0; i < Math.min(hv.stack.length, 4); i++) drawItemSprite(ctx, 'wood', -12, -8 + i * 5, 0.7);
  ctx.restore();
}

export function drawPlayer(ctx, p, forestToolLevel = 1, currentZone = '') {
  const bob = p.isMoving ? Math.abs(Math.sin(p.walkTimer)) * 4 : 0;
  ctx.save(); ctx.translate(p.x, p.y);
  drawShadow(ctx, 0, 5, 14, 6.5);
  drawBoots(ctx, p.walkTimer, p.isMoving);
  fillRound(ctx, -10, -20 - bob, 20, 14, 5, '#e85d4a');
  fillRound(ctx, -10, -11 - bob, 20, 12, 4, '#3d6cb9');
  strokeRound(ctx, -10, -20 - bob, 20, 21, 5, OUTLINE, 1.8);
  drawCircle(ctx, 0, -26 - bob, 10, '#f5cba7');
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(0, -26 - bob, 10, 0, Math.PI * 2); ctx.stroke();
  drawCircle(ctx, -3.2, -26 - bob, 1.3, '#2c1e14'); drawCircle(ctx, 3.2, -26 - bob, 1.3, '#2c1e14');
  drawCircle(ctx, -6, -24 - bob, 1.6, 'rgba(232, 93, 74, 0.35)'); drawCircle(ctx, 6, -24 - bob, 1.6, 'rgba(232, 93, 74, 0.35)');

  // Chapeau de paille avec contour doux
  ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(0, -32 - bob, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6; ctx.stroke();
  fillRound(ctx, -8, -39 - bob, 16, 7, 2, '#e9c46a');
  strokeRound(ctx, -8, -39 - bob, 16, 7, 2, OUTLINE, 1.5);
  ctx.fillStyle = '#c84b31'; ctx.fillRect(-7, -34 - bob, 14, 3);

  if (currentZone === 'Îlot Forêt' || p.chopProgress > 0) {
    const toolColor = forestToolLevel === 1 ? '#b0bec5' : forestToolLevel === 2 ? '#cfd8dc' : forestToolLevel === 3 ? '#e65100' : '#00b0ff';
    fillRound(ctx, 10, -18 - bob, 10, 5, 2, toolColor);
    strokeRound(ctx, 10, -18 - bob, 10, 5, 2, OUTLINE, 1.2);
    ctx.fillStyle = '#6d4c41'; ctx.fillRect(8, -14 - bob, 4, 9);
  }

  const act = p.chopProgress || p.fishProgress || 0;
  if (act > 0) {
    fillRound(ctx, -18, -50 - bob, 36, 6, 3, 'rgba(30,20,12,0.88)');
    fillRound(ctx, -16, -48.5 - bob, 32 * act, 3, 1.5, p.fishProgress ? '#7cc4f0' : '#ffd166');
  }

  if (p.stack.length > 0) {
    const backX = p.facing === 'right' ? -14 : p.facing === 'left' ? 14 : 0;
    const baseY = p.facing === 'left' || p.facing === 'right' ? -16 : -45;
    for (let i = 0; i < p.stack.length; i++) drawItemSprite(ctx, p.stack[i], backX, baseY - i * 7 - bob, 0.9);
  }
  ctx.restore();
}

export function drawFloatingText(ctx, fx) {
  ctx.save(); ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(42, 26, 14, 0.92)';
  ctx.strokeText(fx.text, fx.x, fx.y);
  ctx.fillStyle = fx.color; ctx.fillText(fx.text, fx.x, fx.y);
  ctx.restore();
}
