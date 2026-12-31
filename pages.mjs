// The three pages. Every word comes from text/en.mjs and text/az.mjs.
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const each = (list, draw) => list.map(draw).join("\n");
const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const HEAD = inner(read("tools/shapes/head.svg")), NAME = inner(read("tools/shapes/word.svg"));

const logo = `<svg class="tile" viewBox="0 0 1000 1000" aria-hidden="true"><rect width="1000" height="1000" rx="225"/><g transform="translate(140 130) scale(.72)">${HEAD}</g></svg><svg class="name" viewBox="0 -745 2056 765" role="img" aria-label="Goch">${NAME}</svg>`;
/** The light and dark switch: a moon by day, a sun by night. */
const theme = (t) => `<button type="button" class="theme" aria-label="${esc(t.nav.theme)}"><svg class="day" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.4A8.3 8.3 0 0 1 9.6 4 8.3 8.3 0 1 0 20 14.4Z"/></svg><svg class="night" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/></svg></button>`;
/** Where the dots of static/field.js gather. */
const dots = (shape, cls = "") => `<div class="dots ${cls}" data-dots="${shape}" aria-hidden="true"></div>`;
/** Zərrə choosing its next word: static/next.js plays it. Without scripts a finished sentence stands there. */
const next = (t) => `<div class="next" role="img" aria-label="${esc(t.home.zerre.picture)}"><div class="gilt"></div><p class="said" lang="az" aria-hidden="true">Bakı şəhəri Xəzər dənizinin sahilində yerləşir.</p><ul class="maybe" lang="az" aria-hidden="true"></ul></div>`;
const rows = (list) => `<dl class="rows">${each(list, ([name, text]) => `<div><dt>${esc(name)}</dt><dd>${esc(text)}</dd></div>`)}</dl>`;
const spoken = (parts, tag) => `<${tag} class="spoken">${parts.map(([bright, text]) => (bright ? `<strong>${esc(text)}</strong>` : `<span>${esc(text)}</span>`)).join(" ")}</${tag}>`;

export function size(bytes, lang) {
  const [n, unit] = bytes >= 1e9 ? [bytes / 1e9, "GB"] : [bytes / 1e6, "MB"];
  return `${n.toLocaleString(lang === "az" ? "de" : "en", { maximumFractionDigits: n < 10 ? 1 : 0 })} ${unit}`;
}

function layout(t, page, site, body) {
  const root = t.lang === "en" ? "" : "../", other = t.lang === "en" ? "az/" : "../", text = t[page];
  const file = page === "home" ? "index.html" : `${page}.html`;
  const title = page === "home" ? "Goch" : `${text.title === text.h1 && /Goch/.test(text.title) ? text.title : `${text.title} · Goch`}`;
  const here = `${site.url}/${t.lang === "az" ? "az/" : ""}${page === "home" ? "" : file}`;
  const away = site.url ? `\n<link rel="canonical" href="${here}">\n<meta property="og:url" content="${here}">
<meta property="og:image" content="${site.url}/static/img/share-${t.lang}.jpg">
<meta name="twitter:card" content="summary_large_image">` : "";
  return `<!DOCTYPE html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(text.description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(text.description)}">${away}
<link rel="alternate" hreflang="${t.other.lang}" href="${other}${file}">
<link rel="icon" href="${root}static/img/icon.svg" type="image/svg+xml">
<script src="${root}static/theme.js"></script>
<link rel="preload" href="${root}static/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}static/site.css">
<noscript><link rel="stylesheet" href="${root}static/plain.css"></noscript>
</head>
<body class="${page}">
<a class="skip" href="#text">${esc(t.nav.skip)}</a>
<div class="light" aria-hidden="true"></div>
<canvas id="field" aria-hidden="true"></canvas>
<header class="top">
<a class="logo" href="index.html">${logo}</a>
<nav>
${each(["info", "download"], (id) => `<a href="${id}.html"${id === page ? ' aria-current="page"' : ""}>${esc(t.nav[id])}</a>`)}
<a href="${other}${file}" lang="${t.other.lang}" hreflang="${t.other.lang}" aria-label="${t.other.name}">${t.other.label}</a>
${theme(t)}
</nav>
</header>
<main id="text">
${body}
</main>${page === "home" ? `
<footer>
<div><a class="logo" href="index.html">${logo}</a><nav><a href="info.html">${esc(t.nav.info)}</a><a href="download.html">${esc(t.nav.download)}</a><a href="${other}${file}" lang="${t.other.lang}">${t.other.name}</a>${theme(t)}</nav></div>
</footer>` : ""}
<script src="${root}static/dots.js" defer></script>${page === "download" ? `
<script src="${root}static/goats.js" defer></script>` : ""}
<script src="${root}static/field.js" defer></script>
<script src="${root}static/page.js" defer></script>${page === "download" ? "" : `
<script src="${root}static/said.js" defer></script>
<script src="${root}static/next.js" defer></script>`}
</body>
</html>
`;
}

function home(t) {
  const h = t.home, img = `${t.lang === "en" ? "" : "../"}static/img/${t.lang}`;
  return `<section class="hero">
${dots("ram")}
<div class="words">
<h1>${esc(h.h1)}</h1>
<p>${esc(h.lead)}</p>
<p class="acts"><a class="pill" href="download.html">${esc(h.get)}</a><a href="info.html">${esc(h.more)}</a></p>
</div>
</section>

<section class="ways">
<div class="words">
<h2>${esc(h.box.h2)}</h2>
<p>${esc(h.box.text)}</p>
</div>
<div class="try">
${dots("head")}
<div class="card">
<p class="say"><b id="word" hidden></b> <span id="say">${esc(h.box.ways[0].say)}</span></p>
<div class="tabs" role="group" aria-label="${esc(h.box.label)}">
${each(h.box.ways, (w, i) => `<button type="button" id="way-${w.id}" aria-pressed="${i === 0}" data-shape="${w.shape}" data-say="${esc(w.say)}" data-does="${esc(w.does)}"${w.tab.startsWith("@") ? ` data-word="${w.tab}"` : ""}>${esc(w.tab)}</button>`)}
</div>
</div>
<p class="does" id="does" aria-live="polite">${esc(h.box.ways[0].does)}</p>
</div>
</section>

<section class="bloom">
<div class="glow" aria-hidden="true"></div>
${dots("dust")}
${spoken(h.bloom, "p")}
</section>

<section class="inside">
<div class="words">
<h2>${esc(h.zerre.h2)}</h2>
<p>${esc(h.zerre.text)}</p>
<p class="small more"><a href="https://huggingface.co/zerre-ai">${esc(h.zerre.more)}</a></p>
</div>
<div class="stage">
${dots("next")}
${next(t)}
</div>
</section>

<section class="window">
<div class="words">
<h2>${esc(h.window.h2)}</h2>
<p>${esc(h.window.text)}</p>
</div>
<div class="tabs" role="tablist" aria-label="${esc(h.window.label)}">
${each(h.window.shots, (s, i) => `<button type="button" role="tab" id="tab-${s.id}" aria-controls="shot-${s.id}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ""}>${esc(s.tab)}</button>`)}
</div>
<div class="screen">
${each(h.window.shots, (s, i) => `<div role="tabpanel" id="shot-${s.id}" aria-labelledby="tab-${s.id}"${i ? " hidden" : ""}><img class="day" src="${img}-${s.id}-light.webp" width="2040" height="1080" loading="lazy" alt="${esc(s.alt)}"><img class="night" src="${img}-${s.id}-dark.webp" width="2040" height="1080" loading="lazy" alt="${esc(s.alt)}"></div>`)}
</div>
</section>

<section class="names">
${spoken(h.models, "p")}
</section>

<section class="plain">
${rows(h.rows)}
</section>

<section class="end">
${dots("word")}
<h2>${esc(h.end.h2)}</h2>
<p>${esc(h.end.text)}</p>
<p class="acts"><a class="pill" href="download.html">${esc(h.get)}</a><a href="info.html">${esc(h.more)}</a></p>
</section>`;
}

/** A list of words. The open one says one thing, and the figure changes with it. */
function info(t) {
  const i = t.info, img = `${t.lang === "en" ? "" : "../"}static/img/${t.lang}`;
  const picture = (cls, shade) => `<img class="${cls}" src="${img}-ask-${shade}.webp" width="2040" height="1080" alt="${esc(i.window)}">`;
  return `<div class="side">
<h1 class="hide">${esc(i.h1)}</h1>
${each(i.topics, (s, n) => `<div class="topic${n ? "" : " on"}" id="${s.id}">
<h2><button type="button" aria-expanded="${!n}" aria-controls="about-${s.id}" data-prints="${s.figure}">${esc(s.name)}</button></h2>
<div class="fold" id="about-${s.id}"><p>${esc(s.text)}</p></div>
</div>`)}
</div>
<div class="figure">${dots("window")}<div class="shot">${picture("day", "light")}${picture("night", "dark")}</div>${next(t)}</div>`;
}

function download(t, site) {
  const d = t.download, ready = site.released, [first] = site.files.windows;
  /** A system without files says only that they are to come; its details wait in the texts. */
  const open = (s) => ready && site.files[s.id]?.length > 0;
  const files = (list) => `<ul class="files">${each(list, (f) => `<li><a href="${esc(f.url)}">${esc(f.name)}</a> ${size(f.bytes, t.lang)}<details><summary>${d.sum}</summary><code>${esc(f.sha256)}</code></details></li>`)}</ul>`;
  return `<div class="side">
<h1>${esc(d.h1)}</h1>
<div class="turns lead" aria-live="polite">
${each(d.systems, (s, i) => `<p class="turn${i ? "" : " on"}" data-of="os-${s.id}">${esc(open(s) ? d.ready : ready ? d.place(s.name) : `${d.closed} ${d.place(s.name)}`)}</p>`)}
</div>
${ready ? `<p><a class="pill" href="${esc(first.url)}">${esc(d.get(first.name, size(first.bytes, t.lang)))}</a></p>` : ""}
<div class="tabs" role="tablist" aria-label="${esc(d.os)}">
${each(d.systems, (s, i) => `<button type="button" role="tab" id="tab-${s.id}" aria-controls="os-${s.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${esc(s.name)}</button>`)}
</div>
<div class="turns">
${each(d.systems, (s, i) => `<div class="turn${i ? "" : " on"}" role="tabpanel" id="os-${s.id}" aria-labelledby="tab-${s.id}">${open(s) ? `<p>${esc(s.text)}</p><p>${esc(s.open)}</p>${files(site.files[s.id])}` : `<p>${esc(d.tba)}</p>`}</div>`)}
</div>
</div>
<div class="figure"><div class="dots" data-dots="range" aria-hidden="true"></div></div>`;
}

export const PAGES = { home, info, download };
export const page = (t, name, site) => layout(t, name, site, PAGES[name](t, site));
