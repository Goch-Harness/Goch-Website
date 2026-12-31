// The three pages. Every word comes from text/en.mjs and text/az.mjs.
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const each = (list, draw) => list.map(draw).join("\n");
const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const HEAD = inner(read("tools/shapes/head.svg")), NAME = inner(read("tools/shapes/word.svg"));

const logo = `<svg class="tile" viewBox="0 0 1000 1000" aria-hidden="true"><rect width="1000" height="1000" rx="225"/><g transform="translate(140 130) scale(.72)">${HEAD}</g></svg><svg class="name" viewBox="0 -745 2056 765" role="img" aria-label="Goch">${NAME}</svg>`;
/** Where static/print.js prints a figure in characters. */
const figure = (name, more = "") => `<div class="figure" data-figure="${name}"><canvas aria-hidden="true"></canvas>${more}</div>`;
/** @plan and @swarm stand out in a message. */
const said = (s) => esc(s).replace(/^@\w+/, "<b>$&</b>");
const arrow = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16.5V4M4.5 9.2 10 3.7l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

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
<link rel="preload" href="${root}static/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}static/site.css">
<noscript><link rel="stylesheet" href="${root}static/plain.css"></noscript>
</head>
<body class="${page}">
<a class="skip" href="#text">${esc(t.nav.skip)}</a>
<header class="top">
<a class="logo" href="index.html">${logo}</a>
<nav>
${each(["info", "download"], (id) => `<a class="${id}" href="${id}.html"${id === page ? ' aria-current="page"' : ""}>${esc(t.nav[id])}</a>`)}
<a href="${other}${file}" lang="${t.other.lang}" hreflang="${t.other.lang}" aria-label="${t.other.name}">${t.other.label}</a>
</nav>
</header>
<main id="text">
${body}
</main>
<script src="${root}static/figures.js" defer></script>
<script src="${root}static/print.js" defer></script>
<script src="${root}static/page.js" defer></script>
</body>
</html>
`;
}

/** One message box. Each message is answered in the place of the headline. */
function home(t, site) {
  const h = t.home;
  return `<div class="side">
<div class="turns">
<h1 class="turn on">${esc(h.h1)}</h1>
${each(h.messages, (m) => `<div class="turn" data-prints="${m.figure}">
<p class="asked">${said(m.say)}</p>
<p class="answer">${esc(m.answer)}</p>${m.source ? `\n<p class="source">${esc(m.source)}</p>` : ""}
</div>`)}
</div>
<button type="button" class="box" id="send"><span class="hide">${esc(h.send)}</span><span id="say">${said(h.messages[0].say)}</span><i>${arrow}</i></button>
<p class="small">${esc(h.system(site.version))}</p>
<p class="hide" role="status" id="told"></p>
</div>
${figure("ram")}`;
}

/** A list of words. The open one says one thing, and the figure changes with it. */
function info(t) {
  const i = t.info, img = `${t.lang === "en" ? "" : "../"}static/img/${t.lang}`;
  const picture = (cls, shade) => `<img class="${cls}" src="${img}-${shade}.webp" width="2040" height="1080" alt="${esc(i.window)}">`;
  return `<div class="side">
<h1 class="hide">${esc(i.h1)}</h1>
${each(i.topics, (s, n) => `<div class="topic${n ? "" : " on"}" id="${s.id}">
<h2><button type="button" aria-expanded="${!n}" aria-controls="about-${s.id}" data-prints="${s.figure}">${esc(s.name)}</button></h2>
<div class="fold" id="about-${s.id}"><p>${esc(s.text)}</p></div>
</div>`)}
</div>
${figure("window", `<div class="shot">${picture("day", "light")}${picture("night", "dark")}</div>`)}`;
}

function download(t, site) {
  const d = t.download, ready = site.released, [first] = site.files.windows;
  const files = (list) => !ready || !list?.length ? "" : `<ul class="files">${each(list, (f) => `<li><a href="${esc(f.url)}">${esc(f.name)}</a> ${size(f.bytes, t.lang)}<details><summary>${d.sum}</summary><code>${esc(f.sha256)}</code></details></li>`)}</ul>`;
  return `<div class="side">
<h1>${esc(d.h1)}</h1>
<p class="lead">${esc(ready ? d.ready : d.soon)}</p>
${ready ? `<p><a class="pill" href="${esc(first.url)}">${esc(d.get(first.name, size(first.bytes, t.lang)))}</a></p>` : ""}
<div class="tabs" role="tablist" aria-label="${esc(d.os)}">
${each(d.systems, (s, i) => `<button type="button" role="tab" id="tab-${s.id}" aria-controls="os-${s.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${esc(s.name)}</button>`)}
</div>
<div class="turns">
${each(d.systems, (s, i) => `<div class="turn${i ? "" : " on"}" role="tabpanel" id="os-${s.id}" aria-labelledby="tab-${s.id}"><p>${esc(s.text)}</p>${ready && site.files[s.id]?.length ? `<p>${esc(s.open)}</p>${files(site.files[s.id])}` : ""}</div>`)}
</div>
</div>
${figure("head")}`;
}

export const PAGES = { home, info, download };
export const page = (t, name, site) => layout(t, name, site, PAGES[name](t, site));
