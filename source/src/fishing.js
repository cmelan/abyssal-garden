// Shore fishing state lives here; input and presentation remain owned by the UI layer.
const fishing = (() => {
  const CAST_TIME = .35, BITE_TIME = 1.25, REEL_TIME = 1.3, LANDED_TIME = 2.2;
  const points = new Float32Array(12), probe = new Float32Array(3);
  let elapsed = 0, biteDelay = 0, randomSeed = 0x6d2b79f5;
  const api = {
    state: 'READY', previousState: 'READY', eligible: false,
    selected: -1, progress: 0, points,
  };
  const random = () => {
    randomSeed = (randomSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(randomSeed ^ (randomSeed >>> 15), 1 | randomSeed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const setState = (state) => {
    api.previousState = api.state;
    api.state = state;
    elapsed = 0;
    api.progress = 0;
  };
  const uploadControl = (mode, progress, setTarget) => {
    const g = Wd.groupers, o = api.selected * 16;
    g[o + 9] = mode; g[o + 10] = progress;
    if (setTarget) {
      g[o + 12] = points[6]; g[o + 13] = points[7]; g[o + 14] = points[8];
    }
    uploadGrouper(api.selected);
  };
  const release = () => {
    if (api.selected >= 0) {
      const g = Wd.groupers, o = api.selected * 16;
      g[o + 9] = 0; g[o + 10] = 0;
      g[o + 12] = g[o + 13] = g[o + 14] = 0;
      uploadGrouper(api.selected);
    }
    api.selected = -1;
  };
  const cancel = () => {
    if (api.state === 'REELING') return false;
    release();
    setState('READY');
    return true;
  };
  const chooseFish = () => {
    const g = Wd.groupers;
    let selected = -1, best = 1e30;
    for (let i = 1; i < g.length / 16; i++) {
      const o = i * 16;
      if (g[o + 8] !== 1 || g[o + 9] !== 0) continue;
      grouperWorldPosition(i, F[TIME], probe);
      const x = probe[0] - points[3], y = probe[1] - points[4], z = probe[2] - points[5];
      const d = x * x + y * y + z * z;
      if (d < best) { best = d; selected = i; }
    }
    return selected;
  };
  const updatePoints = (s) => {
    const fx = sin(s.yaw), fz = -cos(s.yaw), rx = cos(s.yaw), rz = sin(s.yaw);
    const shoreY = islandHeight(s.x, s.z);
    points[0] = s.x + rx * .18;
    points[1] = s.y - .35;
    points[2] = s.z + rz * .18;
    let distance = 0;
    for (let d = 3; d <= 11; d++) {
      if (islandHeight(s.x + fx * d, s.z + fz * d) <= -.35) {
        distance = d + 1;
        break;
      }
    }
    api.eligible = !!s.active && !!s.onLand && !!s.grounded &&
      shoreY > -.35 && distance > 0;
    if (api.state === 'READY') {
      points[3] = s.x + fx * distance;
      points[4] = -.08;
      points[5] = s.z + fz * distance;
      points[6] = s.x - fx * .55 + rx * .65;
      points[8] = s.z - fz * .55 + rz * .65;
      points[7] = max(.15, islandHeight(points[6], points[8]) + .28);
    }
  };
  const action = () => {
    if (api.state === 'READY') {
      if (!api.eligible) return false;
      biteDelay = 2 + random() * 2;
      setState('CASTING');
      return true;
    }
    if (api.state === 'BITE' && elapsed <= BITE_TIME) {
      api.selected = chooseFish();
      if (api.selected < 0) { cancel(); return false; }
      uploadControl(1, 0, true);
      setState('REELING');
      return true;
    }
    return false;
  };
  const tick = (dt, snapshot) => {
    api.previousState = api.state;
    updatePoints(snapshot);
    if (!api.eligible && api.state !== 'READY' && api.state !== 'REELING') cancel();
    if (api.state === 'CASTING') {
      elapsed += dt; api.progress = min(1, elapsed / CAST_TIME);
      const p = api.progress;
      points[9] = mix(points[0], points[3], p);
      points[10] = mix(points[1], points[4], p) + sin(p * PI) * 1.35;
      points[11] = mix(points[2], points[5], p);
      if (elapsed >= CAST_TIME) {
        setState('WAITING');
        points[9] = points[3]; points[10] = points[4]; points[11] = points[5];
      }
    } else if (api.state === 'WAITING') {
      elapsed += dt; api.progress = min(1, elapsed / biteDelay);
      points[9] = points[3]; points[10] = points[4] + sin(F[TIME] * 5) * .025; points[11] = points[5];
      if (elapsed >= biteDelay) setState('BITE');
    } else if (api.state === 'BITE') {
      elapsed += dt; api.progress = min(1, elapsed / BITE_TIME);
      points[9] = points[3]; points[10] = points[4] + sin(F[TIME] * 21) * .1; points[11] = points[5];
      if (elapsed > BITE_TIME) cancel();
    } else if (api.state === 'REELING') {
      elapsed += dt; api.progress = min(1, elapsed / REEL_TIME);
      const p = api.progress;
      if (p >= 1) {
        uploadControl(2, 1, false);
        points[9] = points[6]; points[10] = points[7]; points[11] = points[8];
        setState('LANDED');
        api.progress = 1;
      } else {
        uploadControl(1, p, false);
        grouperWorldPosition(api.selected, F[TIME], probe);
        points[9] = probe[0]; points[10] = probe[1]; points[11] = probe[2];
      }
    } else if (api.state === 'LANDED') {
      elapsed += dt; api.progress = min(1, elapsed / LANDED_TIME);
      points[9] = points[6]; points[10] = points[7]; points[11] = points[8];
      if (elapsed >= LANDED_TIME) {
        release();
        setState('READY');
      }
    } else {
      points[9] = points[3]; points[10] = points[4]; points[11] = points[5];
    }
  };
  api.action = action;
  api.cancel = cancel;
  api.tick = tick;
  return api;
})();
