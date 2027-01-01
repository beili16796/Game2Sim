# ROB RUN: carry five crates past a patrolling officer

A mobile Franka Emika Panda truck-fetches five crates of goods from a shop's goods table to a drop-off
table beside a van. A police officer walks a patrol loop over the lane in between, watching it. The robot
has to cross the lane only while the officer has turned his back and walks away; if the officer keeps the
robot in view for one second the attempt is busted. A high score means all five crates were carried
through and set down in the drop-off bay without being seen.

## Task

- Task ID: `rob-run-street-dropoff`
- Proposal: https://github.com/primorLee/Game2Sim/issues/120
- Authors, three at most, and what each one did: @beili16796 — chose the game and the part, checked the rules and the evidence, will check every number; an AI assistant drafted the code, ran the trials and wrote the notes; every number is checked by @beili16796.
- Others who helped: none yet
- Ability: Awareness of others
- Decision being tested: whether the robot waits behind cover until the officer has turned away and walks up the lane before crossing, or starts crossing when the officer is at the far end and begins walking down toward the lane.
- Changes to the rules of the game: see [RULES.md](RULES.md). Five crates instead of a backpack haul; the police are one scripted officer with a sight cone; combat, vehicles and the rest of the city are left out.

## Environment

- Simulator and version, hardware, dependencies: MuJoCo 3.8.0, CPU physics, on a Windows 11 laptop with an RTX 5080 16 GB (used only to draw pictures and videos), Core Ultra 9 275HX, 32 GB RAM. `env/requirements.txt` installs `mujoco==3.8.0`, `numpy` and `pillow`.
- Robot: wheeled base with one Franka Emika Panda arm (MuJoCo Menagerie `franka_emika_panda`, Apache-2.0) and its two-finger gripper, one robot. The wheeled platform and its two drive wheels are built by code in `env/assets/panda/panda_mobile.xml`; the arm and gripper are unchanged from the Menagerie model. The catalog lists a wheeled robot with a gripper.
- What the policy sees: the robot's head camera (MuJoCo Menagerie Panda does not carry a camera; the scene camera `head_camera` above the arm looks along the arm's forward direction), the pose of the robot and of its held crate, and the officer's current position and facing direction. The reference plans read the true state.
- What the policy controls: the wheels (differential speed command in m/s turned into rad/s actuator commands at 50 Hz), the seven arm joints (position commands through the model's position actuators), and the gripper tendon (0 closed, 255 open).
- Start and seeds: a seed chooses five of six goods slots on the goods table, five of six slots on the drop-off table, and the phase of the officer's patrol (20 s period). Seeds 100–115 are the reported table; 0–99 and other seeds were only used while building.
- Your own policy: a policy is a generator function of `policies/plans.py` that receives the `Panda` robot of `env.sim.Sim`; `run_trials.py tasks/rob-run-street-dropoff --try <name>` plays it and leaves the table alone. The robot object allows `drive_to(x, y)`, `turn_to(yaw)`, `grasp(crate)`, `place(x, y, table_z)`, `drop(...)`, `back_off()`, `arm_stow()`, `wait(s)` and `wait_for_patrol('up_start'|'down_start')`, and exposes `sim`, `sim.layout`, `sim.game`, `tip_pose()` and `base_xy()`.
- What is simplified: one officer is a mocap figure without collisions; the robot is a custom wheeled platform with the Menagerie Panda arm; the goods are light crates (0.08 kg); the gripper friction is raised to hold them; deliveries count after a settle time; there is no other character, no combat and no alarm.

## Run it

```bash
pip install -r env/requirements.txt
python skills/game2sim/scripts/run_trials.py tasks/rob-run-street-dropoff --try nothing
python skills/game2sim/scripts/run_trials.py tasks/rob-run-street-dropoff --replay
python skills/game2sim/scripts/check_task.py tasks/rob-run-street-dropoff
```

## Results

<!-- results -->
<!-- /results -->

- Videos: TODO
- What was checked in the original game, and what only in simulation: the sources are secondary (a news site quoting the official FAQ and two community guides); rules were not checked against a copy of the game.
- Checks that do not pass or do not apply, and why: none yet recorded.

## Work record

- Human hours: 0 so far (AI assistant drafted the task while the owner reviews)
- What an AI assistant did, and who verified it: an AI assistant drafted the environment, ran the trials and wrote the notes; @beili16796 is to check every number.
- Attempts that failed, and what fixed them: TIAGo's hook gripper could not hold a crate (the crate slipped in every lift); replaced by the Menagerie Panda arm on a wheeled base, 2 ms physics step, station keeping of the base while the arm moves.
- Help from the core team: none yet
- Known limits: the officer is a scripted patrol; the goods are light and friction is raised; the videos are not made yet.
