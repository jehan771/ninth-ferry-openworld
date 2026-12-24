// world.js — the drowned archipelago of the Ninth Ferry: nine named islands, twelve
// discoverable landmarks, seeded forests/houses/reefs, and the land-vs-water tests
// that let the courier walk ashore and force the ferry to stay afloat.
'use strict';
var NF = window.NF = window.NF || {};

NF.WORLD = { width: 3600, height: 2400 };

// Each island: centre, radii, biome colours, and the dock where the ferry can land.
NF.ISLANDS = [
  { id: 'saffron',  name: 'Port Saffron',   x: 620,  y: 1500, rx: 430, ry: 300, grass: '#58a85c', dark: '#3f8a49', sand: '#ecd28f', dockAngle: -0.5 },
  { id: 'bellhaven',name: 'Bellhaven',      x: 1580, y: 980,  rx: 380, ry: 270, grass: '#6db56a', dark: '#4c9450', sand: '#f0d99a', dockAngle: 2.6 },
  { id: 'ember',    name: 'Ember Cay',      x: 2620, y: 620,  rx: 350, ry: 250, grass: '#c98d4e', dark: '#a96f38', sand: '#f2cf9b', dockAngle: 2.9 },
  { id: 'moth',     name: 'Mothwood',       x: 980,  y: 520,  rx: 330, ry: 240, grass: '#3e7d5a', dark: '#2c5f44', sand: '#e3cd8d', dockAngle: 0.9 },
  { id: 'glass',    name: 'Glasswater',     x: 2050, y: 1650, rx: 400, ry: 280, grass: '#7cc47f', dark: '#55a05e', sand: '#f4e2a8', dockAngle: -2.4 },
  { id: 'widow',    name: 'Widow Rock',     x: 3050, y: 1500, rx: 310, ry: 260, grass: '#8a9a6b', dark: '#68794d', sand: '#dcc491', dockAngle: 3.0 },
  { id: 'turtle',   name: 'Turtleback',     x: 1450, y: 2050, rx: 300, ry: 200, grass: '#5fb08a', dark: '#418a68', sand: '#eed9a0', dockAngle: -1.2 },
  { id: 'lantern',  name: 'Lantern Atoll',  x: 3200, y: 350,  rx: 260, ry: 180, grass: '#79bd7d', dark: '#579a5d', sand: '#f6e3ac', dockAngle: 2.4 },
  { id: 'salt',     name: 'Saltmarsh',      x: 380,  y: 350,  rx: 300, ry: 210, grass: '#93b46a', dark: '#718c4d', sand: '#e8d69c', dockAngle: 0.6 }
];

// Landmarks are the named places the judge/player can read on screen; walking or
// sailing close discovers them (+coins, chart stamp, toast).
NF.LANDMARKS = [
  { id: 'saffron-market', name: 'Saffron Market',   island: 'saffron',   x: 560,  y: 1420, kind: 'market',     blurb: 'Spice stalls & ferry tickets' },
  { id: 'ninth-dock',     name: 'Ninth Ferry Dock', island: 'saffron',   x: 905,  y: 1335, kind: 'dock',       blurb: 'Home berth of the Ninth Ferry' },
  { id: 'bell-tower',     name: 'Bellhaven Tower',  island: 'bellhaven', x: 1560, y: 900,  kind: 'tower',      blurb: 'Rings for every delivery' },
  { id: 'bell-dock',      name: 'Bellhaven Dock',   island: 'bellhaven', x: 1265, y: 1115, kind: 'dock',       blurb: 'Crates of glass bells' },
  { id: 'ember-forge',    name: 'Ember Forge',      island: 'ember',     x: 2600, y: 580,  kind: 'forge',      blurb: 'Anchors cast in volcanic sand' },
  { id: 'moth-shrine',    name: 'Mothwood Shrine',  island: 'moth',      x: 960,  y: 470,  kind: 'shrine',     blurb: 'Lanterns for drowned roads' },
  { id: 'glass-observatory', name: 'Glass Observatory', island: 'glass', x: 2080, y: 1560, kind: 'observatory', blurb: 'Charts tides & comets' },
  { id: 'widow-lighthouse', name: 'Widow Lighthouse', island: 'widow',   x: 3080, y: 1400, kind: 'lighthouse', blurb: 'Still lit for the ninth boat' },
  { id: 'turtle-spring',  name: 'Turtleback Spring', island: 'turtle',   x: 1450, y: 2000, kind: 'spring',     blurb: 'Warm water, sleepy turtles' },
  { id: 'lantern-festival', name: 'Lantern Festival Green', island: 'lantern', x: 3200, y: 330, kind: 'festival', blurb: 'A thousand paper moons' },
  { id: 'salt-windmill',  name: 'Saltmarsh Windmill', island: 'salt',    x: 380,  y: 320,  kind: 'windmill',   blurb: 'Grinds sea-salt & flour' },
  { id: 'sunken-wreck',   name: 'Sunken Galleon',   island: 'glass',     x: 1750, y: 1300, kind: 'wreck',      blurb: 'Reef shortcut runs past her' }
];

NF.islandById = function islandById(id) {
  for (var i = 0; i < NF.ISLANDS.length; i++) if (NF.ISLANDS[i].id === id) return NF.ISLANDS[i];
  return null;
};
NF.landmarkById = function landmarkById(id) {
  for (var i = 0; i < NF.LANDMARKS.length; i++) if (NF.LANDMARKS[i].id === id) return NF.LANDMARKS[i];
  return null;
};
// Normalised ellipse distance: <1 is land, 1..1.18 is beach/shallows, >1.18 open sea.
NF.islandField = function islandField(island, x, y) {
  var dx = (x - island.x) / island.rx, dy = (y - island.y) / island.ry;
  return Math.sqrt(dx * dx + dy * dy);
};
NF.nearestIslandField = function nearestIslandField(x, y) {
  var best = 99, who = null;
  for (var i = 0; i < NF.ISLANDS.length; i++) {
    var f = NF.islandField(NF.ISLANDS[i], x, y);
    if (f < best) { best = f; who = NF.ISLANDS[i]; }
  }
  return { field: best, island: who };
};
NF.isLand = function isLand(x, y) { return NF.nearestIslandField(x, y).field < 0.99; };
NF.isShallows = function isShallows(x, y) { var f = NF.nearestIslandField(x, y).field; return f >= 0.99 && f < 1.22; };
NF.dockPoint = function dockPoint(island) {
  return {
    x: island.x + Math.cos(island.dockAngle) * island.rx * 1.04,
    y: island.y + Math.sin(island.dockAngle) * island.ry * 1.04
  };
};

// Deterministic seeded RNG so every load (and every screenshot) grows the same world.
NF.seededRandom = function seededRandom(seed) {
  var s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// Scatter trees, houses, rocks, reef teeth and tide-pearls once at boot.
NF.buildWorldDecor = function buildWorldDecor() {
  var rng = NF.seededRandom(90210), trees = [], houses = [], rocks = [], pearls = [], npcs = [];
  var roofColours = ['#c6533f', '#b87333', '#7a5aa0', '#3f7f8c', '#c98a2d'];
  var npcNames = ['Mara the net-mender', 'Old Fen', 'Pip', 'Sister Wren', 'Captain Ludo', 'Ana of the bells', 'Tomas Salt', 'Ivy'];
  var npcColours = ['#e0a458', '#7fb3d5', '#c97b84', '#8fbf6f', '#b39ddb', '#e6d28a', '#7fc8bc', '#e08e6d'];
  NF.ISLANDS.forEach(function plantIsland(island, islandIndex) {
    var treeCount = 46, i, a, r, x, y;
    for (i = 0; i < treeCount; i++) {
      a = rng() * Math.PI * 2; r = Math.sqrt(rng()) * 0.86;
      x = island.x + Math.cos(a) * island.rx * r; y = island.y + Math.sin(a) * island.ry * r;
      var nearLandmark = NF.LANDMARKS.some(function (lm) { return Math.hypot(lm.x - x, lm.y - y) < 78; });
      if (!nearLandmark) trees.push({ x: x, y: y, s: 0.75 + rng() * 0.8, tone: rng(), pine: island.id === 'moth' || rng() < 0.3 });
    }
    for (i = 0; i < 7; i++) {
      a = rng() * Math.PI * 2; r = 0.25 + rng() * 0.5;
      x = island.x + Math.cos(a) * island.rx * r; y = island.y + Math.sin(a) * island.ry * r;
      if (!NF.LANDMARKS.some(function (lm) { return Math.hypot(lm.x - x, lm.y - y) < 95; }))
        houses.push({ x: x, y: y, w: 44 + rng() * 26, h: 34 + rng() * 18, rot: (rng() - 0.5) * 0.7, roof: roofColours[(islandIndex + i) % roofColours.length] });
    }
    for (i = 0; i < 9; i++) { // reef teeth in the shallows: hazards for the shortcut
      a = rng() * Math.PI * 2; r = 1.12 + rng() * 0.35;
      rocks.push({ x: island.x + Math.cos(a) * island.rx * r, y: island.y + Math.sin(a) * island.ry * r, s: 10 + rng() * 20, rot: rng() * 3 });
    }
    var npc = { name: npcNames[islandIndex % npcNames.length], colour: npcColours[islandIndex % npcColours.length],
      homeX: island.x + (rng() - 0.5) * island.rx, homeY: island.y + (rng() - 0.5) * island.ry,
      x: 0, y: 0, phase: rng() * 9, island: island.id };
    npc.x = npc.homeX; npc.y = npc.homeY; npcs.push(npc);
  });
  for (var p = 0; p < 24; p++) { // tide-pearls: optional collectibles, mostly in shallows
    var isl = NF.ISLANDS[p % NF.ISLANDS.length], ang = rng() * Math.PI * 2, rr = 1.02 + rng() * 0.3;
    pearls.push({ x: isl.x + Math.cos(ang) * isl.rx * rr, y: isl.y + Math.sin(ang) * isl.ry * rr, taken: false, phase: rng() * 9 });
  }
  return { trees: trees, houses: houses, rocks: rocks, pearls: pearls, npcs: npcs };
};
