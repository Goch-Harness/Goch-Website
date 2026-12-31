"""Asks Zərrə for its next words and writes them to static/said.js.

    llama-server -m <the model> -ngl 99 --port 8123      (in another window)
    python tools/next.py

For each sentence below only the start is given; the words after it are the ones
Zərrə finds most likely, and the numbers are its own. A word is often several
tokens, so the chance of a word is the product of its tokens' chances, times the
chance that the word ends there. Punctuation and pieces of words are left out;
the page shows what the five words leave over as loose dust.
"""
import heapq, json, math, pathlib, re, urllib.request

STARTS = [("Bakı şəhəri Xəzər dənizinin", 2), ("Mən səni çox", 1), ("Nizami Gəncəvi dahi Azərbaycan", 1), ("Hər gün yeni bir", 2)]
PIECES = {"dir", "ki", "ə", "l", "il"}  # endings and letters that stand alone in the model's list
ADDRESS = "http://127.0.0.1:8123/"

def ask(path, **what):
    q = urllib.request.Request(ADDRESS + path, json.dumps(what).encode(), {"content-type": "application/json"})
    return json.load(urllib.request.urlopen(q, timeout=60))

def tokens_after(ids):
    r = ask("completion", prompt=ids, n_predict=1, n_probs=80, temperature=0, cache_prompt=True)
    return [(t["id"], t["token"], math.exp(t["logprob"])) for t in r["completion_probabilities"][0]["top_logprobs"]]

def words_after(text, calls=140):
    start = ask("tokenize", content=text, add_special=True)["tokens"]
    open_, done = [(-1.0, "", [])], {}
    while open_ and calls:
        chance, word, ids = heapq.heappop(open_); chance = -chance; calls -= 1
        ends = 0
        for i, token, p in tokens_after(start + ids):
            if not word:
                if re.match(r"^ \w", token): heapq.heappush(open_, (-chance * p, token[1:], [i]))
            elif re.match(r"^\w", token): heapq.heappush(open_, (-chance * p, word + token, ids + [i]))
            else: ends += p
        if word: done[word] = done.get(word, 0) + chance * ends
    return sorted(((w, p) for w, p in done.items() if w not in PIECES), key=lambda x: -x[1])[:5]

out = []
for start, steps in STARTS:
    text, said = start, []
    for _ in range(steps):
        maybe = words_after(text)
        print(text, "…", ", ".join(f"{w} {p:.1%}" for w, p in maybe))
        said.append([[w, round(p, 4)] for w, p in maybe]); text += " " + maybe[0][0]
    out.append({"start": start, "steps": said})
path = pathlib.Path(__file__).parent.parent / "static/said.js"
path.write_text("// Zərrə's next words and their chances, measured by tools/next.py; do not edit.\nwindow.GOCH_SAID = " + json.dumps(out, ensure_ascii=False) + ";\n", "utf8", newline="\n")
