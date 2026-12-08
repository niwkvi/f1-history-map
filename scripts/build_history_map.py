"""Build docs/assets/data/history-map-data.js for the interactive F1 history map.

Every fact comes from downloaded files, nothing is typed in by hand:

* F1DB (https://github.com/f1db/f1db, CC BY 4.0) in data/f1db/ — results, drivers,
  constructors, team chronology (lineage), engines, countries, standings, numbers.
* Wikipedia in data/wiki/ — "List of Formula One fatalities" and the articles of
  "Category:Formula One controversies" (intro text and links).

Reviewed historical notes, nickname origins, and team bases live in sources/.

    python scripts/build_history_map.py
"""

import argparse
import html
import json
import math
import re
import unicodedata
import urllib.parse
from collections import Counter, defaultdict
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
F1DB = ROOT / "data" / "f1db"
WIKI = ROOT / "data" / "wiki"
SITE = ROOT / "docs"
SOURCES = ROOT / "sources"
IMAGES = SITE / "assets" / "images"
DRIVER_IMAGES = IMAGES / "drivers"
TEAM_LOGOS = IMAGES / "team-logos"
STAFF_IMAGES = IMAGES / "staff"
IMAGE_CREDITS = SOURCES / "image-credits"
CIRCUIT_LAYOUTS = SOURCES / "circuit-layouts" / "layouts.json"
CIRCUIT_ORIENTATION = SOURCES / "circuit-layouts" / "orientation.json"
LAYOUTS_OUT = SITE / "assets" / "data" / "circuit-layouts.js"
CIRCUIT_ALIAS = {"sirius": "sochi"}  # F1DB id -> layout set id
OUT = SITE / "assets" / "data" / "history-map-data.js"


def t(name):
    return pd.read_csv(F1DB / f"f1db-{name}.csv", keep_default_na=True, low_memory=False)


# Livery colours, for drawing only (keyed by F1DB constructor id).
COLORS = {
    "ferrari": "#e8002d", "mclaren": "#ff8000", "williams": "#1868db", "tyrrell": "#1f4e9c", "bar": "#b8bcc4",
    "honda": "#d9d9d9", "brawn": "#c8e600", "mercedes": "#00d2be", "stewart": "#dcdcdc", "jaguar": "#0d6b3f",
    "red-bull": "#3671c6", "minardi": "#e8b800", "toro-rosso": "#1e41a8", "alphatauri": "#4e7c9b", "rb": "#6692ff",
    "racing-bulls": "#6692ff", "jordan": "#f2d200", "midland": "#c0392b", "spyker": "#ff6a00",
    "force-india": "#ff5f0f", "racing-point": "#f596c8", "aston-martin": "#229971", "toleman": "#2a4fa2",
    "benetton": "#00a651", "renault": "#ffd800", "lotus-f1": "#b8962e", "alpine": "#2293d1", "sauber": "#2f6fe0",
    "bmw-sauber": "#8fb1e3", "alfa-romeo": "#a4161a", "kick-sauber": "#52e252", "audi": "#bb0a30", "haas": "#b6babd",
    "cadillac": "#7d8a96", "lotus": "#0a6b3d", "brabham": "#2e57b8", "ligier": "#2b6bd6", "prost": "#1d3fae",
    "arrows": "#f38b00", "footwork": "#c9ced6", "march": "#ff6b35", "leyton-house": "#4fd1c5", "cooper": "#0b5a2b",
    "matra": "#1d57b8", "brm": "#3d7a52", "maserati": "#8b1a1a", "vanwall": "#0c5c3c", "shadow": "#5a5a5a",
    "surtees": "#c7c7c7", "hesketh": "#d4d4d4", "wolf": "#1d2b5e", "wolf-williams": "#1d2b5e",
    "iso-marlboro": "#c8102e", "frank-williams-racing-cars": "#5b7bb5", "politoys": "#5b7bb5",
    "fittipaldi": "#e8c100", "ensign": "#c23b22", "penske": "#2a5caa", "osella": "#3d3d8f", "fondmetal": "#5b5ba8",
    "zakspeed": "#e30613", "larrousse": "#00a0e3", "dallara": "#cc2222", "toyota": "#cc0000", "super-aguri": "#e60012",
    "hrt": "#b39b5e", "virgin": "#c8102e", "marussia": "#7b1113", "manor": "#3e6fb0", "lotus-racing": "#006a43",
    "caterham": "#0b6e3c", "talbot-lago": "#1f4fa0", "gordini": "#2a62c9", "simca": "#2a62c9", "porsche": "#a8a8a8",
    "lancia": "#b3262e", "eagle": "#1e3f8c", "lola": "#c8352a", "connaught": "#2f6b3a", "hwm": "#3a7a4a",
    "era": "#2b6e44", "theodore": "#a83232", "ats": "#d8b400", "hill": "#e8e8e8", "spirit": "#d9d9d9", "ram": "#e9e9e9",
    "ags": "#2b4f9e", "coloni": "#e6c200", "eurobrun": "#d8d8d8", "rial": "#2a5db0", "onyx": "#1aa7e0", "life": "#cc2222",
    "lambo": "#d8d8d8", "pacific": "#2a8fd6", "simtek": "#6f4aa8", "forti": "#f0d000", "andrea-moda": "#555555",
    "de-tomaso": "#c8102e", "kurtis-kraft": "#9a7b4f",
}
ENGINE_COLORS = {
    "ferrari": "#e8002d", "mercedes": "#00d2be", "renault": "#ffd800", "honda": "#f2f2f2", "honda-rbpt": "#3671c6",
    "rbpt": "#3671c6", "red-bull-ford": "#3671c6", "ford": "#2b6fd6", "cosworth": "#2b6fd6", "bmw": "#7fb2ff",
    "tag": "#b0b0b0", "porsche": "#b0b0b0", "climax": "#2fa36b", "brm": "#3d7a52", "maserati": "#8b1a1a",
    "alfa-romeo": "#a4161a", "matra": "#1d57b8", "repco": "#c49a2c", "toyota": "#cc0000", "peugeot": "#6e7fa8",
    "yamaha": "#5a3fd1", "judd": "#8a6d3b", "hart": "#9e9e9e", "lamborghini": "#d9a400", "mugen-honda": "#f2f2f2",
    "audi": "#bb0a30", "petronas": "#00a19c", "ilmor": "#00a3a3", "supertec": "#e0c040", "mecachrome": "#e0c040",
    "playlife": "#e0c040", "megatron": "#7fb2ff", "weslake": "#5b8fd6", "offenhauser": "#9a7b4f", "tag-heuer": "#ffd800",
}

TYRE_COLORS = {"goodyear": "#1d4fa0", "firestone": "#d62828", "michelin": "#16a3d9", "bridgestone": "#5a5a5a",
               "pirelli": "#f2c500", "dunlop": "#e07b00", "avon": "#5b9a3a", "englebert": "#8a6d3b", "continental": "#ff8c00"}

CONTROVERSY_WORDS = re.compile(
    r"controvers|disqualif|boycott|protest|penalt|banned|\bban\b|scandal|accus|team order|fine[ds]? |illegal|"
    r"exclu|cheat|espionage|collid|collision|crash|withdr|dispute|appeal|stewards|legal|investigat|fatal|died|killed|"
    r"injur|criticis|deliberate|safety car|tyre|outcry|forfeit|spygate|crashgate", re.I)
MAJOR = re.compile(r"controvers|dispute|war\b|protests|allegation|death of|scandal", re.I)
# not events, or covered elsewhere: Senna's death is in the fatalities and the 1994 San Marino story,
# 2008 Singapore under the Renault crash controversy; the others have no incident in their intro
NOT_EVENTS = {"Formula 1 97", "Caterham F1", "Death of Ayrton Senna", "2008 Singapore Grand Prix", "1994 Pacific Grand Prix",
              "2007 Japanese Grand Prix", "Mission Winnow"}
GENERIC = re.compile(r"^[A-Z][A-Za-z ]+ Grand Prix$")


def sentences(text):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z\"'(])", text.replace("\n", " ")) if s.strip()]


def wiki_controversies(reviewed):
    cat = json.loads((WIKI / "controversies_cat.json").read_text())["query"]["categorymembers"]
    ext = json.loads((WIKI / "controversies_extracts.json").read_text())
    out = []
    for m in cat:
        title = m["title"]
        if GENERIC.match(title) or title in NOT_EVENTS:  # series pages, a video game, a team page
            continue
        e = ext.get(title) or {}
        text = e.get("extract", "")
        my = re.match(r"(\d{4}) ", title)
        years = [int(y) for y in re.findall(r"\b(19[5-9]\d|20[0-2]\d)\b", text)]
        year = int(my.group(1)) if my else (years[0] if years else None)
        if year is None:
            continue
        ss = sentences(text)
        hot = [s for s in ss if CONTROVERSY_WORDS.search(s)]
        if not hot:  # intro never describes an incident: a car or race page without the story
            continue
        summary = " ".join(hot[:3])
        if len(summary) > 700:
            summary = summary[:697].rsplit(" ", 1)[0] + "…"
        major = bool(MAJOR.search(title))
        out.append({"y": year, "t": title, "s": summary, "u": e.get("url"), "k": "controversy", "major": major})
    events = {event["t"]: event for event in out}
    for event in reviewed:
        events[event["t"]] = {**events.get(event["t"], {}), **event, "k": "controversy"}
    return list(events.values())


def path_points(d, per_segment=24):
    """Points along an SVG path (M L H V C S Q T A Z, absolute or relative), enough to measure its extent."""
    toks = re.findall(r"[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?", d)
    pts, i, cmd = [], 0, None
    x = y = sx = sy = 0.0
    cx2 = cy2 = None  # last control point, for S and T
    nums = lambda n: [float(t) for t in toks[i:i + n]]
    arity = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "S": 4, "Q": 4, "T": 2, "A": 7, "Z": 0}
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]; i += 1
            if cmd in "Zz":
                x, y = sx, sy; pts.append((x, y)); cx2 = None; continue
        C, rel = cmd.upper(), cmd.islower()
        v = nums(arity[C]); i += arity[C]
        ox, oy = (x, y) if rel else (0.0, 0.0)
        if C == "M":
            x, y = v[0] + ox, v[1] + oy; sx, sy = x, y; pts.append((x, y)); cmd = "l" if rel else "L"; cx2 = None
        elif C in "LHV":
            if C == "H": x = v[0] + (x if rel else 0)
            elif C == "V": y = v[0] + (y if rel else 0)
            else: x, y = v[0] + ox, v[1] + oy
            pts.append((x, y)); cx2 = None
        elif C in "CSQT":
            if C == "C": p1 = (v[0] + ox, v[1] + oy); p2 = (v[2] + ox, v[3] + oy); end = (v[4] + ox, v[5] + oy)
            elif C == "S": p1 = (2 * x - cx2[0], 2 * y - cx2[1]) if cx2 else (x, y); p2 = (v[0] + ox, v[1] + oy); end = (v[2] + ox, v[3] + oy)
            elif C == "Q": p1 = p2 = (v[0] + ox, v[1] + oy); end = (v[2] + ox, v[3] + oy)
            else: p1 = p2 = (2 * x - cx2[0], 2 * y - cx2[1]) if cx2 else (x, y); end = (v[0] + ox, v[1] + oy)
            for k in range(1, per_segment + 1):
                t = k / per_segment; u = 1 - t
                if C in "CS":
                    pts.append((u**3 * x + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * end[0],
                                u**3 * y + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * end[1]))
                else:
                    pts.append((u * u * x + 2 * u * t * p1[0] + t * t * end[0], u * u * y + 2 * u * t * p1[1] + t * t * end[1]))
            cx2 = p2; x, y = end
        else:  # A: endpoint to centre parametrisation (SVG implementation notes, F.6.5)
            rx, ry, phi, large, sweep = abs(v[0]), abs(v[1]), math.radians(v[2]), v[3] != 0, v[4] != 0
            ex, ey = v[5] + ox, v[6] + oy
            if rx == 0 or ry == 0 or (ex, ey) == (x, y):
                x, y = ex, ey; pts.append((x, y)); cx2 = None; continue
            cp, sp = math.cos(phi), math.sin(phi)
            x1 = cp * (x - ex) / 2 + sp * (y - ey) / 2; y1 = -sp * (x - ex) / 2 + cp * (y - ey) / 2
            lam = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry)
            if lam > 1: rx *= math.sqrt(lam); ry *= math.sqrt(lam)
            num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
            co = math.sqrt(max(0.0, num / (rx * rx * y1 * y1 + ry * ry * x1 * x1))) * (-1 if large == sweep else 1)
            cxp, cyp = co * rx * y1 / ry, -co * ry * x1 / rx
            ccx, ccy = cp * cxp - sp * cyp + (x + ex) / 2, sp * cxp + cp * cyp + (y + ey) / 2
            ang = lambda ux, uy: math.atan2(uy, ux)
            t1 = ang((x1 - cxp) / rx, (y1 - cyp) / ry); dt = ang((-x1 - cxp) / rx, (-y1 - cyp) / ry) - t1
            if sweep and dt < 0: dt += 2 * math.pi
            if not sweep and dt > 0: dt -= 2 * math.pi
            for k in range(1, per_segment + 1):
                t = t1 + dt * k / per_segment
                pts.append((ccx + rx * math.cos(t) * cp - ry * math.sin(t) * sp, ccy + rx * math.cos(t) * sp + ry * math.sin(t) * cp))
            x, y = ex, ey; cx2 = None
    return pts


def turned_view_box(d, deg):
    """A viewBox that fits the drawing turned by deg about the origin, with a margin for the line, so every
    drawing fills its thumbnail the same way whatever its shape."""
    a = math.radians(deg); ca, sa = math.cos(a), math.sin(a)
    rot = [(px * ca - py * sa, px * sa + py * ca) for px, py in path_points(d)]
    xs, ys = [p[0] for p in rot], [p[1] for p in rot]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    m = max(w, h) * 0.05  # half the line (drawn at 1/28 of the longer side) plus air
    return f"{min(xs) - m:.1f} {min(ys) - m:.1f} {w + 2 * m:.1f} {h + 2 * m:.1f}"


def wiki_fatalities():
    page = json.loads((WIKI / "fatalities.json").read_text())["parse"]["text"]
    tables = re.findall(r'<table class="wikitable.*?</table>', page, re.S)

    def txt(c):
        c = re.sub(r"<sup.*?</sup>", "", c, flags=re.S)
        return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", c))).strip()

    out = []
    for tb in tables:
        rows = cell_grid(tb, transform=lambda cell: cell)
        head = [txt(c) for c in rows[0]]
        if head[:2] != ["Driver", "Date of accident"]:
            continue
        for r in rows[1:]:
            rawc = dict(zip(head, r))
            cells = {key: txt(value) for key, value in rawc.items()}
            date = pd.to_datetime(cells["Date of accident"], errors="coerce")
            if pd.isna(date):
                continue
            ev = cells.get("Event", "")
            raw = rawc.get("Event", "")
            kind = "test" if "‡" in raw else ("non-championship" if "†" in raw else "championship")
            name = re.sub(r"\s*\(.*?\)\s*", "", cells["Driver"]).strip()

            def link(col):  # the cell's first article link, as a full Wikipedia URL
                m = re.search(r'href="(/wiki/[^"#]+)"', rawc.get(col, ""))
                return "https://en.wikipedia.org" + html.unescape(m.group(1)) if m and ":" not in m.group(1)[6:] else None
            out.append({
                "y": int(date.year), "date": date.strftime("%Y-%m-%d"), "name": name,
                "event": ev.strip("†‡# "), "circuit": cells.get("Circuit", ""), "car": cells.get("Car", ""),
                "session": cells.get("Session", ""), "age": cells.get("Age", ""), "kind": kind,
                "du": link("Driver"), "eu": link("Event"),
            })
    return out


def cell_grid(table, transform=None):
    """Expand HTML table spans before transforming each cell."""
    if transform is None:
        transform = clean
    rows, carry = [], {}
    for tr in re.findall(r"<tr.*?</tr>", table, re.S):
        out, col = [], 0
        cells = re.findall(r"<(t[hd])([^>]*)>(.*?)</t[hd]>", tr, re.S)
        it = iter(cells)
        while True:
            while col in carry:
                txt, left = carry[col]
                out.append(txt)
                carry[col] = (txt, left - 1)
                if left - 1 == 0:
                    del carry[col]
                col += 1
            c = next(it, None)
            if c is None:
                break
            _, attrs, body = c
            txt = transform(body)
            rs = int((re.search(r'rowspan="?(\d+)', attrs) or [0, 1])[1])
            cs = int((re.search(r'colspan="?(\d+)', attrs) or [0, 1])[1])
            for _ in range(cs):
                out.append(txt)
                if rs > 1:
                    carry[col] = (txt, rs - 1)
                col += 1
        rows.append(out)
    return rows


def clean(c):
    c = re.sub(r"<sup.*?</sup>|<style.*?</style>", "", c, flags=re.S)
    c = re.sub(r'<span class="[^"]*\bmw-ext-cite-error\b.*?</span>', "", c, flags=re.S)  # MediaWiki's "Cite error" notices
    c = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", c))).strip()
    return re.sub(r"\s*Cite error:.*$", "", c)


def wiki_eras():
    page = json.loads((WIKI / "history.json").read_text())["parse"]
    text, url = page["text"], "https://en.wikipedia.org/wiki/History_of_Formula_One"
    out = []
    for sec in page["sections"]:
        m = re.search(r"\((\d{4})(?:–(\d{4}))?\)$", sec["line"])
        if sec["toclevel"] != 2 or not m:
            continue
        y0, y1 = int(m[1]), int(m[2] or m[1])
        if y1 < 1950:
            continue
        name = clean(sec["line"])
        # first paragraph after the heading
        pos = text.find(f'id="{sec["anchor"]}"')
        paras = [clean(p) for p in re.findall(r"<p>(.*?)</p>", text[pos:pos + 20000], re.S)] if pos >= 0 else []
        first = sentences(next((p for p in paras if len(p) > 40), ""))[:2]
        out.append({"y0": max(y0, 1950), "y1": y1, "t": re.sub(r"\s*\(\d{4}(–\d{4})?\)$", "", name),
                    "s": " ".join(first), "u": url + "#" + urllib.parse.quote(sec["anchor"])})
    return out


def wiki_engine_eras(after):
    """Engine-era sections of "Formula One engines" for seasons the history article does not cover yet."""
    f = WIKI / "engines.json"
    if not f.exists():
        return []
    page = json.loads(f.read_text())["parse"]
    text, url = page["text"], "https://en.wikipedia.org/wiki/Formula_One_engines"
    out = []
    for sec in page["sections"]:
        m = re.match(r"(\d{4})–(\d{4})$", sec["line"])
        if not m or int(m[1]) <= after:
            continue
        pos = text.find(f'id="{sec["anchor"]}"')
        paras = [clean(p) for p in re.findall(r"<p>(.*?)</p>", text[pos:pos + 20000], re.S)] if pos >= 0 else []
        first = sentences(next((p for p in paras if len(p) > 40), ""))[:2]
        out.append({"y0": int(m[1]), "y1": int(m[2]), "t": f"{m[1]}–{m[2]} power-unit regulations", "s": " ".join(first),
                    "u": url + "#" + urllib.parse.quote(sec["anchor"])})
    return out


def with_era_notes(eras, notes):
    """Hand-written era notes (history_notes.json "era_notes", keyed "y0-y1"): a summary that replaces the article's
    opening sentences, and a short label that fits the era strip."""
    # an era inside another one (the article's "1946–1950" section within 1950–1957) is dropped
    eras = [e for e in eras if not any(o is not e and o["y0"] <= e["y0"] and e["y1"] <= o["y1"] and (o["y1"] - o["y0"]) > (e["y1"] - e["y0"]) for o in eras)]
    for era in eras:
        note = notes.get(f"{era['y0']}-{era['y1']}", {})
        era["s"] = note.get("s", era["s"])
        era["short"] = note.get("short", era["t"])
        era["t"] = note.get("t", era["t"])  # reviewed titles in one style instead of the article's headings
    return eras


def wiki_season_regs(reviewed):
    """'Regulation changes' of each season article: [{h: subsection, s: text}] per year."""
    f = WIKI / "seasons_regs.json"
    out = {}
    seasons = json.loads(f.read_text()) if f.exists() else {}
    for y, v in seasons.items():
        if not v["html"]:
            continue
        parts = re.split(r"<h[2345][^>]*>(.*?)</h[2345]>", v["html"])
        items = []
        for i in range(1, len(parts), 2):
            body = parts[i + 1]
            txt = " ".join(clean(x) for x in re.findall(r"<p>(.*?)</p>|<li>(.*?)</li>", body, re.S) for x in x if x)
            if len(txt) < 30:
                continue
            if len(txt) > 1500:
                txt = txt[:1500].rsplit(". ", 1)[0] + ". …"
            items.append({"h": clean(parts[i]), "s": txt})
        if items:
            out[y] = {"u": "https://en.wikipedia.org/wiki/" + v["page"] + "#Regulation_changes", "items": items}
    for year, sections in reviewed.items():
        season = out.setdefault(year, {"items": []})
        # "_replace": the reviewed notes stand in for the article's section (e.g. one written before the season)
        items = {} if "_replace" in sections else {item["h"]: item for item in season["items"]}
        for heading, note in sections.items():
            if heading.startswith("_"):
                continue
            items[heading] = {"h": heading, **note}
        season["items"] = list(items.values())
    return out


def nickname_origins():
    """Load reviewed names, explanations and direct source URLs."""
    path = (SOURCES / "nickname_origins.json")
    origins = json.loads(path.read_text(encoding="utf-8"))
    result = {"d": {}, "c": {}}
    for key, notes in origins.items():
        kind, entity_id = key.split(":", 1)
        result[kind][entity_id] = [[note["name"], note["source"], note["why"]] for note in notes]
    return result


def wiki_season_intros():
    f = WIKI / "seasons_intro.json"
    if not f.exists():
        return {}
    out = {}
    for y, v in json.loads(f.read_text()).items():
        ss = sentences(v.get("extract", ""))
        txt = " ".join(ss[:6])
        if len(txt) > 900:
            txt = txt[:900].rsplit(". ", 1)[0] + "."
        if txt:
            out[y] = {"s": txt, "u": v.get("url")}
    return out


def wiki_points():
    page = json.loads((WIKI / "points.json").read_text())["parse"]["text"]
    table = re.findall(r'<table class="wikitable.*?</table>', page, re.S)[0]
    grid = cell_grid(table)
    head = grid[0]
    out = []
    for r in grid[1:]:
        if not r or not re.match(r"\d{4}", r[0]):
            continue
        y = int(r[0][:4])
        pts = [r[i] for i, h in enumerate(head) if re.match(r"\d+(st|nd|rd|th)$", h) and i < len(r)]
        pts = [p for p in pts if p not in ("–", "")]
        fl = r[head.index("Fastest lap")] if "Fastest lap" in head and head.index("Fastest lap") < len(r) else ""
        item = {"y": y, "seasons": r[0], "pts": "-".join(re.sub(r"\s*\(.*?\)", "", p) for p in pts),
                "fl": fl if fl not in ("–", "") else "",
                "u": "https://en.wikipedia.org/wiki/List_of_Formula_One_World_Championship_points_scoring_systems"}
        if out and out[-1]["seasons"] == item["seasons"]:
            continue  # 1961: second row is the constructors' variant; keep the drivers' system
        if out and out[-1]["pts"] == item["pts"] and out[-1]["fl"] == item["fl"]:
            continue  # same system as before: not a change
        out.append(item)
    return out


def team_staff(D, lineages):
    """Team principals and technical directors per lineage: [role, name, from, to, driver index | photo slug | "", wiki title]."""
    staff = json.loads((SOURCES / "team_staff.json").read_text(encoding="utf-8"))
    by_name = {}
    for i, row in enumerate(D):
        by_name.setdefault(row[0], []).append(i)
    not_drivers = {"Peter Collins", "Mark Smith"}  # namesakes of F1 drivers
    out = {}
    for k, rows in staff.items():
        if k not in lineages:
            continue
        cooked = []
        for r in sorted(rows, key=lambda r: (r["role"] != "principal", r["from"], r["to"])):
            slug = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", r["name"]).encode("ascii", "ignore").decode().lower()).strip("-")
            hits = [] if r["name"] in not_drivers else by_name.get(r["name"], [])
            ref = hits[0] if len(hits) == 1 else slug if (STAFF_IMAGES / f"{slug}.jpg").exists() else ""
            cooked.append([0 if r["role"] == "principal" else 1, r["name"], r["from"], r["to"], ref, r["wiki"] or ""])
        out[k] = cooked
    return out


def f1db_release():
    """The F1DB tag recorded by scripts/fetch_f1db.py; the version is never guessed from file names."""
    manifest = F1DB / "release.json"
    if not manifest.exists():
        print(f"warning: {manifest} is missing, the data will not name an F1DB release (use scripts/fetch_f1db.py)")
        return None
    return json.loads(manifest.read_text())["tag"]


def main():
    history_notes = json.loads((SOURCES / "history_notes.json").read_text(encoding="utf-8"))
    races = t("races")
    gp = t("grands-prix").set_index("id")
    res = t("races-race-results")
    spr = t("races-sprint-race-results")
    drivers = t("drivers").set_index("id")
    cons = t("constructors").set_index("id")
    chron = t("constructors-chronology")
    countries = t("countries").set_index("id")
    emf = t("engine-manufacturers").set_index("id")
    engines = t("engines").set_index("id")
    see = t("seasons-entrants-engines")
    sds = t("seasons-driver-standings")
    scs = t("seasons-constructor-standings")
    fam = t("drivers-family-relationships")

    races["gpName"] = races.grandPrixId.map(gp["name"])
    rinfo = races.set_index("id")[["date", "grandPrixId", "gpName"]]
    res = res.join(rinfo, on="raceId")
    res["indy"] = res.grandPrixId.eq("indianapolis")
    res["started"] = ~res.positionText.isin(["DNQ", "DNPQ", "DNS", "DNP", "EX"])

    def a2(cid):
        return countries.alpha2Code.get(cid) if isinstance(cid, str) else None

    # ---- lineages from F1DB chronology --------------------------------------
    spans = defaultdict(list)  # constructorId -> [(y0, y1, lineageKey)]
    for parent, g in chron.groupby("parentConstructorId"):
        g = g.sort_values("positionDisplayOrder")
        key = g.constructorId.iloc[-1]  # current / last identity names the lineage
        for _, r in g.iterrows():
            span = (int(r.yearFrom), int(r.yearTo) if pd.notna(r.yearTo) else 9999, key)
            if span not in spans[r.constructorId]:
                spans[r.constructorId].append(span)

    indy_share = res.groupby("constructorId").indy.mean()
    indy_only = set(indy_share[indy_share > 0.9].index)

    def lineage(cid, year):
        if cid in indy_only:
            return "indy"
        for y0, y1, key in spans.get(cid, []):
            if y0 <= year <= y1:
                return key
        # a year in a gap of the chronology (Sauber 2010, between BMW Sauber and Sauber) stays in the lineage
        # whose spans surround it
        inside = {key for _, _, key in spans.get(cid, [])
                  if min(y0 for y0, _, k in spans[cid] if k == key) <= year <= max(y1 for _, y1, k in spans[cid] if k == key)}
        if len(inside) == 1:
            return inside.pop()
        if cid in spans:  # same name, different era (e.g. Renault 1977-85)
            first = min(s[0] for s in spans[cid])
            return f"{cid}~early" if year < first else f"{cid}~late"
        return cid

    res["lin"] = [lineage(c, y) for c, y in zip(res.constructorId, res.year)]

    # ---- drivers ------------------------------------------------------------
    photos = json.loads((IMAGE_CREDITS / "driver-portraits.json").read_text())
    photos = {k: v for k, v in photos.items() if (DRIVER_IMAGES / f"{k}.jpg").exists()}
    used = sorted(res.driverId.unique())
    didx = {d: i for i, d in enumerate(used)}
    heads = json.loads((IMAGE_CREDITS / "official-driver-portraits.json").read_text())
    D = []
    for d in used:
        m = drivers.loc[d]
        photo = photos.get(d, {})
        D.append([
            m["name"], m.abbreviation, a2(m.nationalityCountryId), a2(m.secondNationalityCountryId),
            m.dateOfBirth if isinstance(m.dateOfBirth, str) else "",
            m.dateOfDeath if isinstance(m.dateOfDeath, str) else "",
            int(m.permanentNumber) if pd.notna(m.permanentNumber) else None,
            m.placeOfBirth if isinstance(m.placeOfBirth, str) else "", d,
            photo.get("file") or (1 if (DRIVER_IMAGES / f"{d}.jpg").exists() else None),
            a2(m.countryOfBirthCountryId),
            # official formula1.com portrait (in that season's team kit): the season it was taken
            (heads.get(d) or {}).get("year") if (DRIVER_IMAGES / f"{d}.webp").exists() else None,
        ])
        if photo.get("source") and photo.get("page"):
            D[-1].append([photo["source"], photo["page"]])
    family = defaultdict(list)
    for _, r in fam.iterrows():
        if r.parentDriverId in didx and r.driverId in didx:
            family[didx[r.parentDriverId]].append([didx[r.driverId], r.type])

    pos = defaultdict(dict)
    for _, r in sds.iterrows():
        if r.driverId in didx:
            pos[didx[r.driverId]][int(r.year)] = [r.positionText, float(r.points)]

    # ---- seasons ------------------------------------------------------------
    eng_spec = see.join(engines[["capacity", "configuration", "aspiration"]], on="engineId")
    eng_spec = eng_spec[~eng_spec.constructorId.isin(indy_only)]
    asp_name = {"NATURALLY_ASPIRATED": "", "SUPERCHARGED": " supercharged", "TURBOCHARGED": " turbo",
                "TURBOCHARGED_HYBRID": " turbo hybrid"}

    Y = {}
    done = races[races.id.isin(res.raceId)].groupby("year")["round"].max()
    total = races.groupby("year")["round"].max()
    for y in sorted(races.year.unique()):
        y = int(y)
        w = sds[(sds.year == y) & (sds.championshipWon == True)]  # noqa: E712
        c = scs[(scs.year == y) & (scs.championshipWon == True)]  # noqa: E712
        lead = sds[(sds.year == y) & (sds.positionNumber == 1)]
        es = eng_spec[eng_spec.year == y].dropna(subset=["capacity"])
        specs = Counter(f"{r.capacity:.1f} L {r.configuration}{asp_name.get(r.aspiration, '')}" for r in es.itertuples())
        asp = Counter(r.aspiration for r in es.itertuples())
        Y[y] = {
            "wdc": didx.get(w.driverId.iloc[0]) if len(w) else None,
            "leader": didx.get(lead.driverId.iloc[0]) if len(lead) else None,
            "wcc": c.constructorId.iloc[0] if len(c) else None,
            "wccEng": c.engineManufacturerId.iloc[0] if len(c) else None,
            "wccLin": lineage(c.constructorId.iloc[0], y) if len(c) else None,
            "done": int(done.get(y, 0)), "total": int(total[y]),
            "spec": specs.most_common(1)[0][0] if specs else None,
            "specs": specs.most_common(4),
            "turbo": round((asp.get("TURBOCHARGED", 0) + asp.get("TURBOCHARGED_HYBRID", 0)) / max(1, sum(asp.values())), 2),
        }

    # ---- calendar (winners, poles, fastest laps) and full constructors' table ----
    circ = t("circuits").set_index("id")
    fl = t("races-fastest-laps")
    # drivers who share the fastest time are all listed (e.g. seven at the 1954 British GP)
    fl1 = fl[fl.positionNumber == 1].groupby("raceId").driverId.apply(lambda ds: list(dict.fromkeys(ds)))
    win = res[res.positionNumber == 1].groupby("raceId")
    pole = res[res.polePosition == True].groupby("raceId").driverId.first()  # noqa: E712
    ran = set(res.raceId)
    # circuit drawings (MIT, f1-circuits-svg) are matched by circuit and season, since their layout numbering
    # can differ from F1DB's; a season after the set's last update keeps the latest drawing
    lay_src = json.loads(CIRCUIT_LAYOUTS.read_text())["circuits"]

    def seasons(spec):
        out = set()
        for part in spec.split(","):
            a, _, b = part.strip().partition("-")
            out.update(range(int(a), int(b or a) + 1))
        return out

    def layout_for(cid, year):
        ls = [l for l in lay_src.get(CIRCUIT_ALIAS.get(cid, cid), {}).get("layouts", []) if l["d"]]
        if not ls:
            return None
        hit = [l for l in ls if year in seasons(l["seasons"])]
        return (hit or [min(ls, key=lambda l: min(abs(year - x) for x in seasons(l["seasons"])))])[0]["id"]

    used_layouts = set()
    for r in races.sort_values(["year", "round"]).itertuples():
        y = int(r.year)
        w = win.get_group(r.id) if r.id in win.groups else None
        Y[y].setdefault("races", []).append([
            int(r.round), r.gpName, a2(gp.countryId.get(r.grandPrixId)), r.date,
            circ["name"].get(r.circuitId, ""),
            [didx[d] for d in w.driverId] if w is not None else [],
            list(dict.fromkeys(w.constructorId)) if w is not None else [],
            didx.get(pole.get(r.id)), (lambda f: None if not f else didx[f[0]] if len(f) == 1 else [didx[d] for d in f])(fl1.get(r.id)), r.id in ran,
            r.grandPrixId, r.circuitId, layout_for(r.circuitId, y),
            int(r.laps) if pd.notna(r.laps) else None, float(r.distance) if pd.notna(r.distance) else None,
        ])
    used_layouts = {row[12] for yy in Y.values() for row in yy.get("races", []) if row[12]}
    # each circuit is turned to match the official Formula 1 track map (sources/circuit-layouts/orientation.json)
    turn = {k: v["rotate"] % 360 for k, v in json.loads(CIRCUIT_ORIENTATION.read_text())["circuits"].items()}
    if unknown := set(turn) - set(lay_src):
        raise SystemExit(f"orientation.json names circuits without drawings: {sorted(unknown)}")
    paths = {l["id"]: [l["d"], turned_view_box(l["d"], turn.get(k, 0))] + ([turn[k]] if turn.get(k) else [])
             for k, c in lay_src.items() for l in c["layouts"] if l["id"] in used_layouts}
    LAYOUTS_OUT.write_text("/* Circuit drawings: f1-circuits-svg by ROY Jules, MIT licence, "
                           "https://github.com/MisterSix2295/f1-circuits-svg; Madring: Wikimedia Commons, CC0 */\nwindow.F1L=" +
                           json.dumps(paths, separators=(",", ":")) + ";\n")
    # Grands Prix and circuits: names, places and every layout (length, turns) raced on
    last_off = races.sort_values(["year", "round"]).groupby("grandPrixId").officialName.last()
    GP = {k: [g["name"], g.fullName, a2(g.countryId), last_off.get(k)] for k, g in gp.iterrows() if k in set(races.grandPrixId)}
    CI = {k: [c["name"], c.fullName, c.type, c.direction, c.placeName, a2(c.countryId), c.latitude, c.longitude]
          for k, c in circ.iterrows() if k in set(races.circuitId)}
    # each race's F1DB layout: length and turns (the drawing above is matched separately)
    LY = {}
    for r in races.itertuples():
        LY.setdefault(r.circuitId, {}).setdefault(r.circuitLayoutId, [float(r.courseLength) if pd.notna(r.courseLength) else None,
                                                                         int(r.turns) if pd.notna(r.turns) else None, []])[2].append(int(r.year))
    for y, g in scs.groupby("year"):
        Y[int(y)]["cs"] = [[r.constructorId, r.engineManufacturerId, r.positionText, float(r.points)]
                           for r in g.sort_values("positionDisplayOrder").itertuples()]

    # ---- lineage cells ------------------------------------------------------
    sp = spr.groupby(["year", "driverId", "constructorId"]).points.sum()
    res["win"] = res.positionNumber.eq(1)
    res["pod"] = res.positionNumber.le(3)
    lanes = {}
    for (lin, y), g in res.groupby(["lin", "year"], sort=False):
        y = int(y)
        segs = []
        for cid, gg in sorted(g.groupby("constructorId"), key=lambda kv: kv[1].date.min()):
            em = gg.engineManufacturerId.value_counts()
            tm = gg.tyreManufacturerId.value_counts()
            segs.append([cid, [[e, int(n)] for e, n in em.items()], [[x, int(n)] for x, n in tm.items()]])
        rows = []
        for did, gg in g.groupby("driverId"):
            nums = Counter(str(n) for n in gg.driverNumber.dropna())
            pts = float(gg.points.fillna(0).sum()) + sum(sp.get((y, did, c), 0) for c in gg.constructorId.unique())
            best = gg.positionNumber.min()
            rows.append([
                didx[did], gg.loc[gg.started, "raceId"].nunique(), int(gg.win.sum()), int(gg.pod.sum()), round(pts, 1),
                int(best) if pd.notna(best) else None, nums.most_common(1)[0][0] if nums else None,
                gg.date.min(), gg.constructorId.value_counts().index[0],
            ])
        rows.sort(key=lambda r: (-r[1], -r[4], r[7]))
        lanes.setdefault(lin, {})[y] = {"s": segs, "d": rows, "w": Y[y]["wcc"] in {s[0] for s in segs}}

    # ---- seats: drivers of one entry who never raced in the same round share a car ----
    sed = t("seasons-entrants-drivers")
    # a test-driver row still counts when the driver also raced for the entry (F1DB flags Colapinto, Williams 2024,
    # as a test driver); a regular row for the same driver wins
    sed = sed[~(sed.testDriver.eq(True) & sed.duplicated(["year", "entrantId", "constructorId", "driverId"], keep=False))]
    raced_rounds = {}
    for r in res[["year", "round", "constructorId", "driverId"]].itertuples(index=False):
        raced_rounds.setdefault((int(r.year), r.constructorId, r.driverId), set()).add(int(r.round))

    def round_ranges(rounds):
        out = []
        for n in rounds:
            if out and n == out[-1][1] + 1:
                out[-1][1] = n
            else:
                out.append([n, n])
        return ", ".join(f"{a}-{b}" if a != b else str(a) for a, b in out)
    # Rows are grouped by entrant, except from 1981 (one entrant, two cars per team) when all rows of a team's season
    # form one group, so a change of entrant (Force India to Racing Point, 2018) or of engine keeps the same two cars.
    groups = {}
    for r in sed.itertuples():
        y = int(r.year)
        lin = lineage(r.constructorId, y)
        groups.setdefault((y, lin) if y >= 1981 else (y, lin, r.entrantId), []).append(r)
    for key, rows in groups.items():
        y, lin = key[0], key[1]
        cell = lanes.get(lin, {}).get(y)
        if not cell:
            continue
        present = {r[0] for r in cell["d"]}
        rounds_of = {}
        for r in rows:
            if r.driverId in didx and didx[r.driverId] in present:
                # the rounds the driver is in the race results for: entry lists also hold rounds a driver missed
                # (Sainz, Saudi Arabia 2024) and test drivers' practice outings
                rounds = set(raced_rounds.get((y, r.constructorId, r.driverId), set()))
                if not rounds:
                    rounds = {int(x) for x in str(r.rounds).split(";") if x.strip().isdigit()}
                if rounds:  # one driver may have several rows (two entrants or engines): merge them
                    rounds_of.setdefault(didx[r.driverId], set()).update(rounds)
        # Full-season drivers take a car first; a stand-in then joins the car whose rounds his do not overlap, even when
        # the regular driver comes back afterwards. A driver who switched cars mid-season is split into runs of
        # consecutive rounds when that avoids an extra car.
        seats = []  # [occupied rounds, [(rounds, driver)]]
        def fits(rounds):
            return next((s for s in seats if not (s[0] & rounds)), None)
        for d, rounds in sorted(rounds_of.items(), key=lambda x: (-len(x[1]), min(x[1]))):
            seat = fits(rounds)
            if seat is None and seats:
                runs = [set(range(a, b + 1)) & rounds for a, b in
                        ((int(x.split("-")[0]), int(x.split("-")[-1])) for x in round_ranges(sorted(rounds)).split(", "))]
                if len(runs) > 1 and all(fits(run) for run in runs):
                    for run in runs:
                        s = fits(run); s[0].update(run); s[1].append((run, d))
                    continue
            if seat is None:
                seat = [set(), []]; seats.append(seat)
            seat[0].update(rounds); seat[1].append((rounds, d))
        cell.setdefault("st", []).extend(
            [[[d, round_ranges(sorted(rs))] for rs, d in sorted(members, key=lambda m: min(m[0]))] for _, members in seats])
    for cells in lanes.values():
        for y, cell in cells.items():
            st = cell.setdefault("st", [])
            seated = {d for seat in st for d, _ in seat}
            st.extend([[[r[0], ""]] for r in cell["d"] if r[0] not in seated])
            starts = {r[0]: r[1] for r in cell["d"]}
            st.sort(key=lambda seat: -sum(starts.get(d, 0) for d, _ in seat))

    L = []
    for lin, cells in lanes.items():
        ys = sorted(cells)
        base = lin.split("~")[0]
        title = "Indianapolis 500 specials" if lin == "indy" else cons.loc[base, "name"]
        if "~" in lin:
            title = f"{title} ({ys[0]}–{ys[-1]})" if ys[0] != ys[-1] else f"{title} ({ys[0]})"
        chain = []
        for y in ys:
            for s in cells[y]["s"]:
                if not chain or chain[-1] != s[0]:
                    if s[0] not in chain[-1:]:
                        chain.append(s[0])
        L.append({
            "k": lin, "t": title, "y0": ys[0], "y1": ys[-1],
            "n": int(sum(sum(r[1] for r in c["d"]) for c in cells.values())),
            "chain": chain, "c": {str(y): cells[y] for y in ys},
        })

    # tyre suppliers: teams (lineages) per supplier per season
    for y, g in res[~res.lin.eq("indy")].groupby("year"):
        main_tyre = g.groupby("lin").tyreManufacturerId.agg(lambda s: s.value_counts().index[0] if s.notna().any() else None)
        Y[int(y)]["tyres"] = [[k, int(v)] for k, v in main_tyre.value_counts().items()]
    tmf = t("tyre-manufacturers").set_index("id")
    T = {k: [tmf.loc[k, "name"], a2(tmf.loc[k, "countryId"]), TYRE_COLORS.get(k), 1 if (IMAGES / "tyre-logos" / f"{k}.png").exists() else 0] for k in res.tyreManufacturerId.dropna().unique()}

    # One start per driver and race, even when a driver shared more than one car.
    # Keep the best result and the qualifying position from whichever entry records it.
    starts = res[res.started].sort_values(["year", "round", "positionDisplayOrder"])
    rr = (
        starts.assign(
            finish=starts.positionNumber.fillna(starts.positionDisplayOrder),
            classified=starts.positionNumber.notna(),
        )
        .groupby(["year", "round", "driverId"], sort=False, as_index=False)
        .agg(finish=("finish", "first"), qualifying=("qualificationPositionNumber", "min"),
             classified=("classified", "first"))
    )
    RR = defaultdict(list)
    for r in rr.itertuples():
        RR[didx[r.driverId]] += [int(r.year) * 100 + int(r.round), int(r.finish),
                                 int(r.qualifying) if pd.notna(r.qualifying) else 0, int(r.classified)]
    TOT = {}
    for d in used:
        m = drivers.loc[d]
        TOT[didx[d]] = [int(m.totalPolePositions), int(m.totalFastestLaps), int(m.totalGrandSlams),
                        int(m.totalDriverOfTheDay), int(m.totalRaceEntries), int(m.totalRaceStarts)]

    bases = json.loads((SOURCES / "team_bases.json").read_text())
    C = {}
    used_c = set(res.constructorId)
    for cid in used_c:
        m = cons.loc[cid]
        C[cid] = [m["name"], a2(m.countryId), m.fullName if isinstance(m.fullName, str) else m["name"], COLORS.get(cid),
                  1
                  if (TEAM_LOGOS / f"{cid}.png").exists() else 0,
                  # one place, or [place, from, to] per period so each name in a lineage shows the base of its own years
                  [[b["place"], b["from"], b["to"]] for b in (bases.get(cid) or {})["bases"]] if (bases.get(cid) or {}).get("bases")
                  else (bases.get(cid) or {}).get("base")]
    E = {}
    for eid in set(res.engineManufacturerId.dropna()):
        m = emf.loc[eid]
        E[eid] = [m["name"], a2(m.countryId), ENGINE_COLORS.get(eid), 1 if (IMAGES / "engine-logos" / f"{eid}.png").exists() else 0]
    CN = {r.alpha2Code: r.name for r in countries.itertuples() if isinstance(r.alpha2Code, str)}

    # ---- events -------------------------------------------------------------
    norm = lambda s: re.sub(r"[^a-z]", "", s.lower())  # noqa: E731
    byname = {}
    for d in used:
        byname.setdefault(norm(drivers.loc[d, "name"]), d)
        byname.setdefault(norm(drivers.loc[d, "fullName"]), d)
    fat = wiki_fatalities()
    years_of = res.groupby("driverId").year.agg(["min", "max"])
    for f in fat:
        d = byname.get(norm(f["name"]))
        if d is None:  # same surname, raced in F1 within a year of the accident
            sur = norm(f["name"].split()[-1])
            cand = [x for x in used if norm(drivers.loc[x, "lastName"]) == sur
                    and years_of.loc[x, "min"] - 1 <= f["y"] <= years_of.loc[x, "max"] + 1]
            d = cand[0] if len(cand) == 1 else None
        f["d"] = didx.get(d) if d else None
    what = {(w["name"], w["date"]): w["what"] for w in history_notes.get("fatal_what", [])}  # reviewed one-line account of each accident
    for f in fat:
        if (f["name"], f["date"]) in what:
            f["what"] = what[(f["name"], f["date"])]
    track_staff = history_notes.get("track_staff_accidents", [])
    fat.extend({**entry, "kind": "championship", "d": None} for entry in track_staff)
    fat.sort(key=lambda entry: entry["date"])
    outside = {(name, date) for name, date, _ in history_notes["fatal_outside_f1"]["list"]}
    for f in fat:
        if (f["name"], f["date"]) in outside:
            f["outside"] = True
    if missing := outside - {(f["name"], f["date"]) for f in fat if f.get("outside")}:
        raise SystemExit(f"fatal_outside_f1 entries not in the fatalities list: {sorted(missing)}")

    stories = history_notes["race_stories"]
    story_titles = {story["t"] for story in stories}
    con = [event for event in wiki_controversies(history_notes["events"]) if event["t"] not in story_titles]
    # an event named after a Grand Prix, or tied to a race, takes that race's date, name and circuit
    race_by_title = {f"{int(r.year)} {gp.fullName.get(r.grandPrixId)}": r for r in races.itertuples()}
    race_by_id = {int(r.id): r for r in races.itertuples()}
    for event in con + stories + fat:
        r = race_by_id.get(event.get("raceId")) or race_by_title.get(event.get("t")) or race_by_title.get(f"{event['y']} {event.get('event')}")
        if r is None:
            continue
        event.setdefault("date", r.date)
        event["gp"] = gp.fullName.get(r.grandPrixId)
        event["ci"] = r.circuitId
    team_archive = json.loads((IMAGE_CREDITS / "team-archive-photos.json").read_text())

    last = races[races.id.isin(res.raceId)].sort_values("date").iloc[-1]
    latest_number_rows = res.dropna(subset=["driverNumber"]).sort_values(
        ["year", "round", "positionDisplayOrder"]
    ).drop_duplicates("driverId", keep="last")
    latest_numbers = {
        didx[row.driverId]: [str(row.driverNumber), int(row.year)]
        for row in latest_number_rows.itertuples()
    }
    eras = wiki_eras()
    eras_out = with_era_notes(eras + wiki_engine_eras(max(e["y1"] for e in eras)), history_notes.get("era_notes", {}))
    out = {
        "D": D, "W": [i for i, d in enumerate(used) if drivers.loc[d].gender == "FEMALE"], "C": C, "E": E, "T": T, "GP": GP, "CI": CI, "LY": LY, "CNOTE": {k: v for k, v in json.loads((SOURCES / "circuit_notes.json").read_text(encoding="utf-8")).items() if not k.startswith("_")}, "RR": {str(k): v for k, v in RR.items()}, "TOT": {str(k): v for k, v in TOT.items()}, "CN": CN, "P": {str(k): v for k, v in pos.items()}, "Y": Y, "L": L,
        "family": {str(k): v for k, v in family.items()}, "latestNumbers": latest_numbers,
        "fatal": fat, "contro": con, "stories": stories, "teamArchive": team_archive, "staff": team_staff(D, {l["k"] for l in L}), "points": wiki_points(),
        "eras": [{**e, "y1": min(e["y1"], max(Y))} for e in eras_out],  # an era never runs past the last season
        "regs": wiki_season_regs(history_notes["regulations"]), "intro": wiki_season_intros() | {y: v for y, v in history_notes.get("season_intros", {}).items() if not y.startswith("_")}, "nick": nickname_origins(),
        "meta": {
            "lastRace": f"{int(last.year)} {last.gpName} (round {int(last['round'])})", "lastDate": last.date,
            "f1db": f1db_release(),
            "built": pd.Timestamp.now().strftime("%Y-%m-%d"),
        },
    }
    OUT.write_text("window.F1=" + json.dumps(out, separators=(",", ":"), ensure_ascii=False, default=str) + ";\n")
    print(f"wrote {OUT.name} ({OUT.stat().st_size / 1e6:.2f} MB): {len(D)} drivers, {len(L)} lanes, "
          f"{len(fat)} fatalities ({sum(f['d'] is not None for f in fat)} matched), {len(con)} controversies")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=ROOT / "data")
    args = parser.parse_args()
    F1DB = args.data_dir / "f1db"
    WIKI = args.data_dir / "wiki"
    main()
