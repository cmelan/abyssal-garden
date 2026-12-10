# GPT — Tropical Atoll

**Branch:** `agents/tropical-atoll-island-feature`  
**Final commit:** `f57755707dfdf88f5b8e61129a91e688dbc610fa`  
**Deliverable:** [index.html](./index.html), 108,890 bytes (106.3 KiB; 42.9 KiB gzip).

## Design

A pale coral-sand cove and turquoise shelf surround a grassy, 23.0 m hill centered at world `(105, −47)` in XZ. Curved, banded palm trunks carry pinnate crowns assembled with the existing leaf system. Beach stones and animated foam mark the tide line. The analytic midday sky adds a sun disk, a clean gradient and distance haze; the water reflects the sky and samples the shelf at a refracted offset to shift from sand to turquoise to blue. The island itself receives direct sunlight and baked shadows. There is no added prop or external asset.

## Architecture C — Local heightfield

The island has one surface height per XZ, so neither a second volumetric sampler nor an expansion of the original grid is necessary. A 129 × 129 array supplies the rendered triangles and the collision floor, with triangle-exact interpolation. The outer skirt drops below the seabed. The original density cap, forced top layer, world ring, connectivity pass and reef bricks are unchanged. The island and tallest palms fit inside the existing shadow frustum; they are included in its bake. No original viewpoint or fly-through node was moved. Sampling 2,401 points along the Catmull–Rom flight gave a minimum vertical separation of 17.48 m from the island heightfield.

## Controls

- **WASD** swims or walks; **mouse** looks; **Shift** moves faster.
- **E / Q** rise or dive while swimming; **Space** rises while swimming or jumps on land.
- **7** lands on the ridge; **1–6** return to the original underwater views.
- To reach shore naturally, rise through the surface and swim toward the sand. Eye height eases into the 1.7 m standing stance as you wade out. Walk back into the water to resume swimming.

## Changes

| File | Change |
| --- | --- |
| `source/src/island.js` | Heightfield, mesh, bathymetry, palm trunks and fronds, grass and rocks |
| `source/src/main.js` | GPU upload and shadow bake, surface-aware render scheduling, collision and stance, gravity, jump and viewpoint 7 |
| `source/src/shaders.js` | Daylight, air haze, island materials, top-water Fresnel/refraction tint, and suppression of underwater ray compositing in air |
| `source/src/audio.js` | Equal-power, depth-driven crossfade from underwater sounds to synthesized wind and surf |
| `source/src/dev.js` | Viewpoint 7 stops a scripted flight, like viewpoints 1–6 |
| `source/build.mjs`, `source/template.html`, `README.md`, `index.html` | Bundle entry, updated controls and documentation, rebuilt single-file artifact |

## Verification

- `npm ci`, `npm run build` and `npm run build:dev` passed. Tested with Playwright and GPU-enabled Google Chrome on an Apple M1 MacBook Pro. No integrated-browser control tool was exposed in this session, so the checks used a local Chrome instance instead.
- Opened the standalone production HTML, forced a click on `#d` and confirmed pointer lock. High, Medium and Low all loaded and rendered the underwater and island viewpoints without console errors. An instrumented copy of the dev build was used to position the camera for the waterline and look-down shots and read movement state; it is not part of the deliverable.
- With actual keyboard input, Space rose from −3 m to +0.72 m; W + Shift climbed out; walking remained at 1.70 m eye height; jumping raised the eye about 0.95 m and landed back at the same height. S + Shift returned to swimming below 0 m; Q took the camera to −9.24 m. The dev F fly-through started and 7 stopped it.
- Screenshots: [underwater](./screenshots/01-underwater.png), [approaching from the surface](./screenshots/02-from-surface.png), [standing on the island with 7](./screenshots/03-on-island.png), [looking down at the shelf](./screenshots/04-looking-down.png).

## Performance and memory

The collision field retains 65 KiB on the CPU. Raw island GPU buffers and shelf texture total 1.29 MiB on High, 1.15 MiB on Medium and 0.89 MiB on Low, excluding driver overhead. The scene adds up to five draw calls when the island is visible. Existing dynamic resolution remains active; the feature creates no per-frame JS arrays, objects or callbacks. Water texture generation stays shared. Above water the light-shaft and blur passes and underwater sprite draws are skipped. A pre-polish High ridge spot check gave about 7.2 ms GPU at 1440 × 810 on the M1; this is not a target-machine acceptance result.

Before the polish round, the built-in `B` benchmark completed the full High underwater route at 1280 × 720 on the M1 (1,207 frames):

| Time | Average | p99 | Maximum |
| --- | ---: | ---: | ---: |
| Frame | 50.03 ms | 83.30 ms | 216.60 ms |
| GPU | 47.97 ms | 70.90 ms | 77.48 ms |

The local fixed-resolution High flight did not meet the timing budget. No paired base-branch benchmark was run, so this does not isolate the island’s cost.

## Limitations and next steps

The shelf uses bathymetry-based tint, not a second rendered camera or full scene refraction. Waves shade a flat water plane. Only terrain collides; palms and loose rocks follow the original scene’s pass-through decoration convention. The audio graph was exercised in Chrome but its balance was not auditioned. The 2560 × 1440 performance gate on the specified Windows RTX 5070 Ti, and the original prompt’s independent six-pose/recording critic gate, were not verified here. Next: benchmark on the target GPU, review the waterline in motion, and tune surf balance.

## Polish round

- **Open ocean:** Legacy terrain and decorations no longer submit color draws in air. The top-water shader already represents the submerged world with an opaque surface; omitting that geometry removes the ring and mesa silhouettes without lowering the density cap, reshaping the pillar or changing underwater collision and shadows. The original terrain still draws below the waterline.
- **Hill and dunes:** An asymmetric ridge, secondary shoulder and height noise replace the smooth cone. Steeper faces expose limestone; flatter slopes mix dark vegetation and soil. A shared noise field in the existing shelf texture controls both the sand-to-grass material blend and vegetation placement. Short, rooted three- or four-blade tufts use six vertices per blade and fade with distance, without adding a grass shadow pass.
- **Sky:** Removed the synthetic cloud shapes in favor of a clear gradient and a low haze band.
- **Rechecked:** Production and dev builds passed. All three production quality levels opened in local GPU-enabled Chrome with forced `#d` clicks and zero console errors. Visually compared all six underwater views; views 2–6 matched in the sampled frames, and view 1 retained its composition with a capture/exposure difference. The matched [before/after pillar comparison](./screenshots/05-before-after-underwater.png) differed by less than 0.001 per RGB channel on an 8-bit scale. The four feature screenshots and standalone HTML have been refreshed. Target-hardware performance remains unverified.
# Opus — Volcanic Isle

- **Branch:** `agents/add-volcanic-island-feature` (worktree `abyssal-garden.worktrees/add-volcanic-island-feature`)
- **Final commit:** `e8fc07e` (feature commit `198632d`), based on `main` @ `a596354`. Nothing was pushed.
- **Build:** `index.html` is 116.3 kB (46.1 kB gzipped). The baseline was 97.2 kB (38.9 kB gzipped). `npm run build` and `npm run build:dev` both pass.

## Design concept
A dark basalt islet at (−80, 80), about 113 m from the origin, NW of the fly path and clear of all 6 viewpoints.
- A concave volcanic cone about 30 m high, with a caldera and red-oxidised scoria around the rim. Lava gullies run down its flanks.
- Behind the cone is a cliff block of **hexagonal basalt columns**. The column tops are stepped near the edge, and the block drops about 20 m into the sea.
- A **causeway** of columns steps down into the water on one side.
- A **black sand beach** faces the world centre and the sun.
- A **sea arch** stands at the waterline.
- A ring of 5 **standing stones** on the cliff plateau uses the whale fluke's pale streaked stone, and the stone tips curl over like the fluke.
- Vegetation uses the existing `leaf`/`cluster` tools: golden **tussock grass** (leaf type 8) and **wind-bent shrubs** (stems type 10, leaves type 9). Both lean downwind and sway in wind gusts instead of the current.
- Under the water, the flanks get kelp, wall tufts, sponges, coral and rock chunks with the existing reef material, so the island reads as one landform from below.
- The lighting is a low golden sun at 24° with its own shadow map, a blue-to-gold sky with clouds, and warm air haze.

## Architecture: B (local island grid), done so that the seam is exact
- I added a 176×120×176 island grid (`LX0/LZ0/LNX/LNY/LNZ` in `math.js`). It uses the **same 0.75 m voxels as the world grid, aligned to it**, and reaches up to y = +34.
- The GPU (`mainI` in `W_DENS`) evaluates `smax(worldDensity, islandSDF)` and flags every voxel the island changes. All unflagged voxels are **copied from the world grid**, so both grids are bit-identical there.
- `surfaceNets` gained an ownership mask: the flagged voxels, grown by 3. The world grid drops those quads and the island grid keeps only them. Because the meshes share identical vertices, they join without cracks or overlap.
- **The world grid and its density are untouched.** Global placements inside the new rock are dropped *after* drawing their random numbers, so every random stream and every underwater placement stays identical. Screenshot `h` shows pose 1 before and after, and they are identical.
- **Why B, not A:** A would add about 1 MB per extra Y layer to the 84 MB grid, plus readback and meshing for the whole world. B costs about 30 MB of temporary readback at load and about 4 MB kept.
- **How the brief's caps are handled:**
  - The `3 − y` cap and the top-layer forcing only apply to the world grid. The island has its own top, and copied voxels keep the world grid's values.
  - The connectivity pass is re-run on the flagged island voxels.
  - The world ring (and anything else at r > 150 above y = −3) is flattened under the water in the terrain vertex shader.
  - The global shadow bounds already cover the island. I checked this: light-space depth for the summit is about −18, inside the range [−175, 125].

## Files changed
- `math.js`: island constants, `NSOL`, and the ownership mask in `surfaceNets`.
- `shaders.js`:
  - island SDF (`cols`, `isl`, `mainI`)
  - `G` grows to 84 floats (`smI`, `sunI`, `air`)
  - `shadowI`, `sky`, `haze`, `fogA` (air haze, plus water absorption from the surface down when seen from above)
  - island basalt material and air lighting in `W_SOLID` and `W_LEAF`
  - new leaf types 8–10 with wind
  - water surface from above: Fresnel sky reflection, sun glitter, the `tW` waves, and surf from the island height in `tM.g`
  - sky and deep water in `fsB`
  - god rays off above the water
- `world.js`: `buildTerrain` merges the two grids (with island vertex AO), the `isl()` placement filter, island dressing, `meshStone`, and the island height in `gm.g`.
- `main.js`:
  - island grid compute, mask, connectivity, and collision grid `LC`
  - `sdAt` and `ground()`
  - `swimStep`: buoyancy and climbing out
  - `walkStep`: gravity, 1.7 m eye height, jump, 0.6 m step-up and about 52° slope limits
  - island shadow bake, blended surface pipeline, exposure above water
  - bubbles, sparkles and specks skipped above water
  - key 7, stone capsules added to collision
- `audio.js`: the underwater layers crossfade (τ = 0.15 s) to wind, surf (louder near the shore) and gull calls. A splash plays when you cross the surface.
- `dev.js`: key 7 stops the flight. `window.abyssal` has `pose`, `stand` and `state` for scripted tests.
- `template.html`: the controls list now shows Space and 7.

## Controls
- In water: WASD, Q/E (or Space) up/down, Shift for speed, as before. Swim up and you float at the surface, bobbing.
- Touch shallow ground near the surface and you climb out smoothly.
- On land: WASD to walk, Shift to run, Space or E to jump. Walk into deep water or jump off a cliff to swim again.
- 1–6 for the viewpoints, **7 to stand on the island**.

## Verification (integrated browser, WebGPU)
- No console errors on High, Medium or Low. Each level loaded and went to the island view.
- I scripted movement with real key presses:
  - surfacing to y ≈ 0.2–0.4
  - swimming to shore, then walking switches on automatically
  - climbing 10 m up the slope
  - jump: about 0.9 m, then landing
  - walking back down: swimming switches on at y ≈ 0, and Q dives
- Screenshots: a–d (the 4 required shots), plus aerial surf, the sea arch, the stones, and a baseline/new comparison.

## Perf and memory
This machine's GPU is far below the target, and the timings at 816×612 are noisy.
- On the dev `B` fly-through, measured alternately: baseline GPU avg 34.5 / 37.3 ms, new 34.5 / 33.9 ms. I see no measurable underwater regression.
- p99 is about 4 ms higher in one of the two run pairs.
- Above water, it skips god-ray marching, bubbles and particles.
- Extra GPU memory: the island shadow map (2048² on High) and a 96 B larger uniform buffer.
- Extra load-time work: about 30 MB of temporary readback and a meshing pass over 3.7M voxels.
- CPU-side: the collision grid adds 3.7 MB.
- The frame loop allocates nothing new: all state is in `F`, the helpers return scalars, and there are no closures per frame.

## Known issues and risks
- The camera has no split waterline view: when it sits exactly at y ≈ 0 for one frame, the view switches hard between water and air.
- No refraction distortion from above: the water tints and absorbs only.
- The sun above water (24°) is lower than the sun under water (70°). This is a deliberate artistic choice, roughly following Snell's law.
- The sea arch and causeway columns are only partly readable at 0.75 m voxels. The joints between columns are drawn in the shader.
- Shadow cascade: the global shadow map only covers 120 m around the island at a low angle, so distant above-water rocks get no low-sun shadow.
- I did not test on the target RTX hardware or at 1440p. GPU timing there is unverified.
- The island is not added to the menu camera or to the `POSES` list. Only key 7 goes there.

## What I'd do next
- Split rendering for a half-submerged camera, with a meniscus line.
- Screen-space refraction for shallow water, and wet-sand foam lines.
- Finer island voxels near the column cliff, e.g. a second ×2 grid.
- Seabirds, and spray at the cliff foot.
- Benchmark on the target hardware, and tune `EXPO_AIR` and `SUNA` with a visual critic pass.
