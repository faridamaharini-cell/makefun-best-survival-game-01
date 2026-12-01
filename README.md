# makefun-best-survival-game-01

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/faridamaharini-cell/makefun-best-survival-game-01/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/faridamaharini-cell/makefun-best-survival-game-01/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberwild** is a top-down survival game: one clearing, one night, survive it.
Gather wood, stone, fibre and berries by day; craft a campfire, a torch, a
wooden spear and palisade walls; eat to keep hunger from eating your health;
and when the sun goes down, the grey wolves come hunting. A campfire's glow
holds them at the edge — until it doesn't.

Play it: serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play with keyboard and mouse in desktop Chrome.
No build step, no network requests, no libraries — plain canvas 2D and
synthesised WebAudio sounds.

- **WASD / arrows** — move. **Mouse** — aim; click (or Space) to chop, mine
  and gather. Hold the mouse down to keep swinging.
- **E** — eat berries or meat. **C** — crafting menu. **1–4** — craft a
  campfire, torch, spear or wall. **P** — pause. **M** — mute.
- **Day–night cycle** — 150 seconds a day. Hunger drains; starving drains
  health. Wolves spawn at nightfall, one more each day you survive, and drop
  meat. A campfire heals you nearby and keeps wolves circling its light.
- **Score** — days survived, wolves driven off, things crafted and gathered.

Screenshots in `screenshots/` are real renders of the game's own code,
staged deterministically with `?shot=day|night|base|craft&seed=1`.
