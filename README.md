# The Ninth Ferry — chart, sail and deliver across a drowned archipelago

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/jehan771/ninth-ferry-openworld/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/jehan771/ninth-ferry-openworld/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world 2D archipelago in one canvas. You are **Wren, courier of the Ninth
Ferry** — the last boat still running between nine named islands in a drowned
world. Walk the beaches, villages and forests on foot; board your ferry at any
dock and sail the channels; carry cargo through a six-delivery story chain
(glass bells, anchor iron, lantern oil, star charts, lamp glass, paper moons),
choosing each time between the **safe channel** and the **reef shortcut** past
the Sunken Galleon. Discover all 12 named landmarks, pocket 24 tide-pearls,
weather squalls that shove the ferry sideways, and watch dusk light the
Widow Lighthouse. After the chain, harbour work runs forever.

## How to play

Open `game/index.html` in desktop Chrome — it plays fully offline, no install.

| Input | Action |
| --- | --- |
| **W A S D** / arrows | Walk ashore · sail / steer / brake at sea |
| **Shift** | Sprint on foot |
| **E** | Board the ferry at a dock · step ashore in the shallows |
| **Mouse click** | Set a walk waypoint (click the minimap for the full chart) |
| **Hold mouse** | Sail toward the cursor |
| **1 / 2** | Choose route: safe channel / reef shortcut (+bonus, mind the rocks) |
| **M** | Full sea chart — every island and landmark named, route dashed |
| **Space** | Ring the ferry bell |
| **H** | Help overlay |

Follow the gold ring and the dashed route on the minimap. The quest tracker
(top-left) always names the cargo, destination, distance and pay. Deep water
stops you on foot — that's what the ferry is for; pale shallows are where you
beach and step ashore.

## World & systems

- **9 named islands** (Port Saffron, Bellhaven, Ember Cay, Mothwood, Glasswater,
  Widow Rock, Turtleback, Lantern Atoll, Saltmarsh), each with its own biome,
  village, forest, dock and dirt paths.
- **12 discoverable landmarks** with name plates — market, bell tower, forge,
  shrine, observatory, lighthouse, spring, festival green, windmill, wreck…
- **Delivery chain + route choice**, coins, reputation, endless harbour runs.
- **Day cycle and weather**: calm, sea breeze, squalls with rain and wind push.
- Villagers wander their islands; gulls circle; pearls glint in the shallows.

## Source layout

`game/src/world.js` (islands/landmarks/terrain tests) · `player.js` (courier) ·
`vehicle.js` (ferry sailing) · `quests.js` (delivery chain + routes) ·
`map.js` (minimap + sea chart) · `input.js` (keyboard/mouse) ·
`render.js` (canvas painting + HUD) · `main.js` (boot, loop, `?scene=` staging
used for the screenshots: `cover`, `map`, `ferry`, `quest`).

`node main.ts` copies `game/` + `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the vendored
`vendor/makefun-game.ts`. Node 22+, standard library only.

## License

MIT — see `LICENSE`.
