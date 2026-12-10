// The atoll has no overhangs: a local heightfield is both the mesh and the collision
// surface. Its outer skirt falls below the existing seabed, never into the fly path.
const IX = 105, IZ = -47, IS = 56, IN = 128, IW = IS * 2 / IN;
const EYE = 1.7;
const islandY = new Float32Array((IN + 1) ** 2);
function islandShape(x, z) {
  const u = x - IX, v = z - IZ;
  const a = atan2(v, u), edge = 1 + .10 * sin(a * 3 + .8) + .065 * cos(a * 5 - .4);
  const r = hypot(u / 33, v / 37) / edge;
  const hill = 17.3 * sstep(.81, .07, hypot((u - 5) / 29, (v + 8) / 30));
  const bay = 2.9 * sstep(21, 2, hypot(u + 25, v - 9));
  return .9 - 5.6 * (r - .78) + hill - bay - 7.2 * sstep(.93, 1.29, r)
    - 52 * sstep(1.18, 1.55, r) + .72 * (fbm(x * .18, 53, z * .18, 3) - .5);
}
// Match the two triangles per cell (rather than bilinear interpolation across the diagonal).
function islandHeight(x, z) {
  const u = (x - IX + IS) / IW, v = (z - IZ + IS) / IW;
  if (u < 0 || v < 0 || u >= IN || v >= IN) return -65;
  const i = u | 0, j = v | 0, s = u - i, t = v - j, k = i + j * (IN + 1);
  const a = islandY[k], b = islandY[k + 1], c = islandY[k + IN + 1], d = islandY[k + IN + 2];
  return t >= s ? a + (c - a) * t + (d - c) * s : a + (b - a) * s + (d - b) * t;
}
function makeIsland() {
  const m = new Mesh(), leaves = [], trunks = new Mesh(), stones = new Mesh();
  const bathy = new Uint8Array(IN * IN * 4);
  for (let j = 0; j <= IN; j++) for (let i = 0; i <= IN; i++) {
    const x = IX - IS + i * IW, z = IZ - IS + j * IW;
    const y = islandY[i + j * (IN + 1)] = min(islandShape(x, z), mix(-63, 64, sstep(0, 9, min(i, j, IN - i, IN - j))));
    m.v(x, y, z);
    if (i && j) {
      const k = i + j * (IN + 1); m.quad(k - IN - 2, k - 1, k, k - IN - 1);
    }
  }
  for (let j = 0; j < IN; j++) for (let i = 0; i < IN; i++) {
    const x = IX - IS + (i + .5) * IW, z = IZ - IS + (j + .5) * IW;
    bathy[(i + j * IN) * 4] = round(clamp((islandHeight(x, z) + 24) / 32, 0, 1) * 255);
  }
  const blade = (x, y, z, l, a, t, w, type, b, s1 = rnd(), s2 = rnd()) => leaves.push(x, y, z, l, a, t, w, 0, type, s1, s2, b);
  const seed = _seed;
  rseed(114);
  // Palms follow the cove and ridge, leaving the middle of the beach walkable.
  for (const [u, v, h] of [[-23,-10,6.9],[-21,-14,8.1],[-19,-16,5.4],[-12,20,6.5],[-7,24,7.4],[0,24,5.6],[19,13,7.1],[22,8,5.7],[18,-22,7.2],[10,-24,5.3],[-6,-25,6.1],[1,-17,7.2],[11,15,5.7]]) {
    const x = IX + u, z = IZ + v, y = islandHeight(x, z), ang = rr(0, TAU), dx = cos(ang) * 2, dz = sin(ang) * 2, pts = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12; pts.push([x + dx * t * t, y - .22 + h * t, z + dz * t * t]);
    }
    trunks.tube(pts, k => .36 - .011 * k + .15 * exp(-k), LV > 1 ? 6 : 10);
    const [px, py, pz] = pts[12];
    for (let j = 0; j < 10; j++) {
      const az = ang + j * TAU / 10 + rr(-.18, .18), l = rr(2.7, 4.5), lift = rr(.6, 1.35);
      blade(px, py, pz, l, az, lift, .26, 8, .48);
      // Pinnate silhouette: thin, paired blades following the arc of each midrib.
      for (let k = 2; k <= 9; k += LV > 1 ? 2 : 1) {
        const t = k / 11, a = .61 * t, along = l * (sin(a) * sin(lift) + (1 - cos(a)) * cos(lift)) / .61;
        const yy = py + l * (sin(a) * cos(lift) - (1 - cos(a)) * sin(lift)) / .61;
        for (let s = -1; s <= 1; s += 2) blade(px + cos(az) * along, yy, pz + sin(az) * along,
          (.6 + .64 * sin(t * PI)) * (1 - t * .45), az + s * rr(.77, 1.15), 1.54 + t * .45, .17, 8, .46);
      }
    }
  }
  for (let k = 0; k < 4100 / THIN; k++) {
    const x = IX + rr(-29, 29), z = IZ + rr(-33, 33), y = islandHeight(x, z);
    if (y < 2.1 || (y < 5 && rnd() > .15)) continue;
    const l = rr(.18, .52);
    for (let j = 0; j < 3; j++) blade(x + rr(-.2, .2), y - .07, z + rr(-.2, .2), l * rr(.65, 1.3), rr(0, TAU), rr(.24, .85), rr(.035, .085), 9, .55);
  }
  const rock = icosphere(LV > 1 ? 1 : 2);
  for (let k = 0; k < 130; k++) {
    const x = IX + rr(-35, 35), z = IZ + rr(-39, 39), y = islandHeight(x, z);
    if (y < -.8 || y > 7 || (y < 2 && fbm(x * .13, 24, z * .13, 2) < .50)) continue;
    const r = rr(.24, 1.2), base = stones.p.length / 3;
    for (let j = 0; j < rock.p.length; j += 3) {
      const f = r * rr(.83, 1.13);
      stones.v(x + rock.p[j] * f * 1.3, y - .12 + rock.p[j + 1] * f * .68, z + rock.p[j + 2] * f);
    }
    for (let j = 0; j < rock.i.length; j += 3) stones.tri(base + rock.i[j], base + rock.i[j + 1], base + rock.i[j + 2]);
  }
  _seed = seed;
  const leafData = new ArrayBuffer(leaves.length / 12 * 36), f = new Float32Array(leafData), b = new Uint8Array(leafData);
  for (let k = 0; k < leaves.length / 12; k++) {
    for (let j = 0; j < 8; j++) f[k * 9 + j] = leaves[k * 12 + j];
    b[k * 36 + 32] = leaves[k * 12 + 8];
    for (let j = 1; j < 4; j++) b[k * 36 + 32 + j] = round(leaves[k * 12 + 8 + j] * 255);
  }
  return { terrain: m.build(), trunks: trunks.build(), stones: stones.build(), leafData, bathy };
}
