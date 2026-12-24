// quests.js — the delivery chain that strings the archipelago together: collect cargo
// at one named landmark, choose the safe channel or the reef shortcut (keys 1 / 2),
// sail it across, hand it over on foot, earn coins and reputation, then take the next.
'use strict';
var NF = window.NF;

// Six authored deliveries, then endless generated ones between random landmarks.
NF.DELIVERY_CHAIN = [
  { title: 'Glass Bells for Bellhaven', cargo: 'crates of glass bells', from: 'saffron-market', to: 'bell-tower', reward: 48,
    story: 'Mara packed twelve glass bells. Ring none of them early.' },
  { title: 'Anchor Iron to Ember Cay', cargo: 'a cast anchor, still warm', from: 'bell-dock', to: 'ember-forge', reward: 62,
    story: 'The forge wants its anchor back before the tide turns.' },
  { title: 'Lantern Oil for Mothwood', cargo: 'jars of lantern oil', from: 'ember-forge', to: 'moth-shrine', reward: 58,
    story: 'The shrine lanterns guide the drowned roads home.' },
  { title: 'Star Charts to Glasswater', cargo: 'a tube of star charts', from: 'moth-shrine', to: 'glass-observatory', reward: 70,
    story: 'The observatory swears the comet is early this year.' },
  { title: 'Lamp Glass for the Widow', cargo: 'a crate of lamp glass', from: 'glass-observatory', to: 'widow-lighthouse', reward: 84,
    story: 'Keep her light lit. She is still waiting for boat nine.' },
  { title: 'Festival Moons to Lantern Atoll', cargo: 'a hundred paper moons', from: 'widow-lighthouse', to: 'lantern-festival', reward: 96,
    story: 'Hang them before dusk and the whole atoll glows.' }
];

// Route choice: safe channel bends wide through deep water; reef shortcut cuts
// straight past the Sunken Galleon for a bonus, but rocks + squalls punish speed.
NF.routeWaypoints = function routeWaypoints(from, to, routeKind) {
  if (routeKind === 'reef') {
    var midX = (from.x + to.x) / 2, midY = (from.y + to.y) / 2;
    return [{ x: midX, y: midY, label: 'Reef shortcut' }, { x: to.x, y: to.y, label: to.name }];
  }
  var dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
  var bend = Math.min(520, d * 0.34);
  var px = -dy / d, py = dx / d; // perpendicular: the safe channel swings wide
  return [
    { x: from.x + dx * 0.33 + px * bend, y: from.y + dy * 0.33 + py * bend, label: 'Safe channel' },
    { x: from.x + dx * 0.72 + px * bend * 0.7, y: from.y + dy * 0.72 + py * bend * 0.7, label: 'Deep water' },
    { x: to.x, y: to.y, label: to.name }
  ];
};

NF.startDeliveryQuest = function startDeliveryQuest(game, index) {
  var spec = NF.DELIVERY_CHAIN[index % NF.DELIVERY_CHAIN.length];
  if (index >= NF.DELIVERY_CHAIN.length) { // endless harbour work after the story chain
    var rng = NF.seededRandom(7000 + index * 131);
    var a = NF.LANDMARKS[Math.floor(rng() * 10)], b = NF.LANDMARKS[Math.floor(rng() * 10)];
    if (a.id === b.id) b = NF.LANDMARKS[(NF.LANDMARKS.indexOf(b) + 3) % 10];
    spec = { title: 'Harbour Run: ' + b.name, cargo: 'sealed harbour parcels', from: a.id, to: b.id,
      reward: 40 + Math.floor(rng() * 50), story: 'The harbour board never sleeps, and neither does the tide.' };
  }
  game.quest = {
    index: index, title: spec.title, cargo: spec.cargo, story: spec.story, reward: spec.reward,
    from: NF.landmarkById(spec.from), to: NF.landmarkById(spec.to),
    stage: 'collect', routeKind: null, route: [], startedAt: game.time, bonus: 0
  };
  NF.showToast(game, 'New delivery: ' + spec.title + ' — collect at ' + game.quest.from.name);
};

NF.chooseRoute = function chooseRoute(game, routeKind) {
  var q = game.quest;
  if (!q || q.stage !== 'choose-route') return;
  q.routeKind = routeKind;
  q.bonus = routeKind === 'reef' ? Math.round(q.reward * 0.5) : 0;
  q.route = NF.routeWaypoints(q.from, q.to, routeKind);
  q.stage = 'deliver';
  NF.showToast(game, routeKind === 'reef'
    ? 'Reef shortcut charted (+' + q.bonus + ' coin bonus) — mind the rocks!'
    : 'Safe channel charted — deep water, longer sail, calm arrival');
};

// Stage machine: collect (on foot at origin) -> choose route (1/2) -> sail -> deliver.
NF.updateDeliveryQuest = function updateDeliveryQuest(game) {
  var q = game.quest, p = game.player;
  if (!q) return;
  var nearFrom = Math.hypot(q.from.x - p.x, q.from.y - p.y) < 95;
  var nearTo = Math.hypot(q.to.x - p.x, q.to.y - p.y) < 110;
  if (q.stage === 'collect' && nearFrom && !p.aboardFerry) {
    p.carryingCargo = true; game.ferry.cargoCrates = 3;
    q.stage = 'choose-route';
    NF.showToast(game, 'Cargo aboard: ' + q.cargo + '. Choose route — [1] Safe channel   [2] Reef shortcut (+bonus)');
  } else if (q.stage === 'deliver' && nearTo && !p.aboardFerry) {
    var pay = q.reward + q.bonus;
    p.coins += pay; p.deliveries++; p.reputation = Math.min(5, 1 + Math.floor(p.deliveries / 2));
    p.carryingCargo = false; game.ferry.cargoCrates = 0;
    game.lastDelivery = { title: q.title, pay: pay, at: game.time, place: q.to.name };
    NF.showToast(game, 'DELIVERED to ' + q.to.name + '  +' + pay + ' coins  (delivery ' + p.deliveries + ')');
    NF.startDeliveryQuest(game, q.index + 1);
  }
};

// One-line objective for the quest tracker HUD, with live distance in metres.
NF.questObjectiveText = function questObjectiveText(game) {
  var q = game.quest, p = game.player;
  if (!q) return 'Free roam — chart every landmark';
  var target = q.stage === 'collect' || q.stage === 'choose-route' ? q.from : q.to;
  var metres = Math.round(Math.hypot(target.x - p.x, target.y - p.y) / 10);
  if (q.stage === 'collect') return 'Collect cargo at ' + q.from.name + '  (' + metres + 'm) — gold ring';
  if (q.stage === 'choose-route') return 'Cargo loaded — press [1] safe channel or [2] reef shortcut';
  return 'Deliver to ' + q.to.name + ' · ' + (q.routeKind === 'reef' ? 'REEF SHORTCUT' : 'safe channel') + ' · ' + metres + 'm · +' + (q.reward + q.bonus) + ' coins';
};
