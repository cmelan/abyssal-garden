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
