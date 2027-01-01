"""TIAGo on its wheeled base: drive, turn, and top-down grasp and place.

The arm joints are position controlled (actuators of the MuJoCo Menagerie TIAGo model).
IK only plans: it runs on a private MjData copy, then the arm follows the joint targets
through the actuators, so every motion is real physics. The fingers close along the
arm_7_link local y axis, so a top-down grasp turns the wrist 90 degrees to close along
world x. Arm moves follow a straight Cartesian line with IK waypoints, which keeps the
gripper from sweeping through the load or the robot itself.
"""

import math

import mujoco
import numpy as np

from env import world

DT = 0.02  # control step, s
WHEEL_R = 0.0985  # wheel radius, m
HALF_TRACK = 0.2022  # half the distance between the two wheels, m
MAX_WHEEL = 5.0  # rad/s, the actuator limit of the model
# Collision-free ready pose in front of the base (gripper pointing down, fingers along world x).
READY_Q = np.array([2.673, -0.853, 0.906, 2.341, -0.597, -1.414, 1.809])
READY_LOCAL = (0.45, 0.0, 0.52)  # where that pose puts the grasp point, relative to the base
TORSO_LIFT = 0.0
GRIP_OPEN = 0.045
GRIP_CLOSED = 0.0
TIP_LOCAL = np.array([0.0, 0.0, 0.16])  # centre of the proximal (narrow) finger pads in the arm_7_link frame, m
GRASP_LIFT = 0.0  # the proximal pad centre sits at the crate centre, m
CARRY_LIFT = 0.16  # extra height while carrying, m
DROP_HEIGHT = 0.15  # shortcut: drop the crate from this high above the table, m
GRIP_YAW = math.pi / 2.0  # wrist yaw that puts the finger closing axis along world x
HOOK_TIP_Z = 0.132  # the pad centre sits at the height of the handle bar above the crate centre, m


def wrap(a):
    return (a + math.pi) % (2.0 * math.pi) - math.pi


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def r_side(yaw=0.0):
    """Rotation with the gripper pointing horizontally along (cos yaw, sin yaw, 0) and the fingers closing along y."""
    z = np.array([math.cos(yaw), math.sin(yaw), 0.0])
    y = np.array([-math.sin(yaw), math.cos(yaw), 0.0])
    x = np.cross(y, z)
    return np.column_stack([x, y, z])


def r_down(yaw=0.0):
    """Rotation with the gripper pointing down (-z); local x along (cos yaw, sin yaw, 0)."""
    x = np.array([math.cos(yaw), math.sin(yaw), 0.0])
    z = np.array([0.0, 0.0, -1.0])
    y = np.cross(z, x)
    return np.column_stack([x, y, z])


def rot_err(rt, r):
    """Small-angle rotation vector from r to rt."""
    e = rt @ r.T
    return 0.5 * np.array([e[2, 1] - e[1, 2], e[0, 2] - e[2, 0], e[1, 0] - e[0, 1]])


class Tiago:
    def __init__(self, sim):
        self.sim = sim
        m, d = sim.model, sim.data
        self.m, self.d = m, d
        arm = [m.joint(f"arm_{i}_joint").id for i in range(1, 8)]
        self.arm_qadr = np.array([m.jnt_qposadr[j] for j in arm])
        self.arm_dadr = np.array([m.jnt_dofadr[j] for j in arm])
        self.arm_lo = m.jnt_range[arm][:, 0].copy()
        self.arm_hi = m.jnt_range[arm][:, 1].copy()
        self.arm_act = np.array([m.actuator(f"arm_position_{i}_position").id for i in range(1, 8)])
        self.arm7 = m.body("arm_7_link").id
        self._arm_names = {}
        for n in ("arm_2_link", "arm_3_link", "arm_4_link", "arm_5_link", "arm_6_link", "arm_7_link",
                  "gripper_left_finger_link", "gripper_right_finger_link"):
            self._arm_names[m.body(n).id] = "arm"
        for n in ("base_link", "torso_lift_link", "head_1_link", "head_2_link"):
            self._arm_names[m.body(n).id] = "body"
        self.fing_l = m.actuator("gripper_left_finger_position").id
        self.fing_r = m.actuator("gripper_right_finger_position").id
        self.wheel_l = m.actuator("wheel_left_joint_vel").id
        self.wheel_r = m.actuator("wheel_right_joint_vel").id
        self.torso = m.actuator("torso_lift_joint_position").id
        self.head_act = [m.actuator("head_1_joint_position").id, m.actuator("head_2_joint_position").id]
        self._ikd = mujoco.MjData(m)
        self.reset_pose()

    # ---------- state ----------
    def reset_pose(self):
        """Put the arm in its ready pose and open the fingers (the base is set by the sim)."""
        d, m = self.d, self.m
        d.qpos[self.arm_qadr] = READY_Q
        d.ctrl[self.arm_act] = READY_Q
        d.qpos[m.jnt_qposadr[m.joint("torso_lift_joint").id]] = TORSO_LIFT
        d.ctrl[self.torso] = TORSO_LIFT
        for a in (self.fing_l, self.fing_r):
            d.ctrl[a] = GRIP_OPEN
        for a in self.head_act:
            d.ctrl[a] = 0.0
        d.ctrl[self.wheel_l] = 0.0
        d.ctrl[self.wheel_r] = 0.0
        mujoco.mj_forward(m, d)

    def base_xy(self):
        return float(self.d.qpos[0]), float(self.d.qpos[1])

    def base_yaw(self):
        w, x, y, z = self.d.qpos[3:7]
        return math.atan2(2.0 * (w * z + x * y), 1.0 - 2.0 * (y * y + z * z))

    def tip_pose(self, d=None):
        d = self.d if d is None else d
        r = d.xmat[self.arm7].reshape(3, 3)
        return d.xpos[self.arm7] + r @ TIP_LOCAL, r

    def ready_target(self):
        bx, by = self.base_xy()
        yaw = self.base_yaw()
        return np.array([bx + READY_LOCAL[0] * math.cos(yaw), by + READY_LOCAL[0] * math.sin(yaw), READY_LOCAL[2]])

    def ready_rot(self):
        return r_side(self.base_yaw())

    # ---------- IK (pure planning on a private MjData) ----------
    def _self_hit(self, d):
        """True when an arm or finger body touches the base, torso or head in the private IK data."""
        m = self.m
        for i in range(d.ncon):
            c = d.contact[i]
            b1, b2 = m.geom_bodyid[c.geom1], m.geom_bodyid[c.geom2]
            n1, n2 = self._arm_names.get(b1, ""), self._arm_names.get(b2, "")
            if (n1 == "arm" and n2 == "body") or (n1 == "body" and n2 == "arm"):
                return True
        return False

    def _solve_from(self, target, r_target, seed, iters, damp, tol, wrot):
        m, d = self.m, self._ikd
        d.qpos[:] = self.d.qpos
        d.qvel[:] = 0.0
        d.qpos[self.arm_qadr] = np.clip(seed, self.arm_lo, self.arm_hi)
        mujoco.mj_forward(m, d)
        q = d.qpos[self.arm_qadr].copy()
        for _ in range(iters):
            mujoco.mj_forward(m, d)
            p, r = self.tip_pose(d)
            ep, er = target - p, rot_err(r_target, r)
            if np.linalg.norm(ep) < tol and np.linalg.norm(er) < 0.04:
                break
            jacp = np.zeros((3, m.nv))
            jacr = np.zeros((3, m.nv))
            mujoco.mj_jac(m, d, jacp, jacr, p, self.arm7)
            j = np.vstack([jacp[:, self.arm_dadr], wrot * jacr[:, self.arm_dadr]])
            dq = j.T @ np.linalg.solve(j @ j.T + damp * damp * np.eye(6), np.concatenate([ep, wrot * er]))
            q = np.clip(q + dq, self.arm_lo, self.arm_hi)
            d.qpos[self.arm_qadr] = q
        mujoco.mj_forward(m, d)
        p, r = self.tip_pose(d)
        e, er = float(np.linalg.norm(target - p)), float(np.linalg.norm(rot_err(r_target, r)))
        return q, e, er, self._self_hit(d)

    def solve_ik(self, target, r_target, q_start=None, iters=160, damp=0.05, tol=1.5e-3, wrot=0.5):
        """Damped-least-squares IK; tries several seeds and keeps a collision-free solution when one exists."""
        seeds = []
        if q_start is not None:
            seeds.append(np.asarray(q_start, float))
        seeds.append(self.d.qpos[self.arm_qadr].copy())
        seeds += [READY_Q.copy(), np.array([0.9, -0.35, -0.5, 1.7, -1.5, 0.6, 0.8]),
                  np.array([1.2, 0.05, -0.4, 1.9, -1.6, 0.4, 1.0])]
        best = None
        for seed in seeds:
            q, e, er, hit = self._solve_from(target, r_target, seed, iters, damp, tol, wrot)
            score = e + 0.05 * er + (10.0 if hit else 0.0)
            if e < 0.004 and er < 0.05 and not hit:
                return q, e, er
            if best is None or score < best[0]:
                best = (score, q, e, er)
        return best[1], best[2], best[3]

    # ---------- low-level stepping ----------
    def _tick(self):
        self.sim.step()
        yield

    def wait(self, seconds):
        end = self.sim.t + seconds
        while self.sim.t + 1e-9 < end and not self.sim.game.over:
            yield from self._tick()

    def _wheels(self, v, w):
        vl = (v - w * HALF_TRACK) / WHEEL_R
        vr = (v + w * HALF_TRACK) / WHEEL_R
        self.d.ctrl[self.wheel_l] = clamp(vl, -MAX_WHEEL, MAX_WHEEL)
        self.d.ctrl[self.wheel_r] = clamp(vr, -MAX_WHEEL, MAX_WHEEL)

    def wait_for_patrol(self, trigger):
        """Wait until the officer enters the chosen phase of the patrol: 'up_start' or 'down_start'."""
        walk_s = (world.PATROL_TOP - world.PATROL_BOTTOM) / world.PATROL_SPEED
        down0 = walk_s + world.PAUSE_S
        while not self.sim.game.over:
            u = (self.sim.t + self.sim.layout["officer_phase"]) % world.PERIOD_S
            if trigger == "up_start" and u < 0.30:
                return
            if trigger == "down_start" and down0 <= u < down0 + 0.30:
                return
            yield from self._tick()

    def _drive_pass(self, x, y, tol, vmax, max_s):
        start = self.sim.t
        while self.sim.t - start < max_s and not self.sim.game.over:
            px, py = self.base_xy()
            dx, dy = x - px, y - py
            dist = math.hypot(dx, dy)
            if dist <= tol:
                break
            err = wrap(math.atan2(dy, dx) - self.base_yaw())
            if abs(err) > 0.75:
                v, w = 0.0, clamp(3.0 * err, -2.0, 2.0)
            else:
                v = clamp(1.4 * dist, 0.05, vmax) * max(0.25, math.cos(err))
                w = clamp(3.0 * err, -2.0, 2.0)
            self._wheels(v, w)
            yield from self._tick()
        self._wheels(0.0, 0.0)
        yield from self.wait(0.15)

    def back_off(self, dist=0.38, max_s=4.0):
        """Reverse straight back, away from a table the gripper is over."""
        x0, y0 = self.base_xy()
        start = self.sim.t
        while self.sim.t - start < max_s and not self.sim.game.over:
            x, y = self.base_xy()
            if math.hypot(x - x0, y - y0) >= dist:
                break
            self._wheels(-0.24, 0.0)
            yield from self._tick()
        self._wheels(0.0, 0.0)
        yield from self.wait(0.12)

    def drive_to(self, x, y, tol=0.03, max_s=60.0, vmax=0.46):
        """Drive the base to (x, y) with a P controller, then correct the coasting."""
        for attempt in range(3):
            yield from self._drive_pass(x, y, tol, vmax if attempt == 0 else 0.16, max_s)
            px, py = self.base_xy()
            if math.hypot(x - px, y - py) <= tol + 0.015:
                break

    def turn_to(self, yaw, tol=0.025, max_s=12.0):
        for attempt in range(3):
            start = self.sim.t
            while self.sim.t - start < max_s and not self.sim.game.over:
                err = wrap(yaw - self.base_yaw())
                if abs(err) <= tol:
                    break
                self._wheels(0.0, clamp(3.2 * err, -1.5, 1.5))
                yield from self._tick()
            self._wheels(0.0, 0.0)
            yield from self.wait(0.15)
            if abs(wrap(yaw - self.base_yaw())) <= tol + 0.015:
                break

    def open_fingers(self):
        self.d.ctrl[self.fing_l] = GRIP_OPEN
        self.d.ctrl[self.fing_r] = GRIP_OPEN

    def close_fingers(self):
        self.d.ctrl[self.fing_l] = GRIP_CLOSED
        self.d.ctrl[self.fing_r] = GRIP_CLOSED

    def move_arm_to(self, q_target, seconds=0.8, settle=0.25):
        """Move the arm joints along a cosine blend to q_target, then hold."""
        q0 = self.d.qpos[self.arm_qadr].copy()
        n = max(1, int(round(seconds / DT)))
        for k in range(1, n + 1):
            if self.sim.game.over:
                return
            f = 0.5 - 0.5 * math.cos(math.pi * k / n)
            self.d.ctrl[self.arm_act] = q0 + (q_target - q0) * f
            yield from self._tick()
        end = self.sim.t + settle
        while self.sim.t + 1e-9 < end and not self.sim.game.over:
            yield from self._tick()

    def move_tip_to(self, target, r_target, seconds=0.6, steps=8, settle=0.10, refine=True):
        """Move the grasp point along a straight line to target with r_target orientation."""
        p0, _ = self.tip_pose()
        q_prev = self.d.qpos[self.arm_qadr].copy()
        qs = []
        for k in range(1, steps + 1):
            pt = p0 + (target - p0) * (k / steps)
            q, _, _ = self.solve_ik(pt, r_target, q_start=q_prev)
            qs.append(q)
            q_prev = q
        per = max(1, int(round(seconds / steps / DT)))
        for q in qs:
            if self.sim.game.over:
                return
            q0 = self.d.qpos[self.arm_qadr].copy()
            for k in range(1, per + 1):
                if self.sim.game.over:
                    return
                f = 0.5 - 0.5 * math.cos(math.pi * k / per)
                self.d.ctrl[self.arm_act] = q0 + (q - q0) * f
                yield from self._tick()
        end = self.sim.t + settle
        while self.sim.t + 1e-9 < end and not self.sim.game.over:
            yield from self._tick()
        if refine:
            for _ in range(2):  # cancel the static droop of the position actuators
                actual, _ = self.tip_pose()
                err = target - actual
                if np.linalg.norm(err) < 0.006 or self.sim.game.over:
                    break
                q2, _, _ = self.solve_ik(target + err, r_target, q_start=self.d.qpos[self.arm_qadr].copy())
                yield from self.move_arm_to(q2, seconds=0.22, settle=0.12)

    def arm_stow(self, seconds=0.6):
        yield from self.move_tip_to(self.ready_target(), self.ready_rot(), seconds=seconds, steps=6, settle=0.08)

    # ---------- grasp and place ----------
    def grasp(self, crate, settle_close=0.9):
        """Hook the fingers under the crate's handle bar, close slightly, and lift it by the handle."""
        d, m = self.d, self.m
        pos = d.xpos[m.body(crate).id].copy()
        rs = r_side(0.0)
        z_hook = pos[2] + HOOK_TIP_Z
        pre = np.array([pos[0] - 0.20, pos[1], z_hook])
        under = np.array([pos[0] - 0.10, pos[1], z_hook])
        up = np.array([under[0], pos[1], z_hook + CARRY_LIFT])
        self.open_fingers()
        yield from self.move_tip_to(pre, rs, seconds=0.7, steps=10, settle=0.12)
        yield from self.move_tip_to(under, rs, seconds=0.7, steps=8, settle=0.15)
        self.close_fingers()
        yield from self.wait(settle_close)
        yield from self.move_tip_to(up, rs, seconds=0.8, steps=8, settle=0.15)
        yield from self.move_tip_to(np.array([pre[0], pos[1], up[2]]), rs, seconds=0.35, steps=5, settle=0.05, refine=False)

    def place(self, x, y, ground_z=0.0):
        """Set the hooked crate down on the table at (x, y), drop the fingers under the handle, and pull back."""
        rs = r_side(0.0)
        z_rest = ground_z + world.CRATE_HALF[2] + HOOK_TIP_Z
        above = np.array([x - 0.10, y, z_rest + CARRY_LIFT])
        at = np.array([x - 0.10, y, z_rest + 0.004])
        back = np.array([x - 0.20, y, z_rest + 0.004])
        yield from self.move_tip_to(above, rs, seconds=0.55, steps=8, settle=0.08)
        yield from self.move_tip_to(at, rs, seconds=0.75, steps=8, settle=0.15)
        self.open_fingers()
        yield from self.wait(0.5)
        yield from self.move_tip_to(back, rs, seconds=0.40, steps=5, settle=0.05, refine=False)

    def drop(self, x, y, ground_z=0.0, height=DROP_HEIGHT):
        """Shortcut: drop the crate from `height` above the table so it falls into the bay."""
        rs = r_side(0.0)
        z_rel = ground_z + world.CRATE_HALF[2] + HOOK_TIP_Z + height
        at = np.array([x - 0.10, y, z_rel])
        release = np.array([x - 0.10, y, z_rel])
        yield from self.move_tip_to(at, rs, seconds=0.6, steps=8, settle=0.10)
        self.open_fingers()
        yield from self.arm_stow(seconds=0.5)
