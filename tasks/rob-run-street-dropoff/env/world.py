"""The street block of one seed, in numbers, without a simulator.

A seed changes which five of the six rack slots carry goods, which five of the six
drop-off slots are used, and the phase of the officer's patrol. Everything else is
fixed, so the same seed gives the same start on every computer.
"""

import hashlib
import math

CRATES = 5
RACK_X = 3.20  # crates on the low goods pallet
DROP_X = 10.65  # painted drop-off bay on the asphalt
SLOT_Y = (-2.75, -2.61, -2.47, -2.33, -2.19, -2.05)  # six slots on the rack, 14 cm apart
PALLET_TOP = 0.30  # wooden workbench under the goods
DROP_FLOOR = 0.0
CRATE_HALF = (0.045, 0.05, 0.045)  # body box half sizes; a handle frame rises 0.14 m above its top  # x, y, z half sizes: the fingers close along x
CRATE_REST_Z = PALLET_TOP + CRATE_HALF[2]  # 0.345 on the workbench
DROP_REST_Z = DROP_FLOOR + CRATE_HALF[2]  # 0.035 on the asphalt
DROP_ZONE = (DROP_X - 0.32, DROP_X + 0.32, -2.82, -1.98, 0.28, 0.50)  # x low/high, y low/high, z low/high

STAND_X = (2.60, 10.05)  # where the robot stands to reach the rack and the drop-off bay
WAIT_X = (4.95, 9.05)  # waiting spots outside the exposed lane
ROBOT_START = (2.60, -2.40, 0.0)  # x, y, yaw

PATROL_X = 7.0
PATROL_BOTTOM = -0.6
PATROL_TOP = 2.2
PATROL_SPEED = 0.35  # m/s
PAUSE_S = 2.0  # at each end, including the 0.8 s turn
TURN_S = 0.8
PERIOD_S = 2.0 * ((PATROL_TOP - PATROL_BOTTOM) / PATROL_SPEED + PAUSE_S)  # 20.0 s

CONE_RANGE = 4.2  # m
CONE_HALF_DEG = 25.0
NOTICED_S = 1.0  # s of continuous sight before the attempt is busted
SAFETY_CAP_S = 700.0  # own choice, not a rule of the game
ROBOT_SPEED = 0.46  # m/s, about the wheel limit of TIAGo


def _draw(seed, salt, count, k):
    """k distinct indices in [0, count), from the seed alone."""
    pool, out = list(range(count)), []
    for i in range(k):
        h = hashlib.sha256(f"{seed}:{salt}:{i}".encode()).digest()
        out.append(pool.pop(int.from_bytes(h[:8], "big") % len(pool)))
    return sorted(out)


def layout(seed):
    """The start of one seed: slots, crate poses, patrol phase, robot pose."""
    rack = _draw(seed, "rack", len(SLOT_Y), CRATES)
    drop = _draw(seed, "drop", len(SLOT_Y), CRATES)
    h = hashlib.sha256(f"{seed}:phase".encode()).digest()
    phase = round(int.from_bytes(h[:8], "big") % int(PERIOD_S * 1000) / 1000.0, 3)
    crates = {}
    for i in range(CRATES):
        crates[f"crate{i}"] = (RACK_X, SLOT_Y[rack[i]], CRATE_REST_Z + 0.002)
    return {
        "seed": seed,
        "rack_slots": [SLOT_Y[i] for i in rack],
        "drop_slots": [SLOT_Y[i] for i in drop],
        "crates": crates,
        "officer_phase": phase,
        "robot_start": list(ROBOT_START),
    }


def patrol(phase, t):
    """Officer state at time t for a patrol that starts at cycle time `phase`.

    Returns (y, angle_rad). The officer walks between PATROL_BOTTOM and PATROL_TOP.
    angle is the facing direction in the xy plane: +90 deg = +y (walking up),
    -90 deg = -y (walking down); the turn passes through 0 deg (facing +x).
    """
    u = (t + phase) % PERIOD_S
    walk_s = (PATROL_TOP - PATROL_BOTTOM) / PATROL_SPEED  # 8.0 s
    # order inside one period: walk up, pause at top, walk down, pause at bottom
    if u < walk_s:  # walking up, facing +y
        return PATROL_BOTTOM + PATROL_SPEED * u, math.pi / 2
    u -= walk_s
    if u < PAUSE_S:  # at the top: turn from +y to -y during the first TURN_S
        return PATROL_TOP, _turn_angle(u, math.pi / 2, -math.pi / 2)
    u -= PAUSE_S
    if u < walk_s:  # walking down, facing -y
        return PATROL_TOP - PATROL_SPEED * u, -math.pi / 2
    u -= walk_s
    return PATROL_BOTTOM, _turn_angle(u, -math.pi / 2, math.pi / 2)


def _turn_angle(u, a0, a1):
    """Turn from a0 to a1 over TURN_S seconds through 0, then hold a1."""
    if u >= TURN_S:
        return a1
    f = u / TURN_S
    # both turns pass through 0 rad (facing +x): +90 -> 0 -> -90 and -90 -> 0 -> +90
    return a0 * (1.0 - f)


def patrol_phase_kind(phase, t):
    """'up' while walking up, 'down' while walking down, 'turn' during a turn, 'pause' facing an end."""
    u = (t + phase) % PERIOD_S
    walk_s = (PATROL_TOP - PATROL_BOTTOM) / PATROL_SPEED
    if u < walk_s:
        return "up"
    u -= walk_s
    if u < PAUSE_S:
        return "turn" if u < TURN_S else "pause_top"
    u -= PAUSE_S
    if u < walk_s:
        return "down"
    u -= walk_s
    return "turn" if u < TURN_S else "pause_bottom"


def describe(seed):
    """The layout in numbers for scan_layouts.py: reach, ways, timing, and what is wrong."""
    lay = layout(seed)
    # robot travel: for every crate from its stand to the drop-off stand and back
    way = 0.0
    for i in range(CRATES):
        ry, dy = lay["rack_slots"][i], lay["drop_slots"][i]
        out = (math.dist((STAND_X[0], ry), (WAIT_X[0], ry))
               + math.dist((WAIT_X[0], ry), (WAIT_X[1], dy))
               + math.dist((WAIT_X[1], dy), (STAND_X[1], dy)))
        back = (math.dist((STAND_X[1], dy), (WAIT_X[1], dy))
                + math.dist((WAIT_X[1], dy), (WAIT_X[0], ry))
                + math.dist((WAIT_X[0], ry), (STAND_X[0], ry)))
        way += out + back
    # exposed lane: the largest half width of the officer's view over the robot's lane
    tan = math.tan(math.radians(CONE_HALF_DEG))
    covered = 0.0
    for k in range(1, 200):
        dy = CONE_RANGE * k / 200.0
        covered = max(covered, min(tan * dy, math.sqrt(max(0.0, CONE_RANGE ** 2 - dy ** 2))))
    cross_s = (WAIT_X[1] - WAIT_X[0]) / ROBOT_SPEED
    window_s = (PATROL_TOP - PATROL_BOTTOM) / PATROL_SPEED + PAUSE_S  # walk away + pause
    arm_s = 14.0  # rough: approach, close, lift, place, open, retreat per crate
    wait_s = 5.0 * PERIOD_S / 2.0  # five crossings, half a period of waiting on average
    seconds = round(way / ROBOT_SPEED + 5 * arm_s + wait_s, 1)
    problems = []
    if covered + 0.10 > min(abs(WAIT_X[0] - PATROL_X), abs(WAIT_X[1] - PATROL_X)):
        problems.append("the waiting spots are inside the officer's view of the lane")
    if cross_s + 0.6 > window_s:
        problems.append("the exposed lane is too wide to cross while the officer walks away")
    for i in range(CRATES):
        if not -2.80 < lay["rack_slots"][i] < -2.00 or not -2.80 < lay["drop_slots"][i] < -2.00:
            problems.append(f"slot {i} is off the pallet")
    if any(b - a < 0.12 for a, b in zip(lay["rack_slots"], lay["rack_slots"][1:])):
        problems.append("two crates on the rack touch")
    if any(b - a < 0.12 for a, b in zip(lay["drop_slots"], lay["drop_slots"][1:])):
        problems.append("two drop-off slots touch")
    return {
        "objects": CRATES,
        "way_m": round(way, 1),
        "seconds_to_win": seconds,
        "covered_half_m": round(covered, 2),
        "cross_s": round(cross_s, 1),
        "window_s": round(window_s, 1),
        "problems": problems,
        "layout": lay,
    }








