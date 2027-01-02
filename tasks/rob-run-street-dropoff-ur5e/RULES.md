# Rules of ROB RUN, rob-run-street-dropoff

ROB RUN is a free multiplayer crime sandbox set in the city of Looty Bay. Players loot shops and banks,
carry the goods to a marked drop-off point to turn them in, and try not to get caught: police patrol the
city, arrest criminals and seize the loot they carry. This part is one street block: a shop counter with
five crates of goods, a drop-off table beside a van, and one police officer walking a patrol loop over the
lane that separates them.

## Rules

| Rule | When this happens | This changes | Number in the game | Source | Number here | Why it differs |
|---|---|---|---|---|---|---|
| `delivered` | A crate rests in the drop-off bay and the gripper has let go of it for 0.5 s | The crate is handed in; the score rises by one | Loot is turned in at a marked drop-off point | [4Gamers — official FAQ, Q5](https://www.4gamers.com.tw/news/detail/83312/steam-rob-run-410k-concurrent-players-ten-faqs), [ROB RUN Wiki — Looty Bay](https://thegameswiki.com/rob-run/wiki/looty-bay) | 0.5 s settle, 5 crates in total | The game has no fixed count for a haul; five crates make a short round |
| `noticed` | The officer keeps the robot in view for `noticed_s` seconds | The attempt is busted and the level ends | Police patrol the city, arrest criminals and seize what they carry | [ROB RUN Wiki — Police](https://thegameswiki.com/rob-run/wiki/police), [ROB RUN Cops Guide](https://howtoplayhub.com/rob-run/police-guide) | 1.0 s, sight cone 4.2 m and 25 degrees half-angle, ray-blocked by the street furniture | The officer is a scripted patrol, not a model of the game's player-police AI; the cone and the delay are our choices |
| `carried_only` | A crate slides more than 0.25 m along a surface while nobody holds it (`pushed_good`), or a held crate is let go with its bottom more than 0.08 m above the table (`dropped_good`) | The crate is spoiled: it does not count when it lands in the bay | Loot is carried in the backpack and handed in; it is not thrown or pushed along the street | [4Gamers — official FAQ, Q5](https://www.4gamers.com.tw/news/detail/83312/steam-rob-run-410k-concurrent-players-ten-faqs), [ROB RUN Wiki — Looty Bay](https://thegameswiki.com/rob-run/wiki/looty-bay) | 0.25 m slide, 0.08 m release height | Physical counterpart of "carried to the drop-off point"; both limits are our choices |
| `safety_cap` | 1200 s of simulated time have passed | The trial ends as timed out, not as a loss under the rules of the game | The game has no such clock | — | 1200 s | Our own safety cap only |

Other numbers of the task, all our choices unless marked:

- **The robot stands** 0.67 m from the centre of the crate it reaches (the near edge of a table is 0.37 m from the robot's base).
- **The officer walks** along x = 7.0 m between y = -0.6 m and y = 2.2 m at 0.35 m/s, pauses 2.0 s at each end and turns for 0.8 s inside the pause (period 20 s). The seed sets the patrol phase.
- **The officer's eye** is at 1.6 m; the robot is seen if any of three points at 0.45, 0.95 and 1.30 m is inside the cone and a ray reaches it through the scene.
- **The lane** between x = 4.95 m and x = 9.05 m at y = -2.40 m is exposed: standing there with the officer facing it, the robot is seen.

## Kept, changed, left out

| Mechanic of the game | Kept, changed, or left out | Reason |
|---|---|---|
| Loot carried to a marked drop-off point | Kept | The core goal of the part |
| Police patrol, line of sight, arrest and seizure | Changed: one scripted officer, a sight cone, and `noticed` ends the attempt | Combat and player-police are left out; the sight cone is the non-combat counterpart |
| Carrying loot in a backpack | Changed: carried in the Panda's gripper, one crate per trip | A robot has hands, not an inventory |
| Robbing the shop, alarms, weapons | Left out | The part starts with the loot already in the shop's goods table |
| Vehicles, other players, base building, the wipe cycle, escaping over the bridge | Left out | Out of the scope of one street block |
| Five crates instead of the game's haul | Changed | Makes a short round with five scored sub-goals |

## Scoring, start, and end

- **Score of the game:** money from loot turned in at drop-off points; here the score is the number of crates handed in (0 to 5).
- **Benchmark score:** none; the source score is used.
- **Start of a level:** five crates stand on five of the six slots of the goods table; the robot starts at (2.55, -2.40), facing +x; the officer starts at the patrol phase of the seed.
- **The level is completed** when all five crates rest in the drop-off bay and were carried there (`delivered` ×5, `completed`).
- **The level is lost** when the officer keeps the robot in view for 1.0 s (`noticed`, `busted`), if the `noticed` rule is on.
- **Time limit:** none from the game; a 1200 s safety cap of our own ends a trial that has not finished.

## Other characters

The officer: a mocap figure walking the patrol above. It sees the robot when a point of the robot is within
4.2 m, within 25 degrees of its facing direction and a ray through the scene's collision geometry (tables, van,
lamp posts, walls) is not blocked. After 1.0 s of continuous sight `noticed` fires. The turn at each end passes
through the +x direction, so the cone never sweeps across the lane while the officer turns.

## What the player cannot do

- push, slide or throw a crate along the ground (`pushed_good`);
- drop a crate into the bay from above the table (`dropped_good`);
- walk through walls or tables (physics).

Both prohibited events are listed in `task.json` under `prohibited_events`. A crate spoiled by either is
`rejected` if it later rests in the bay, unless the `carried_only` rule is off.

## Plans

| Plan | What it does | Result in the game | Rounds played |
|---|---|---|---|
| Winning (`win`) | Drives to each crate, grasps it, backs off, waits at x = 4.95 m until the officer has turned and walks up (+y), crosses the lane, sets the crate down, returns the same way | All five crates handed in | 16 (seeds 100–115) |
| Losing (`lose`) | Same skills and route, but starts crossing as soon as the officer begins to walk down (-y) toward the lane | Noticed and busted at the first crossing | 16 |
| Losing, rule off | The same losing plan with `noticed` switched off | All five crates handed in, with `noticed` events in the trace | 16 |
| Shortcut (`shortcut`) | Same route, but lets each crate fall 0.20 m into the bay instead of setting it down | Every crate is `dropped_good` and `rejected`; no crate counts | 16 |

## Not found, or sources disagree

- Sources are secondary: the [4Gamers article](https://www.4gamers.com.tw/news/detail/83312/steam-rob-run-410k-concurrent-players-ten-faqs) quoting the official FAQ, a [wiki page citing the help center](https://robrun-wiki.com/en/guides/sell-loot/) on where loot is sold, a [review](https://www.gameres.com/901203772.html) and a [news article](https://news.17173.com/content/11232026/100459806.shtml). We did not play the game itself: ROB RUN is not installed on the machine that built this task (the Steam library is empty), so the rules were checked against the written sources only.
- What the quoted official FAQ and help center wording does confirm: stolen goods cannot be sold to normal shops and must be taken to fixed places marked on the map (a fence, a van marked with a $, or the district's Sales Center), which matches our drop-off table beside a van; police arrest criminals and seize their backpacks, with a reward in proportion to the confiscated value, which matches `noticed` → `busted`; a criminal who is caught or dies loses the backpack, which matches our crates being lost on a bust.
- What the written sources do not document, and is therefore our own choice: the exact arrest range, the police's field of view, the time to notice, the patrol route and speed, the carry limit (one crate at a time), the crate count, the slide and release-height limits of `carried_only`, and the safety cap. All are marked as own choices in the tables above.
