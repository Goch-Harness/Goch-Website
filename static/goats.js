// Black goats on a mountain, for the dots of field.js. Two narrow ledges come down across the
// page and the herd climbs them. An animal is a few bones: its feet are put on the rock where
// they step, and its parts, a few curves each, hang on the bones.
{
  const { PI, sin, cos, atan2, acos, hypot, min, max, floor, round, sqrt, abs } = Math;
  const ease = (t) => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, mixed = (a, b, t) => a + (b - a) * t;
  const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // The colours of a dot, by number, as field.js mixes them.
  const INK = 0, MIST = 3;

  /* ---------- Drawing an animal ---------- */

  /** A closed smooth line through points given as x, y, x, y … */
  const closed = (list) => {
    const n = list.length / 2, at = (i) => { i = (i + n) % n; return [list[i * 2], list[i * 2 + 1]]; }, path = new Path2D(); path.moveTo(...at(0));
    for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); path.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
    path.closePath(); return path;
  };
  /** Locks of wool along a line: how long they are, and where they point, in degrees, at its start and at its end. */
  const wool = (list, long, from, to = from, seed = 5) => {
    const path = new Path2D(), rnd = chance(seed), legs = []; let all = 0;
    for (let i = 2; i < list.length; i += 2) { const d = hypot(list[i] - list[i - 2], list[i + 1] - list[i - 1]); legs.push([all, d, i]); all += d; }
    for (let s = 0; s < all;) {
      const wide = long * (0.5 + rnd() * 0.35), [start, d, i] = legs.findLast((l) => l[0] <= s), t = (s - start) / d, x = mixed(list[i - 2], list[i], t), y = mixed(list[i - 1], list[i + 1], t), ux = (list[i] - list[i - 2]) / d, uy = (list[i + 1] - list[i - 1]) / d;
      const a = (mixed(from, to, s / all) + (rnd() - 0.5) * 16) * PI / 180, l = long * (0.75 + rnd() * 0.55) * (0.45 + 0.55 * sin((s / all) * PI)), tx = x + cos(a) * l, ty = y + sin(a) * l;
      path.moveTo(x - ux * wide - cos(a) * long * 0.5, y - uy * wide - sin(a) * long * 0.5);
      path.quadraticCurveTo(x - ux * wide * 0.5 + cos(a) * l * 0.4, y - uy * wide * 0.5 + sin(a) * l * 0.4, tx, ty); path.quadraticCurveTo(x + ux * wide * 0.7 + cos(a) * l * 0.25, y + uy * wide * 0.7 + sin(a) * l * 0.25, x + ux * wide - cos(a) * long * 0.5, y + uy * wide - sin(a) * long * 0.5); path.closePath();
      s += wide * 0.9;
    }
    return path;
  };
  /** A horn: a curl round x, y from its root over the top, thinner to its end, and the rings across it. */
  const curl = ({ x, y, from, to, start, sweep, root, tip, rings, first = 0.1, last = 0.8, slim = 0.85, tall = 1 }) => {
    const out = [], back = [], line = new Path2D(), n = 90;
    const at = (t, side) => { const a = (start + sweep * t) * PI / 180, w = (root + (tip - root) * t ** slim) / 2, r = from + (to - from) * t + side * w * (side > 0 ? -0.6 + 1.6 * ease(t * abs(sweep) / 74 + 0.08) : 1); return [x + r * cos(a), y + r * sin(a) * tall]; };
    for (let i = 0; i <= n; i++) { out.push(at(i / n, 1)); back.unshift(at(i / n, -1)); }
    const path = new Path2D(); [...out, ...back].forEach((p, i) => path[i ? "lineTo" : "moveTo"](...p)); path.closePath();
    for (let i = 0; i < rings; i++) { const t = first + (last - first) * (i / max(1, rings - 1)) ** 0.9; line.moveTo(...at(t, 1.15)); line.quadraticCurveTo(...at(t + 0.004, 0.4), ...at(t + 0.02, -0.35)); }
    // Its outline without the root, where it grows out of the head.
    const skip = Math.ceil(n * 42 / abs(sweep)), edge = new Path2D(); [...out.slice(skip), ...back.slice(0, -skip)].forEach((p, i) => edge[i ? "lineTo" : "moveTo"](...p));
    return { path, line, edge };
  };
  /** One bone of a leg, standing upright under its joint: [how far down, how wide in front, how wide behind]. */
  const limb = (rows, long, wide) => {
    const path = new Path2D(), pts = [...rows.map(([t, a]) => [-a * wide, t * long]), ...rows.map(([t, , b]) => [b * wide, t * long]).reverse()];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (i) path.quadraticCurveTo(...p, ...m); else { path.moveTo(...p); path.lineTo(...m); } }); path.closePath(); return path;
  };
  const LONG = { fu: 275, fl: 322, hu: 375, hl: 366 }, LIMBS = {
    fu: [[-0.16, 50, 70], [-0.06, 84, 100], [0.14, 84, 92], [0.4, 60, 62], [0.72, 41, 40], [0.92, 34, 36], [1.06, 24, 24]],
    fl: [[-0.06, 22, 24], [0, 36, 33], [0.07, 37, 31], [0.2, 25, 24], [0.6, 20, 22], [0.8, 23, 28], [0.89, 27, 33], [0.96, 21, 25], [1.03, 24, 28]],
    hu: [[-0.16, 110, 90], [-0.05, 165, 122], [0.1, 160, 122], [0.34, 116, 92], [0.6, 62, 60], [0.82, 37, 50], [0.96, 30, 47], [1.05, 18, 26]],
    hl: [[-0.07, 14, 24], [0, 29, 45], [0.07, 33, 41], [0.2, 26, 28], [0.6, 21, 23], [0.8, 24, 30], [0.89, 28, 35], [0.96, 21, 26], [1.03, 24, 28]],
  };
  // It stands flat on the rock, whatever the leg above it does: its toe is in front, and between the two halves is a gap.
  const HOOF = [-23, -26, 25, -22, 36, 22, -52, 22, -44, 4];

  /* The animals look to the left here. */
  const BUCK = { body: [336, 712, 352, 636, 412, 556, 500, 498, 600, 474, 700, 490, 806, 540, 930, 574, 1060, 582, 1180, 570, 1290, 580, 1372, 622, 1420, 694, 1436, 784, 1426, 880, 1390, 960, 1330, 1008, 1250, 1006, 1176, 980, 1090, 962, 960, 978, 820, 1010, 690, 1032, 560, 1030, 450, 984, 384, 898, 346, 806], tail: [1392, 640, 1432, 654, 1466, 700, 1476, 756, 1462, 806, 1444, 772, 1420, 718], fore: [505, 960], hind: [1275, 890], pivot: [560, 690], ground: 1532, tall: 1000, far: [-70, 75], leg: [1, 1] };
  const DRAWN = {
    ram: { ...BUCK,
      wool: [[[1080, 958, 940, 976, 780, 1014, 620, 1034, 500, 1008], 44, 78, 96], [[1430, 800, 1416, 890, 1372, 976, 1300, 1008], 30, 62, 92]],
      face: [[446, 158, 556, 190, 646, 296, 706, 424, 760, 540, 752, 660, 660, 790, 480, 820, 344, 772, 306, 690, 300, 600, 292, 510, 320, 330], [452, 158, 392, 156, 338, 176, 290, 218, 244, 274, 200, 332, 162, 380, 138, 414, 128, 446, 136, 478, 160, 500, 196, 506, 232, 498, 280, 492, 340, 498, 404, 474, 462, 396, 490, 270]],
      mane: [[[300, 500, 296, 580, 304, 680, 342, 770, 420, 822, 520, 836], 62, 118, 80], [[700, 420, 744, 510, 772, 566], 34, 40, 50]],
      horn: { x: 496, y: 292, from: 194, to: 78, start: 219, sweep: 439, root: 142, tip: 6, rings: 21, last: 0.86, slim: 0.72 }, eye: [300, 292, 11] },
    goat: { ...BUCK,
      wool: [[[1080, 958, 940, 976, 780, 1014, 620, 1034, 500, 1008], 54, 74, 94], [[1430, 800, 1416, 890, 1372, 976, 1300, 1008], 34, 62, 92]],
      face: [[424, 172, 506, 222, 590, 326, 668, 446, 744, 536, 744, 650, 650, 780, 500, 810, 368, 762, 330, 690, 318, 600, 300, 500, 326, 330], [452, 170, 396, 162, 344, 178, 296, 216, 250, 270, 206, 330, 168, 380, 146, 414, 136, 446, 144, 474, 168, 494, 202, 498, 236, 488, 284, 480, 344, 484, 404, 456, 456, 380, 480, 270], [214, 484, 196, 540, 204, 600, 232, 650, 246, 596, 268, 540, 276, 482]],
      mane: [[[304, 500, 316, 600, 334, 700, 380, 780, 470, 818], 50, 112, 84]],
      ear: [440, 246, 504, 222, 584, 232, 650, 270, 586, 294, 484, 300], horn: { x: 640, y: 326, from: 306, to: 268, start: 209, sweep: 112, root: 96, tip: 6, rings: 13, last: 0.84 }, eye: [306, 290, 11] },
  };
  /** What hangs on which bone, from the farthest to the nearest: 8 to 11 are the two legs on the other side. */
  const PARTS = ["body", "head", "hu", "fu", "hu", "fu", "hl", "fl", "hl", "fl"], ORDER = [8, 4, 9, 5, 6, 2, 7, 3, 0, 1];
  const HERD = Object.fromEntries(Object.entries(DRAWN).map(([name, d]) => {
    const T = d.tall, [long, wide] = d.leg, mid = (d.fore[0] + d.hind[0]) / 2, locks = (list = []) => list.map((l, i) => wool(...l.slice(0, 4), 5 + i * 31));
    const leg = ([x, y], a, b, bend, when, by = 0) => ({ x: (mid - x + by) / T, y: (y - d.ground) / T, a: LONG[a] * long / T, b: LONG[b] * long / T, bend, when, far: by !== 0 });
    const paths = { body: [closed(d.body), ...locks(d.wool)], head: [...d.face.map(closed), ...locks(d.mane)] }; for (const k in LONG) paths[k] = [limb(LIMBS[k], LONG[k] * long, wide)];
    return [name, { tall: T, wide, paths, horn: curl(d.horn), eye: d.eye, hoof: closed(HOOF), ear: d.ear && closed(d.ear), hinge: d.ear?.slice(0, 2), tail: closed(d.tail), root: d.tail.slice(0, 2), origin: { body: [mid, d.ground], head: d.pivot }, nose: (mid - min(...d.face.flatMap((l) => l.filter((_, i) => i % 2 === 0)))) / T, rear: (max(...d.tail.filter((_, i) => i % 2 === 0)) - mid) / T, neck: [(mid - d.pivot[0]) / T, (d.pivot[1] - d.ground) / T],
      legs: [leg(d.hind, "hu", "hl", -1, 0), leg(d.fore, "fu", "fl", 1, 0.25), leg(d.hind, "hu", "hl", -1, 0.5, d.far[1]), leg(d.fore, "fu", "fl", 1, 0.75, d.far[0])] }];
  }));

  /* ---------- Moving it ---------- */

  // One step is STEP shoulder heights long, and a foot is on the ground for DOWN of its time.
  const STEP = 0.5, DOWN = 0.64, SOLE = 20;
  /** Where the bones are: x is the way walked, in shoulder heights; go is 0 standing, 1 walking; nod turns the head down; fly is 0–1 in a leap. */
  function pose(goat, ground) {
    const { x, go, nod, fly, u, of: { neck, legs, tall } } = goat, [hind, fore] = legs, rock = (lx) => ground(goat.px - lx * u) - SOLE / tall * u, turn = x / (STEP / DOWN);
    const back = rock(hind.x), front = rock(fore.x), tilt = atan2(front - back, (fore.x - hind.x) * u) * 0.97 - (goat.up ?? 0);
    const bob = go * sin(turn * 4 * PI) * 0.012, base = (back + front) / 2 - goat.lift, c = cos(tilt), s = sin(tilt), put = (lx, ly) => [lx * c - (ly + bob) * s, lx * s + (ly + bob) * c];
    const bones = goat.bones, low = []; bones.length = 0; goat.feet.length = 0;
    bones.push([0, bob, c, s]);
    const n = put(...neck), a = tilt * 0.82 + nod + go * sin(turn * 4 * PI + 1) * 0.024 - fly * 0.1; bones.push([n[0], n[1], cos(a), sin(a)]);
    for (const leg of legs) {
      const hip = put(leg.x, leg.y), p = (((turn + leg.when) % 1) + 1) % 1, air = p < DOWN ? 0 : sin((p - DOWN) / (1 - DOWN) * PI);
      // Under the body, also on a slope.
      let fx = hip[0] + (leg.bend > 0 ? (leg.far ? 0.1 : -0.02) : leg.far ? -0.24 : -0.13) * (1 - go) - (leg.bend < 0 ? 0.07 * go : 0) + (p < DOWN ? STEP / 2 - STEP * p / DOWN : -STEP / 2 + STEP * ease((p - DOWN) / (1 - DOWN))) * go, flat = 1 - air * go;
      let fy = (rock(fx) - base) / u - air * 0.15 * go;
      if (fly) { // Reaching forward, then landing on the front feet.
        const reach = leg.bend > 0 ? 0.42 - fly * 0.3 : -0.44 + fly * 0.52, tuck = sin(fly * PI), w = min(1, tuck * 1.8), to = put(leg.x + reach + (leg.far ? 0.08 : 0), leg.y + 0.54 - (leg.bend > 0 ? 0.17 : 0.03) * tuck);
        fx += (to[0] - fx) * w; fy += (to[1] - fy) * w; flat *= 1 - w;
      }
      let dx = fx - hip[0], dy = fy - hip[1], d = hypot(dx, dy); const most = (leg.a + leg.b) * 0.996; if (d > most) { dx *= most / d; dy *= most / d; d = most; } d = max(d, 0.12);
      const at = atan2(dy, dx) - leg.bend * acos(max(-1, min(1, (leg.a ** 2 + d * d - leg.b ** 2) / (2 * leg.a * d)))), knee = [hip[0] + cos(at) * leg.a, hip[1] + sin(at) * leg.a], foot = [hip[0] + dx, hip[1] + dy];
      bones.push([hip[0], hip[1], knee[0] - hip[0], knee[1] - hip[1]]); low.push([knee[0], knee[1], foot[0] - knee[0], foot[1] - knee[1]]);
      const slope = atan2(rock(fx + 0.06) - rock(fx - 0.06), 0.12 * u), hang = atan2(foot[1] - knee[1], foot[0] - knee[0]) - PI / 2; goat.feet.push([foot[0], foot[1], mixed(hang * 0.9, slope, flat), flat > 0.99]);
    }
    bones.push(...low); goat.py = base;
  }

  /** Height of a rough line: straight pieces between random points. */
  const rough = (seed) => { const rnd = chance(seed), h = Float32Array.from({ length: 512 }, () => rnd() * 2 - 1); return (x) => { const k = floor(x), t = x - k; return h[k & 511] * (1 - t) + h[(k + 1) & 511] * t; }; };
  /** A slope through the given points, going on straight at both ends. */
  const through = (pts) => (x) => { let k = 0; while (k < pts.length - 2 && x > pts[k + 1][0]) k++; const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); };

  /* ---------- The view ---------- */

  /**
   * The whole view for n dots. W and H are the size of the screen, words the place
   * of the text, small a narrow screen, where the text stands below the mountain.
   * With done the herd is there already; before is the herd of the view this one takes over from.
   */
  function range({ W, H, words, small, n, done, before }) {
    const rnd = chance(7), k = small ? max(0.62, min(0.9, W / 900)) : max(0.62, min(1.15, W / 1700)), cell = 3.5 * sqrt(k), U = small ? 104 * k : min(200 * k, H * 0.23), gap = W * (small ? 0.66 : 0.665), half = U * 0.3;
    // The two ledges, as they were drawn over a picture of the page.
    const far = through([[0, 0.17], [0.09, 0.205], [0.25, 0.3], [0.4, 0.395], [0.53, 0.475], [0.65, 0.565], [0.8, 0.65], [1, 0.752]]), near = through([[0, 0.31], [0.05, 0.362], [0.15, 0.475], [0.35, 0.6], [0.5, 0.68], [0.65, 0.755], [0.76, 0.855], [0.95, 0.954], [1, 0.98]]);
    const top = small ? 60 : 0, room = small ? words.top - 26 - top : H, line = (f, x) => top + (small ? 0.14 + f(x / W) * 0.8 : f(x / W)) * room;
    // The near one stays clear of the first line of the text.
    const lift = small ? 0 : min(0, words.top - 48 * k - line(near, words.right + 10));

    /** A ledge is a row of slabs: where each begins, how much it stands out, how deep its shadow is. */
    const ledge = (slope, seed, high, deep) => {
      const r = chance(seed), slabs = []; for (let x = -60 * k; x < W + U * 3;) { const wide = (10 + r() ** 2.4 * 128) * k; slabs.push({ x, wide, up: (r() - 0.5) * high * k, deep: deep * (0.45 + r() * 0.85), long: r() }); x += wide; }
      const at = (x) => { let a = 0, b = slabs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (slabs[m].x <= x) a = m; else b = m - 1; } return a; };
      return { slabs, top: (x) => { const i = at(x), s = slabs[i], t = ease((x - s.x) / (5 * k)); return slope(x) + mixed(slabs[max(0, i - 1)].up, s.up, t); } };
    };
    const a = rough(41), b = rough(1303), back = ledge((x) => line(far, x) + a(x / (190 * k)) * 7 * k, 311, 5, 5), front = ledge((x) => line(near, x) + lift * min(1, 1.6 - x / W) + b(x / (230 * k) + 9) * 8 * k, 97, 9, 8);

    /* The herds, the first one in front. They climb to the left, up to a line across both ledges, and there they
       stay. A goat is: what it is, how big, where it starts (in widths of the page; past 1 it is still outside). */
    const goats = [], herd = (path, close, list) => list.forEach(([kind, big, start], i) => goats.push({ path, kind, of: HERD[kind], u: U * big, start: W * min(1, start) + (start > 1 ? U * (start - 1) : 0), x: i * 0.37, go: 1, nod: 0, fly: 0, lift: 0, up: 0, bones: [], feet: [], down: [], rest: 0, graze: 0, walk: 2.6 + i * 1.7 + rnd() * 2, ear: 0, tail: 0, flick: rnd() * 4, wag: rnd() * 3, blink: rnd() * 5, breath: rnd() * 6, near: close }));
    herd(back.top, false, small ? [["goat", 0.58, 0.68], ["goat", 0.54, 1.6]] : [["goat", 0.52, 0.56], ["ram", 0.5, 0.75], ["goat", 0.5, 1.5]]);
    herd(front.top, true, small ? [["ram", 0.8, 0.42], ["goat", 0.68, 0.88]] : [["ram", 0.75, 0.45], ["goat", 0.66, 0.79], ["goat", 0.62, 1.9]]);
    // Where each one stops. In front: the ram's nose on the line, the others behind it, all this side of the gap.
    const first = goats.filter((g) => g.near), others = goats.filter((g) => !g.near), spare = gap - half - W * 0.152 - first.reduce((sum, g) => sum + (g.of.nose + g.of.rear) * g.u, 0), apart = small ? [0, 0.6] : [0, 0.4, 0.3];
    let at = W * 0.152; first.forEach((g, i) => { at += spare * apart[i] + g.of.nose * g.u; g.goal = at; at += g.of.rear * g.u; });
    // Behind: each a little after one in front, clear of its horns.
    others.forEach((g, i) => { const o = first[i]; g.goal = max(W * 0.169, o.goal + o.u * (o.kind === "ram" ? -0.12 : 0.04)) + g.of.nose * g.u; });
    const least = min(U * 0.14, max(0, spare) * 0.2), ahead = (g) => { let clear = Infinity; for (const o of goats) if (o.near === g.near && o.px < g.px && o !== g) clear = min(clear, g.px - g.of.nose * g.u - o.px - o.of.rear * o.u - least); return clear; };
    goats.forEach((g, i) => {
      const old = before?.length === goats.length ? before[i] : null, left = done ? 0 : old ? max(0, min(1, (old.px - old.goal) / (old.start - old.goal))) : 1; g.px = g.goal + (g.start - g.goal) * left;
      // Nobody begins in the middle of the gap.
      if (g.near && left && abs(g.px - gap) < half + g.u * 0.62) g.px = gap + half + g.u * 0.62;
      if (left < 0.01) { g.home = true; g.go = 0; g.rest = 2 + rnd() * 5; g.graze = g.kind === "ram" ? -0.08 : rnd() < 0.5 ? 0.52 : 0; if (done && g.graze > 0) g.nod = g.graze; }
    });

    // Small stones, knocked loose by a hoof; they roll down the rock.
    const stones = Array.from({ length: 26 }, () => ({ life: 0 })); let turn = 0;
    const knock = (x, y, many, force) => { for (; many > 0; many--) { const s = stones[turn = (turn + 1) % stones.length]; s.x = x + (rnd() - 0.5) * 8 * k; s.y = y; s.vx = (rnd() - 0.65) * 34 * k * force; s.vy = -(20 + rnd() * 46) * k * force; s.size = (0.7 + rnd() * 1.1) * k; s.life = 1 + rnd() * 0.8; } };

    /** One step of time, in seconds. The pointer is at mx, my, from the corner of the view. */
    function move(dt, mx = -999, my = -999) {
      for (const g of goats) {
        const clear = ahead(g), from = gap + half + g.u * 0.62, long = half * 2 + g.u * 1.24, way = from - g.px; // way: past the edge of the gap
        g.breath += dt;
        // An ear or a tail moves for a moment, now and then.
        g.flick -= dt; if (g.flick < 0) g.flick = 1.6 + rnd() * 5; g.ear = g.flick < 0.34 ? sin(g.flick / 0.34 * PI * 3) * 0.34 : 0;
        g.wag -= dt; if (g.wag < 0) g.wag = 2 + rnd() * 6; g.tail = g.wag < 0.6 ? sin(g.wag / 0.6 * PI * 4) * 0.3 : 0;
        g.blink -= dt; if (g.blink < 0) g.blink = 2.5 + rnd() * 5;
        if (g.leap) {
          const speed = 3, all = long / (g.u * speed);
          g.fly += dt / all; g.px -= g.u * speed * dt; g.x += speed * 0.4 * dt; g.lift = 4 * g.fly * (1 - g.fly) * g.u * 0.6; g.up = cos(g.fly * PI) * 0.16 * ease(sin(g.fly * PI) * 3);
          if (g.fly >= 1) { g.fly = g.lift = g.up = 0; knock(g.px - g.u * 0.4, g.path(g.px - g.u * 0.4), 9, 1.5); g.leap = false; g.go = 1; }
          continue;
        }
        const edge = g.near && way > -g.u * 0.02 && way < g.u * 0.5, by = g.near && g.px < from + g.u * 2 && g.px > gap - half - g.u * 3;
        const left = g.px - g.goal; if (!g.home && left < g.u * 0.02) { g.home = true; g.rest = 1.5 + rnd() * 2; g.graze = -0.08; }
        const seen = hypot(mx - g.px, my - (g.py - g.u * 0.9)) < g.u * 1.15 + 40;
        let will = g.home ? 0 : min(1, 0.3 + left / g.u);
        if (edge) { will = 0; g.ready = (g.ready ?? 0) + dt; if (g.ready > 0.75 && clear > long) { g.leap = true; g.ready = 0; g.go = 0; g.fly = 0.001; knock(g.px + g.u * 0.4, g.path(g.px + g.u * 0.4), 5, 1); continue; }
          // The others make room for whoever wants to jump.
          for (const o of goats) if (o.near && o !== g && !o.home && o.rest > 0.5 && g.ready > 0.3) o.rest = 0.5;
        }
        // At the end of the way: looking out, then grazing, for as long as anybody watches.
        else if (g.home) { if ((g.rest -= dt) < 0) { g.rest = 3 + rnd() * 6; g.graze = rnd() < (g.kind === "ram" ? 0.25 : 0.5) ? 0.52 : rnd() < 0.5 ? -0.1 : 0; } }
        else if (g.rest > 0) { g.rest -= dt; will = 0; if (g.rest <= 0) { g.walk = 3 + rnd() * 5; g.graze = 0; } }
        else if ((g.walk -= dt) < 0 && !by && left > g.u) { g.rest = 3.5 + rnd() * 5; g.graze = rnd() < 0.5 ? 0.52 : -0.1; }
        // Whoever comes near is looked at.
        if (seen) { will = 0; if (!g.saw) g.flick = 0.34; } g.saw = seen;
        if (clear < 0) will = 0;
        g.go += (will - g.go) * min(1, dt * 4); if (g.go < 0.01) g.go = 0;
        g.nod += ((seen ? -0.16 : g.rest > 0.8 ? g.graze + (g.graze > 0 ? sin(g.breath * 5) * 0.025 : 0) : edge ? 0.14 : 0) - g.nod) * min(1, dt * (seen ? 5 : 2.4));
        const v = g.go * (g.near ? 0.42 : 0.38); g.x += v * dt; g.px -= v * g.u * dt; g.lift = edge ? -0.07 * g.u * (1 - g.go) * ease(g.ready / 0.6) : 0;
      }
      for (const g of goats) {
        pose(g, g.path);
        g.feet.forEach(([x, y, , flat], i) => { if (flat && g.down[i] === false && rnd() < 0.2) knock(g.px - x * g.u, g.py + y * g.u + 3 * k, 1 + (rnd() < 0.3), 0.55); g.down[i] = flat; });
      }
      for (const s of stones) if (s.life > 0) {
        s.life -= dt; s.vy += 420 * k * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        // Down the lean of the slabs, with a little bounce.
        if (s.vy > 70 * k) { s.vx -= 90 * k * dt; if (rnd() < dt * 5) { s.vy *= -0.18; s.vx -= 12 * k; } }
      }
    }

    /* The mountain, quietly: slabs side by side, each with a rim in shadow; between them the edges, which all lean
       the same way and fade as they go down. Some of its dots move when they are touched; the rest are painted once. */
    const wall = [], lx = -cos(1.08), ly = sin(1.08), free = (x, y) => ease((hypot(max(words.left - x, 0, x - words.right), max(words.top - y, 0, y - words.bottom)) - 14) / (80 * k));
    for (const [{ slabs, top: rim }, h, under] of [[back, MIST, front.top], [front, INK, () => H]]) for (const s of slabs) {
      const open = (x) => h === INK && abs(x - gap) < half, rows = Math.ceil(s.deep), dot = 1.5 * sqrt(k);
      for (let x = Math.ceil(s.x / cell) * cell; x < s.x + s.wide; x += cell) for (let m = 0; m < rows; m++) { const X = x + m * cell * lx / ly, y = rim(x + 0.01) + 2 + m * cell; if (!open(X)) wall.push([X, y, dot * max(0, 1 - m / s.deep) ** 0.75, h]); }
      if (open(s.x)) continue;
      const y0 = rim(s.x + 6 * k), long = (26 + s.long ** 2 * 330) * k, step = cell * 1.2;
      for (let d = step * 2; d < long; d += step) { const x = s.x + lx * d, y = y0 + ly * d; if (y > under(x) - 5) break; wall.push([x, y, (0.6 + s.long * 0.45) * (1 - d / long) ** 0.7 * free(x, y) * sqrt(k), MIST]); }
      // Every few slabs one face lies in a soft shade.
      if (s.wide > 34 * k && s.deep > (h === INK ? 7 : 4.4)) for (let d = rows * cell; d < 130 * k; d += cell * 1.5) for (let x = s.x + cell; x < s.x + s.wide - cell; x += cell * 1.5) { const X = x + lx / ly * d, y = rim(x) + d; if (y < under(X) - 8) wall.push([X, y, 0.62 * (1 - d / (130 * k)) * free(X, y) * sqrt(k), MIST]); }
    }

    // Which dot is what: 1 rock, 2 goat.
    const what = new Uint8Array(n), hue = new Uint8Array(n), size = new Float32Array(n), X = new Float32Array(n), Y = new Float32Array(n), of = new Uint8Array(n), bone = new Uint8Array(n);
    let i = 0; const mix = (list) => { for (let q = list.length - 1; q > 0; q--) { const m = floor(rnd() * (q + 1)); [list[q], list[m]] = [list[m], list[q]]; } return list; };
    const order = mix(Array.from({ length: n }, (_, q) => q)), add = (w, x, y, s, h) => { const q = order[i++]; what[q] = w; X[q] = x; Y[q] = y; size[q] = s; hue[q] = h; return q; };
    // A goat is painted whole; so that a click can scatter it, it is dots as well.
    const pen = document.createElement("canvas").getContext("2d"), flock = [];
    goats.forEach((g, id) => PARTS.forEach((name, part) => {
      const { paths, tall, origin, horn } = g.of, [ox, oy] = origin[name] ?? [0, 0], one = g.u / tall, step = cell * 1.3 / one, shapes = name === "head" ? [...paths.head, horn.path] : paths[name];
      for (let y = 0; y < 1600; y += step) for (let x = -200; x < 1600; x += step) if (shapes.some((path) => pen.isPointInPath(path, x, y))) flock.push([id, part, (x - ox) * one, (y - oy) * one]);
    }));
    mix(flock); while (i < n * 0.75 && flock.length) { const [id, part, x, y] = flock.pop(), q = add(2, x, y, cell * 0.46, INK); of[q] = id; bone[q] = part; }
    mix(wall); while (i < n && wall.length) add(1, ...wall.pop());

    /** The part of the mountain that lies still, a layer of its own behind the dots, and the grain of the goats: square dots, close together.
        Both are kept in memory: on the graphics card they were lost now and then, and the page stayed empty. */
    const picture = document.createElement("canvas"), kept = { willReadFrequently: true }; picture.className = "mountain"; picture.setAttribute("aria-hidden", "true");
    let grain, shade, side = 1, ink, mist;
    const paint = (colours, scale) => {
      picture.width = round(W * scale); picture.height = round(H * scale); const p = picture.getContext("2d", kept); p.scale(scale, scale); ink = `rgb(${colours[INK]})`; mist = `rgb(${colours[MIST]})`;
      for (const h of [MIST, INK]) { p.fillStyle = h === INK ? ink : mist; for (const [x, y, s, c] of wall) if (c === h && s > 0.1) p.fillRect(x - s, y - s, s * 2, s * 2); }
      // The legs on the other side are a little lighter.
      const toward = (t) => `rgb(${colours[INK].map((v, m) => round(mixed(v, colours[MIST][m], t)))})`, c = max(3, round(cell * scale)), thin = max(1, round(c * 0.2)); side = 1 / scale;
      [grain, shade] = [[0.34, 0], [0.8, 0.52]].map(([gap, dot]) => { const tile = document.createElement("canvas"), t = tile.getContext("2d", kept); tile.width = tile.height = c; t.fillStyle = toward(gap); t.fillRect(0, 0, c, c); t.fillStyle = toward(dot); t.fillRect(0, 0, c - thin, c - thin); return pen.createPattern(tile, "repeat"); });
    };

    /** Puts the herd on an empty page; the mountain comes behind it. */
    function stand(to, left, top, show) {
      for (const g of goats) {
        if (g.px < -g.u * 1.5 || g.px > W + g.u * 1.5) continue;
        const { paths, tall, wide, origin, horn, eye, ear, hinge, tail, root, hoof } = g.of, z = g.u / tall, x = left + g.px, y = top + g.py, sx = round(x / side) * side, sy = round(y / side) * side;
        /** Shapes on a bone, or on a hinge of it. The grain stays upright. */
        const fill = (shapes, at, look = grain) => { to.setTransform(at.a, at.b, at.c, at.d, at.e, at.f); look.setTransform(at.inverse().translate(sx, sy).scale(side)); to.fillStyle = look; to.globalAlpha = show; for (const path of shapes) to.fill(path); };
        const page = to.getTransform(), place = (bx, by, turn, ox = 0, oy = 0) => page.translate(x - bx * g.u, y + by * g.u).rotate(turn * 180 / PI).scale(z).translate(-ox, -oy);
        to.save();
        for (const part of ORDER) {
          const name = PARTS[part], b = g.bones[part], hinged = part < 2, turn = hinged ? -atan2(b[3], b[2]) : atan2(b[3], -b[2]) - PI / 2, at = place(b[0], b[1], turn, ...(origin[name] ?? [0, 0])), look = part > 3 && part % 4 < 2 ? shade : grain;
          if (part > 5) { const f = g.feet[part - 6]; fill([hoof], place(f[0], f[1], -f[2]).scale(wide), look); }
          if (name === "body") {
            const r = 1 + sin(g.breath * 2.1) * 0.006 * (1 - g.go); fill(paths.body, at.translate(0, 800).scale(1, r).translate(0, -800));
            fill([tail], at.translate(...root).rotate(g.tail * 57).translate(-root[0], -root[1])); continue;
          }
          if (ear && name === "head") fill([ear], at.translate(...hinge).rotate(g.ear * 57).translate(-hinge[0], -hinge[1]));
          fill(paths[name], at, look);
          if (name !== "head") continue;
          // A light line parts the horn from the head, and light rings go round it.
          const cut = (path, line) => { to.globalCompositeOperation = "destination-out"; to.lineWidth = line; to.stroke(path); to.globalCompositeOperation = "source-over"; };
          to.lineJoin = to.lineCap = "round"; cut(horn.edge, max(22, 2.4 / z)); to.fill(horn.path); cut(horn.line, max(7.5, 1 / z));
          if (g.blink > 0.13) { to.globalCompositeOperation = "destination-out"; to.beginPath(); to.arc(eye[0], eye[1], max(eye[2], 1.25 / z), 0, 7); to.fill(); to.globalCompositeOperation = "source-over"; }
        }
        to.restore();
      }
      to.fillStyle = ink; for (const s of stones) if (s.life > 0) { const r = s.size * min(1, s.life * 2.5) * free(s.x, s.y); to.fillRect(left + s.x - r, top + s.y - r, r * 2, r * 2); }
    }

    const out = { what, hue, size, x: 0, y: 0, move, paint, stand, picture, goats, W, H };
    /** Where dot q is now. */
    out.at = (q) => {
      if (what[q] === 2) {
        const g = goats[of[q]], B = g.bones[bone[q]], a = bone[q] < 2 ? -atan2(B[3], B[2]) : atan2(B[3], -B[2]) - PI / 2, c = cos(a), s = sin(a);
        out.x = g.px - B[0] * g.u + X[q] * c - Y[q] * s; out.y = g.py + B[1] * g.u + X[q] * s + Y[q] * c;
      } else { out.x = X[q]; out.y = Y[q]; }
      return out;
    };
    for (const g of goats) pose(g, g.path);
    return out;
  }
  window.GOCH_RANGE = range;
}
