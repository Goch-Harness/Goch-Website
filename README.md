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
| `static/site.css` | The look, in light and dark. Without scripts, `static/plain.css` shows all of Info and Download at once |
| `static/field.js` | The dots that gather into shapes. With less motion asked for, the shapes stand still |
| `static/dots.js` | The shapes as dots, made by `python tools/dots.py` from the drawings in `tools/shapes` |
| `static/next.js` | Zərrə choosing its next word: the dots part towards five words, as many to each as its chance, and become the one it takes |
| `static/said.js` | The words and chances for that, measured on Zərrə itself with `python tools/next.py` |
| `static/goats.js` | The mountain and the herd on Download, drawn from curves. It stands there as the page opens; a click scatters it into dots. The feet are set on the rock; the goats climb to a line near the left edge and stay there, rest, graze, look up at the pointer and leap over the gap |
| `static/theme.js` | The light and dark switch. The site follows the computer until you choose; the choice stays in your browser |
| `static/page.js` | The message box you can try, the tabs, the words on Info, the moment of colour on Home |
| `static/img` | Pictures of the real window, with real answers |

## Rules of the look

- Info and Download are one screen each. Nothing scrolls; things change in place.
- One idea at a time, in one or two short sentences.
- No red where the page speaks about trust. What stays on your computer is moss
  green, as in the app, and what was found is sulfur yellow. The full view on Home
  is moss green in light and thunder blue in dark.

## Opening the downloads

In `site.json`, give each file its `url`, its size in `bytes` and its `sha256`,
and set `released` to `true`. The Download page then shows the button, the sizes
and the checksums. A system without a file says "TBA". The build refuses a released site with a missing address, size or checksum.

## Publishing

`vercel deploy --prod` builds the site and puts it online.

## Credits

Text is set in [Inter](https://github.com/rsms/inter) (SIL Open Font License,
`static/fonts/OFL.txt`). The name is drawn in Almendra Bold by Ana Sanfelippo
(SIL Open Font License). The offline encyclopedia that comes with the app is
Azerbaijani Wikipedia, November 2023, CC BY-SA 3.0.
