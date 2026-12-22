# Project: Abyss 0.2.1

A single-player 3D browser prototype. See [DESIGN.md](./DESIGN.md) for progression, story, tuning and production priorities.

## Play

Open the hosted build in a current browser with WebGL 2. If starting from source, use Node 22.12+ or 24 with npm. Run `npm ci`, then `npm run dev`. Use `npm run build` for the standalone HTML in `dist/index.html`. Run `npm run preview` with Python 3 installed to serve it on port 3000. HTTP or HTTPS is recommended for stable saves. All required art, fonts, code, audio and third-party notices are bundled. No online game service is required.

### First dive

Each species has four static cartoon illustrations for the opening. Scenes advance every six seconds. Choose Next or press Enter to advance early. Choose Skip intro or press Escape to dive immediately.

Swim toward the amber light. The sub is on the seabed about 100 m away. Emberfin and Bloomtail swim at 2.4 m/s and Voltwing swims at 3 m/s. Follow takes about 42 seconds to reach the sub as Emberfin. Keep moving when sharks approach. Within 5.5 m, press E or tap Board. Echo comes online when Pip climbs into the cockpit. Collect three amber metal fragments by swimming through them. Select Workshop and seal the hull before going below 54 m. Use sonar to chart the surrounding water and look for violet signals. Scan one at close range for a field recording.

| Action | Keyboard or mouse | Touch |
| --- | --- | --- |
| Swim and strafe | WASD | Left stick |
| Turn and tilt | Drag the water or use arrows | Drag water |
| Rise or descend | Space or C | Up or down |
| Follow current marker | G | Follow |
| Board the sub | E near wreck | Board |
| Sonar and collar override | E while piloting | Scan |
| Chart | M | Map icon |
| Bite | Hold F or click the water once | Hold Bite |
| Dash | Shift | Dash |
| Workshop, research and log | Tab | Workshop |
| First or third person | V | Camera |
| Pause and save | Escape | Pause |

Follow is optional steering assistance. Swim, drag or dash to regain control. Select the local or ocean chart and tap to set a pin. Clear the pin to resume the story route. The pin targets water above the seafloor. You still control attacks and sonar.

The build saves in the current browser under `pine.abyss.2`. The 0.1 save stays separate because its locations and progression have changed. One run per browser origin. Clearing site storage removes that run. Continue restores the region, position, chart, collected items, vehicle and upgrades. Live enemy positions, partial overrides and active battles reset.

## Structure

- `main.ts` and `style.css` handle screens, controls and the illustrated opening in `src/prologue/`. The reunion uses `film.ts`.
- `world.ts` runs swimming, combat, AI, resources and camera control.
- `geography.ts` is the shared elevation and location model. `reef.ts` renders the ocean, vegetation and lairs.
- `fauna.ts` builds body surfaces and animated fins, jaws and mechanical shells. `models.ts` includes shared geometry, props and the octopus.
- `data.ts`, `chart.ts` and `sound.ts` contain progression, sonar mapping and synthesized audio respectively.

## Checks

The optional Python checks use Playwright and Chromium at `/usr/bin/chromium`. Set that executable path to match your machine. They use isolated browser profiles and store screenshot captures in a sibling scratch folder.

1. With Vite running on port 5173, `npm test` runs the campaign and failure simulations. The harness advances game time manually and disables drawing for these logic checks.
2. With the production build on port 3000, run `python frames.py` to check all twelve opening illustrations. With Vite on 5173, run `python render_check.py` for WebGL frames at the nursery, wreck and four boss locations. Scene checks use position fixtures.
3. With the production build on port 3000, run `python touch.py` for touch emulation in portrait, landscape and tablet sizes. It uses a boarded save for the chart and workshop checks.

The checks establish functional behavior in Chromium. They do not measure frame rates on physical mobile hardware or replace player testing.
