// Builds the site into dist/:  node build.mjs   (nothing to install)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import en from "./text/en.mjs";
import az from "./text/az.mjs";
import { PAGES, page } from "./pages.mjs";

const here = import.meta.dirname, dist = join(here, "dist");
const site = JSON.parse(readFileSync(join(here, "site.json"), "utf8"));

/** Both languages must say the same things in the same places. */
function same(a, b, at = "text") {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) throw new Error(`${at} is not the same kind of thing in both languages`);
  if (typeof a === "string" && (!a.trim() || !b.trim())) throw new Error(`${at} is empty`);
  if (!a || typeof a !== "object") return;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!(key in a) || !(key in b)) throw new Error(`${at}.${key} is only in one language`);
    if (!["id", "shape", "figure"].includes(key)) same(a[key], b[key], `${at}.${key}`);
    else if (a[key] !== b[key]) throw new Error(`${at}.${key} differs`);
  }
}
// The list of models reads differently in each language; its names are checked instead.
const names = (t) => t.home.models.filter(([bright]) => bright).map(([, text]) => text.replace(/[^\p{L}\d., ]/gu, "").split(/[ ,]+/)[0]).join();
if (names(en) !== names(az)) throw new Error("home.models names other models in the two languages");
same({ ...en, home: { ...en.home, models: [] } }, { ...az, home: { ...az.home, models: [] } });

/** A released site must not have a dead download button. */
if (site.released) {
  const files = Object.values(site.files).flat();
  if (!site.files.windows.length) throw new Error("site.json: released, but there is no Windows file");
  for (const f of files) {
    if (!/^https:\/\//.test(f.url) || !(f.bytes > 0) || !/^[0-9a-f]{64}$/.test(f.sha256)) throw new Error(`site.json: ${f.name} needs an https address, its size in bytes and its SHA-256`);
  }
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "az"), { recursive: true });
cpSync(join(here, "static"), join(dist, "static"), { recursive: true });
for (const t of [en, az]) {
  for (const name of Object.keys(PAGES)) {
    writeFileSync(join(dist, t.lang === "az" ? "az" : "", name === "home" ? "index.html" : `${name}.html`), page(t, name, site));
  }
}
console.log(`dist/: 6 pages, version ${site.version}, ${site.released ? "with downloads" : "downloads not open yet"}`);
