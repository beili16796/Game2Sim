# Notes — rob-run-street-dropoff

Proposal issue: https://github.com/primorLee/Game2Sim/issues/120 (label `proposed`).
Draft pull request: https://github.com/primorLee/Game2Sim/pull/139
Branch: https://github.com/beili16796/Game2Sim/tree/rob-run-street-dropoff

Final trial table (16 seeds 100–115): win 16/16 completed, score 5, 376.8 s mean; lose 0/16, busted
at 33.3 s mean; lose with `noticed` off 16/16 completed; shortcut 0/16, all 16 `dropped_good` and
rejected, safety cap reached. `check_task.py --write` reports "The folder is ready for a review."

## What this folder is

One street block from ROB RUN (Looty Bay): a shop counter holding five crates of goods, a drop-off table
beside a van, and one police officer walking a patrol loop over the lane between them. A wheeled Franka
Emika Panda arm moves the crates one at a time. It is busted if the officer keeps it in view for one
second, and it must not push the crates along the ground or drop them into the bay from above.

## How it was built

- The environment is MuJoCo 3.8.0 with the MuJoCo Menagerie Panda (`env/assets/panda`, pinned to commit
  75baad4273c9baa79bbafd158a96098831a96b3a, Apache-2.0) mounted on a wheeled base built by code.
- The first attempt used Menagerie's TIAGo model. Its compliant hook gripper could not hold a crate: the
  fingers contact only the crate's back edge, the closing force is weak and the crate slipped out of
  every lift (top-down, side, hook-under-handle and cylinder goods were all tried). The Panda's parallel
  gripper holds the same crate after the physics step was brought to 2 ms and the arm target refined
  against the actual tip pose.
- The base is a free-joint wheeled platform; a station-keeping controller holds its pose while the arm
  works, otherwise the arm's reaction torques roll it away.
- One physics step is 2 ms; the control step is 20 ms; a trial takes about 20 s of wall time for the
  winning plan (six minutes of CPU trial time in total for the sixteen reported seeds).
- The seed sets the five of six rack slots, the five of six drop-off slots and the officer's patrol phase.
- The difference between the plans is one decision: `win` crosses the lane just after the officer has
  turned his back and walks up (+y), `lose` crosses the moment the officer starts walking down (-y)
  toward the lane, `shortcut` crosses like `win` but lets each crate fall 0.20 m into the bay.

## What was checked

- 24 unit tests (rules and detectors without the simulator; two simulator tests skip when MuJoCo is absent).
- `check_task.py`: the winning plan completes every trial, the losing plan completes none, the losing
  plan completes all trials with `noticed` off, the shortcut scores no more than the winning plan and
  always carries a prohibited event (`dropped_good`).
- Videos: a win (seed 100) and a loss (seed 100) rendered from the recorded state with the hand-camera
  inset, score, plan, seed and speed on screen.

## What is left for the maintainer / author

- The pull request is a draft; mark it ready when the checker is clean.
- The rules come from secondary sources (4Gamers FAQ article, thegameswiki, howtoplayhub) and were not
  checked against the game itself.
- Upload the 16 state recordings to the dataset (they are about 1.5 MB each and not committed).
- OpenReview profile and name/affiliation/e-mail for the ICML author list.
