// player.js — the courier of the Ninth Ferry: walks the islands on foot (WASD or
// click-to-walk), sprints with Shift, discovers landmarks, pockets tide-pearls and
// carries delivery cargo between the dock and the recipient.
'use strict';
var NF = window.NF;

NF.createCourier = function createCourier(startX, startY) {
  return {
    x: startX, y: startY, vx: 0, vy: 0, facing: -0.6, walkCycle: 0, moving: false,
    aboardFerry: false, carryingCargo: false, coins: 24, reputation: 1,
    discovered: {}, discoveredCount: 0, pearls: 0, deliveries: 0,
    waypoint: null, name: 'Wren, courier of the Ninth Ferry'
  };
};

// Advance the courier one step; blocked by deep water so islands need the ferry.
NF.updateCourierOnFoot = function updateCourierOnFoot(game, dt) {
  var p = game.player, input = game.input;
  var dx = (input.keys.d ? 1 : 0) - (input.keys.a ? 1 : 0);
  var dy = (input.keys.s ? 1 : 0) - (input.keys.w ? 1 : 0);
  if (dx === 0 && dy === 0 && p.waypoint) {
    var wx = p.waypoint.x - p.x, wy = p.waypoint.y - p.y, wd = Math.hypot(wx, wy);
    if (wd < 14) p.waypoint = null; else { dx = wx / wd; dy = wy / wd; }
  } else if (dx !== 0 || dy !== 0) p.waypoint = null;
  var len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (!p.moving) { p.vx = 0; p.vy = 0; return; }
  dx /= len; dy /= len;
  var speed = input.keys.shift ? 265 : 172;
  var nx = p.x + dx * speed * dt, ny = p.y + dy * speed * dt;
  // Wade the beach, never swim the channel: deep water stops the courier.
  if (NF.nearestIslandField(nx, ny).field < 1.1) { p.x = nx; p.y = ny; }
  else if (NF.nearestIslandField(nx, p.y).field < 1.1) p.x = nx;
  else if (NF.nearestIslandField(p.x, ny).field < 1.1) p.y = ny;
  p.vx = dx * speed; p.vy = dy * speed;
  p.facing = Math.atan2(dy, dx);
  p.walkCycle += dt * (input.keys.shift ? 13 : 9);
};

// Landmark discovery + pearl pickup, checked every frame for courier and ferry.
NF.checkDiscoveriesAndPickups = function checkDiscoveriesAndPickups(game) {
  var p = game.player;
  NF.LANDMARKS.forEach(function checkLandmark(lm) {
    if (!p.discovered[lm.id] && Math.hypot(lm.x - p.x, lm.y - p.y) < 190) {
      p.discovered[lm.id] = true; p.discoveredCount++;
      p.coins += 8;
      NF.showToast(game, 'Discovered: ' + lm.name + '  (+8 coins) — ' + lm.blurb);
      if (p.discoveredCount === NF.LANDMARKS.length)
        NF.showToast(game, 'Chart complete! All 12 landmarks discovered. The archipelago is yours.');
    }
  });
  game.decor.pearls.forEach(function checkPearl(pearl) {
    if (!pearl.taken && Math.hypot(pearl.x - p.x, pearl.y - p.y) < 42) {
      pearl.taken = true; p.pearls++; p.coins += 5;
      NF.showToast(game, 'Tide-pearl pocketed (+5 coins) — ' + p.pearls + ' of 24');
    }
  });
};
