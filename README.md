[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/WeiAn77/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/WeiAn77/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON VOID — Arcade Space Shooter

An original neon arcade space shooter built for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Pilot the last starfighter against endless waves of the swarm: blast Drifters, Weavers, Bulwarks and diving Stingers, chain kills into a combo multiplier up to x8, and grab power-ups — Spread Shot, Rapid Fire, Shield, and rare +1 Life drops. Three lives, escalating waves, a best score that persists, and a game-over screen with your final score.

## How to play

- **Move:** Arrow keys / WASD, or steer with the mouse
- **Fire:** Space, or click / hold the mouse button
- **Pause:** P · **Mute:** M · **Start / restart:** Enter

Score sits at the top of the screen, lives are counted as ships in the top-left corner, and the wave number is in the top-right. Bulwark enemies shoot back; Stingers dive straight at you. Kills within 3 seconds of each other build the combo — take a hit and it resets.

## Run it

No build step, no network, no libraries — plain static files:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly from any static server. The game is a single HTML page with ES modules under `game/src/` (`config`, `random`, `input`, `sound`, `world`, `render`, `shots`, `main`). Sound is synthesized live with WebAudio; the screenshots in `screenshots/` are staged by `?shot=start|play|wave|end&seed=1` driving the real game forward with a simple autopilot.

## License

MIT — see [LICENSE](LICENSE).
