# Tollkeeper — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/matthewchen0921/tollkeeper-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/matthewchen0921/tollkeeper-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

The ninth bell drowned a century ago, and something below the flood still
answers when it tolls. You are the Tollkeeper: climb fifteen floors of a
sinking bell tower, one branching map of rooms at a time, and silence the
bell before the water takes the stairs.

A complete roguelike deckbuilder in plain static files — no build step, no
network, no assets. Every card, enemy, relic and sound is drawn or
synthesised in code.

## The run

- **Branching map** — 15 floors of combat, elite, rest, shop, event and
  treasure rooms under one boss, generated fresh from the run seed
  (`?seed=` replays a run exactly).
- **Card combat** — energy, a hand of five, draw / discard / exhaust piles,
  enemy intents shown before they strike, block, and statuses: Vulnerable,
  Weak, Frail, Poison, Strength, Dexterity, Thorns, Regen, Ritual.
- **The Chime** — every third card you play each turn tolls the great bell:
  damage to every enemy and block for you. Cards that add Chime pips make
  cheap decks sing.
- **Deckbuilding** — a 38-card pool across three rarities with synergies
  (poison, block-as-damage, exhaust, strength, chime), card rewards with a
  skip, upgrades at rest sites, card removal and relics in the shop.
- **Relics & potions** — 15 relics and 6 potions that bend the rules of a
  run; elites drop relics, treasure rooms hold them, potions ride in the
  top bar and are drunk with a click mid-combat.
- **Events** — flooded chapels, a ferryman, a choir of eels: choices that
  trade HP, gold, cards and curses.
- **Score & grade** — floors, kills, elites, remaining HP and time roll up
  into a run score and an S/A/B/C/D grade on the victory and defeat screens.

## Controls

Mouse: click a card, then click its target (untargeted cards play at once).
Keyboard: `1`–`9` play a card, `←`/`→` choose a target, `E` or `Space` end
the turn, `D` view the deck, `Esc` pause. `M` mutes.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.
The entrypoint that hands the game in is `main.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

`game/` is the game (index.html, style.css, and `src/` modules split by job:
rng, cards, enemies, relics, map, combat, art, audio, ui, main).
`screenshots/` holds four real renders of it. `vendor/makefun-game.ts` is
the make.fun kit library, unchanged, used by `main.ts` to write the dossier.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yg6b1b3z&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
