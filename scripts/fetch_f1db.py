"""Download a pinned F1DB CSV release, verify it and record where it came from.

    python scripts/fetch_f1db.py v2026.23.0 [--data-dir data]

The archive's SHA-256 is checked against the release's checksums_sha256.txt. The CSVs are
unpacked into <data-dir>/f1db/ next to release.json, which the site builder reads to label the data.
"""

import argparse
import hashlib
import io
import json
import urllib.request
import zipfile
from pathlib import Path

BASE = "https://github.com/f1db/f1db/releases/download"
ASSET = "f1db-csv.zip"


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "f1db-fetch"}), timeout=120) as r:
        return r.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("tag", help="F1DB release tag, e.g. v2026.23.0")
    ap.add_argument("--data-dir", type=Path, default=Path(__file__).resolve().parent.parent / "data")
    args = ap.parse_args()

    sums = {line.split()[1]: line.split()[0] for line in get(f"{BASE}/{args.tag}/checksums_sha256.txt").decode().splitlines() if line.strip()}
    blob = get(f"{BASE}/{args.tag}/{ASSET}")
    digest = hashlib.sha256(blob).hexdigest()
    if sums.get(ASSET) != digest:
        raise SystemExit(f"{ASSET}: SHA-256 {digest} does not match the release checksum {sums.get(ASSET)}")

    out = args.data_dir / "f1db"
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("f1db-*.csv"):
        old.unlink()
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        z.extractall(out)
    (out / "release.json").write_text(json.dumps({"tag": args.tag, "asset": ASSET, "sha256": digest}, indent=2) + "\n")
    print(f"F1DB {args.tag}: {len(list(out.glob('f1db-*.csv')))} CSV files in {out}, sha256 {digest[:12]}")


if __name__ == "__main__":
    main()
