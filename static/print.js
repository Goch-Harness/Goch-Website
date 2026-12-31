// The figures, printed in typed characters like the ram on the app's start
// screen. Every character keeps its place on one grid: a new figure is rolled
// over the old one from left to right. The pointer scrapes the ink away and it
// comes back; now and then light passes over. In between nothing is drawn.
{
  const box = document.querySelector("[data-figure]"), canvas = box.querySelector("canvas"), pen = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), INK = " .:-=+*#%@", MARK = " abcdefghi";
  const ROLL = 760, FLIP = 230, FRAME = 1000 / 30, LIGHT = 2400, REST = 11000;

  let W = 0, H = 0, cell = 8, cols = 0, rows = 0, dpr = 1;
  const sheet = document.createElement("canvas");
  let old, aim, from, wear, shown;          // for each cell: the figure before, the figure now, when it turns, how worn it is, what is drawn
  let until = 0, light = -1e9, last = 0, running = false, timer = 0;

  /** The number of a character: 0–9 for ink, 10–19 for the mark, 20–29 for the mark of what stays here. */
  const lay = (name) => {
    const out = new Uint8Array(cols * rows), figure = window.GOCH_FIGURES[name]; if (!figure) return out;
    const lines = figure[Math.min(W, H) < 430 ? "small" : "big"], wide = Math.max(...lines.map((l) => l.length));
    const x0 = Math.round((cols - wide) / 2), y0 = Math.round((rows - lines.length) / 2), kind = name === "laptop" ? 20 : 10;
    lines.forEach((line, y) => { for (let x = 0; x < line.length; x++) {
      const px = x + x0, py = y + y0; if (px < 0 || py < 0 || px >= cols || py >= rows) continue;
      const a = INK.indexOf(line[x]); out[py * cols + px] = a >= 0 ? a : kind + MARK.indexOf(line[x]);
    } });
    return out;
  };

  /** One sheet with every character in each colour, so that drawing one is only a copy. */
  function cast() {
    const side = Math.round(cell * dpr), probe = document.createElement("i"), p = sheet.getContext("2d", { willReadFrequently: true });
    sheet.width = side * 10; sheet.height = side * 3; box.append(probe);
    p.font = `700 ${side * 1.3}px "Cascadia Mono", ui-monospace, Menlo, Consolas, monospace`; p.textAlign = "center"; p.textBaseline = "middle";
    ["--ink", "--found", "--local"].forEach((colour, row) => {
      probe.style.color = `var(${colour})`; p.fillStyle = getComputedStyle(probe).color;
      for (let i = 1; i < 10; i++) {
        p.save(); p.beginPath(); p.rect(i * side, row * side, side, side); p.clip();
        p.globalAlpha = 0.5 + i * 0.056; p.fillText(INK[i], (i + 0.5) * side, (row + 0.54) * side); p.restore();
      }
    });
    probe.remove();
  }

  function measure() {
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return;
    W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 3);
    cell = Math.max(2, Math.floor(Math.min(W, H) / (Math.min(W, H) < 430 ? 56 : 88) * dpr) / dpr);
    cols = Math.floor(W / cell); rows = Math.floor(H / cell);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const n = cols * rows; old = new Uint8Array(n); aim = new Uint8Array(n); from = new Float64Array(n); wear = new Float32Array(n); shown = new Uint8Array(n);
    cast();
  }

  function draw(now) {
    const side = Math.round(cell * dpr), sweep = (now - light) / LIGHT, lit = sweep >= 0 && sweep <= 1;
    let busy = lit || now < until;
    for (let i = 0; i < aim.length; i++) {
      if (!aim[i] && !old[i] && !shown[i]) continue;
      const age = now - from[i]; let g;
      if (age < 0) g = old[i];
      else if (age < FLIP) { const ink = aim[i] || old[i]; g = ink ? ink - (ink % 10) + 4 + Math.floor(Math.random() * 6) : 0; }
      else {
        g = aim[i];
        if (g) {
          let less = wear[i];
          if (lit) { const x = i % cols, y = (i / cols) | 0, d = (x + y * 0.55 - (-14 + (cols + rows * 0.55 + 28) * sweep)) / 6; less = Math.max(less, 0.62 * Math.exp(-d * d)); }
          if (wear[i]) { wear[i] = wear[i] < 0.03 ? 0 : wear[i] * 0.955; busy = true; }
          if (less) { const level = g % 10; g += Math.max(level > 1 ? 1 : level, Math.round(level * (1 - less))) - level; }
        }
      }
      if (g === shown[i]) continue;
      shown[i] = g;
      const x = (i % cols) * side, y = ((i / cols) | 0) * side;
      pen.clearRect(x, y, side, side); if (g % 10) pen.drawImage(sheet, (g % 10) * side, Math.floor(g / 10) * side, side, side, x, y, side, side);
    }
    return busy;
  }

  function loop(now) {
    if (now - last >= FRAME - 2) { last = now; if (!draw(now)) { running = false; clearTimeout(timer); timer = setTimeout(shine, REST); return; } }
    requestAnimationFrame(loop);
  }
  const go = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  function shine() { if (calm.matches || document.hidden) { timer = setTimeout(shine, REST); return; } light = performance.now(); go(); }

  /** Prints a figure over the one that stands there. */
  function print(name, when) {
    const now = performance.now(), next = lay(name);
    for (let i = 0; i < aim.length; i++) {
      if (now - from[i] >= 0) old[i] = aim[i];
      aim[i] = next[i]; from[i] = calm.matches ? -1e9 : now + when(i % cols, (i / cols) | 0);
    }
    until = calm.matches ? 0 : now + ROLL + FLIP + 260; light = -1e9;
    if (calm.matches) draw(now); else go();
  }
  const roller = (x, y) => (x * 0.86 + y * 0.14) / cols * ROLL + Math.random() * 170;

  measure(); print(box.dataset.figure, (x, y) => 120 + roller(x, y));
  new MutationObserver(() => print(box.dataset.figure, roller)).observe(box, { attributes: true, attributeFilter: ["data-figure"] });
  let size = `${W}x${H}`;
  new ResizeObserver(() => {
    const r = box.getBoundingClientRect(); if (`${r.width}x${r.height}` === size) return;
    size = `${r.width}x${r.height}`; measure(); aim = lay(box.dataset.figure); from.fill(-1e9); draw(performance.now());
  }).observe(box);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { cast(); shown.fill(255); draw(performance.now()); });

  box.addEventListener("pointermove", (e) => {
    if (calm.matches || e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect(), mx = (e.clientX - r.left) / cell, my = (e.clientY - r.top) / cell, R = 5.5;
    for (let y = Math.max(0, Math.floor(my - R)); y < Math.min(rows, my + R); y++) for (let x = Math.max(0, Math.floor(mx - R)); x < Math.min(cols, mx + R); x++) {
      const d = Math.hypot(x + 0.5 - mx, y + 0.5 - my) / R; if (d < 1) { const i = y * cols + x; wear[i] = Math.max(wear[i], 1 - d * d); }
    }
    go();
  });
  // A click prints the figure again, outward from where it was struck.
  box.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect(), mx = (e.clientX - r.left) / cell, my = (e.clientY - r.top) / cell;
    print(box.dataset.figure, (x, y) => Math.hypot(x - mx, y - my) * 9 + Math.random() * 60);
  });
}
