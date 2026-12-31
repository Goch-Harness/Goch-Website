// Light or dark. The page follows the computer until the visitor chooses; the
// choice is kept in this browser only. Loaded before the page is drawn, so nothing flashes.
{
  const root = document.documentElement, system = matchMedia("(prefers-color-scheme: dark)"), KEY = "goch-theme";
  const kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const apply = () => { const choice = kept(); if (choice === "light" || choice === "dark") root.dataset.theme = choice; else delete root.dataset.theme; };
  apply();
  // Another tab, or the page before this one, may have changed it.
  addEventListener("storage", apply);
  addEventListener("pageshow", (e) => { if (e.persisted) apply(); });

  const turn = () => {
    const own = system.matches ? "dark" : "light", next = (root.dataset.theme ?? own) === "dark" ? "light" : "dark";
    const change = () => { if (next === own) delete root.dataset.theme; else root.dataset.theme = next; };
    // Choosing what the computer already has means following it again.
    try { if (next === own) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch { /* It lasts for this page. */ }
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(change); else change();
  };
  addEventListener("DOMContentLoaded", () => {
    // The pictures of the other theme start to load as soon as somebody reaches for the button.
    const ready = () => { for (const img of document.querySelectorAll("img[loading=lazy]")) img.loading = "eager"; };
    for (const button of document.querySelectorAll(".theme")) {
      button.addEventListener("click", turn);
      for (const sign of ["pointerenter", "focus"]) button.addEventListener(sign, ready, { once: true });
    }
  });
}
