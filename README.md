<h2 align="center">Game2Sim: Scaling Long-Horizon Environments for Robot-Use Agents</h2>

<p align="center">
  Wenzhen Li<sup>1,*</sup> · Haojian Huang<sup>2,3,*</sup>
</p>

<p align="center">
  <sup>1</sup>University of Macau · <sup>2</sup>The Hong Kong University of Science and Technology (Guangzhou) · <sup>3</sup>The University of Hong Kong
  <br>
  <sup>*</sup>Equal contribution
</p>

<p align="center">
  <a href="https://primorlee.github.io/Game2Sim/"><b>Project Page</b></a> ·
  <a href="skills/game2sim/SKILL.md"><b>Skill</b></a> ·
  <a href="CATALOG.md"><b>53 Games</b></a> ·
  <a href="CONTRIBUTING.md"><b>Contribute</b></a> ·
  <b>Paper</b> (coming soon)
</p>

<p align="center">
  <a href="https://primorlee.github.io/Game2Sim/"><img src="https://primorlee.github.io/Game2Sim/card.jpg" width="100%" alt="Screenshots of video games on the left, a robot pushing a piano in a simulator on the right"></a>
</p>

Robot-use agents act in the physical world through a robot, as computer-use agents act through a screen. They need long tasks in many different worlds, and video games already have them. Game2Sim turns one game after another into a simulation environment. The game sets the task, and a robot does the work. We sort 53 games by the main ability they test, describe one procedure for turning a game into a benchmark, and work through a first example with ten levels adapted from R.E.P.O.

## One procedure, many environments

New games bring their own goals and rules. New levels bring new difficulties. New layouts come from a random seed, and these are some of them for one level of our first example. The [project page](https://primorlee.github.io/Game2Sim/) opens with a short film of five levels through the eyes of the robot. It also has [one whole run](https://primorlee.github.io/Game2Sim/#long), in which a script makes 258 tool calls.

<p align="center">
  <a href="https://primorlee.github.io/Game2Sim/#scale"><img src="https://primorlee.github.io/Game2Sim/media/v4-wall.webp" width="100%" alt="Dozens of house plans seen from above, each with its own rooms and furniture"></a>
</p>

## Open call for contributors and co-authors

**Turn your favorite video game into a robotics benchmark.**

We invite researchers and developers to build tasks for Game2Sim. A substantial contribution to the paper is reviewed for co-authorship. The [authorship policy](AUTHORSHIP.md) says what counts and how we decide.

One game is built and two are next. The other 50 are waiting in the [catalog](CATALOG.md).

1. **Claim.** Pick a game, or bring your own, and [propose the one part of it](https://github.com/primorLee/Game2Sim/issues/new?template=propose-task.md) that you want to build. We aim to answer within a week.
2. **Build.** The Skill leads you and your AI assistant from the rules of the game to a tested task. A laptop is enough for many simulators, and you do not have to train a policy.
3. **Review.** Open a pull request. One reviewer reruns your code, and another checks what the task measures. Both follow the [review criteria](REVIEW.md).
4. **Merge.** The task joins the repository with your names on it. If the next version of the paper uses it, its authors are reviewed for co-authorship.

The [contribution guide](CONTRIBUTING.md) goes through every step. If this is new to you, start with one of the [two starter ideas](STARTER_IDEAS.md).

## Use the Game2Sim Skill

The Skill works with Claude Code, Codex, and other assistants that read `SKILL.md` files. It is written for any game, any robot, and any physics simulator. Get the repository and start your assistant in it:

```bash
git clone https://github.com/primorLee/Game2Sim.git
cd Game2Sim
```

If you want to contribute a task, clone your own fork, as the [contribution guide](CONTRIBUTING.md) shows. Then say what you want to build:

> Use the Game2Sim Skill to turn **the timed loading of furniture** in **Moving Out 2** into a robot task in **Isaac Lab**.

It takes you through eight steps: the rules, the robot, the physical actions, an original scene, the scoring, the plans that should win and lose, the tests, and the pull request. It stops three times to ask you. Then it helps you grow one level into many, with new layouts from random seeds and new levels with their own difficulties.

To use it in another project, copy the folder `skills/game2sim` to `.claude/skills/` for Claude Code or to `.agents/skills/` for Codex.

The [worked example](examples/parcels-toy) shows a finished task folder. It needs no simulator and runs in seconds with Python alone:

```bash
python skills/game2sim/scripts/run_trials.py examples/parcels-toy --replay
python skills/game2sim/scripts/check_task.py examples/parcels-toy
```

On Ubuntu and macOS, write `python3`.

## What is in the repository

| | |
|---|---|
| [`skills/game2sim/`](skills/game2sim) | The Skill, with its reference pages, scripts, and the template of a task folder |
| [`tasks/`](tasks) | Accepted tasks. The first ones are on their way |
| [`examples/parcels-toy/`](examples/parcels-toy) | A small worked example without a simulator |
| [`CATALOG.md`](CATALOG.md) | 53 games, with the ability each one tests, a part to start with, and the robot we suggest |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | From the claim to the pull request |
| [`AUTHORSHIP.md`](AUTHORSHIP.md) | Credit and authorship |
| [`REVIEW.md`](REVIEW.md) | What the two reviewers check |

The code of the ten R.E.P.O. levels is not in the repository yet. It will go into `examples/repo/`. So far only scripts have played these levels, and their three checks are still to come.

## License

Everything in this repository is released under the [MIT license](LICENSE). Assets with other terms are listed in the `ASSETS.md` of their task.

## Citation

```bibtex
@misc{li2026game2sim,
  title  = {Game2Sim: Scaling Long-Horizon Environments for Robot-Use Agents},
  author = {Li, Wenzhen and Huang, Haojian},
  year   = {2026},
  month  = dec,
  note   = {Technical report},
  url    = {https://primorlee.github.io/Game2Sim/}
}
```

Game images and icons belong to their rights holders and are shown to identify the games. Game2Sim is not affiliated with them. Tasks in this repository use original scenes and contain no files of the games.
