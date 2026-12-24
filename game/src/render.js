// render.js — painting the drowned archipelago on one canvas: gradient sea with wave
// marks, sand-rimmed islands with paths/houses/forests, distinct landmark buildings
// with name pills, the courier and the ferry (sail, wake, cargo), NPCs, gulls, rain,
// day-cycle tint, and the HUD (quest tracker, coins, clock, prompts, toasts).
'use strict';
var NF = window.NF;

NF.roundedPanel = function roundedPanel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke(); }
};
NF.showToast = function showToast(game, message) { game.toast = { text: message, at: game.time }; };
NF.wrapText = function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  var words = text.split(' '), line = '', printed = 0, limit = maxLines || 3;
  for (var i = 0; i < words.length; i++) {
    var trial = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(trial).width > maxWidth && line) {
      if (printed >= limit - 1) { line += '…'; break; }
      ctx.fillText(line, x, y); y += lineHeight; printed++; line = words[i];
    } else line = trial;
  }
  if (line && printed < limit) { ctx.fillText(line, x, y); y += lineHeight; }
  return y;
};

// Irregular coastline: ellipse radius modulated by seeded harmonics, so no two
// islands share a silhouette (collision stays the underlying ellipse).
NF.islandCoastPath = function islandCoastPath(ctx, island, cx, cy, rx, ry, wobble) {
  var seed = island.x * 0.013 + island.y * 0.007;
  ctx.beginPath();
  for (var step = 0; step <= 44; step++) {
    var a = step / 44 * Math.PI * 2;
    var r = 1 + wobble * (Math.sin(a * 3 + seed) * 0.55 + Math.sin(a * 5 + seed * 2.1) * 0.3 + Math.sin(a * 8 + seed * 4.3) * 0.15);
    var px = cx + Math.cos(a) * rx * r, py = cy + Math.sin(a) * ry * r;
    if (step === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
};
// Island names painted after trees/houses so the label is never buried in forest.
NF.drawIslandNames = function drawIslandNames(ctx, game, cam, viewW, viewH) {
  NF.ISLANDS.forEach(function paintIslandName(island) {
    var sx = (island.x - cam.x) * cam.zoom + viewW / 2;
    var sy = (island.y - island.ry * 0.8 - cam.y) * cam.zoom + viewH / 2;
    if (sx < -160 || sx > viewW + 160 || sy < -40 || sy > viewH + 40) return;
    ctx.font = 'bold ' + Math.round(26 * cam.zoom) + 'px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(18,64,42,0.78)';
    ctx.strokeText(island.name, sx, sy);
    ctx.fillStyle = '#fffbe8'; ctx.fillText(island.name, sx, sy);
  });
};
NF.drawSeaAndIslands = function drawSeaAndIslands(ctx, game, cam, viewW, viewH) {
  var sea = ctx.createLinearGradient(0, 0, 0, viewH);
  sea.addColorStop(0, '#17779c'); sea.addColorStop(0.55, '#0f6486'); sea.addColorStop(1, '#0b4f70');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, viewW, viewH);
  // Sparse deterministic wave marks on a world grid (flat colour, screenshot-friendly).
  ctx.strokeStyle = 'rgba(210,242,255,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  var left = cam.x - viewW / 2 / cam.zoom, top = cam.y - viewH / 2 / cam.zoom;
  var gx0 = Math.floor(left / 150) * 150, gy0 = Math.floor(top / 110) * 110;
  for (var gx = gx0; gx < left + viewW / cam.zoom + 150; gx += 150)
    for (var gy = gy0; gy < top + viewH / cam.zoom + 110; gy += 110) {
      var jitter = ((gx * 31 + gy * 17) % 53) - 26;
      if (NF.nearestIslandField(gx + jitter, gy).field < 1.12) continue;
      var sx = (gx + jitter - cam.x) * cam.zoom + viewW / 2, sy = (gy - cam.y) * cam.zoom + viewH / 2;
      var bob = Math.sin(game.time * 1.4 + gx * 0.01 + gy * 0.02) * 2;
      ctx.beginPath(); ctx.arc(sx, sy + bob, 13, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
      ctx.beginPath(); ctx.arc(sx + 26, sy + 12 - bob, 9, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
    }
  NF.ISLANDS.forEach(function paintIsland(island) {
    var sx = (island.x - cam.x) * cam.zoom + viewW / 2, sy = (island.y - cam.y) * cam.zoom + viewH / 2;
    if (sx < -island.rx * cam.zoom - 80 || sx > viewW + island.rx * cam.zoom + 80 ||
        sy < -island.ry * cam.zoom - 80 || sy > viewH + island.ry * cam.zoom + 80) return;
    NF.islandCoastPath(ctx, island, sx, sy + 7, island.rx * 1.14 * cam.zoom, island.ry * 1.14 * cam.zoom, 0.05);
    ctx.fillStyle = 'rgba(120,214,205,0.5)'; ctx.fill(); // turquoise shallows
    NF.islandCoastPath(ctx, island, sx, sy, island.rx * cam.zoom, island.ry * cam.zoom, 0.075);
    ctx.fillStyle = island.sand; ctx.fill();
    NF.islandCoastPath(ctx, island, sx, sy, island.rx * 0.9 * cam.zoom, island.ry * 0.9 * cam.zoom, 0.085);
    ctx.fillStyle = island.grass; ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx - island.rx * 0.22 * cam.zoom, sy - island.ry * 0.2 * cam.zoom,
      island.rx * 0.52 * cam.zoom, island.ry * 0.5 * cam.zoom, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = island.dark; ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1;
    // Dirt path from the dock to each landmark on this island.
    var dock = NF.dockPoint(island);
    ctx.strokeStyle = 'rgba(214,178,110,0.9)'; ctx.lineWidth = 11 * cam.zoom; ctx.lineCap = 'round';
    NF.LANDMARKS.filter(function onIsland(lm) { return lm.island === island.id && lm.kind !== 'wreck'; })
      .forEach(function paintPath(lm) {
        ctx.beginPath();
        ctx.moveTo((dock.x - cam.x) * cam.zoom + viewW / 2, (dock.y - cam.y) * cam.zoom + viewH / 2);
        ctx.quadraticCurveTo(sx, sy, (lm.x - cam.x) * cam.zoom + viewW / 2, (lm.y - cam.y) * cam.zoom + viewH / 2);
        ctx.stroke();
      });
    // Wooden dock planks reaching into the shallows.
    var dx = Math.cos(island.dockAngle), dy = Math.sin(island.dockAngle);
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 17 * cam.zoom;
    ctx.beginPath();
    ctx.moveTo(sx + dx * island.rx * 0.86 * cam.zoom, sy + dy * island.ry * 0.86 * cam.zoom);
    ctx.lineTo(sx + dx * island.rx * 1.14 * cam.zoom, sy + dy * island.ry * 1.14 * cam.zoom);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,36,18,0.55)'; ctx.lineWidth = 2;
    for (var plank = 0; plank < 6; plank++) {
      var t = 0.88 + plank * 0.045, px = sx + dx * island.rx * t * cam.zoom, py = sy + dy * island.ry * t * cam.zoom;
      ctx.beginPath(); ctx.moveTo(px - dy * 10, py + dx * 10); ctx.lineTo(px + dy * 10, py - dx * 10); ctx.stroke();
    }
  });
};

NF.drawDecorAndLandmarks = function drawDecorAndLandmarks(ctx, game, cam, viewW, viewH) {
  function toScreen(x, y) { return { x: (x - cam.x) * cam.zoom + viewW / 2, y: (y - cam.y) * cam.zoom + viewH / 2 }; }
  function onScreen(s, margin) { return s.x > -margin && s.x < viewW + margin && s.y > -margin && s.y < viewH + margin; }
  game.decor.rocks.forEach(function drawReefRock(rock) {
    var s = toScreen(rock.x, rock.y); if (!onScreen(s, 60)) return;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; // foam ring first, boulder on top
    ctx.beginPath(); ctx.ellipse(0, rock.s * 0.28, rock.s * 1.3, rock.s * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#66757c';
    ctx.beginPath();
    ctx.moveTo(-rock.s, rock.s * 0.42); ctx.quadraticCurveTo(-rock.s * 0.95, -rock.s * 0.5, -rock.s * 0.25, -rock.s * 0.72);
    ctx.quadraticCurveTo(rock.s * 0.55, -rock.s * 0.85, rock.s * 0.92, -rock.s * 0.1);
    ctx.quadraticCurveTo(rock.s * 1.05, rock.s * 0.4, rock.s * 0.4, rock.s * 0.48);
    ctx.lineTo(-rock.s * 0.5, rock.s * 0.48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-rock.s * 0.28, -rock.s * 0.42, rock.s * 0.42, rock.s * 0.2, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  game.decor.pearls.forEach(function drawTidePearl(pearl) {
    if (pearl.taken) return;
    var s = toScreen(pearl.x, pearl.y); if (!onScreen(s, 40)) return;
    var pulse = 5 + Math.sin(game.time * 3 + pearl.phase) * 1.6;
    ctx.beginPath(); ctx.arc(s.x, s.y, pulse + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,240,190,0.4)'; ctx.fill();
    ctx.beginPath(); ctx.arc(s.x, s.y, pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#fff6d8'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#c9a13b'; ctx.stroke();
  });
  game.decor.houses.forEach(function drawVillageHouse(house) {
    var s = toScreen(house.x, house.y); if (!onScreen(s, 90)) return;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(house.rot); ctx.scale(cam.zoom, cam.zoom);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-house.w / 2 + 4, -house.h / 2 + 7, house.w, house.h);
    ctx.fillStyle = '#f2e4c4'; ctx.fillRect(-house.w / 2, -house.h / 2, house.w, house.h);
    ctx.fillStyle = house.roof;
    ctx.beginPath(); ctx.moveTo(-house.w / 2 - 5, -house.h / 2 + 4); ctx.lineTo(0, -house.h / 2 - 17);
    ctx.lineTo(house.w / 2 + 5, -house.h / 2 + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4423'; ctx.fillRect(-6, house.h / 2 - 17, 12, 17);
    ctx.fillStyle = '#ffe9a3'; ctx.fillRect(-house.w / 2 + 7, -4, 10, 10); ctx.fillRect(house.w / 2 - 17, -4, 10, 10);
    ctx.restore();
  });
  var sortedTrees = game.decor.trees.slice().sort(function byY(a, b) { return a.y - b.y; });
  sortedTrees.forEach(function drawTree(tree) {
    var s = toScreen(tree.x, tree.y); if (!onScreen(s, 70)) return;
    var r = 21 * tree.s * cam.zoom;
    ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + r * 0.72, r * 0.95, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fill();
    ctx.fillStyle = '#6b4423'; ctx.fillRect(s.x - 3, s.y, 6, r * 0.8);
    if (tree.pine) {
      ctx.fillStyle = tree.tone > 0.5 ? '#256b45' : '#2e7d4f';
      for (var tier = 0; tier < 3; tier++) {
        var w = r * (1.05 - tier * 0.26), yBase = s.y + r * 0.55 - tier * r * 0.52;
        ctx.beginPath(); ctx.moveTo(s.x - w, yBase); ctx.lineTo(s.x, yBase - r * 0.95); ctx.lineTo(s.x + w, yBase);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = tree.tone > 0.66 ? '#3f9e57' : tree.tone > 0.33 ? '#2f8a4c' : '#57b368';
      ctx.beginPath(); ctx.arc(s.x, s.y - r * 0.35, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,220,0.28)';
      ctx.beginPath(); ctx.arc(s.x - r * 0.34, s.y - r * 0.68, r * 0.42, 0, Math.PI * 2); ctx.fill();
      if (tree.tone > 0.8) { ctx.fillStyle = '#e86a5e'; ctx.beginPath(); ctx.arc(s.x + r * 0.3, s.y - r * 0.2, 4, 0, Math.PI * 2); ctx.fill(); }
    }
  });
  NF.LANDMARKS.forEach(function drawLandmarkBuilding(lm) {
    var s = toScreen(lm.x, lm.y); if (!onScreen(s, 150)) return;
    NF.drawLandmarkIcon(ctx, lm, s.x, s.y, cam.zoom, game.time);
    // Name pill: the cover must read as named places, not anonymous blobs.
    ctx.font = 'bold 16px system-ui, sans-serif';
    var label = (game.player.discovered[lm.id] ? '★ ' : '') + lm.name;
    var w = ctx.measureText(label).width + 20;
    NF.roundedPanel(ctx, s.x - w / 2, s.y - 86 * cam.zoom - 15, w, 27, 13, 'rgba(10,44,60,0.88)', 'rgba(255,217,94,0.8)');
    ctx.fillStyle = '#fff3cf'; ctx.textAlign = 'center';
    ctx.fillText(label, s.x, s.y - 86 * cam.zoom + 4);
  });
  game.decor.npcs.forEach(function drawVillager(npc) {
    var s = toScreen(npc.x, npc.y); if (!onScreen(s, 80)) return;
    NF.drawPerson(ctx, s.x, s.y, cam.zoom, npc.colour, '#5a4632', Math.sin(game.time * 2 + npc.phase) * 0.4, npc.phase);
    if (Math.hypot(npc.x - game.player.x, npc.y - game.player.y) < 240) {
      ctx.font = 'bold 13.5px system-ui, sans-serif';
      var w = ctx.measureText(npc.name).width + 16;
      NF.roundedPanel(ctx, s.x - w / 2, s.y - 62, w, 23, 11, 'rgba(255,251,232,0.92)', 'rgba(90,70,50,0.5)');
      ctx.fillStyle = '#4a3826'; ctx.textAlign = 'center'; ctx.fillText(npc.name, s.x, s.y - 46);
    }
  });
};

NF.drawLandmarkIcon = function drawLandmarkIcon(ctx, lm, x, y, zoom, time) {
  ctx.save(); ctx.translate(x, y); ctx.scale(zoom, zoom);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(4, 30, 40, 11, 0, 0, Math.PI * 2); ctx.fill();
  var kind = lm.kind;
  if (kind === 'lighthouse' || kind === 'tower' || kind === 'observatory') {
    for (var band = 0; band < 4; band++) {
      ctx.fillStyle = band % 2 ? '#f4ead2' : (kind === 'tower' ? '#b87333' : '#c6533f');
      var bw = 30 - band * 3;
      ctx.fillRect(-bw / 2, 28 - (band + 1) * 19, bw, 19);
    }
    ctx.fillStyle = '#33414d'; ctx.beginPath(); ctx.moveTo(-19, -48); ctx.lineTo(0, -68); ctx.lineTo(19, -48); ctx.closePath(); ctx.fill();
    var glow = 0.65 + Math.sin(time * 2.4) * 0.3;
    ctx.beginPath(); ctx.arc(0, -40, 9, 0, Math.PI * 2);
    ctx.fillStyle = kind === 'tower' ? '#ffd95e' : 'rgba(255,233,163,' + glow + ')'; ctx.fill();
    if (kind === 'tower') { ctx.fillStyle = '#8a5a33'; ctx.fillRect(-2, -58, 4, 12); }
  } else if (kind === 'windmill') {
    ctx.fillStyle = '#f2e4c4'; ctx.beginPath(); ctx.moveTo(-17, 30); ctx.lineTo(-10, -34); ctx.lineTo(10, -34); ctx.lineTo(17, 30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (var blade = 0; blade < 4; blade++) {
      var a = time * 0.7 + blade * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(Math.cos(a) * 40, -34 + Math.sin(a) * 40); ctx.stroke();
    }
  } else if (kind === 'market' || kind === 'festival') {
    var stalls = kind === 'market' ? ['#c6533f', '#e0a458', '#3f7f8c'] : ['#e86a5e', '#ffd95e', '#7fb3d5'];
    stalls.forEach(function drawStall(colour, i) {
      var sx = (i - 1) * 42;
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(sx - 17, 2, 34, 26);
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.moveTo(sx - 22, 4); ctx.lineTo(sx, -20); ctx.lineTo(sx + 22, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3cf'; ctx.fillRect(sx - 12, 10, 8, 8); ctx.fillRect(sx + 3, 10, 8, 8);
    });
    if (kind === 'festival') for (var lamp = 0; lamp < 7; lamp++) {
      ctx.beginPath(); ctx.arc(-54 + lamp * 18, -38 + Math.sin(lamp * 1.4) * 6, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = lamp % 2 ? '#ffd95e' : '#ff9d76'; ctx.fill();
    }
  } else if (kind === 'shrine' || kind === 'spring') {
    ctx.fillStyle = '#7a8b8f'; ctx.fillRect(-30, 16, 60, 14);
    ctx.fillStyle = '#c6533f'; ctx.fillRect(-24, -26, 9, 44); ctx.fillRect(15, -26, 9, 44);
    ctx.beginPath(); ctx.moveTo(-36, -26); ctx.lineTo(0, -48); ctx.lineTo(36, -26); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -4, 10, 0, Math.PI * 2); ctx.fillStyle = '#ffd95e'; ctx.fill();
    if (kind === 'spring') { ctx.beginPath(); ctx.ellipse(0, 38, 34, 10, 0, 0, Math.PI * 2); ctx.fillStyle = '#8fd8dd'; ctx.fill(); }
  } else if (kind === 'forge') {
    ctx.fillStyle = '#6d5a4a'; ctx.fillRect(-30, -8, 60, 38);
    ctx.fillStyle = '#4a3a30'; ctx.beginPath(); ctx.moveTo(-36, -8); ctx.lineTo(0, -34); ctx.lineTo(36, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a8f94'; ctx.fillRect(16, -52, 13, 30);
    ctx.fillStyle = 'rgba(240,240,240,0.8)';
    ctx.beginPath(); ctx.arc(24, -62 - (time * 9 % 16), 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8c42'; ctx.fillRect(-14, 8, 24, 16);
  } else if (kind === 'wreck') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#5d4630';
    ctx.beginPath(); ctx.moveTo(-52, 16); ctx.lineTo(46, 16); ctx.lineTo(28, 36); ctx.lineTo(-34, 36); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-8, 14); ctx.lineTo(-16, -56); ctx.stroke();
    ctx.fillStyle = 'rgba(244,234,210,0.85)';
    ctx.beginPath(); ctx.moveTo(-16, -56); ctx.lineTo(22, -18); ctx.lineTo(-12, -14); ctx.closePath(); ctx.fill();
  } else { // dock: posts, crates, sign
    ctx.fillStyle = '#8a5a33';
    [-30, -10, 12, 32].forEach(function dockPost(px) { ctx.fillRect(px, -16, 8, 46); });
    ctx.fillRect(-38, -22, 82, 9);
    ctx.fillStyle = '#c98a2d'; ctx.fillRect(-34, 8, 24, 24); ctx.fillRect(-6, 14, 20, 18);
    ctx.strokeStyle = '#7a521f'; ctx.lineWidth = 2; ctx.strokeRect(-34, 8, 24, 24); ctx.strokeRect(-6, 14, 20, 18);
    ctx.fillStyle = '#ffd95e'; ctx.beginPath(); ctx.arc(30, -34, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};

NF.drawPerson = function drawPerson(ctx, x, y, zoom, cloak, hat, swing, phase) {
  ctx.save(); ctx.translate(x, y); ctx.scale(zoom, zoom);
  ctx.beginPath(); ctx.ellipse(2, 24, 15, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  var legSwing = Math.sin(phase) * 7 * Math.abs(swing);
  ctx.strokeStyle = '#3d4a57'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-5 + legSwing, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(5 - legSwing, 24); ctx.stroke();
  ctx.fillStyle = cloak;
  ctx.beginPath(); ctx.moveTo(-12, 14); ctx.quadraticCurveTo(-13, -12, 0, -15);
  ctx.quadraticCurveTo(13, -12, 12, 14); ctx.quadraticCurveTo(0, 19, -12, 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = cloak; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(-16, 6 + legSwing * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(16, 6 - legSwing * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -23, 10.5, 0, Math.PI * 2); ctx.fillStyle = '#f2c49b'; ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(0, -29, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -30, 9.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c6533f'; ctx.fillRect(-9.5, -32, 19, 4); // scarf band
  ctx.restore();
};

NF.drawFerryBoat = function drawFerryBoat(ctx, game, cam, viewW, viewH) {
  var f = game.ferry;
  function toScreen(x, y) { return { x: (x - cam.x) * cam.zoom + viewW / 2, y: (y - cam.y) * cam.zoom + viewH / 2 }; }
  f.wake.forEach(function drawWakeFoam(w) {
    var s = toScreen(w.x, w.y);
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 26 * (1.6 - w.life) * cam.zoom, 11 * (1.6 - w.life) * cam.zoom, w.angle, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.34 * w.life) + ')'; ctx.fill();
  });
  var s = toScreen(f.x, f.y);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(f.angle); ctx.scale(cam.zoom, cam.zoom);
  ctx.beginPath(); ctx.ellipse(3, 14, 58, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill();
  // Hull: pointed bow to +x, flat stern, plank stripes.
  ctx.beginPath();
  ctx.moveTo(58, 0); ctx.quadraticCurveTo(34, -24, -28, -21); ctx.lineTo(-46, -13);
  ctx.lineTo(-46, 13); ctx.lineTo(-28, 21); ctx.quadraticCurveTo(34, 24, 58, 0); ctx.closePath();
  ctx.fillStyle = f.hull; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#5d3c1e'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(46, 0); ctx.quadraticCurveTo(28, -16, -24, -14); ctx.lineTo(-38, -8);
  ctx.lineTo(-38, 8); ctx.lineTo(-24, 14); ctx.quadraticCurveTo(28, 16, 46, 0); ctx.closePath();
  ctx.fillStyle = '#c99a5e'; ctx.fill();
  // Cargo crates amidships when a delivery is loaded.
  for (var crate = 0; crate < f.cargoCrates; crate++) {
    ctx.fillStyle = crate % 2 ? '#c98a2d' : '#b87333';
    ctx.fillRect(-34 + crate * 3, -13 + crate * 9, 19, 17);
    ctx.strokeStyle = '#7a521f'; ctx.lineWidth = 1.6; ctx.strokeRect(-34 + crate * 3, -13 + crate * 9, 19, 17);
  }
  // Mast, billowing sail, red pennant, stern lantern + bell.
  ctx.strokeStyle = '#5d3c1e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -74); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-30, -66); ctx.lineTo(38, -66); ctx.lineWidth = 3.5; ctx.stroke(); // yard
  var billow = 26 + f.sail * 22 + Math.sin(game.time * 2.2) * 3;
  ctx.beginPath();
  ctx.moveTo(-28, -64); ctx.lineTo(36, -64);
  ctx.quadraticCurveTo(36 + billow * 0.35, -34, 24, -8);
  ctx.quadraticCurveTo(0, -20, -22, -10);
  ctx.quadraticCurveTo(-30, -36, -28, -64); ctx.closePath();
  ctx.fillStyle = f.sailColour; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#c9b48a'; ctx.stroke();
  ctx.fillStyle = '#c6533f';
  ctx.beginPath(); ctx.moveTo(6, -74); ctx.lineTo(6 - 34 - Math.sin(game.time * 5) * 4, -68); ctx.lineTo(6, -61); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(-42, 0, 6.5, 0, Math.PI * 2); ctx.fillStyle = '#ffd95e'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#8a6d1f'; ctx.stroke();
  ctx.restore();
  // Name plate under the hull.
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  var w = ctx.measureText('⛵ The Ninth Ferry').width + 18;
  NF.roundedPanel(ctx, s.x - w / 2, s.y + 34 * cam.zoom, w, 25, 12, 'rgba(10,44,60,0.88)', 'rgba(255,217,94,0.8)');
  ctx.fillStyle = '#fff3cf'; ctx.fillText('⛵ The Ninth Ferry', s.x, s.y + 34 * cam.zoom + 17);
};

NF.drawCourierAndEffects = function drawCourierAndEffects(ctx, game, cam, viewW, viewH) {
  var p = game.player;
  var sx = (p.x - cam.x) * cam.zoom + viewW / 2, sy = (p.y - cam.y) * cam.zoom + viewH / 2;
  if (p.waypoint && !p.aboardFerry) {
    var wx = (p.waypoint.x - cam.x) * cam.zoom + viewW / 2, wy = (p.waypoint.y - cam.y) * cam.zoom + viewH / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(wx, wy); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(wx, wy, 9 + Math.sin(game.time * 4) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 3; ctx.stroke();
  }
  if (!p.aboardFerry) {
    NF.drawPerson(ctx, sx, sy, cam.zoom * 1.12, '#c6533f', '#e0a458', p.moving ? 1 : 0.15, p.walkCycle);
    if (p.carryingCargo) {
      ctx.fillStyle = '#c98a2d'; ctx.fillRect(sx + 12, sy - 6, 17, 15);
      ctx.strokeStyle = '#7a521f'; ctx.lineWidth = 1.6; ctx.strokeRect(sx + 12, sy - 6, 17, 15);
    }
    ctx.font = 'bold 14.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    var label = 'Wren — courier' + (p.carryingCargo ? ' 📦' : '');
    var w = ctx.measureText(label).width + 18;
    NF.roundedPanel(ctx, sx - w / 2, sy - 74, w, 25, 12, 'rgba(120,40,30,0.9)', 'rgba(255,255,255,0.65)');
    ctx.fillStyle = '#ffffff'; ctx.fillText(label, sx, sy - 57);
  } else {
    NF.drawPerson(ctx, sx - Math.cos(game.ferry.angle) * 30 * cam.zoom, sy - Math.sin(game.ferry.angle) * 30 * cam.zoom - 10, cam.zoom * 0.92, '#c6533f', '#e0a458', 0.1, 0);
  }
  // Destination beacon: a pulsing ring + bouncing arrow over the quest target.
  var q = game.quest;
  if (q) {
    var target = q.stage === 'deliver' ? q.to : q.from;
    var tx = (target.x - cam.x) * cam.zoom + viewW / 2, ty = (target.y - cam.y) * cam.zoom + viewH / 2;
    if (tx > -80 && tx < viewW + 80 && ty > -80 && ty < viewH + 80) {
      ctx.beginPath(); ctx.arc(tx, ty, 46 + Math.sin(game.time * 3.2) * 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,207,77,0.95)'; ctx.lineWidth = 4; ctx.stroke();
      var bounce = Math.sin(game.time * 4) * 6;
      ctx.fillStyle = '#ffcf4d';
      ctx.beginPath(); ctx.moveTo(tx - 15, ty - 108 + bounce); ctx.lineTo(tx + 15, ty - 108 + bounce);
      ctx.lineTo(tx, ty - 84 + bounce); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#7a521f'; ctx.stroke();
    } else {
      // Edge arrow pointing toward the off-screen objective.
      var ang = Math.atan2(target.y - p.y, target.x - p.x);
      var ex = viewW / 2 + Math.cos(ang) * (viewW / 2 - 70), ey = viewH / 2 + Math.sin(ang) * (viewH / 2 - 70);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
      ctx.fillStyle = '#ffcf4d';
      ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-14, -14); ctx.lineTo(-14, 14); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#7a521f'; ctx.stroke(); ctx.restore();
      ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3cf';
      ctx.fillText(target.name, ex, ey + 34);
    }
  }
  // Gulls circling the harbour.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (var gull = 0; gull < 7; gull++) {
    var ga = game.time * 0.24 + gull * 1.7;
    var gx = viewW / 2 + Math.cos(ga) * (240 + gull * 62), gy = 130 + Math.sin(ga * 1.7) * 46 + gull * 9;
    var flap = Math.sin(game.time * 7 + gull * 2) * 5;
    ctx.beginPath(); ctx.arc(gx - 9, gy + flap, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx + 9, gy + flap, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  // Weather + day-cycle tint.
  if (game.weather === 'squall') {
    ctx.strokeStyle = 'rgba(200,230,255,0.55)'; ctx.lineWidth = 2;
    for (var drop = 0; drop < 110; drop++) {
      var rx = ((drop * 173 + game.time * 620) % (viewW + 80)) - 40;
      var ry = ((drop * 311 + game.time * 880) % (viewH + 60)) - 30;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(30,50,80,0.16)'; ctx.fillRect(0, 0, viewW, viewH);
  }
  var night = Math.max(0, Math.sin((game.dayPhase - 0.72) * Math.PI * 2)) * 0.34;
  if (night > 0.02) { ctx.fillStyle = 'rgba(16,24,64,' + night + ')'; ctx.fillRect(0, 0, viewW, viewH); }
  var dusk = Math.max(0, 1 - Math.abs(game.dayPhase - 0.72) * 6) * 0.13;
  if (dusk > 0.01) { ctx.fillStyle = 'rgba(255,140,66,' + dusk + ')'; ctx.fillRect(0, 0, viewW, viewH); }
};

NF.drawHud = function drawHud(ctx, game, viewW, viewH) {
  var p = game.player, q = game.quest;
  // Quest tracker, top-left, large enough to read on the shrunk cover.
  NF.roundedPanel(ctx, 16, 16, 468, 164, 16, 'rgba(9,47,66,0.9)', 'rgba(255,217,94,0.75)');
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif'; ctx.fillStyle = '#fff3cf';
  ctx.fillText('⛵ The Ninth Ferry', 34, 50);
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.fillStyle = '#ffd95e';
  ctx.fillText('DELIVERY ' + (Math.min(q ? q.index + 1 : 1, 6)) + (q && q.index < 6 ? ' OF 6' : ' · HARBOUR WORK') +
    '   ·   ' + p.coins + ' coins   ·   ★ ' + p.discoveredCount + '/12 landmarks', 34, 76);
  ctx.font = 'bold 20px Georgia, serif'; ctx.fillStyle = '#ffffff';
  if (q) ctx.fillText(q.title, 34, 104);
  ctx.font = 'bold 18.5px system-ui, sans-serif'; ctx.fillStyle = '#ffdf8a';
  NF.wrapText(ctx, NF.questObjectiveText(game), 34, 130, 434, 22, 2);
  ctx.font = 'italic 14.5px Georgia, serif'; ctx.fillStyle = '#bfe3f2';
  if (q) NF.wrapText(ctx, '“' + q.story + '”', 34, 166, 434, 18, 1);
  // Clock + weather pill, top-centre.
  var hour = Math.floor(game.dayPhase * 24), minute = Math.floor((game.dayPhase * 24 - hour) * 60);
  var clock = (hour < 10 ? '0' : '') + hour + ':' + (minute < 10 ? '0' : '') + minute;
  var weatherLabel = game.weather === 'squall' ? 'SQUALL — wind pushes the ferry' :
    game.weather === 'breeze' ? 'sea breeze' : 'calm seas';
  ctx.font = 'bold 16px system-ui, sans-serif';
  var pillText = clock + '   ·   ' + weatherLabel + '   ·   ' + p.pearls + '/24 tide-pearls';
  var pillW = ctx.measureText(pillText).width + 34;
  NF.roundedPanel(ctx, viewW / 2 - pillW / 2, 16, pillW, 36, 18, 'rgba(9,47,66,0.85)', 'rgba(255,255,255,0.35)');
  ctx.fillStyle = '#eaf7ff'; ctx.textAlign = 'center';
  ctx.fillText(pillText, viewW / 2, 40);
  // Context prompt + controls bar.
  var prompt = null;
  if (!p.aboardFerry && Math.hypot(game.ferry.x - p.x, game.ferry.y - p.y) < 120)
    prompt = '[E] Board the Ninth Ferry';
  else if (p.aboardFerry && NF.nearestIslandField(game.ferry.x, game.ferry.y).field < 1.28)
    prompt = '[E] Step ashore on ' + NF.nearestIslandField(game.ferry.x, game.ferry.y).island.name;
  else if (p.aboardFerry) prompt = 'Sailing — W thrust · A/D steer · hold mouse to sail to cursor · Space bell';
  if (prompt) {
    ctx.font = 'bold 19px system-ui, sans-serif';
    var pw = ctx.measureText(prompt).width + 42;
    NF.roundedPanel(ctx, viewW / 2 - pw / 2, viewH - 104, pw, 42, 21, 'rgba(255,207,77,0.95)', '#7a521f');
    ctx.fillStyle = '#3d2c10'; ctx.textAlign = 'center';
    ctx.fillText(prompt, viewW / 2, viewH - 77);
  }
  NF.roundedPanel(ctx, 16, viewH - 52, viewW - 32, 38, 12, 'rgba(9,47,66,0.85)', 'rgba(255,255,255,0.3)');
  ctx.font = 'bold 15.5px system-ui, sans-serif'; ctx.fillStyle = '#dff4ff'; ctx.textAlign = 'center';
  ctx.fillText('WASD walk / sail   ·   Shift sprint   ·   E board & step ashore   ·   Click = waypoint   ·   M sea chart   ·   1/2 route   ·   Space bell   ·   H help',
    viewW / 2, viewH - 28);
  // Route-choice panel: the decision the whole quest turns on.
  if (q && q.stage === 'choose-route') {
    NF.roundedPanel(ctx, viewW / 2 - 400, viewH - 252, 800, 128, 18, 'rgba(9,47,66,0.94)', '#ffd95e');
    ctx.font = 'bold 23px Georgia, serif'; ctx.fillStyle = '#fff3cf'; ctx.textAlign = 'center';
    ctx.fillText('Cargo loaded — chart your route to ' + q.to.name, viewW / 2, viewH - 214);
    ctx.font = 'bold 18px system-ui, sans-serif'; ctx.fillStyle = '#bfe3f2';
    ctx.fillText('[1]  SAFE CHANNEL — wide deep water, longer sail, calm arrival', viewW / 2, viewH - 180);
    ctx.fillStyle = '#ffd95e';
    ctx.fillText('[2]  REEF SHORTCUT — past the Sunken Galleon, +' + Math.round(q.reward * 0.5) + ' coin bonus, mind the rocks!', viewW / 2, viewH - 148);
  }
  // Delivery banner flash.
  if (game.lastDelivery && game.time - game.lastDelivery.at < 5) {
    var banner = '✓ DELIVERED to ' + game.lastDelivery.place + '  +' + game.lastDelivery.pay + ' coins';
    var bannerSize = 31;
    ctx.font = 'bold ' + bannerSize + 'px Georgia, serif'; ctx.textAlign = 'center';
    while (ctx.measureText(banner).width > 700 && bannerSize > 20) {
      bannerSize -= 2; ctx.font = 'bold ' + bannerSize + 'px Georgia, serif';
    }
    var bw = ctx.measureText(banner).width + 52;
    NF.roundedPanel(ctx, viewW / 2 - bw / 2, 196, bw, 54, 16, 'rgba(38,110,62,0.94)', '#ffd95e');
    ctx.fillStyle = '#ffffff'; ctx.fillText(banner, viewW / 2, 232);
  }
  // Toast line.
  if (game.toast && game.time - game.toast.at < 6.5) {
    ctx.font = 'bold 17.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    var tw = Math.min(viewW - 80, ctx.measureText(game.toast.text).width + 44);
    NF.roundedPanel(ctx, viewW / 2 - tw / 2, viewH - 160, tw, 40, 20, 'rgba(20,60,46,0.92)', 'rgba(255,217,94,0.7)');
    ctx.fillStyle = '#fffbe8';
    NF.wrapText(ctx, game.toast.text, viewW / 2, viewH - 134, tw - 36, 20, 1);
  }
  if (game.helpOpen) {
    NF.roundedPanel(ctx, viewW / 2 - 380, 150, 760, 430, 20, 'rgba(9,47,66,0.96)', '#ffd95e');
    ctx.textAlign = 'left'; ctx.font = 'bold 27px Georgia, serif'; ctx.fillStyle = '#fff3cf';
    ctx.fillText('How to play — The Ninth Ferry', viewW / 2 - 340, 200);
    ctx.font = '18px system-ui, sans-serif'; ctx.fillStyle = '#eaf7ff';
    var helpLines = [
      'You are Wren, courier of the last ferry in a drowned archipelago.',
      '• WASD / arrows — walk ashore, sail at sea. Shift sprints.',
      '• E — board the ferry at a dock; E again in the shallows to step ashore.',
      '• Collect cargo at the gold-ringed landmark, then press 1 (safe channel)',
      '   or 2 (reef shortcut, bonus coins, rocks bite). Follow the dashed route.',
      '• Click sets a walk waypoint; hold the mouse at sea to sail to the cursor.',
      '• M opens the sea chart. Space rings the bell. Discover all 12 named',
      '   landmarks and pocket 24 tide-pearls between deliveries.',
      '• Squalls push the ferry sideways; dusk falls, lighthouse lamps glow.',
      'Finish the 6-delivery chain, then harbour work runs forever. H closes this.'
    ];
    helpLines.forEach(function helpLine(line, i) { ctx.fillText(line, viewW / 2 - 340, 242 + i * 31); });
  }
};
