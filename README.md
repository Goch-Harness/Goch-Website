# Goch website

The website of Goch, a desktop agent app that works in your folders with any
model: https://goch-harness.vercel.app. Three pages, Home, Info and
Download, in English and Azerbaijani.

```
node build.mjs
```

writes the site to `dist/`. There is nothing to install: plain HTML, CSS and
JavaScript, no trackers, no cookies, and nothing is loaded from other sites.
Open `dist/index.html` to look at it.

| Path | What it is |
|---|---|
| `text/en.mjs`, `text/az.mjs` | Every word of the site. The build stops if one language has something that the other lacks |
| `pages.mjs` | The HTML of the three pages |
| `site.json` | The version, the site's address and the download files |
| `static/site.css` | The look, in light and dark. Without scripts, `static/plain.css` shows everything at once |
| `static/page.js` | What changes in place: messages on Home, words on Info, systems on Download |
| `static/print.js` | Prints the figures in typed characters, like the ram on the start screen of the app |
| `static/figures.js` | The figures as characters, made by `python tools/figures.py` from the drawings in `tools/shapes` |
| `static/img` | Pictures of the real window, with real answers |

## Rules of the look

- Every page is one screen. Nothing scrolls; things change in place.
- One idea at a time, in one or two short sentences.
- The colours are the app's. Red belongs to the logo alone; what stays on your
  computer is moss green, and what was found is sulfur yellow.

## Opening the downloads

In `site.json`, give each file its `url`, its size in `bytes` and its `sha256`,
and set `released` to `true`. The Download page then shows the button, the sizes
and the checksums. The build refuses a released site with a missing address, size or checksum.

## Publishing

`vercel deploy --prod` builds the site and puts it online.

## Credits

Text is set in [Inter](https://github.com/rsms/inter) (SIL Open Font License,
`static/fonts/OFL.txt`). The name is drawn in Almendra Bold by Ana Sanfelippo
(SIL Open Font License). The offline encyclopedia that comes with the app is
Azerbaijani Wikipedia, November 2023, CC BY-SA 3.0.
