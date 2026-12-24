// vehicle.js — the Ninth Ferry herself: a sail-and-oar ferry you board with E at any
// dock, steer with W/A/S/D (or hold the mouse to sail toward the cursor), beach in
// the shallows to step ashore, and thread past reef teeth on the shortcut routes.
'use strict';
var NF = window.NF;

NF.createFerryBoat = function createFerryBoat(dockX, dockY) {
  return {
    x: dockX, y: dockY, angle: -0.9, speed: 0, sail: 0, wake: [],
    name: 'The Ninth Ferry', hull: '#8a5a33', sailColour: '#f4ead2', flagColour: '#c6533f',
    cargoCrates: 0, bellRungAt: -9
  };
};

// Board when close on foot; step ashore when beached in the shallows near land.
NF.toggleBoardingTheFerry = function toggleBoardingTheFerry(game) {
  var p = game.player, f = game.ferry;
  if (!p.aboardFerry) {
    if (Math.hypot(f.x - p.x, f.y - p.y) < 120) {
      p.aboardFerry = true; p.waypoint = null;
      NF.showToast(game, 'Aboard the Ninth Ferry — W sail, A/D steer, S brake, E step ashore');
      return true;
    }
    NF.showToast(game, 'The ferry is ' + Math.round(Math.hypot(f.x - p.x, f.y - p.y) / 10) + 'm away — follow the anchor on the minimap');
    return false;
  }
  var field = NF.nearestIslandField(f.x, f.y).field;
  if (field < 1.28 && Math.abs(f.speed) < 90) {
    // Step onto the nearest beach point.
    var near = NF.nearestIslandField(f.x, f.y), isl = near.island;
    var dx = f.x - isl.x, dy = f.y - isl.y, d = Math.hypot(dx / isl.rx, dy / isl.ry) || 1;
    p.x = isl.x + (dx / d) * 0.94; p.y = isl.y + (dy / d) * 0.94;
    p.aboardFerry = false; f.speed = 0;
    NF.showToast(game, 'Ashore on ' + isl.name + ' — WASD walk, E re-board the ferry');
    return true;
  }
  NF.showToast(game, field >= 1.28 ? 'Too deep to step ashore — sail into the pale shallows by a beach' : 'Slow down (S) before stepping ashore');
  return false;
};

// Sailing physics: thrust, turn rate grows with speed, wind + squall push, reef scrape.
NF.updateFerrySailing = function updateFerrySailing(game, dt) {
  var f = game.ferry, p = game.player, input = game.input;
  if (input.keys.w) f.speed += 150 * dt;
  if (input.keys.s) f.speed -= 190 * dt;
  if (input.mouseDown && p.aboardFerry) { // hold mouse: sail toward the cursor
    var target = Math.atan2(input.mouseWorldY - f.y, input.mouseWorldX - f.x);
    var diff = Math.atan2(Math.sin(target - f.angle), Math.cos(target - f.angle));
    f.angle += Math.max(-1.5 * dt, Math.min(1.5 * dt, diff * 2.2 * dt * 3));
    f.speed += 120 * dt;
  }
  var turn = 1.35 * Math.min(1, Math.abs(f.speed) / 140 + 0.25);
  if (input.keys.a) f.angle -= turn * dt * (f.speed < 0 ? -1 : 1);
  if (input.keys.d) f.angle += turn * dt * (f.speed < 0 ? -1 : 1);
  f.speed *= Math.pow(0.42, dt); // water drag
  f.speed = Math.max(-85, Math.min(315, f.speed));
  f.sail += ((Math.abs(f.speed) > 25 ? 1 : 0.25) - f.sail) * Math.min(1, dt * 2);
  var windPush = game.weather === 'squall' ? 26 : game.weather === 'breeze' ? 9 : 0;
  var nx = f.x + (Math.cos(f.angle) * f.speed + Math.cos(game.windAngle) * windPush) * dt;
  var ny = f.y + (Math.sin(f.angle) * f.speed + Math.sin(game.windAngle) * windPush) * dt;
  nx = Math.max(60, Math.min(NF.WORLD.width - 60, nx));
  ny = Math.max(60, Math.min(NF.WORLD.height - 60, ny));
  if (NF.nearestIslandField(nx, ny).field > 1.0) { f.x = nx; f.y = ny; }
  else { // hull kisses the beach: stop, do not climb the island
    if (Math.abs(f.speed) > 120) NF.showToast(game, 'Hull scrapes the beach — reverse with S, or press E to step ashore');
    f.speed = 0;
  }
  game.decor.rocks.forEach(function reefScrape(rock) {
    if (Math.hypot(rock.x - f.x, rock.y - f.y) < rock.s + 16 && Math.abs(f.speed) > 150) {
      f.speed *= 0.45;
      NF.showToast(game, 'Reef teeth! The shortcut bites — slow down among the rocks');
    }
  });
  if (Math.abs(f.speed) > 40) {
    f.wake.push({ x: f.x - Math.cos(f.angle) * 34, y: f.y - Math.sin(f.angle) * 34, life: 1, angle: f.angle });
    if (f.wake.length > 90) f.wake.shift();
  }
  f.wake.forEach(function fadeWake(w) { w.life -= dt * 0.55; });
  f.wake = f.wake.filter(function aliveWake(w) { return w.life > 0; });
  p.x = f.x; p.y = f.y; p.facing = f.angle;
};
