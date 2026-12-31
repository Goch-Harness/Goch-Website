"""Turns the drawings in tools/shapes into typed characters for static/figures.js.

    python tools/figures.py        (needs Pillow, and Chrome to draw the SVGs)

Each drawing is laid under a grid, and each cell becomes one character: the more
ink, the denser the character, as on the start screen of the app. Pure red in a
drawing is the second ink, written as the letters a to i; the page gives it its
colour. {head x y size} in a drawing puts the brand's ram's head there.
"""
import pathlib, re, subprocess, sys, tempfile
from PIL import Image, ImageChops

HERE = pathlib.Path(__file__).parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
NAMES = ["ram", "page", "steps", "swarm", "undo", "laptop", "models", "kid", "head"]
SIZES = {"big": 88, "small": 56}  # characters along the longer side
INK, MARK = " .:-=+*#%@", " abcdefghi"
inner = lambda svg: re.sub(r"^[\s\S]*?<svg[^>]*>|</svg>\s*$", "", svg)
HEAD = inner((HERE / "shapes/head.svg").read_text("utf8"))
head = lambda m: f'<g transform="translate({m[1]} {m[2]}) scale({int(m[3]) / 1000})" color="{"#f00" if m[4] else "#000"}">{HEAD}</g>'

out = []
for name in NAMES:
    svg = re.sub(r"\{head (\d+) (\d+) (\d+)( mark)?\}", head, (HERE / f"shapes/{name}.svg").read_text("utf8"))
    w, h = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups())
    W, H = round(w / max(w, h) * 1760), round(h / max(w, h) * 1760)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        page, png = pathlib.Path(tmp, "p.html"), pathlib.Path(tmp, "p.png")
        font = (HERE.parent / "static/fonts/inter.woff2").as_uri()
        page.write_text(f"<style>@font-face{{font-family:Inter;src:url({font});font-weight:100 900}}body{{margin:0;background:#fff}}svg{{display:block;width:{W}px;height:{H}px}}</style>{svg}", "utf8")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={tmp}/c", "--allow-file-access-from-files", f"--window-size={W},{H + 200}", "--virtual-time-budget=1500", f"--screenshot={png}", page.as_uri()], check=True, capture_output=True)
        red, green, _ = Image.open(png).convert("RGB").crop((0, 0, W, H)).split()
    ink, mark = ImageChops.invert(red), ImageChops.subtract(red, green)
    drawn = []
    for size, long in SIZES.items():
        cols, rows = round(W / 1760 * long), round(H / 1760 * long)
        a, b = (layer.resize((cols, rows), Image.BOX).load() for layer in (ink, mark))
        level = lambda v: 0 if v < 14 else max(1, round(v / 255 * 9))
        lines = ["".join(MARK[level(b[x, y])] if b[x, y] > a[x, y] else INK[level(a[x, y])] for x in range(cols)).rstrip() for y in range(rows)]
        drawn.append(f"{size}: [\n" + "\n".join(f'"{line}",' for line in lines) + "\n]")
        if "-v" in sys.argv and size == "big": print("\n".join(lines))
    out.append(f"{name}: {{ " + ", ".join(drawn) + " },")
    print(name, W, H)
(HERE.parent / "static/figures.js").write_text("// Made by tools/figures.py from the drawings in tools/shapes; do not edit.\nwindow.GOCH_FIGURES = {\n" + "\n".join(out) + "\n};\n", "utf8", newline="\n")
