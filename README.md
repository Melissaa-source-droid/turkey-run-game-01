# Gobble Dash — The Great Turkey Escape · turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Melissaa-source-droid/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Melissaa-source-droid/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash** is a turkey escape game: Thanksgiving is coming, and one
turkey has decided not to be dinner. Sprint across the farmyard at dusk,
jump the fences, hay bales and the rolling oven, slide under the farmer's
thrown carving knives, and grab corn to push the farmer back — because he is
right behind you, net in hand, the whole way. Reach the forest 1,200 metres
away and Thanksgiving is cancelled (for you).

The game is fully static and offline: plain HTML, Canvas 2D and ES modules
under `game/`, system fonts, synthesized WebAudio sound, no build step,
nothing fetched from the network.

## How to play

| Control | What it does |
| --- | --- |
| `Space` / `↑` / `W` / click | Jump — press again mid-air for a double jump |
| `↓` / `S` | Slide under the carving knife |
| `P` | Pause |
| `M` | Mute the sound |
| `R` / `Enter` | Restart after being caught or escaping |

- **Hazards:** fences, hay bales, the rolling oven (jump them), the carving
  knife (slide under it — never jump into it), mud puddles (they slow you
  down and let the farmer gain). Jump a fence, bale or oven by a whisker
  (under 26 px of clearance) for a **CLOSE! +15** near-miss bonus on top of
  the +5 dodge.
- **Pickups:** corn (+10, pushes the farmer back), pumpkin pie (+25), golden
  feather (+50). Fill the gobble meter for a 5-second **GOBBLE RUSH**:
  double points and a burst of speed.
- **Lives:** 3 hearts. Every hit costs one and lets the farmer lunge closer.
  If he reaches you — or your hearts run out — you're caught.
- **Win:** cover 1,200 m to reach the forest. Speed and spawn rate rise
  every 150 m, so the farm gets meaner the further you get.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the entry in (copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

The four staged shots (`?shot=start|play|danger|end`, fixed seed) are in
`screenshots/`: the title screen, a run in play, the farmer a wingbeat away
with a knife in the air, and the caught game-over screen.

## License

MIT — see [LICENSE](LICENSE).
