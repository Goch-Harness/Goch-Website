// The dots. Every element with data-dots names a shape; the dots gather in the
// one nearest the middle of the screen, and stream over to the next as you scroll.
{
  const canvas = document.getElementById("field"), pen = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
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
    probe.style.color = "var(--ink)"; ink = rgb(probe); probe.style.color = "var(--pale)"; pale = rgb(probe); for (const name of ["tile", "found", "local"]) { probe.style.color = `var(--${name})`; accents[name] = rgb(probe); } probe.remove(); };

  /** Where each dot belongs, from the corner of its figure. */
  function gather(figure) {
    const box = figure.getBoundingClientRect(); shape = figure.dataset.dots;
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

  function draw(ox, oy) {
    pen.setTransform(scale, 0, 0, scale, 0, 0); pen.clearRect(0, 0, W, H);
    // One dot in fourteen is red, or a part of the drawing has a colour of its own; over the green or the blue they all turn pale.
    for (const part of [0, 1]) {
      pen.fillStyle = `rgb(${(part ? accents[accent] : ink).map((c, k) => Math.round(c + (pale[k] - c) * dust))})`;
      for (let i = 0; i < N; i++) {
        if (hue[i] !== part) continue;
        const s = size[i]; if (s < 0.12) continue;
        const x = px[i], y = py[i]; if (y < -4 || y > H + 4) continue;
        pen.fillRect(x - s, y - s, s * 2, s * 2);
      }
    }
  }

  function step(time, box) {
    const age = (time - since) / 1000, stream = Math.max(0, 1 - age / 1.3), loose = shape === "dust", ox = box.left, oy = box.top;
    for (let i = 0; i < N; i++) {
      const s = seed[i]; let gx = ox + tx[i], gy = oy + ty[i];
      if (loose) { gx += Math.sin(time * 0.00021 + s * 40) * 34; gy += Math.cos(time * 0.00017 + s * 60) * 34; }
      else { const b = Math.sin(time * 0.0011 + tx[i] * 0.02 + ty[i] * 0.013); gx += b * 0.7; gy += b * 0.5; }
      const pull = age > wait[i] ? 0.021 + s * 0.02 : 0.0016;
      let ax = (gx - px[i]) * pull, ay = (gy - py[i]) * pull;
      if (stream > 0) { ax += Math.sin(py[i] * 0.008 + time * 0.0016 + s) * 0.62 * stream; ay += Math.cos(px[i] * 0.007 - time * 0.0013 + s * 2) * 0.62 * stream; }
      const mx = px[i] - mouse.x, my = py[i] - mouse.y, m = mx * mx + my * my;
      if (m < 8100 && m > 1) { const f = (1 - m / 8100) * 1.5 / Math.sqrt(m); ax += mx * f; ay += my * f; }
      vx[i] = (vx[i] + ax) * 0.8; vy[i] = (vy[i] + ay) * 0.8;
      px[i] += vx[i]; py[i] += vy[i];
      size[i] += (ts[i] - size[i]) * 0.055;
    }
    dust += ((loose ? 1 : 0) - dust) * 0.06;
  }

  /** Less motion was asked for: the shape simply stands there. */
  function still() {
    const figure = nearest(); if (!figure) return;
    now = figure; gather(figure); const box = figure.getBoundingClientRect();
    for (let i = 0; i < N; i++) { px[i] = box.left + tx[i]; py[i] = box.top + ty[i]; size[i] = ts[i]; }
    dust = shape === "dust" ? 1 : 0; draw();
  }

  let last = 0, spare = 0, blank = false;
  function frame(time) {
    if (calm.matches) return;
    requestAnimationFrame(frame);
    const moved = scrollY - top; top = scrollY;
    if (moved) for (let i = 0; i < N; i++) py[i] -= moved;
    const next = nearest();
    if (next && (next !== now || next.dataset.dots !== shape)) { now = next; gather(next); since = time; }
    if (!now) return;
    const box = now.getBoundingClientRect(), room = 60 + H * 0.14, away = box.bottom < -room || box.top > H + room || shape === "window";
    // Nothing to see for a while: rest.
    if (away && time - since > 2600) { if (!blank) { pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); blank = true; } last = time; return; }
    blank = false;
    spare = Math.min(spare + (time - (last || time)), 50); last = time;
    for (let k = 0; spare >= 15.5 && k < 3; k++) { step(time, box); spare -= 16.67; }
    draw();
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
