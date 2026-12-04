# F1 History Map

[Open the interactive map](https://niwkvi.github.io/f1-history-map/)

Explore Formula 1 from 1950 to 2026. Follow teams through their name changes and drivers through their transfers, compare careers, and browse seasons and historical events. The results snapshot ends at the 2026 Qatar Grand Prix.

## Run locally

The site runs in the browser and needs no server-side application or account.

```sh
python3 -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000).

## Project structure

- [docs/](docs/) is the GitHub Pages site. Its [assets](docs/assets/) are grouped into `data`, `fonts`, `images`, `scripts`, and `styles`. [Driver portraits](docs/assets/images/drivers/) and [team logos](docs/assets/images/team-logos/) have their own directories.
- [scripts/](scripts/) contains the data builder and the Wikipedia fetcher.
- [sources/](sources/) contains reviewed historical notes, nickname origins, team base records, and [image credit manifests](sources/image-credits/).

## Rebuild the data

The published data is checked in. To regenerate it, use Python 3.12 or later and the pinned F1DB CSV archive.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
mkdir -p data/f1db
curl -fL https://github.com/f1db/f1db/releases/download/v2026.22.0/f1db-csv.zip -o data/f1db.zip
unzip -o data/f1db.zip -d data/f1db
python scripts/fetch_wiki.py
python scripts/build_history_map.py
```

Wikipedia pages can change between builds. To reuse downloaded inputs, run the builder with `--data-dir /path/to/data`, where the directory contains `f1db/` and `wiki/`.

## Sources and credits

- **Race data.** [F1DB v2026.22.0](https://github.com/f1db/f1db/releases/tag/v2026.22.0) supplies results, standings, entries, driver records and team chronology. The browser dataset transforms the source tables. F1DB is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **History and rules.** [Wikipedia](https://en.wikipedia.org/wiki/History_of_Formula_One) supplies season and regulation excerpts and event listings under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Excerpts may be shortened or reformatted, and the site links to the original articles. The [reviewed notes](sources/history_notes.json) also cite FIA decisions, Formula 1 reports and [Formula 1 Wiki](https://f1.fandom.com/wiki/Formula_1_Wiki). [Nickname origins](sources/nickname_origins.json) and [team bases](sources/team_bases.json) carry their own references.
- **Driver photos.** [Wikimedia Commons](https://commons.wikimedia.org/) via Wikipedia and [Wikidata](https://www.wikidata.org/), [Formula 1](https://www.formula1.com/en/drivers) and its historical archive, [Indianapolis Motor Speedway Museum](https://imsmuseum.org/), and the [Hispano Suiza press archive](https://www.hispanosuizacars.com/).
- **Team marks.** Wikimedia Commons, [Formula 1](https://www.formula1.com/en/teams), [F1Technical](https://www.f1technical.net/), [TheSportsDB](https://www.thesportsdb.com/), [Seeklogo](https://seeklogo.com/), [Worldvectorlogo](https://worldvectorlogo.com/), [British Racing Motors](https://www.britishracingmotors.co.uk/) and [PikPng](https://www.pikpng.com/). Team names and marks belong to their respective rights holders.
- **Typeface.** [Titillium Web](https://github.com/google/fonts/tree/main/ofl/titilliumweb), Accademia di Belle Arti di Urbino, under the [SIL Open Font License 1.1](docs/assets/fonts/OFL.txt).

[Image credits for every photo and logo](IMAGE_CREDITS.md) list the original file or publisher, author and licence where recorded. Images retain their original rights. A credit or source link does not grant a licence for reuse.

F1 History Map is an independent fan project.
