# Instructions du projet — Ma Ferme Idle (PWA)

## Stack & Contraintes techniques
- **HTML5 / CSS3 / JavaScript natif (ES Modules)** uniquement.
- **Zéro outil de build** : pas de npm, Webpack, Vite, TypeScript ni framework (React, Vue, etc.). Le projet doit tourner directement sur GitHub Pages.
- **PWA** : à chaque nouveau fichier JS/CSS/asset créé, ajouter son chemin dans le tableau `ASSETS` de `sw.js` et incrémenter `CACHE_NAME` (ex. `ferme-idle-v2`).
- **Fichiers courts et modulaires** : garder chaque fichier sous ~250 lignes.

## Architecture des dossiers
- `src/main.js` : boucle de jeu (`requestAnimationFrame`) et initialisation.
- `src/state.js` : état global et sauvegarde/chargement `localStorage`.
- `src/input.js` : joystick virtuel (tactile/souris) + clavier (ZQSD/WASD/flèches).
- `src/data/` : données et équilibrage pur (`items.js`, `islands.js`, `upgrades.js`).
- `src/systems/` : 1 fichier par mécanique (`movement.js`, `stack.js`, `production.js`, `sales.js`, `workers.js`, `pads.js`).
- `src/render/` : affichage Canvas 2D (`camera.js`, `sprites.js`, `world.js`, `entities.js`, `ui.js`).

## Direction artistique (Approche hybride)
- Style **cozy inspiré de Stardew Valley**, vue du dessus.
- Tout le dessin doit passer par `src/render/sprites.js` pour pouvoir remplacer le dessin Canvas par un tileset pixel art (ex. Sprout Lands) plus tard sans toucher à la logique.
- Conserver `ctx.imageSmoothingEnabled = false`.

## Règles de gameplay clés
- **Carte en îlots** reliés par des ponts verrouillés payants (pas de brouillard).
- **Départ** : Îlot Central (améliorations joueur, bilan/paie) + Îlot Blé. Ensuite : Vaches (lait → packs/bouteilles + fromagerie avec PNJ qui piochent le lait), Poulailler, Verger, Forêt/Scierie (outils évolutifs), Rivière/Poisson, Abeilles, Moutons, Serre.
- **Pile mixte** sur le dos du joueur (chaque machine ne prélève que les objets qu'elle accepte).
- **Révélation progressive** : les pads d'achat au sol apparaissent au fur et à mesure.
- **Ateliers séparés** des zones de récolte, une caisse par zone + zone camions.
- **Économie & tension** : ouvriers/caissiers avec salaires périodiques, usure/réparation des machines, satisfaction clients qui réduit la clientèle jusqu'à un *game over* doux.
