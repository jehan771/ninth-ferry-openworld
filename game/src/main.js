// main.js — boot and game loop for The Ninth Ferry: builds the archipelago, spawns
// Wren and the ferry at Port Saffron, runs update/render at display rate, cycles
// day and weather, and stages deterministic ?scene=cover|map|ferry|quest moments
// (real game state, frozen clock) so screenshots show the actual running game.
'use strict';
var NF = window.NF;

NF.createGameState = function createGameState() {
  var saffron = NF.islandById('saffron'), dock = NF.dockPoint(saffron);
  var game = {
    time: 0, dayPhase: 0.36, weather: 'breeze', weatherTimer: 26, windAngle: 0.7,
    decor: NF.buildWorldDecor(),
    player: NF.createCourier(dock.x - 95, dock.y + 30),
    ferry: NF.createFerryBoat(dock.x + 55, dock.y - 18),
    input: NF.createInputState(),
    camera: { x: dock.x - 160, y: dock.y, zoom: 1.0 },
    quest: null, toast: null, lastDelivery: null,
    chartOpen: false, helpOpen: false, minimapRect: null, frozen: false
  };
  game.ferry.angle = -0.55;
  NF.startDeliveryQuest(game, 0);
  game.toast = { text: 'Welcome to Port Saffron — collect the glass bells at Saffron Market (gold ring, west)', at: 0 };
  return game;
};

// Deterministic screenshot staging: same systems, posed at telling moments.
NF.stageScene = function stageScene(game, scene) {
  if (!scene) return;
  game.frozen = true;
  game.time = 42;
  var p = game.player, f = game.ferry;
  function discover(ids) {
    ids.forEach(function mark(id) { if (!p.discovered[id]) { p.discovered[id] = true; p.discoveredCount++; } });
  }
  if (scene === 'cover') {
    // On the Ninth Ferry Dock, cargo loaded, route charted to Bellhaven Tower:
    // courier + boat + two islands + named landmarks + minimap route in one frame.
    NF.startDeliveryQuest(game, 0);
    game.quest.stage = 'deliver'; game.quest.routeKind = 'safe';
    game.quest.route = NF.routeWaypoints(game.quest.from, game.quest.to, 'safe');
    p.x = 920; p.y = 1370; p.facing = -0.6; p.carryingCargo = true;
    p.coins = 132; p.pearls = 7; p.deliveries = 2;
    f.x = 1012; f.y = 1322; f.angle = -0.72; f.cargoCrates = 3; f.sail = 0.85;
    discover(['saffron-market', 'ninth-dock', 'bell-dock']);
    game.camera = { x: 1075, y: 1215, zoom: 0.92 };
    game.dayPhase = 0.37; game.weather = 'breeze';
    game.toast = { text: 'Cargo aboard: crates of glass bells — press E to board and sail the safe channel to Bellhaven', at: game.time };
  } else if (scene === 'map') {
    NF.startDeliveryQuest(game, 1);
    game.quest.stage = 'deliver'; game.quest.routeKind = 'reef'; game.quest.bonus = 31;
    game.quest.route = NF.routeWaypoints(game.quest.from, game.quest.to, 'reef');
    p.x = 2080; p.y = 760; p.aboardFerry = true; p.coins = 214; p.pearls = 11; p.deliveries = 3;
    f.x = 2080; f.y = 760; f.angle = -0.45; f.cargoCrates = 3; f.sail = 1;
    discover(['saffron-market', 'ninth-dock', 'bell-tower', 'bell-dock', 'moth-shrine', 'sunken-wreck', 'glass-observatory']);
    game.chartOpen = true; game.dayPhase = 0.42; game.weather = 'calm';
    game.camera = { x: p.x, y: p.y, zoom: 0.92 };
  } else if (scene === 'ferry') {
    // Mid-crossing on the reef shortcut: wake astern, squall rain, Ember Cay ahead.
    NF.startDeliveryQuest(game, 1);
    game.quest.stage = 'deliver'; game.quest.routeKind = 'reef'; game.quest.bonus = 31;
    game.quest.route = NF.routeWaypoints(game.quest.from, game.quest.to, 'reef');
    p.x = 2160; p.y = 745; p.aboardFerry = true; p.carryingCargo = true;
    p.coins = 186; p.pearls = 9; p.deliveries = 2;
    f.x = 2160; f.y = 745; f.angle = -0.42; f.speed = 245; f.cargoCrates = 3; f.sail = 1;
    for (var i = 0; i < 26; i++)
      f.wake.push({ x: f.x - Math.cos(f.angle) * (36 + i * 17), y: f.y - Math.sin(f.angle) * (36 + i * 17) + Math.sin(i) * 5, life: 1 - i / 30, angle: f.angle });
    discover(['saffron-market', 'ninth-dock', 'bell-tower', 'bell-dock', 'sunken-wreck']);
    game.camera = { x: 2300, y: 730, zoom: 0.85 };
    game.dayPhase = 0.58; game.weather = 'squall';
    game.toast = { text: 'Reef shortcut in a squall — wind pushes the ferry sideways, rocks ahead!', at: game.time };
  } else if (scene === 'quest') {
    // The hand-over at Bellhaven Tower: banner, recipient, next route choice open.
    NF.startDeliveryQuest(game, 1);
    game.quest.stage = 'choose-route';
    p.x = 1518; p.y = 952; p.facing = -0.4; p.carryingCargo = true;
    p.coins = 228; p.pearls = 8; p.deliveries = 3;
    var bellDock = NF.dockPoint(NF.islandById('bellhaven'));
    f.x = bellDock.x - 30; f.y = bellDock.y + 26; f.angle = 2.7; f.cargoCrates = 3; f.sail = 0.3;
    discover(['saffron-market', 'ninth-dock', 'bell-tower', 'bell-dock']);
    game.lastDelivery = { title: 'Glass Bells for Bellhaven', pay: 72, at: game.time, place: 'Bellhaven Tower' };
    game.camera = { x: 1470, y: 1000, zoom: 0.98 };
    game.dayPhase = 0.66; game.weather = 'calm'; // golden dusk
    game.toast = { text: '', at: -99 };
  }
};

NF.updateGame = function updateGame(game, dt) {
  game.time += dt;
  game.dayPhase = (game.dayPhase + dt / 260) % 1; // a full day every ~4.3 minutes
  game.weatherTimer -= dt;
  if (game.weatherTimer <= 0) {
    var cycle = ['calm', 'breeze', 'calm', 'squall', 'breeze'];
    game.weather = cycle[Math.floor(game.time / 37) % cycle.length];
    game.windAngle = 0.7 + Math.sin(game.time * 0.05) * 1.4;
    game.weatherTimer = 30;
    if (game.weather === 'squall') NF.showToast(game, '🌧 A squall rolls over the archipelago — mind the sideways push at sea');
  }
  if (!game.chartOpen) {
    if (game.player.aboardFerry) NF.updateFerrySailing(game, dt);
    else NF.updateCourierOnFoot(game, dt);
    NF.updateDeliveryQuest(game);
    NF.checkDiscoveriesAndPickups(game);
  }
  game.decor.npcs.forEach(function wanderVillager(npc) {
    npc.x = npc.homeX + Math.sin(game.time * 0.22 + npc.phase) * 85;
    npc.y = npc.homeY + Math.cos(game.time * 0.17 + npc.phase * 1.3) * 55;
    if (NF.nearestIslandField(npc.x, npc.y).field > 0.92) { npc.x = npc.homeX; npc.y = npc.homeY; }
  });
  var targetZoom = game.player.aboardFerry ? 0.9 : 1.04;
  var lead = game.player.aboardFerry ? 130 : 30;
  var tx = game.player.x + Math.cos(game.player.facing) * lead;
  var ty = game.player.y + Math.sin(game.player.facing) * lead;
  var ease = Math.min(1, dt * 3.2);
  game.camera.x += (tx - game.camera.x) * ease;
  game.camera.y += (ty - game.camera.y) * ease;
  game.camera.zoom += (targetZoom - game.camera.zoom) * ease;
};

NF.renderGame = function renderGame(ctx, game, viewW, viewH) {
  NF.drawSeaAndIslands(ctx, game, game.camera, viewW, viewH);
  NF.drawDecorAndLandmarks(ctx, game, game.camera, viewW, viewH);
  NF.drawIslandNames(ctx, game, game.camera, viewW, viewH);
  NF.drawFerryBoat(ctx, game, game.camera, viewW, viewH);
  NF.drawCourierAndEffects(ctx, game, game.camera, viewW, viewH);
  NF.drawHud(ctx, game, viewW, viewH);
  NF.drawMinimap(ctx, game, viewW);
  if (game.chartOpen) NF.drawFullChart(ctx, game, viewW, viewH);
};

(function bootTheNinthFerry() {
  var canvas = document.getElementById('sea-chart-canvas');
  var ctx = canvas.getContext('2d');
  var game = NF.createGameState();
  var scene = new URLSearchParams(window.location.search).get('scene');
  NF.stageScene(game, scene);
  NF.attachInputHandlers(game, canvas);
  function resizeCanvasToWindow() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvasToWindow);
  resizeCanvasToWindow();
  var lastStamp = performance.now();
  function frameLoop(stamp) {
    var dt = Math.min(0.05, (stamp - lastStamp) / 1000);
    lastStamp = stamp;
    if (!game.frozen) NF.updateGame(game, dt);
    NF.renderGame(ctx, game, canvas.width, canvas.height);
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);
  window.NF_GAME = game; // handy for debugging in the console
})();
