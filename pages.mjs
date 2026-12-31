// The three pages. Every word comes from text/en.mjs and text/az.mjs.
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const each = (list, draw) => list.map(draw).join("\n");
const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const HEAD = inner(read("tools/shapes/head.svg")), NAME = inner(read("tools/shapes/word.svg"));

const logo = `<svg class="tile" viewBox="0 0 1000 1000" aria-hidden="true"><rect width="1000" height="1000" rx="225"/><g transform="translate(140 130) scale(.72)">${HEAD}</g></svg><svg class="name" viewBox="0 -745 2056 765" role="img" aria-label="Goch">${NAME}</svg>`;
/** Where the dots of static/field.js gather. */
const dots = (shape, cls = "") => `<div class="dots ${cls}" data-dots="${shape}" aria-hidden="true"></div>`;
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
<link rel="preload" href="${root}static/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}static/site.css">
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
</nav>
</header>
<main id="text">
${body}
</main>
<footer>
<div><a class="logo" href="index.html">${logo}</a><nav><a href="info.html">${esc(t.nav.info)}</a><a href="download.html">${esc(t.nav.download)}</a><a href="${other}${file}" lang="${t.other.lang}">${t.other.name}</a></nav></div>
<p>${esc(t.footer.note)} ${esc(t.footer.credit)}</p>
</footer>
<script src="${root}static/dots.js" defer></script>
<script src="${root}static/field.js" defer></script>
<script src="${root}static/page.js" defer></script>
</body>
</html>
`;
}

function home(t, site) {
  const h = t.home, img = `${t.lang === "en" ? "" : "../"}static/img/${t.lang}`;
  return `<section class="hero">
${dots("ram")}
<div class="words">
<h1>${esc(h.h1)}</h1>
<p>${esc(h.lead)}</p>
<p class="acts"><a class="pill" href="download.html">${esc(h.get)}</a><a href="info.html">${esc(h.more)}</a></p>
<p class="small">${esc(h.system(site.version))}</p>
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

const part = (s) => `<section class="part" id="${s.id}">
<h2>${esc(s.h2)}</h2>
${s.steps ? `<ol class="steps">${each(s.steps, ([name, text]) => `<li><strong>${esc(name)}</strong><span>${esc(text)}</span></li>`)}</ol>` : ""}${s.rows ? rows(s.rows) : ""}${s.faq ? `<div class="faq">${each(s.faq, ([q, a]) => `<details open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)}</div>` : ""}
</section>`;

function info(t) {
  const i = t.info;
  return `<section class="intro">
${dots("head")}
<div class="words">
<h1>${esc(i.h1)}</h1>
<p>${esc(i.lead)}</p>
</div>
</section>
<nav class="jump" aria-label="${esc(i.jump)}">
${each(i.sections, (s) => `<a href="#${s.id}">${esc(s.h2)}</a>`)}
</nav>
${each(i.sections, part)}
<p class="acts last"><a class="pill" href="download.html">${esc(t.nav.download)}</a></p>`;
}

function download(t, site) {
  const d = t.download, ready = site.released, [exe, msi] = site.files.windows;
  const files = (list) => !ready || !list?.length ? "" : `<ul class="files">${each(list, (f) => `<li><a href="${esc(f.url)}">${esc(f.name)}</a> <span>${size(f.bytes, t.lang)}</span><code>${d.sum} ${esc(f.sha256)}</code></li>`)}</ul>`;
  return `<section class="intro">
${dots("tile")}
<div class="words">
<h1>${esc(d.h1)}</h1>
<p>${esc(ready ? d.ready : d.soon)}</p>
${ready ? `<p class="acts"><a class="pill" href="${esc(exe.url)}">${esc(d.get(exe.name, size(exe.bytes, t.lang)))}</a>${msi ? `<a href="${esc(msi.url)}">${esc(d.msi)}</a>` : ""}</p>` : ""}
<p class="small">${esc(t.home.system(site.version))}</p>
</div>
</section>
<section class="systems">
<div class="tabs" role="tablist" aria-label="${esc(d.os)}">
${each(d.systems, (s, i) => `<button type="button" role="tab" id="tab-${s.id}" aria-controls="os-${s.id}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ""}>${esc(s.tab)}</button>`)}
</div>
${each(d.systems, (s, i) => `<div role="tabpanel" class="system" id="os-${s.id}" aria-labelledby="tab-${s.id}"${i ? " hidden" : ""}>
<div><h2>${esc(s.state)}</h2>${rows(s.need)}${files(site.files[s.id])}</div>
<div class="card"><h3>${esc(s.h3)}</h3><p>${esc(s.why)}</p>
${s.steps ? `<ol>${each(s.steps, (x) => `<li>${esc(x)}</li>`)}</ol>` : ""}${s.code ? each(s.code, ([name, line], n) => `<p class="line"><span>${esc(name)}</span><code id="line-${n}">${esc(line)}</code><button type="button" data-copy="line-${n}" data-done="${esc(d.copied)}">${esc(d.copy)}</button></p>`) : ""}${s.stop ? `<p class="stop">${esc(s.stop)}</p>` : ""}</div>
</div>`)}
</section>
${each([d.first, d.know], (s) => `<section class="part"><h2>${esc(s.h2)}</h2>${rows(s.rows)}</section>`)}
<p class="acts last"><a href="info.html">${esc(d.more)}</a></p>`;
}

export const PAGES = { home, info, download };
export const page = (t, name, site) => layout(t, name, site, PAGES[name](t, site));
