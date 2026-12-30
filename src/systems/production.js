// Gestion de la repousse du blé et de la transformation au Moulin
export function updateProduction(state, dt) {
  const wz = state.wheatZone;
  if (!wz) return;

  // Repousse progressive des plants de blé
  for (const plant of wz.plants) {
    if (plant.growth < 1) {
      plant.growth = Math.min(1, plant.growth + dt / plant.growthTime);
    }
  }

  // Transformation Blé -> Pain dans le Moulin
  const mill = wz.mill;
  const bladeSpeed = mill.processing ? 4.2 : 0.65;
  mill.bladeAngle = (mill.bladeAngle + dt * bladeSpeed) % (Math.PI * 2);

  if (!mill.processing) {
    if (mill.input.length > 0 && mill.output.length < mill.maxOutput) {
      mill.input.pop();
      mill.processing = true;
      mill.progress = 0;
    }
    return;
  }

  mill.progress += dt / mill.processDuration;
  if (mill.progress >= 1) {
    mill.output.push('bread');
    mill.processing = false;
    mill.progress = 0;

    // Enchaîne directement si du blé attend et que la sortie n'est pas pleine
    if (mill.input.length > 0 && mill.output.length < mill.maxOutput) {
      mill.input.pop();
      mill.processing = true;
    }
  }
}
