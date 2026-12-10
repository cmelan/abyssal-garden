// ============================================================================
// development tools: only in dev.html (npm run build:dev), never in index.html
// ============================================================================
//   F    fly the camera along the scripted path (FLY in main.js), one minute through the whole world
//   B    the same flight as a benchmark: the resolution stays fixed, every frame is timed, the result is shown at the end
//   F, B or 1-7 during a flight stop it
//   window.abyssal: pose(x, y, z, tx, ty, tz) puts the camera there (swimming), stand(x, z, tx, ty, tz) on the island,
//   state() reads position, walking, grounded
{
  window.abyssal = { pose: (...a) => { lookAt(...a); walk = grounded = 0; F[VX] = F[VY] = F[VZ] = 0; }, state: () => [F[CX], F[CY], F[CZ], walk, grounded],
    stand: (x, z, tx, ty, tz) => { lookAt(x, islTop(x, z) + EYE, z, tx, ty, tz); walk = grounded = 1; F[VX] = F[VY] = F[VZ] = 0; F[GY] = F[CY] - EYE; } };
  const LOGN = 1 << 16, logFrame = new Float32Array(LOGN), logGpu = new Float32Array(LOGN);
  let flying = false, bench = false, last = 0, nFrame = 0, nGpu = 0;
  const stop = () => { flying = bench = false; dynT = 0; };
  const report = () => {
    const st = (a, n) => { const s = Array.from(a.subarray(0, n)).sort((x, y) => x - y); let sum = 0; for (const v of s) sum += v; return { n, avg: sum / n, p99: s[min(n - 1, floor(n * 0.99))], max: s[n - 1] }; };
    const fm = (o) => `avg ${o.avg.toFixed(2)}  p99 ${o.p99.toFixed(2)}  max ${o.max.toFixed(2)} ms`;
    const f = st(logFrame, nFrame);
    info.textContent = `Fly-through ${W}x${H}, ${f.n} frames\nframe  ${fm(f)}\nGPU    ${nGpu ? fm(st(logGpu, nGpu)) : 'timestamp-query unavailable'}`;
  };
  // frame() moves the free camera and then calls render(): step in between and put the camera on the path instead
  const draw = render;
  render = () => {
    if (flying) {
      const dtr = F[LAST] - last; last = F[LAST];
      F[FLT] += min(dtr / 1000, 0.1); flyAt();
      if (bench) { if (nFrame < LOGN) logFrame[nFrame++] = dtr; if (F[GPU] > 0 && nGpu < LOGN) logGpu[nGpu++] = F[GPU]; }
      if (F[FLT] >= FLYT) { if (bench) report(); stop(); }
    }
    draw();
  };
  addEventListener('keydown', (e) => {
    if (menu || e.repeat) return;
    if (e.code === 'KeyF' || e.code === 'KeyB') {
      if (flying) stop();
      else {
        flying = true; bench = e.code === 'KeyB'; F[FLT] = 0; last = F[LAST]; nFrame = nGpu = 0;
        // a benchmark hides the stats line and holds the resolution: dynT at -Infinity keeps frame() from tuning it
        if (bench) { hud = false; info.textContent = ''; dynT = -Infinity; }
      }
    } else if (/Digit[1-7]/.test(e.code)) stop();
  });
  globalThis.grouperQA = {
    shore() {
      stop(); fishing.cancel();
      for (let k = 0; k < 128; k++) for (let r = 20; r <= 45; r += .5) {
        const a = k / 128 * TAU, dx = cos(a), dz = sin(a), x = IX + dx * r, z = IZ + dz * r, h = islandHeight(x, z);
        if (h <= -.2 || h >= 3 || islandHeight(x + dx * 8, z + dz * 8) > -.65) continue;
        lookAt(x, h + EYE, z, x + dx * 12, 0, z + dz * 12);
        walk = grounded = 1; F[GY] = h; F[RISE] = 14; F[VX] = F[VY] = F[VZ] = 0;
        return { x, y: h, z, yaw: F[YAW] };
      }
      return null;
    },
    fish(index = 0) {
      stop(); const p = new Float32Array(3); grouperWorldPosition(index, F[TIME], p);
      lookAt(p[0] - 3, p[1] + .8, p[2] - 2, p[0], p[1], p[2]);
      walk = grounded = 0; return Array.from(p);
    },
    action: () => fishing.action(),
    cancel: () => fishing.cancel(),
    state: () => ({ state: fishing.state, eligible: fishing.eligible, selected: fishing.selected, progress: fishing.progress, snapshot: { ...fishingSnapshot }, menu }),
    population: () => ({
      rows: Wd.groupers.length / 16,
      adult: Wd.groupers[8] === 0 ? 1 : 0,
      juvenile: Array.from({ length: 12 }, (_, i) => Wd.groupers[(i + 1) * 16 + 8] === 1).filter(Boolean).length,
      catchable: Array.from({ length: 12 }, (_, i) => Wd.groupers[(i + 1) * 16 + 8]),
      scales: Array.from({ length: Wd.groupers.length / 16 }, (_, i) => Wd.groupers[i * 16 + 6]),
    }),
  };
}
