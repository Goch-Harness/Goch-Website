// Zərrə choosing its next word. It has the start of a sentence; the dots leave
// its end and part towards the words it considers, as many dots to a word as
// its chance says, and the rest is loose dust. Then they all become the word it
// takes, and the sentence goes on. The words and numbers are in static/said.js.
{
  const box = document.querySelector(".next"), stage = box?.parentElement.querySelector(".dots"), DATA = window.GOCH_SAID;
  if (box && DATA) {
    const said = box.querySelector(".said"), maybe = box.querySelector(".maybe"), calm = matchMedia("(prefers-reduced-motion: reduce)");
    const comma = document.documentElement.lang === "az", FONT = "650 200px Inter";
    // Where the likeliest word stands among the five, from top to bottom; it is not always the middle.
    const ORDER = [[3, 1, 0, 2, 4], [4, 2, 1, 0, 3], [1, 0, 2, 4, 3], [2, 4, 0, 1, 3]];
    const percent = (p) => { const s = (p * 100).toFixed(p < 0.0995 ? 1 : 0); return `${comma ? s.replace(".", ",") : s}%`; };
    const go = (plan) => { stage.plan = plan; stage.turn = (stage.turn ?? 0) + 1; document.dispatchEvent(new Event("goch:shape")); };

    /** The dots of a word, 0–1 along its width. */
    const drawn = new Map();
    function dotsOf(word) {
      if (drawn.has(word)) return drawn.get(word);
      const c = document.createElement("canvas"), pen = c.getContext("2d", { willReadFrequently: true });
      pen.font = FONT; c.width = Math.ceil(pen.measureText(word).width) + 12; c.height = 270;
      pen.font = FONT; pen.fillText(word, 6, 196);
      const { data, width, height } = pen.getImageData(0, 0, c.width, c.height);
      let ink = 0, top = height, low = 0;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 127) { ink++; if (y < top) top = y; if (y > low) low = y; }
      const cell = Math.sqrt(ink / (innerWidth < 700 ? 2900 : 5600)), at = [];
      for (let y = top; y <= low; y += cell) for (let x = 0; x < width; x += cell) {
        const mx = x + cell / 2, my = y + cell / 2;
        if (data[((my | 0) * width + (mx | 0)) * 4 + 3] > 127) at.push([mx + (Math.random() - 0.5) * cell * 0.5, my + (Math.random() - 0.5) * cell * 0.5]);
      }
      for (let i = at.length - 1; i > 0; i--) { const k = (Math.random() * (i + 1)) | 0; [at[i], at[k]] = [at[k], at[i]]; }
      const shape = { x: Float32Array.from(at, (p) => p[0] / width), y: Float32Array.from(at, (p) => (p[1] - top) / width), n: at.length, h: (low - top) / width, cell: cell / width };
      drawn.set(word, shape); return shape;
    }

    let s = 0, k = 0, timer = 0, seen = false, turn = 0;
    const space = () => { const r = stage.getBoundingClientRect(); const wide = r.width > 760, low = r.height < 300; box.classList.toggle("wide", wide); box.classList.toggle("low", low);
      // Where there is no room beside the sentence, everything happens under it.
      return { W: r.width, H: r.height, left: r.left, top: r.top, wide, low, under: wide ? 0 : said.getBoundingClientRect().bottom - r.top + (low ? 8 : 22) }; };

    function start() { said.textContent = DATA[s].start; said.append(end); said.classList.remove("gone"); }
    const end = document.createElement("i");

    /** The words it considers, each as large as its chance, and a stream to each. */
    function weigh() {
      const { W, H, left, top, wide, low, under } = space(), words = DATA[s].steps[k], order = ORDER[turn++ % ORDER.length].filter((n) => !low || n < 3);
      box.dataset.now = "weigh";
      const x = W * (wide ? 0.68 : 0.52), items = order.map((n) => {
        const [word, chance] = words[n], li = document.createElement("li"), name = document.createElement("b"), number = document.createElement("span");
        name.textContent = word; number.textContent = percent(chance); li.append(name, number);
        li.style.fontSize = `${(wide ? 19 : 14) + (wide ? 62 : 30) * Math.sqrt(chance)}px`; li.style.setProperty("--wait", `${0.25 + n * 0.12}s`);
        return { li, n, chance };
      });
      maybe.replaceChildren(...items.map((i) => i.li)); Object.assign(maybe.style, { left: `${x}px`, top: `${wide ? H * 0.03 : under}px`, height: `${wide ? H * 0.94 : H - under}px` });
      // A long word in a narrow place gives way.
      for (const { li } of items) { const w = li.offsetWidth, room = W - x; if (w > room) li.style.fontSize = `${parseFloat(li.style.fontSize) * room / w}px`; }
      const caret = end.getBoundingClientRect();
      const ends = items.map(({ li, n, chance }) => { const r = li.getBoundingClientRect(); return { x: r.left - left - 14, y: (r.top + r.bottom) / 2 - top, h: r.height * 0.5, share: chance, best: n === 0 }; });
      go({ kind: "weigh", from: wide ? [caret.left - left + 10, (caret.top + caret.bottom) / 2 - top] : [6, under + (H - under) * 0.12], ends, W, H, under });
      requestAnimationFrame(() => maybe.classList.add("on"));
      timer = calm.matches ? 0 : setTimeout(take, 3400);
    }
    /** All dots become the word it takes. */
    function take() {
      const { W, H, wide, under } = space(), word = DATA[s].steps[k][0][0], shape = dotsOf(word);
      const w = Math.min(wide ? W * 0.58 : W * 0.94, (wide ? H * 0.42 : (H - under) * 0.62) / shape.h);
      box.dataset.now = "take"; maybe.classList.remove("on");
      go({ kind: "take", shape, w, x: wide ? W * 0.7 - w / 2 : (W - w) / 2, y: (wide ? H : H + under) / 2 - (w * shape.h) / 2 });
      timer = setTimeout(say, 2300);
    }
    /** The word joins the sentence. */
    function say() {
      const word = document.createElement("span"); word.textContent = ` ${DATA[s].steps[k][0][0]}`; end.before(word);
      k++;
      if (k < DATA[s].steps.length) { timer = setTimeout(weigh, 260); return; }
      end.before("."); timer = setTimeout(() => { said.classList.add("gone"); timer = setTimeout(() => { s = (s + 1) % DATA.length; k = 0; start(); weigh(); }, 520); }, 1700);
    }

    const here = () => seen && stage.dataset.dots === "next";
    function run() {
      const on = here();
      if (on === !!box.dataset.on) return;
      clearTimeout(timer);
      if (on) { box.dataset.on = "1"; k = 0; start(); weigh(); } else { delete box.dataset.on; maybe.classList.remove("on"); }
    }
    document.fonts.load(FONT, "Zərrə").catch(() => {}).then(() => {
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.3 }).observe(stage);
      new MutationObserver(run).observe(stage, { attributes: true, attributeFilter: ["data-dots"] });
      let late = 0; addEventListener("resize", () => { clearTimeout(late); late = setTimeout(() => { if (box.dataset.on) { clearTimeout(timer); k = 0; start(); weigh(); } }, 200); });
    });
  }
}
