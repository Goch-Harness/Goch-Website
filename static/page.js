// The small things: the message box you can try, tabs, copying, and the red moment.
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
      for (const t of tabs) { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; $(t.getAttribute("aria-controls")).hidden = !on; }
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

  for (const button of document.querySelectorAll("[data-copy]")) button.addEventListener("click", async () => {
    const was = button.textContent;
    try { await navigator.clipboard.writeText($(button.dataset.copy).textContent); button.textContent = button.dataset.done; setTimeout(() => { button.textContent = was; }, 1600); }
    catch { getSelection().selectAllChildren($(button.dataset.copy)); }
  });

  // The page turns red as this part arrives, and lets go of it after.
  const bloom = document.querySelector(".bloom");
  if (bloom) {
    bloom.classList.add("off");
    const watch = new IntersectionObserver(([e]) => bloom.classList.toggle("off", !e.isIntersecting), { rootMargin: "-42% 0px -42% 0px" });
    watch.observe(bloom);
  }
}
