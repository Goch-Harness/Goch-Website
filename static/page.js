// The small things: the message box you can try, tabs, the words on Info, and the moment of colour.
{
  const $ = (id) => document.getElementById(id);

  // One message box: a word in the message changes how the work is done.
  const ways = [...document.querySelectorAll("[data-shape]")], figure = document.querySelector(".try .dots");
  for (const way of ways) way.addEventListener("click", () => {
    for (const w of ways) w.setAttribute("aria-pressed", String(w === way));
    const { say, does, word, shape } = way.dataset;
    $("word").hidden = !word; $("word").textContent = word ?? "";
    $("say").textContent = say; $("does").textContent = does;
    figure.dataset.dots = shape; document.dispatchEvent(new Event("goch:shape"));
  });

  // Tabs, with the arrow keys too.
  for (const list of document.querySelectorAll("[role=tablist]")) {
    const tabs = [...list.querySelectorAll("[role=tab]")];
    const open = (tab, focus) => {
      for (const t of tabs) { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; const panel = $(t.getAttribute("aria-controls")); if (panel.classList.contains("turn")) panel.classList.toggle("on", on); else panel.hidden = !on; }
      // The line above the tabs names the same system.
      for (const p of document.querySelectorAll("[data-of]")) p.classList.toggle("on", p.dataset.of === tab.getAttribute("aria-controls"));
      if (focus) tab.focus();
    };
    for (const [i, tab] of tabs.entries()) {
      tab.addEventListener("click", () => open(tab));
      tab.addEventListener("keydown", (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); open(tabs[(i + by + tabs.length) % tabs.length], true); } });
    }
    // The download page opens on the visitor's own system.
    const own = /Mac/.test(navigator.platform) ? "tab-macos" : /Linux/.test(navigator.platform) && !/Android/.test(navigator.userAgent) ? "tab-linux" : "";
    const mine = tabs.find((t) => t.id === own); if (mine) open(mine);
  }

  let go = null;
  // Info: one word is open at a time.
  const topics = [...document.querySelectorAll(".topic")];
  if (topics.length) {
    let at = 0; const stage = document.querySelector(".figure .dots");
    const open = (n, focus) => {
      at = Math.max(0, Math.min(topics.length - 1, n));
      topics.forEach((t, i) => { t.classList.toggle("on", i === at); t.querySelector("button").setAttribute("aria-expanded", String(i === at)); });
      const button = topics[at].querySelector("button"); if (stage.dataset.dots !== button.dataset.prints) { stage.dataset.dots = button.dataset.prints; document.dispatchEvent(new Event("goch:shape")); }
      if (focus) button.focus();
    };
    topics.forEach((t, i) => t.querySelector("button").addEventListener("click", () => open(i)));
    go = (by) => open(at + by);
    addEventListener("keydown", (e) => {
      const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (by && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(at + by, true); }
    });
    const named = () => { const n = topics.findIndex((t) => `#${t.id}` === location.hash); if (n >= 0) open(n); };
    addEventListener("hashchange", named); named();
  }

  // The page turns green, or blue in the dark, as this part comes to the middle, and lets go of it after, in step with the scrolling.
  const bloom = document.querySelector(".bloom");
  if (bloom) {
    const light = () => {
      const { top, bottom } = bloom.getBoundingClientRect(), far = Math.abs((top + bottom - innerHeight) / 2) / innerHeight;
      const t = Math.max(0, Math.min(1, (0.95 - far) / 0.55)); bloom.style.setProperty("--lit", (t * t * (3 - 2 * t)).toFixed(3));
    };
    addEventListener("scroll", light, { passive: true }); addEventListener("resize", light); light();
  }

  // Info does not scroll: one turn of the wheel or one swipe is one step, unless the window is so low that it must.
  if (go) {
    const fits = () => document.documentElement.scrollHeight <= innerHeight + 2;
    let quiet = 0, done = 0, start = null;
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || !fits() || Math.abs(e.deltaY) < 4) return;
      const now = performance.now(), fresh = now - quiet > 160; quiet = now;
      if (now - done < 420 || (!fresh && (Math.abs(e.deltaY) < 90 || now - done < 900))) return;
      done = now; go(Math.sign(e.deltaY));
    }, { passive: true });
    addEventListener("touchstart", (e) => { start = e.touches.length === 1 && fits() ? e.touches[0] : null; }, { passive: true });
    addEventListener("touchend", (e) => {
      if (!start) return; const end = e.changedTouches[0], dx = end.clientX - start.clientX, dy = end.clientY - start.clientY; start = null;
      const far = Math.abs(dx) > Math.abs(dy) ? dx : dy; if (Math.abs(far) > 44) go(far < 0 ? 1 : -1);
    }, { passive: true });
  }
}
