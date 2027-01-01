# NOTES — rob-run-street-dropoff (work in progress, 2027-01-02 01:25 Beijing)

## Where this stands

- Proposal issue: https://github.com/primorLee/Game2Sim/issues/120 (label `proposed`, posted 2027-01-02 00:40 Beijing).
- Fork: https://github.com/beili16796/Game2Sim, branch `rob-run-street-dropoff`, WIP commit `ac23faa`.
- Task folder created with `new_task.py rob-run-street-dropoff`. Most README/RULES/ASSETS/NOTES TODOs are still open.

## What is done

- `env/scene.xml`: original street block in MuJoCo 3.8.0: shop wall with braised wall/awning/sign, low workbench with five crates,
  drop-off bench with painted yellow bay, van, lamps, three procedural textures, officer (mocap) with a flat vision-cone mesh,
  five crates (box + handle frame), cameras `player`, `close` + TIAGo `head_camera`.
- `env/world.py`: seed layout (5 of 6 rack slots, 5 of 6 drop slots, officer patrol phase), patrol timeline,
  constants (cone 4.2 m / 25 deg, noticed 1.0 s, safety cap 700 s, wait spots x=4.95/9.05, stands x=2.60/10.05), `describe(seed)`.
- `env/rules.py`: `Game` (5 crates, rules `noticed` and `carried_only`, events delivered/rejected/pushed_good/dropped_good/noticed/busted/completed, safety cap).
- `env/detect.py`: template detectors + `Slide` (crate moved > 0.25 m while not held).
- `env/sim.py`: `Sim` (officer mocap, patrol, ray-cast line of sight against group 0, delivery/slide/dropped/noticed detectors).
- `env/robot.py`: TIAGo wheeled base (differential P-control), damped-least-squares IK on a private MjData, Cartesian `move_tip_to`,
  grasp/place/drop variants (currently configured for a hook/side grasp that does NOT hold — see below).
- `env/trial.py`, `policies/plans.py`: nothing/win/lose/shortcut; the decision is the patrol phase chosen for crossing
  (win: `up_start` = officer has turned his back; lose: `down_start` = officer starts walking toward the lane).
- `env/assets/tiago/`: MuJoCo Menagerie TIAGo (commit 75baad4), Apache-2.0, 5.1 MB, plus 9 procedural textures under `assets/tex/`.
- Local venv `.venv` with mujoco 3.8.0, numpy 2.4.6, pillow 13.0.0; offscreen rendering on the RTX 5080 verified.
- Scratch debug scripts live outside the repo in `../../scratch/`.

## Blocked: the TIAGo gripper does not hold goods

Tested on the Menagerie TIAGo model (commit 75baad4):
- the hand mesh (`gripper_link`) is a solid convex hull to local z 0.175; the fingers are narrow at z 0.13-0.19 and flare to
  9 cm at z 0.21-0.31; finger actuators are slow (damping 80, force 5.2 N) and the grasp contact sits on a chamfered throat;
- top-down, side, hook-under-handle and cylinder goods all slip/are ejected during the lift; the fingers never reach the
  symmetric contact needed to carry a crate.
- Root cause is the model's compliant hook gripper, not the scene or the plans.

## Next step

Switch the robot to a mobile Franka Emika Panda (Menagerie `franka_emika_panda`, parallel-jaw gripper, downloaded to
`menagerie/franka_emika_panda`, 35 MB): mount the Panda arm on a simple wheeled platform in the scene, rebuild `robot.py`
against Panda's seven arm joints + two finger joints (stroke 8 cm), keep `world.py`, `rules.py`, `sim.py` and `plans.py`.
The baseline can stay the same; the crate box is 9 x 10 x 9 cm with a handle frame on top.

After that: run `run_trials.py --only win --seeds 100` to debug, then all 16 seeds, `check_task.py --write`,
videos (player view + robot camera inset), recordings, README/RULES/ASSETS, draft PR linked to issue #120.

## Human still has to do

- OpenReview profile (Round 1 authors must create it now; activation can take two weeks).
- Answer maintainer questions on issue #120 within a day; confirm the officer/vision-cone simplification is acceptable.
- Check the ROB RUN rules against a real copy or recordings; the current sources are secondary (4Gamers FAQ, thegameswiki, howtoplayhub).
- Send name, affiliation and e-mail to the maintainers with (or right after) the pull request.
