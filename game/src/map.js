// map.js — the sea chart: a live minimap (islands, dashed delivery route, courier,
// ferry anchor, landmark pins, north arrow) and the full-screen chart on M with
// every island and landmark named, discovered stamps, and a legend.
'use strict';
var NF = window.NF;

NF.drawIslandShape = function drawIslandShape(ctx, island, sx, sy, scale) {
  NF.islandCoastPath(ctx, island, sx(island.x), sy(island.y), island.rx * 1.12 * scale, island.ry * 1.12 * scale, 0.05);
  ctx.fillStyle = 'rgba(146,220,214,0.55)'; ctx.fill(); // pale shallows ring
  NF.islandCoastPath(ctx, island, sx(island.x), sy(island.y), island.rx * scale, island.ry * scale, 0.075);
  ctx.fillStyle = island.sand; ctx.fill();
  NF.islandCoastPath(ctx, island, sx(island.x), sy(island.y), island.rx * 0.88 * scale, island.ry * 0.88 * scale, 0.085);
  ctx.fillStyle = island.grass; ctx.fill();
};

NF.drawRouteLine = function drawRouteLine(ctx, game, sx, sy) {
  var q = game.quest;
  if (!q || q.stage === 'collect') return;
  var points = q.route.length ? q.route : NF.routeWaypoints(q.from, q.to, 'safe');
  ctx.save();
  ctx.strokeStyle = q.routeKind === 'reef' ? '#ffcf4d' : '#ffffff';
  ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx(game.player.x), sy(game.player.y));
  points.forEach(function routeSegment(pt) { ctx.lineTo(sx(pt.x), sy(pt.y)); });
  ctx.stroke();
  ctx.setLineDash([]);
  points.forEach(function routePin(pt, i) {
    ctx.beginPath(); ctx.arc(sx(pt.x), sy(pt.y), i === points.length - 1 ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = i === points.length - 1 ? '#ffcf4d' : '#ffffff'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#173f4d'; ctx.stroke();
  });
  ctx.restore();
};

// Minimap in the top-right corner; returns its rect so clicks can set a waypoint.
NF.drawMinimap = function drawMinimap(ctx, game, viewW) {
  var w = 292, h = 196, x = viewW - w - 16, y = 16;
  var scale = Math.min(w / NF.WORLD.width, h / NF.WORLD.height);
  var ox = x + (w - NF.WORLD.width * scale) / 2, oy = y + (h - NF.WORLD.height * scale) / 2;
  var sx = function (wx) { return ox + wx * scale; }, sy = function (wy) { return oy + wy * scale; };
  ctx.save();
  NF.roundedPanel(ctx, x, y, w, h, 14, 'rgba(9,47,66,0.88)', 'rgba(255,255,255,0.35)');
  ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, h - 8); ctx.clip();
  ctx.fillStyle = '#12617f'; ctx.fillRect(x, y, w, h);
  NF.ISLANDS.forEach(function minimapIsland(island) { NF.drawIslandShape(ctx, island, sx, sy, scale); });
  NF.drawRouteLine(ctx, game, sx, sy);
  NF.LANDMARKS.forEach(function minimapPin(lm) {
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 3, 0, Math.PI * 2);
    ctx.fillStyle = game.player.discovered[lm.id] ? '#ffd95e' : 'rgba(255,255,255,0.75)'; ctx.fill();
  });
  // Ferry anchor marker + courier arrow.
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.fillText('⚓', sx(game.ferry.x), sy(game.ferry.y) + 5);
  ctx.save();
  ctx.translate(sx(game.player.x), sy(game.player.y)); ctx.rotate(game.player.facing);
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-6, 5.5); ctx.closePath();
  ctx.fillStyle = '#ff5d47'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#dff4ff';
  ctx.fillText('SEA CHART  ·  M = full map', x + 12, y + 20);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd95e';
  ctx.fillText('N ↑', x + w - 12, y + 20);
  game.minimapRect = { x: x, y: y, w: w, h: h, scale: scale, ox: ox, oy: oy };
  return game.minimapRect;
};

// Full chart overlay: the whole drowned archipelago, named and legible.
NF.drawFullChart = function drawFullChart(ctx, game, viewW, viewH) {
  var pad = 46, w = viewW - pad * 2, h = viewH - pad * 2 - 30;
  var scale = Math.min(w / NF.WORLD.width, h / NF.WORLD.height);
  var ox = pad + (w - NF.WORLD.width * scale) / 2, oy = pad + 34 + (h - NF.WORLD.height * scale) / 2;
  var sx = function (wx) { return ox + wx * scale; }, sy = function (wy) { return oy + wy * scale; };
  ctx.save();
  ctx.fillStyle = 'rgba(6,32,46,0.82)'; ctx.fillRect(0, 0, viewW, viewH);
  NF.roundedPanel(ctx, pad - 14, pad - 14, w + 28, h + 74, 18, '#0e4d68', 'rgba(255,255,255,0.4)');
  ctx.fillStyle = '#0f6486'; ctx.fillRect(ox, oy, NF.WORLD.width * scale, NF.WORLD.height * scale);
  // Chart graticule + compass rose.
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
  for (var gx = 0; gx <= NF.WORLD.width; gx += 600) { ctx.beginPath(); ctx.moveTo(sx(gx), oy); ctx.lineTo(sx(gx), oy + NF.WORLD.height * scale); ctx.stroke(); }
  for (var gy = 0; gy <= NF.WORLD.height; gy += 600) { ctx.beginPath(); ctx.moveTo(ox, sy(gy)); ctx.lineTo(ox + NF.WORLD.width * scale, sy(gy)); ctx.stroke(); }
  NF.ISLANDS.forEach(function chartIsland(island) {
    NF.drawIslandShape(ctx, island, sx, sy, scale);
    ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,60,40,0.65)';
    ctx.strokeText(island.name, sx(island.x), sy(island.y) - island.ry * scale * 0.62);
    ctx.fillStyle = '#ffffff'; ctx.fillText(island.name, sx(island.x), sy(island.y) - island.ry * scale * 0.62);
  });
  NF.drawRouteLine(ctx, game, sx, sy);
  NF.LANDMARKS.forEach(function chartLandmark(lm) {
    var found = game.player.discovered[lm.id];
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 5.5, 0, Math.PI * 2);
    ctx.fillStyle = found ? '#ffd95e' : '#ffffff'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#173f4d'; ctx.stroke();
    ctx.font = 'bold 13.5px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,44,60,0.85)';
    var label = (found ? '★ ' : '') + lm.name;
    ctx.strokeText(label, sx(lm.x) + 9, sy(lm.y) + 4);
    ctx.fillStyle = '#eaf7ff'; ctx.fillText(label, sx(lm.x) + 9, sy(lm.y) + 4);
  });
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.fillText('⚓ Ninth Ferry', sx(game.ferry.x), sy(game.ferry.y) - 12);
  ctx.beginPath(); ctx.arc(sx(game.player.x), sy(game.player.y), 8, 0, Math.PI * 2);
  ctx.fillStyle = '#ff5d47'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff3cf';
  ctx.fillText('Chart of the Drowned Archipelago', pad, pad + 8);
  ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#dff4ff'; ctx.textAlign = 'right';
  ctx.fillText('★ discovered ' + game.player.discoveredCount + '/12   ·   dashed = delivery route   ·   M / Esc close', viewW - pad, pad + 8);
  ctx.textAlign = 'left'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.fillStyle = '#ffd95e';
  ctx.fillText(NF.questObjectiveText(game), pad, viewH - pad + 22);
  ctx.restore();
};
