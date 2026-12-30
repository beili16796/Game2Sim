# Contribute a task

A contribution is one part of a video game, rebuilt as a robot task that others can run and check. The [Game2Sim Skill](skills/game2sim/SKILL.md) leads you and your AI assistant through all of it.

| Step | What you do | What we do |
|---|---|---|
| [1. Claim](#1-claim-one-part-of-a-game) | Open a proposal | Confirm the scope and label it `claimed`. We aim to answer within a week |
| [2. Build](#2-build-the-task) | Build the task folder with the Skill | Answer questions in the issue |
| [3. Check](#3-check-it) | Run the three checks | The same script runs on GitHub for every pull request |
| [4. Pull request](#4-open-a-pull-request) | Open a draft early, and mark it ready when the checker finds no problem | Two reviews. We aim to start them within two weeks |
| [5. Merge](#5-after-the-merge) | Agree to the final version | Merge, credit you by name, and review your work for the paper |

## Before you start

- **Computer.** A laptop is enough for MuJoCo and other simulators that run on the CPU. Isaac Lab needs an NVIDIA RTX graphics card. Use the simulator you know, as long as a reviewer can install it for free.
- **Training.** You do not have to train a policy. Scripted plans are enough.
- **The game.** You have to know how it plays, from your own copy or from recordings.
- **An assistant.** The Skill is written for Claude Code, Codex, and similar tools. You can also follow its pages by hand.
- **Questions.** [Open an issue](https://github.com/primorLee/Game2Sim/issues/new). It does not have to be a proposal.

## 1. Claim one part of a game

Check the [catalog](CATALOG.md), the [open issues](https://github.com/primorLee/Game2Sim/issues), and the folders in [`tasks/`](tasks). Then fork the repository on GitHub, and create a branch and the task folder. The ID is the catalog ID and the part you build:

```bash
git clone https://github.com/<your-name>/Game2Sim.git
cd Game2Sim
git switch -c powerwash-simulator-panel
python skills/game2sim/scripts/new_task.py powerwash-simulator-panel
```

The script creates `tasks/powerwash-simulator-panel/` from a template. Every `TODO` in it is something to fill in.

Do steps 1 and 2 of the Skill in this folder. They need no confirmation, and they end with a one-page brief: the part, its rules with sources, the robot, and the plans that should win and lose. Post the brief with [**Propose a task**](https://github.com/primorLee/Game2Sim/issues/new?template=propose-task.md).

A maintainer confirms the scope, records the lead and the next milestone in the issue, and labels it `claimed`. Go on with step 3 of the Skill after that.

- A claim covers one part. Other teams can claim other parts of the same game.
- If two teams propose the same part, the first complete proposal gets it.
- Post a short update in the issue every two weeks. If none comes, we ask, and one week later the part is open again. Time in which you wait for us does not count.
- Anybody may build a [starter idea](STARTER_IDEAS.md) for practice, without a proposal and even if another team has claimed it. To get your version merged, propose it first, like any other part.

## 2. Build the task

Go on in the same folder with step 3 of the Skill.

| File or folder | Contents |
|---|---|
| `README.md` | The task on one page, with the commands to install, reset, and evaluate, and links to two videos, a win and a loss. For basic manipulation, a win and the shortcut |
| `RULES.md` | Every rule with its original number, its source, your number, and the reason for any change |
| `ASSETS.md` | Origin, license, changes, and download instructions for every asset |
| `NOTES.md` | What is done, what is open, and what failed, for the next person or assistant |
| `task.json` | The plans, the seeds, and the tested rule, read by the scripts |
| `env/` | Environment code, configuration, and pinned dependencies |
| `policies/` | The winning plan, the losing plan, and the shortcut |
| `tests/` | Tests for the rules, the detectors, and the reset. GitHub has Python 3.9 and 3.13 and nothing else, so a test that needs your simulator has to skip itself there, as in the template. You can [see this on your computer](skills/game2sim/references/testing.md#tests-on-github) before you push |
| `results/` | `trials.csv` and the trace of every trial |

State the units, and keep the score of the game apart from any score you add. Leave out passwords, private data, and everything that comes from the files of the game.

An AI assistant can help with the code, the tests, and the documentation. You choose the question, give the reason for every change to the rules, and check the evidence. Record the hours people worked, what the assistant did, the attempts that failed, and any help from the core team.

## 3. Check it

Commit your work first, because every row of the trial table names the version of the code that played it.

```bash
python skills/game2sim/scripts/run_trials.py tasks/powerwash-simulator-panel
python skills/game2sim/scripts/check_task.py tasks/powerwash-simulator-panel --write
```

The checker looks at the files, the trial table, and the three checks of the Skill. All plans use one robot controller and the same seeds.

1. The winning plan completes every trial, and the losing plan none. The two differ in one decision.
2. With the tested rule switched off, the losing plan completes the trials it lost.
3. The shortcut scores no more than the winning plan, and it completes no trial by an action that the game forbids.

Basic manipulation has no losing plan, so say why check 2 does not apply. Record a timeout separately from a loss under the rules of the game. After a change to the environment or to a plan, commit it and play the trials again with `--again`.

## 4. Open a pull request

Open a draft pull request from your fork to `main` as soon as your environment can be reset on another computer, and link the proposal. The automatic check stays red until the folder is complete, and that is fine for a draft.

When `check_task.py` reports no problem, mark the pull request as ready for review. A check that does not pass is no obstacle if the README names it and gives the reason. Files over 10 MB go into a release or an archive, with a link.

The repository uses the [MIT license](LICENSE). By opening a pull request, you agree to publish your work under it. Assets of other people keep their own license, and `ASSETS.md` names it.

One reviewer reruns your code, and another checks what the task measures. Both follow the [review criteria](REVIEW.md) and answer **accept**, **revise**, or **defer**, with reasons.

## 5. After the merge

Your task has its own folder in [`tasks/`](tasks) with your names on it, and people cite it with its authors, title, repository path, and release commit. You stay the contact for it. If something breaks later, we open an issue and ask you first.

At the next cutoff we decide whether the paper uses your task. If it does, your work is reviewed for co-authorship. The [authorship policy](AUTHORSHIP.md) says what counts and how we decide.

## Then grow it

One level that passes is enough for a merge. We want many long environments, so go on from there:

- **New layouts.** Let a random seed lay out the scene. Scan a hundred layouts, and play the winning plan on seeds that nobody used while building.
- **New levels.** Add levels that are each hard in a new way. Each one gets its own task folder. For a new level of your own task, a note in its issue is enough, and you need no new proposal.
- **Longer rounds.** Let early decisions change what can be reached later.

The page on [scaling](skills/game2sim/references/scaling.md) shows how.
