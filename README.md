# EMBERLEDGER — every card you burn to ash banks Light for the road ahead: 62 cards (124 forms), 36 relics, 24 foes, 6 bosses, 18 events, 10 flasks, 27 rooms a run

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/permanaraya26-hash/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/permanaraya26-hash/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**EMBERLEDGER** is an original roguelike deckbuilder for the [make.fun best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600): you are the Ledger-Keeper crossing three dark chapters with a deck of account-book spells and one lantern. Any card in hand can be **burned to ash** instead of played — gone for the fight, but it banks **Light**. Light is the thread between combat and map: at 5+ Light fogged rooms reveal, 5 Light buys a shortcut that skips a map row, 3 Light warms you for 8 HP on the road, and in combat 3 Light fuels the **Flare** that scorches every foe. Every turn asks the same question twice: play this card now, or burn it to light the road ahead?

## How it plays

- **62 cards (124 forms with upgrades)** — attacks, skills and powers across starter/common/uncommon/rare; card text is generated from the effect table, so numbers never lie. Keywords: Exhaust, Retain, Burn, Exposed (+50% attack damage), Dimmed (−25% damage), Ward, Strength, Dexterity, Thorns, Regen.
- **Complete run**: branching map of **27 rooms** (3 chapters × 9 rows) — fights, elites, events, rests, shops, treasure, and a **boss at the end of each chapter** (6 bosses in the pool, each with a second phase). **24 foes** telegraph intents (attack / Ward / buff / hex / drain / thorns) by archetype.
- **36 relics** with real hooks (burning banks more Light, cheaper Flares, reveal-all map, Phoenix Feather revive…), **18 events** with priced choices, **10 one-use flasks**, gold, card rewards (take 1 of 3 or skip), rest heal-or-upgrade, shop with card removal.
- **Energy 3, draw 5**, hand up to 10; deck/discard/burned piles always visible. Meta stats (runs, wins, cards burned all-time) persist in localStorage.
- **Mouse + keyboard**: click cards/foes/rooms, or 1–9 select · Enter play · **B burn** (right-click a card also burns) · F flare · E end turn · Q/W/E flasks · D deck · ? help · M mute · Esc close.
- Seeded runs via `?seed=`; deterministic screenshot states at `?shot=combat|map|reward|boss&seed=1` (see `shots.json`), staged through the real engine.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network request: `game/index.html` plus its ES modules under `game/src/`, all local, all art drawn in code on one canvas, sounds synthesised with WebAudio.

## Layout

- `game/src/data.js` — 62 cards, 36 relics, 24 foes, 6 bosses, 18 events, 10 flasks (title-screen counts read from these arrays)
- `game/src/engine.js` — run state, branching room map, combat, Light economy, rewards/shop/rest/events
- `game/src/render.js` — canvas art: keeper, foes with intent badges, cards, map, every screen
- `game/src/main.js` — input (mouse + keyboard), frame loop
- `game/src/shots.js` — deterministic screenshot states, played for real
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/random.js` — seeded RNG
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)

## Entry

Built for the make.fun bounty **best-roguelike-deckbuilder-game-20261212-1600** by [@swift-coyote-45](https://make.fun/) · GitHub [permanaraya26-hash](https://github.com/permanaraya26-hash). MIT licensed.
