# aurora-button-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Siriusbounty/aurora-button-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Siriusbounty/aurora-button-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Aurora Button is a complete championship curling game under the northern lights: four ends of eight stones against a rival skip that searches real throws through the physics simulator, with curl, takeouts, guards, hammer rotation, live sweeping that melts a slick brush lane and carries your stone farther, synthesized rink audio, and a full scoreboard — all in static files with no network requests, played with keyboard and mouse.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. Aim with the mouse, hold and release to throw, set the handle with A/D, and mash SPACE to sweep. Keys 1/2/3 pick the rival skip's strength (Club, Pro, Champion) on the title screen; M mutes.

To hand the entry in the way the grader reads it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=dn3tcxxh&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
