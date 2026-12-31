// What happens in place: the message box on Home, the words on Info, the systems
// on Download. No page scrolls, so the wheel and a swipe go on to the next thing.
{
  const $ = (id) => document.getElementById(id), figure = document.querySelector("[data-figure]");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let go = null;

  // Home: send the message, and its answer takes the place of the headline.
  const send = $("send");
  if (send) {
    const turns = [...document.querySelectorAll(".turn[data-prints]")], say = $("say");
    for (const answer of document.querySelectorAll(".answer")) {
      const words = answer.textContent.split(" "); answer.textContent = "";
      words.forEach((word, i) => { const s = document.createElement("span"); s.textContent = word; s.style.animationDelay = `${620 + i * 55}ms`; answer.append(s, " "); });
    }
    let next = 0, typing = 0;
    const type = (html) => {
      const whole = document.createElement("span"); whole.innerHTML = html; const text = whole.textContent, word = whole.querySelector("b")?.textContent.length ?? 0;
      if (calm.matches) { say.innerHTML = html; return; }
      let n = 0; say.textContent = "";
      typing = setInterval(() => {
        n++; const b = document.createElement("b"); b.textContent = text.slice(0, Math.min(n, word));
        say.replaceChildren(...(word ? [b] : []), text.slice(word, Math.max(word, n)));
        if (n >= text.length) clearInterval(typing);
      }, 26);
    };
    let later = 0;
    go = (by = 1) => {
      if (by < 0) return;
      const turn = turns[next]; next = (next + 1) % turns.length;
      for (const t of document.querySelectorAll(".turn")) t.classList.toggle("on", t === turn);
      figure.dataset.figure = turn.dataset.prints;
      $("told").textContent = [...turn.children].map((p) => p.textContent).join(" ");
      clearInterval(typing); clearTimeout(later); if (!calm.matches) say.textContent = "";
      later = setTimeout(() => type(turns[next].querySelector(".asked").innerHTML), calm.matches ? 0 : 1500);
    };
    send.addEventListener("click", () => go());
  }

  // Info: one word is open at a time.
  const topics = [...document.querySelectorAll(".topic")];
  if (topics.length) {
    let at = 0;
    const open = (n, focus) => {
      at = Math.max(0, Math.min(topics.length - 1, n));
      topics.forEach((t, i) => { t.classList.toggle("on", i === at); t.querySelector("button").setAttribute("aria-expanded", String(i === at)); });
      const button = topics[at].querySelector("button"); if (figure.dataset.figure !== button.dataset.prints) figure.dataset.figure = button.dataset.prints;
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

  // Download: tabs, with the arrow keys too. It opens on the visitor's own system.
  for (const list of document.querySelectorAll("[role=tablist]")) {
    const tabs = [...list.querySelectorAll("[role=tab]")];
    const open = (tab, focus) => {
      for (const t of tabs) { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; $(t.getAttribute("aria-controls")).classList.toggle("on", on); }
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => open(tab));
      tab.addEventListener("keydown", (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); open(tabs[(i + by + tabs.length) % tabs.length], true); } });
    });
    const own = /Mac/.test(navigator.platform) ? "tab-macos" : /Linux/.test(navigator.platform) && !/Android/.test(navigator.userAgent) ? "tab-linux" : "";
    const mine = tabs.find((t) => t.id === own); if (mine) open(mine);
  }

  // One turn of the wheel or one swipe is one step, unless the window is so low that the page does scroll.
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
