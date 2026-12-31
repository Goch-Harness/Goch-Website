"""Turns the drawings in tools/shapes into dots for static/dots.js.

    python tools/dots.py        (needs Pillow, and Chrome to draw the SVGs)

Each shape is laid under a grid of cells. A cell that is mostly ink becomes one
dot, a little off its middle so that the grid does not show. The dots are in
random order: the first few hundred are already a thin picture of the whole.
Pure red in a drawing marks a part that has a colour of its own on the page.
{head x y size} in a drawing puts the brand's ram's head there.
"""
import base64, pathlib, random, re, struct, subprocess, tempfile
from PIL import Image, ImageChops

HERE = pathlib.Path(__file__).parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
# name: (width, height, about how many dots)
SHAPES = {"ram": (1400, 1400, 8600), "head": (1000, 1000, 1900), "word": (2056, 765, 5200), "steps": (860, 680, 3400),
          "page": (780, 1000, 4000), "undo": (1000, 1000, 5400), "laptop": (1000, 780, 5200), "models": (1000, 1000, 4200), "kid": (1000, 1000, 5200),
          "zerre": (1400, 560, 4600), "schwa": (1000, 1000, 3400)}
MARKS = {"page": "found", "undo": "found", "laptop": "local", "zerre": "local", "schwa": "local"}  # the colour of the red parts
HEAD = re.sub(r"^[\s\S]*?<svg[^>]*>|</svg>\s*$", "", (HERE / "shapes/head.svg").read_text("utf8"))
head = lambda m: f'<g transform="translate({m[1]} {m[2]}) scale({int(m[3]) / 1000})" color="{"#f00" if m[4] else "#000"}">{HEAD}</g>'
random.seed(7)
out = []
for name, (w, h, want) in SHAPES.items():
    svg = re.sub(r"\{head (\d+) (\d+) (\d+)( mark)?\}", head, (HERE / "shapes" / (name + ".svg")).read_text("utf8"))
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        page = pathlib.Path(tmp, "p.html")
        font = (HERE.parent / "static/fonts/inter.woff2").as_uri()
        page.write_text(f"<style>@font-face{{font-family:Inter;src:url({font});font-weight:100 900}}body{{margin:0;background:#fff}}svg{{display:block;width:{w}px;height:{h}px}}</style>{svg}", "utf8")
        png = pathlib.Path(tmp, "p.png")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={tmp}/c", "--allow-file-access-from-files", f"--window-size={w},{h}", "--virtual-time-budget=1500", f"--screenshot={png}", page.as_uri()], check=True, capture_output=True)
        red, green, _ = Image.open(png).convert("RGB").crop((0, 0, w, h)).split()
        ink, mark = green, ImageChops.subtract(red, green)
    def cells(step):
        cols, rows = int(w / step), int(h / step)
        small, own = ink.resize((cols, rows), Image.BOX).load(), mark.resize((cols, rows), Image.BOX).load()
        return [(x, y, own[x, y] * 2 > 255 - small[x, y]) for y in range(rows) for x in range(cols) if small[x, y] < 128]
    low, high = 1.0, 60.0
    for _ in range(24):
        step = (low + high) / 2
        low, high = (step, high) if len(cells(step)) > want else (low, step)
    dots = [((x + .5 + random.uniform(-.22, .22)) * step, (y + .5 + random.uniform(-.22, .22)) * step, own) for x, y, own in cells(step)]
    random.shuffle(dots)
    longest = max(w, h)
    data = b"".join(struct.pack("<HH", round(x / longest * 65535) & ~1 | own, round(y / longest * 65535)) for x, y, own in dots)
    out.append(f'  {name}: {{ w: {w / longest:.4f}, h: {h / longest:.4f}, cell: {step / longest:.5f}, {f'marks: "{MARKS[name]}", ' if name in MARKS else ""}dots: "{base64.b64encode(data).decode()}" }},')
    print(name, len(dots), "dots, cell", round(step, 2))
(HERE.parent / "static/dots.js").write_text("// Made by tools/dots.py from the drawings in tools/shapes; do not edit.\nwindow.GOCH_DOTS = {\n" + "\n".join(out) + "\n};\n", "utf8")
