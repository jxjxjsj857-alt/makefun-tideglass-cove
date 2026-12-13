# makefun-tideglass-cove

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jxjxjsj857-alt/makefun-tideglass-cove/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jxjxjsj857-alt/makefun-tideglass-cove/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tideglass Cove** — one dock, three waters, fourteen kinds of fish. The
cove is drawn in cutaway, so you watch the school drift under the surface
while your bobber rides on top of it. Aim with the mouse, hold to charge
the cast, and read the water: nibbles are lies, and only the **!** means
strike. Then the fight is a tension problem — hold to reel while the needle
sits in the green, release when the fish flashes and runs, because slack
line shakes the hook free and a screaming line snaps.

Three spots (Sunny Shallows, Kelp Forest, the Deep Drop) hold different
fish, and so do dawn, dusk, night, rain and fog: Moon Koi only surface
under a moon, the Lantern Eel carries its own light through night rain,
and the Tideglass Leviathan is down in the dark if your line can hold it.
Sell the creel at the tackle shop, upgrade rod, line and lure through
three tiers each, chase the daily quest, and fill the catch log — every
species with its count and best length. Fully synthesized WebAudio:
waves, rain, the rude little bite alarm, reel clicks and a catch jingle
that grows with rarity. No libraries, no network, no build step: plain
ES modules under `game/`.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand in (copies `game/` and `screenshots/` to `/output`, writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: mouse aims, hold Space/click/touch to charge and release to
cast, press on the **!** to strike, hold/release to work the tension.
1/2/3 change spot, B creel & shop, L catch log, H help, P pause, M mute.

Source layout, one job per file: `game/src/config.js` (spots, species,
tackle, sky), `game/src/world.js` (cast, bite and fight rules),
`game/src/render.js` (cutaway cove, fish, HUD and panels),
`game/src/input.js` (keys, mouse, touch), `game/src/audio.js`
(synthesized sound), `game/src/shots.js` (screenshot scenes),
`game/src/random.js` (seeded rng), `game/src/main.js` (boot and loop).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
