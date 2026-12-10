# Abyssal Garden: "Surface & Island" variant, architecture brief

Two agents work in parallel, each in its own git worktree of
`/Users/melan/Documents/VS_2026/training-all/garden/abyssal-garden` (base: `main` @ a596354).
Each agent builds its own version of the same feature. The coordinator compares the results.

## Goal
Add an **island that rises above the water surface**. The player can swim to it, swim **up and out of the water**,
then **walk around on the island**, and go back into the sea. The underwater experience must keep working
and look as it does today.

### Must have
1. **Island terrain above y = 0**, at least about 15–25 m high, placed inside the playable radius (< 150 m from the origin).
   It must not block the scripted fly-through path (`FLY` in `main.js`) or cover the existing 6 viewpoints.
2. **Leaving the water.** Remove the `y > -1.2` camera clamp (`main.js` ~l.567). Swimming up through the surface works.
3. **Above-water mode**, chosen by `cam.y > 0` (with a small blend band near 0):
   - sky dome or analytic sky with a visible sun; no water absorption fog; air haze instead
   - sunlight and shadows on the island without the underwater `exp(kd*y)` attenuation
   - the water surface **seen from above**: Fresnel reflection of the sky, refraction tint, and the existing wave texture `tW`
   - underwater-only effects off or faded out above water: god rays, caustics, bubbles/particles, the `fsB` background fill
4. **Movement on land.** When the camera is above water and over the island, apply walking with gravity, ground snap, an eye height of about 1.7 m and a jump.
   In water, keep today's free swimming. The transition must be smooth with no pops: a buoyancy or "climb out" feel near the shore.
5. **Collision for the island**, including above the water. The collision bricks (`CO`/`CN`/`CI`/`CG` in `main.js`)
   currently only cover the existing grid and radius, so extend or add to them.
6. **Audio.** Crossfade the underwater layers to an above-water layer (wind/surf) in `audio.js`.
7. **Review hotkey `7`.** It teleports to a nice pose standing on the island. Also add the island to the menu-camera or `POSES` list if natural.
8. A **distinct visual identity** for the island: vegetation, rocks, maybe a prop, built with the existing procedural tools
   (`solid(...)`/surface nets, `m.tube`, `m.sweep`, `leaf`, `cluster`).

### Hard constraints, which must not break
- Single-file build: `cd source && npm ci && npm run build` produces `../index.html`. New `src/*.js` files go into `FILES` in `build.mjs`.
  Never edit the generated `index.html` by hand.
- Performance budget from `prompt.txt`: **no per-frame JS allocations** (use `F` / preallocated typed arrays), and GPU ≤ ~11 ms at 1440p on high-end.
  The dynamic resolution must still behave.
- All quality levels in `quality.js` must still work (`LV`, `THIN`, `SHADOW`, `AA`, `WATER`, `RAYN`).
- `npm run build:dev` (`dev.html`, with F = fly-through and B = benchmark) must still work.
- Memory: the terrain density grid is `NX×NY×NZ = 512×80×512` with VS = 0.75 and OY = −56, so its top is y ≈ +4. That is already about 84 MB as float32.
  Choose and justify one approach:
  - **A.** Grow or shift the global grid (memory, readback time and meshing cost go up).
  - **B.** Use a dedicated local island SDF grid, meshed with `surfaceNets` and with its own collision bricks, like the whale-fluke `solid(...)` path.
  - **C.** Another approach you can justify.
- Things that cap terrain today and must be handled: `dens()` returns `min(d, 3. - p.y)` (`shaders.js` ~l.82); top-layer boundary forcing in `W_DENS`;
  the world ring at radius 156–172; the connectivity pass in `main.js`; shadow-matrix bounds (`R=225, d0=-175, d1=125`).
- Don't touch `main` in the original checkout. Don't push to any remote. Commit only in your worktree branch.
- Keep the MIT license notice. You may leave the author links in `template.html`.

## Key code map (for orientation)
- `source/src/math.js` contains the grid constants (`NX, NY, NZ, VS, OX, OY, OZ`) and `surfaceNets`.
- `source/src/world.js` contains the layout arrays (`MESAS`, `ARCHES`, `HOLES`, `CLEARS`, zones), `makeWorld`, vegetation and props, and `solid()` for the fluke and ship.
- `source/src/shaders.js` contains:
  - `W_DENS`, the terrain density
  - `S_G`, the shared colors, fog, `kd()`, `sunE`, `fogIn`, `zone`
  - `W_SURF`, the water surface seen from below, at about l.581, plus `fsB`, the background fill
  - rays and post-processing
- `source/src/main.js` contains:
  - the renderer
  - the sun/shadow matrix (~125–141)
  - readback and collision bricks (~143–190)
  - `POSES` and `FLY` (~196–235)
  - `collide()` (~515)
  - movement (~560–572), `EXPO`/`RAYS` (~393)
- `source/src/audio.js` is the procedural soundscape.

## Verification you must do yourself
1. `npm run build` succeeds, and `npm run build:dev` succeeds.
2. Open the built HTML in the integrated browser (WebGPU works there).
   - Clicking the "Dive in" button needs a forced click: Playwright `page.click('#d', {force:true})`.
   - Check that there are no console errors.
   - Take screenshots of: (a) underwater, unchanged; (b) at the surface looking at the island from the water; (c) standing on the island (key `7`); (d) looking down from the island at the water.
3. Check that swimming up, walking on the island and going back into the water work. Simulate with key presses (W/Space/Shift/C or whatever the controls are; read `main.js`).

## Deliverables
Put them in `/Users/melan/Documents/VS_2026/training-all/garden/island-results/<opus|gpt>/`:
- `index.html`: your built single-file version
- `screenshots/*.png`
- `REPORT.md`:
  - the design concept
  - the architecture choice (A/B/C) and why
  - the files changed, with a short diff summary
  - controls
  - perf/memory impact
  - known issues and risks
  - what you would do next
- Your branch name and final commit hash, in the report.
