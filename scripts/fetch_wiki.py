"""Download the Wikipedia sources for events into data/wiki/.

* fatalities.json: parsed HTML of "List of Formula One fatalities"
* controversies_cat.json: members of "Category:Formula One controversies"
* controversies_extracts.json: intro text and URL of each of those articles
* history.json: "History of Formula One" (eras = section headings with years)
* points.json: "List of Formula One points systems" (points per position by period)
* engines.json: "Formula One engines" (engine eras, used for seasons the history article does not cover yet)
* seasons_regs.json: "Regulation changes" section of every season article
* seasons_intro.json: lead text of every season article

    python scripts/fetch_wiki.py
"""

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "wiki"
API = "https://en.wikipedia.org/w/api.php"
UA = {"User-Agent": "f1-history-map/0.1 (research script)"}


def api(**params):
    """POST to the MediaWiki API; waits and retries on rate limits (HTTP 429)."""
    params |= {"format": "json", "formatversion": 2}
    for attempt in range(8):
        req = urllib.request.Request(API, data=urllib.parse.urlencode(params).encode(), headers=UA)
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 15 * (attempt + 1)
            print(f"  429, waiting {wait}s", flush=True)
            time.sleep(wait)
    raise RuntimeError("rate limited")


def season_regulations(first=1950, last=2026):
    """'Regulation changes' section of each 'YYYY Formula One World Championship' article."""
    out = json.loads((OUT / "seasons_regs.json").read_text()) if (OUT / "seasons_regs.json").exists() else {}
    for y in range(first, last + 1):
        if str(y) in out:
            continue
        page = f"{y}_Formula_One_World_Championship" if y >= 1981 else f"{y}_Formula_One_season"
        try:
            secs = api(action="parse", page=page, prop="sections", redirects=1)["parse"]["sections"]
        except Exception as e:  # noqa: BLE001
            print(y, "failed", e)
            time.sleep(30)
            continue
        sec = next((x for x in secs if re.match(r"(Regulation|Rule) changes?", x["line"])), None)
        html_text = api(action="parse", page=page, prop="text", section=sec["index"], redirects=1)["parse"]["text"] if sec else ""
        out[str(y)] = {"page": page, "html": html_text}
        (OUT / "seasons_regs.json").write_text(json.dumps(out))
        print(y, "regulations" if sec else "no section", flush=True)
        time.sleep(1.5)


def season_intros(first=1950, last=2026):
    """Lead section (plain text) of each season article."""
    titles = {y: (f"{y} Formula One World Championship" if y >= 1981 else f"{y} Formula One season") for y in range(first, last + 1)}
    out = {}
    ys = list(titles)
    for i in range(0, len(ys), 20):
        chunk = ys[i:i + 20]
        j = api(action="query", prop="extracts|info", exintro=1, explaintext=1, inprop="url", redirects=1,
                titles="|".join(titles[y] for y in chunk))["query"]
        alias = {x["from"]: x["to"] for k in ("normalized", "redirects") for x in j.get(k, [])}
        pages = {p["title"]: p for p in j["pages"]}
        for y in chunk:
            t = titles[y]
            while t in alias:
                t = alias[t]
            p = pages.get(t, {})
            out[str(y)] = {"extract": p.get("extract", ""), "url": p.get("fullurl")}
        time.sleep(1.5)
    (OUT / "seasons_intro.json").write_text(json.dumps(out, ensure_ascii=False))
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "fatalities.json").write_text(json.dumps(api(action="parse", page="List_of_Formula_One_fatalities", prop="text")))
    cat = api(action="query", list="categorymembers", cmtitle="Category:Formula_One_controversies", cmlimit=500)
    (OUT / "controversies_cat.json").write_text(json.dumps(cat))
    titles = [m["title"] for m in cat["query"]["categorymembers"]]
    out = {}
    for i in range(0, len(titles), 20):
        j = api(action="query", prop="extracts|info", exintro=1, explaintext=1, inprop="url", redirects=1,
                titles="|".join(titles[i:i + 20]))["query"]
        red = {r["to"]: r["from"] for r in j.get("redirects", [])}
        for p in j["pages"]:
            out[red.get(p["title"], p["title"])] = {"article": p["title"], "extract": p.get("extract", ""), "url": p.get("fullurl")}
        time.sleep(1)
    (OUT / "controversies_extracts.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    # regulation eras (section headings carry the years) and points systems
    for page, name in [("History_of_Formula_One", "history.json"),
                       ("List_of_Formula_One_World_Championship_points_scoring_systems", "points.json")]:
        (OUT / name).write_text(json.dumps(api(action="parse", page=page, prop="text|sections", redirects=1)))
        time.sleep(1)
    (OUT / "engines.json").write_text(json.dumps(api(action="parse", page="Formula_One_engines", prop="text|sections", redirects=1)))
    season_regulations()
    season_intros()
    print(f"{len(titles)} controversy articles, fatalities, history, points, engines and season pages saved")


if __name__ == "__main__":
    main()
