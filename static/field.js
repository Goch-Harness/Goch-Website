// The dots. Every element with data-dots names a shape; the dots gather in the
// one nearest the middle of the screen, and stream over to the next as you scroll.
{
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // A picture that is drawn only once is kept in memory: the graphics card may lose it.
  const canvas = document.getElementById("field"), pen = canvas.getContext("2d", { willReadFrequently: calm.matches });
  const MOST = innerWidth < 700 ? 5200 : 8600;
  const rnd = (() => { let a = 9; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();

  /** The dots of a drawing, 0–1 along its longer side. */
  const DRAWN = {};
  for (const [name, { w, h, cell, dots, marks }] of Object.entries(window.GOCH_DOTS)) {
    const bytes = Uint8Array.from(atob(dots), (c) => c.charCodeAt(0)), n = bytes.length / 4;
    const view = new DataView(bytes.buffer), x = new Float32Array(n), y = new Float32Array(n), mark = marks && new Uint8Array(n);
    for (let i = 0; i < n; i++) { const at = view.getUint16(i * 4, true); x[i] = at / 65535; if (marks) mark[i] = at & 1; y[i] = view.getUint16(i * 4 + 2, true) / 65535; }
    DRAWN[name] = { w, h, cell, x, y, n, mark, marks };
  }
  /** Four rams above, one answer below, and the lines between them. */
  DRAWN.swarm = (() => {
    const x = [], y = [], head = DRAWN.head, each = 1150, wide = 0.21, gap = (1 - 4 * wide) / 3;
    for (let k = 0; k < 4; k++) for (let i = 0; i < each; i++) { x.push(k * (wide + gap) + head.x[i] * wide); y.push(head.y[i] * wide); }
    for (let k = 0; k < 4; k++) {
      const from = k * (wide + gap) + wide / 2;
      for (let t = 0; t < 1; t += 1 / 46) { const s = t * t * (3 - 2 * t); x.push(from + (0.5 - from) * s); y.push(0.24 + t * 0.17); }
    }
    for (const [row, long] of [[0, 0.44], [1, 0.52], [2, 0.3]]) for (let i = 0; i < 400 * long; i++) { x.push(0.24 + rnd() * long); y.push(0.455 + row * 0.042 + rnd() * 0.013); }
    const order = x.map((_, i) => i).sort(() => rnd() - 0.5);
    return { w: 1, h: 0.56, cell: 0.0058, n: x.length, x: Float32Array.from(order, (i) => x[i]), y: Float32Array.from(order, (i) => y[i]) };
  })();

  const N = MOST, px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), size = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N), ts = new Float32Array(N), wait = new Float32Array(N), seed = new Float32Array(N), hue = new Uint8Array(N);
  for (let i = 0; i < N; i++) { seed[i] = rnd(); hue[i] = i % 14 === 0; }

  const figures = [...document.querySelectorAll("[data-dots]")];
  let W = 0, H = 0, scale = 1, now = null, shape = "", since = 0, top = scrollY, dust = 0, ink = [0, 0, 0], pale = ink, accents = {}, accent = "tile";
  const mouse = { x: -999, y: -999 };

  const rgb = (el) => getComputedStyle(el).color.match(/[\d.]+/g).slice(0, 3).map(Number);
  const colours = () => { const probe = document.createElement("i"); document.body.append(probe);
    probe.style.color = "var(--ink)"; ink = rgb(probe); probe.style.color = "var(--pale)"; pale = rgb(probe); for (const name of ["tile", "found", "local", "shine", "mist"]) { probe.style.color = `var(--${name})`; accents[name] = rgb(probe); } probe.remove(); range?.paint([0, 1, 2, 3].map(colour), scale); };

  /** Zərrə's next word (static/next.js): dots run from the end of its sentence to the words it considers. */
  const lane = new Int8Array(N), side = new Float32Array(N), went = new Float32Array(N);
  let plan = null, turn, gx = 0, gy = 0, fade = 1;
  for (let i = 0; i < N; i++) side[i] = (rnd() + rnd() + rnd()) / 1.5 - 1;
  // A table of sines: this is asked for tens of thousands of times a frame.
  const SINES = Float32Array.from({ length: 2048 }, (_, i) => Math.sin(i / 2048 * 2 * Math.PI)), wave = (x) => SINES[(x * 325.9493) & 2047];
  function run(i, time) {
    const [x0, y0] = plan.from, s = seed[i], u = ((i * 0.7548776662) % 1 + time * (0.00011 + s * 0.00008)) % 1, e = plan.ends[lane[i]], back = 1 - u;
    fade = Math.min(1, u * 9) * Math.min(1, back * (e ? 14 : 3));
    if (e) {
      const dx = e.x - x0, a = 3 * back * back * u, b = 3 * back * u * u, c = u * u * u;
      // A ribbon that turns as it goes, as wide in its middle as the word is likely.
      const bow = 4 * u * back, wide = (4 + (e.h - 4) * u * u + bow * (9 + e.share * 105)) * (0.62 + 0.38 * wave(u * 7 - time * 0.0013 + lane[i] * 2.1)), sway = wave(u * 5 - time * 0.0009 + lane[i] * 1.7) * bow * 15;
      gx = x0 + dx * (a * 0.3 + b * 0.46 + c); gy = y0 * (back * back * back + a) + e.y * (b + c) + side[i] * wide + sway + wave(u * 15 + time * 0.002 + s * 40) * 3;
    } else {
      // What the five words leave over: dust that goes nowhere in particular.
      gx = x0 + (plan.W * 1.06 - x0) * u; gy = y0 + ((plan.H + plan.under) / 2 - y0) * u + side[i] * (plan.H - plan.under) * 0.62 * Math.sqrt(u) + wave(u * 5 + time * 0.0006 + s * 30) * 26;
    }
    // At the end of its way a dot begins again.
    const again = u < went[i]; went[i] = u; return again;
  }

  /** The mountain of static/goats.js lies across the whole page, whatever the size of its figure. */
  let range = null, home = null;

  /** Where each dot belongs, from the corner of its figure. */
  function gather(figure) {
    const box = figure.getBoundingClientRect(); shape = figure.dataset.dots; turn = figure.turn; plan = shape === "next" ? figure.plan : null; const before = range?.goats; range?.picture.remove(); range = null;
    if (shape === "range") {
      home = figure.closest("main"); const r = home.getBoundingClientRect(), t = home.querySelector(".side").getBoundingClientRect(), small = r.width <= 860 && t.top > r.height * 0.3 && t.width > r.width * 0.6;
      range = window.GOCH_RANGE({ W: r.width, H: r.height, small, n: N, before, done: calm.matches, words: { left: t.left - r.left, right: (small ? t.right : Math.max(...[...home.querySelectorAll(".side h1, .side .on")].map((e) => { const l = document.createRange(); l.selectNodeContents(e); return l.getBoundingClientRect().right; }))) - r.left, top: t.top - r.top, bottom: t.bottom - r.top } });
      accent = "found"; range.paint([0, 1, 2, 3].map(colour), scale); home.append(range.picture);
      for (let i = 0; i < N; i++) { const at = range.at(i); tx[i] = at.x + r.left - box.left; ty[i] = at.y + r.top - box.top; hue[i] = range.hue[i]; ts[i] = range.size[i]; wait[i] = seed[i] * 0.9; }
      return;
    }
    if (plan?.kind === "weigh") {
      accent = "found";
      let sum = 0; const upto = plan.ends.map((e) => (sum += e.share)), dot = W < 700 ? 0.66 : 1;
      for (let i = 0; i < N; i++) {
        const r = (i * 0.618034) % 1; lane[i] = upto.findIndex((u) => r < u); const e = plan.ends[lane[i]];
        hue[i] = e?.best || (!e && i % 9 === 0) ? (i % 8 ? 1 : 2) : 0; ts[i] = e ? dot * (0.7 + seed[i] * 0.6) * (i % 41 ? 1 : 1.7) : dot * (0.35 + seed[i] * 0.5); wait[i] = seed[i] * 0.35;
        went[i] = 0; run(i, performance.now()); tx[i] = gx; ty[i] = gy;
        if (calm.matches) ts[i] *= fade;
      }
      return;
    }
    if (plan) {
      accent = "found"; const { shape: d, w, x, y } = plan, dot = Math.max(0.6, d.cell * w * 0.29);
      for (let i = 0; i < N; i++) {
        const k = i % d.n, loose = i >= d.n, far = loose ? 30 + seed[i] * seed[i] * W * 0.16 : 0, way = i * 2.399963;
        tx[i] = x + d.x[k] * w + Math.cos(way) * far; ty[i] = y + d.y[k] * w + Math.sin(way) * far * 0.7;
        hue[i] = i % 7 ? 1 : 2; ts[i] = loose ? 0.35 + ((i * 0.31) % 1) * 0.55 : dot * (0.82 + seed[i] * 0.36); wait[i] = seed[i] * 0.3;
      }
      return;
    }
    const loose = shape === "dust";
    if (loose) {
      // Everywhere but over the words, a little past the section, and smaller towards both ends.
      const words = figure.parentElement.querySelector("p").getBoundingClientRect(), many = W < 700 ? 200 : 620, past = H * 0.14, tall = box.height + past * 2;
      for (let i = 0; i < N; i++) {
        tx[i] = ((i * 0.7548776662 + 0.3) % 1) * box.width; ty[i] = ((i * 0.569840291) % 1) * tall - past;
        const near = Math.min(1, Math.min(ty[i] + past, tall - past - ty[i]) / (H * 0.42));
        const x = tx[i] + box.left, y = ty[i] + box.top, over = x > words.left - 40 && x < words.right + 40 && y > words.top - 46 && y < words.bottom + 46;
        ts[i] = i < many && !over ? (0.7 + ((i * 0.618034) % 1) * 1.1) * near * near * (3 - 2 * near) : 0; wait[i] = seed[i] * 0.5;
      }
      return;
    }
    const d = DRAWN[shape];
    if (!d) {
      // A picture stands here: the dots wait behind it, unseen, and break out of it to the next shape.
      for (let i = 0; i < N; i++) { tx[i] = seed[i] * box.width; ty[i] = ((i * 0.569840291) % 1) * box.height; ts[i] = 0; wait[i] = seed[i] * 0.3; }
      return;
    }
    accent = d.marks || "tile";
    const fit = Math.min(box.width / d.w, box.height / d.h);
    const left = shape === "ram" ? box.width - fit * d.w : (box.width - fit * d.w) / 2, above = (box.height - fit * d.h) / 2;
    // Fewer dots than the drawing has are each a little larger. A small figure takes fewer, so that they stay apart.
    const fine = d.cell * fit * 0.27, used = Math.round(Math.min(d.n, N, d.n * Math.max(0.12, (fine / 0.5) ** 2))), dot = Math.max(0.55, fine * Math.sqrt(d.n / used));
    for (let i = 0; i < N; i++) {
      const k = i % used;
      tx[i] = left + d.x[k] * fit; ty[i] = above + d.y[k] * fit;
      hue[i] = d.mark ? d.mark[k] : i % 14 === 0;
      ts[i] = i < used ? dot * (0.82 + seed[i] * 0.36) : 0;
      wait[i] = (d.x[k] / d.w) * 0.55 + seed[i] * 0.5;
    }
  }

  /** The first flock comes in from the left, along a curve. */
  function flock() {
    for (let i = 0; i < N; i++) {
      const t = (i * 0.618034) % 1, wide = 26 + 70 * Math.sin(t * Math.PI);
      px[i] = W * (0.02 + t * 0.62) + (seed[i] - 0.5) * wide * 2; py[i] = H * (0.3 + 0.17 * Math.sin(t * 5.2 + 0.6)) + (((i * 0.7549) % 1) - 0.5) * wide * 2;
      vx[i] = 3 + seed[i] * 3; vy[i] = 0; size[i] = 0;
    }
  }

  const nearest = () => {
    let best = null, least = Infinity;
    for (const f of figures) { const r = f.getBoundingClientRect(), far = Math.abs((r.top + r.bottom) / 2 - H / 2) - Math.min(r.height, H) * 0.1; if (far < least) { least = far; best = f; } }
    return best;
  };

  function measure() {
    W = innerWidth; H = innerHeight; scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    if (now) gather(now);
    if (calm.matches) still();
  }

  /** The colours of the dots by number; over the green or the blue they all turn pale. */
  const colour = (part) => (part ? accents[[accent, "shine", "mist"][part - 1]] : ink).map((c, k) => Math.round(c + (pale[k] - c) * dust));
  /** All dots, or only those for which which(i) is true. */
  function lay(which) {
    // One dot in fourteen is red, or a part of the drawing has a colour of its own, or a word shines in two golds.
    for (let part = 0; part < 4; part++) {
      pen.fillStyle = `rgb(${colour(part)})`;
      for (let i = 0; i < N; i++) {
        if (hue[i] !== part || (which && !which(i))) continue;
        const s = size[i]; if (s < 0.12) continue;
        const x = px[i], y = py[i]; if (y < -4 || y > H + 4) continue;
        pen.fillRect(x - s, y - s, s * 2, s * 2);
      }
    }
  }
  function draw(age = 9) {
    pen.setTransform(scale, 0, 0, scale, 0, 0); pen.clearRect(0, 0, W, H);
    if (!range) return lay();
    // First the herd, painted whole; behind it the dots that are still on their way. The mountain is a layer of its own.
    const { left, top } = home.getBoundingClientRect(), part = (from, long) => Math.max(0, Math.min(1, (age - from) / long)), herd = part(1.7, 0.8);
    if (herd) range.stand(pen, left, top, herd);
    pen.globalCompositeOperation = "destination-over"; lay((i) => range.what[i] !== 2 || herd < 1); pen.globalCompositeOperation = "source-over";
    range.picture.style.opacity = part(0.7, 1.8);
  }

  function step(time, box) {
    const age = (time - since) / 1000, stream = Math.max(0, 1 - age / 1.3), loose = shape === "dust", live = plan?.kind === "weigh", ox = box.left, oy = box.top;
    const wide = range && home.getBoundingClientRect(); if (range) range.move(1 / 60, mouse.x - wide.left, mouse.y - wide.top);
    for (let i = 0; i < N; i++) {
      const s = seed[i];
      if (range) {
        const at = range.at(i); gx = at.x + wide.left; gy = at.y + wide.top;
        // Once the herd stands there whole, its dots only keep to it, in case they are scattered again.
        if (age > 2.6 && range.what[i] === 2) { px[i] = gx; py[i] = gy; vx[i] = vy[i] = 0; size[i] = ts[i]; continue; }
      } else if (live) {
        const again = run(i, time); gx += ox; gy += oy;
        if (again) { px[i] = gx; py[i] = gy; vx[i] = vy[i] = 0; size[i] = 0; }
      } else {
        gx = ox + tx[i]; gy = oy + ty[i];
        if (loose) { gx += Math.sin(time * 0.00021 + s * 40) * 34; gy += Math.cos(time * 0.00017 + s * 60) * 34; }
        else { const b = Math.sin(time * 0.0011 + tx[i] * 0.02 + ty[i] * 0.013); gx += b * 0.7; gy += b * 0.5; }
      }
      const pull = age > wait[i] ? 0.021 + s * 0.02 : 0.0016;
      let ax = (gx - px[i]) * pull, ay = (gy - py[i]) * pull;
      if (stream > 0) { ax += Math.sin(py[i] * 0.008 + time * 0.0016 + s) * 0.62 * stream; ay += Math.cos(px[i] * 0.007 - time * 0.0013 + s * 2) * 0.62 * stream; }
      const mx = px[i] - mouse.x, my = py[i] - mouse.y, m = mx * mx + my * my;
      if (m < 8100 && m > 1) { const f = (1 - m / 8100) * 1.5 / Math.sqrt(m); ax += mx * f; ay += my * f; }
      vx[i] = (vx[i] + ax) * 0.8; vy[i] = (vy[i] + ay) * 0.8;
      px[i] += vx[i]; py[i] += vy[i];
      size[i] += ((live ? ts[i] * fade : ts[i]) - size[i]) * (live ? 0.12 : 0.055);
    }
    dust += ((loose ? 1 : 0) - dust) * 0.06;
  }

  /** Every dot is where it belongs at once: with less motion, and for the mountain, which stands there from the start. */
  const place = (box) => { for (let i = 0; i < N; i++) { px[i] = box.left + tx[i]; py[i] = box.top + ty[i]; vx[i] = vy[i] = 0; size[i] = ts[i]; } };
  /** Less motion was asked for: the shape simply stands there. */
  function still() {
    const figure = nearest(); if (!figure) return;
    now = figure; gather(figure); const box = figure.getBoundingClientRect();
    place(box);
    dust = shape === "dust" ? 1 : 0; draw();
  }

  let last = 0, spare = 0, blank = false;
  function frame(time) {
    if (calm.matches) return;
    requestAnimationFrame(frame);
    const moved = scrollY - top; top = scrollY;
    if (moved) for (let i = 0; i < N; i++) py[i] -= moved;
    const next = nearest();
    if (next && (next !== now || next.dataset.dots !== shape || next.turn !== turn)) { const first = !now; now = next; gather(next); since = time; if (first && range) { place(next.getBoundingClientRect()); since -= 3000; } }
    if (!now) return;
    const box = now.getBoundingClientRect(), room = 60 + H * 0.14, away = box.bottom < -room || box.top > H + room || shape === "window";
    // Nothing to see for a while: rest.
    if (away && time - since > 2600) { if (!blank) { pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); blank = true; } last = time; return; }
    blank = false;
    spare = Math.min(spare + (time - (last || time)), 50); last = time;
    for (let k = 0; spare >= 15.5 && k < 3; k++) { step(time, box); spare -= 16.67; }
    draw((time - since) / 1000);
  }

  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; } }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
  // A click on a shape scatters it; it comes back.
  for (const f of figures) f.addEventListener("click", (e) => {
    if (calm.matches) return;
    for (let i = 0; i < N; i++) { const dx = px[i] - e.clientX, dy = py[i] - e.clientY, d = Math.hypot(dx, dy) + 30, f = 2600 / d * (0.5 + seed[i]); vx[i] += dx / d * f; vy[i] += dy / d * f; }
    since = performance.now();
  });
  addEventListener("resize", measure);
  addEventListener("scroll", () => { if (calm.matches) still(); }, { passive: true });
  document.addEventListener("goch:shape", () => { if (calm.matches) still(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { colours(); if (calm.matches) draw(); });
  new MutationObserver(() => { colours(); if (calm.matches) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  colours(); measure(); flock();
  if (calm.matches) still(); else requestAnimationFrame(frame);
}
