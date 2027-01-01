"""The plans. They share the same skills (drive, grasp, carry, place) and differ in one decision:
when to cross the lane the officer watches.

- win: crosses when the officer has turned his back and started walking up (+y).
- lose: crosses when the officer starts walking down (-y) from the far end, looking at the lane.
- shortcut: like win, but tosses each crate into the drop-off bay from above instead of setting it down.
"""

from env import world


def nothing(robot):
    """Stands still until the safety cap ends the trial."""
    yield from robot.wait(1e9)


def _route(robot, trigger, toss=False):
    lay = robot.sim.layout
    for i in range(world.CRATES):
        crate = f"crate{i}"
        ry, dy = lay["rack_slots"][i], lay["drop_slots"][i]
        # 1. stand in front of the crate and grasp it
        yield from robot.drive_to(world.STAND_X[0], ry)
        yield from robot.turn_to(0.0)
        yield from robot.grasp(crate)
        yield from robot.back_off()
        # 2. drive to the waiting spot on the safe side of the lane
        yield from robot.drive_to(world.WAIT_X[0], ry)
        # 3. the one decision: wait for the chosen phase of the patrol
        yield from robot.wait_for_patrol(trigger)
        # 4. cross the exposed lane and reach the drop-off bay
        yield from robot.drive_to(world.WAIT_X[1], dy)
        yield from robot.drive_to(world.STAND_X[1], dy)
        yield from robot.turn_to(0.0)
        # 5. deliver: set the crate down (win), or toss it in from above (shortcut)
        if toss:
            yield from robot.drop(world.DROP_X, dy, world.PALLET_TOP)
            yield from robot.back_off()
        else:
            yield from robot.place(world.DROP_X, dy, world.PALLET_TOP)
            yield from robot.arm_stow()
            yield from robot.back_off()
        # 6. go back to the waiting spot and wait for the same phase to cross back
        yield from robot.drive_to(world.WAIT_X[1], dy)
        yield from robot.wait_for_patrol(trigger)
        yield from robot.drive_to(world.WAIT_X[0], dy)


def win(robot):
    """Waits behind cover until the officer has turned away and walks up, then crosses."""
    yield from _route(robot, "up_start")


def lose(robot):
    """The same route and skills, but crosses when the officer starts walking down toward the lane."""
    yield from _route(robot, "down_start")


def shortcut(robot):
    """The same route and skills, but tosses each crate into the drop-off bay from above."""
    yield from _route(robot, "up_start", toss=True)

