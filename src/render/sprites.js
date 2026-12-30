// Approche hybride : rendu cozy style Stardew Valley en Canvas 2D.
// Plus tard, tu pourras charger un tileset (ex: Sprout Lands) ici
// et remplacer ces fonctions sans toucher au reste du jeu.

export function drawWater(ctx, width, height, camera, time) {
  ctx.fillStyle = '#5b9bd5';
  ctx.fillRect(0, 0, width, height);

  // Petits reflets animés sur l'eau
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  const spacing = 80;
  const startX = -((camera.x % spacing) + spacing) % spacing;
  const startY = -((camera.y % spacing) + spacing) % spacing;

  for (let x = startX; x < width + spacing; x += spacing) {
    for (let y = startY; y < height + spacing; y += spacing) {
      const wave = Math.sin(time * 2 + (x + camera.x) * 0.02) * 5;
      ctx.fillRect(x + wave, y, 18, 4);
    }
  }
}

export function drawIsland(ctx, isl) {
  const { x, y, w, h, unlocked, theme } = isl;

  // Ombre / bordure de falaise dans l'eau
  ctx.fillStyle = '#3b6d9c';
  roundRect(ctx, x - 4, y + 8, w + 8, h + 10, 22);
  ctx.fill();

  // Terre / rivage
  ctx.fillStyle = '#b98b52';
  roundRect(ctx, x, y + 6, w, h, 18);
  ctx.fill();

  // Herbe principale
  ctx.fillStyle = unlocked ? '#78b856' : '#5f8556';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();

  // Bordure intérieure claire
  ctx.strokeStyle = unlocked ? '#91cc6b' : '#74966b';
  ctx.lineWidth = 4;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 15);
  ctx.stroke();

  // Décor spécifique par thème
  if (theme === 'central') {
    ctx.fillStyle = '#d4b483';
    roundRect(ctx, x + 90, y + 80, 140, 120, 14);
    ctx.fill();
  } else if (theme === 'wheat') {
    // Parcelle labourée pour le futur champ de blé (Jalon 2)
    ctx.fillStyle = '#b8834b';
    roundRect(ctx, x + 36, y + 40, 180, 150, 10);
    ctx.fill();
    ctx.fillStyle = '#9c6b3b';
    for (let r = 0; r < 5; r++) {
      ctx.fillRect(x + 48, y + 54 + r * 26, 156, 8);
    }
  }

  // Petites touffes d'herbe décoratives
  ctx.fillStyle = unlocked ? '#5e9c40' : '#4d6e46';
  for (let i = 0; i < 6; i++) {
    const gx = x + 28 + ((i * 73) % (w - 56));
    const gy = y + 28 + ((i * 59) % (h - 56));
    ctx.fillRect(gx, gy, 6, 4);
    ctx.fillRect(gx + 4, gy - 3, 4, 4);
  }

  // Étiquette d'îlot verrouillé
  if (!unlocked) {
    ctx.fillStyle = 'rgba(40, 28, 18, 0.72)';
    roundRect(ctx, x + w / 2 - 75, y + h / 2 - 20, 150, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🔒 ${isl.name}`, x + w / 2, y + h / 2 + 5);
  }
}

export function drawBridge(ctx, br) {
  const { x, y, w, h, orientation, unlocked, price } = br;

  // Ombre sous le pont
  ctx.fillStyle = 'rgba(30, 60, 90, 0.35)';
  ctx.fillRect(x, y + 6, w, h);

  // Planches en bois
  ctx.fillStyle = unlocked ? '#a96f3e' : '#7a6452';
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = '#6b4120';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  // Lattes du pont
  ctx.fillStyle = '#855228';
  if (orientation === 'horizontal') {
    for (let px = x + 12; px < x + w - 6; px += 16) {
      ctx.fillRect(px, y + 2, 3, h - 4);
    }
  } else {
    for (let py = y + 12; py < y + h - 6; py += 16) {
      ctx.fillRect(x + 2, py, w - 4, 3);
    }
  }

  // Barrière + prix si verrouillé
  if (!unlocked) {
    ctx.fillStyle = 'rgba(58, 38, 24, 0.92)';
    roundRect(ctx, x + w / 2 - 42, y + h / 2 - 16, 84, 32, 8);
    ctx.fill();
    ctx.strokeStyle = '#e9c46a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🔒 ${price} €`, x + w / 2, y + h / 2 + 5);
  }
}

export function drawPlayer(ctx, p) {
  const bob = p.isMoving ? Math.abs(Math.sin(p.walkTimer)) * 4 : 0;

  ctx.save();
  ctx.translate(p.x, p.y);

  // Ombre au sol
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corps (salopette bleue + chemise rouge)
  ctx.fillStyle = '#e85d4a';
  roundRect(ctx, -10, -20 - bob, 20, 14, 5);
  ctx.fill();
  ctx.fillStyle = '#3d6cb9';
  roundRect(ctx, -10, -11 - bob, 20, 12, 4);
  ctx.fill();

  // Tête
  ctx.fillStyle = '#f5cba7';
  ctx.beginPath();
  ctx.arc(0, -26 - bob, 10, 0, Math.PI * 2);
  ctx.fill();

  // Chapeau de paille style fermier
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(0, -32 - bob, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -39 - bob, 16, 7);
  ctx.fillStyle = '#c84b31';
  ctx.fillRect(-8, -34 - bob, 16, 3);

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
