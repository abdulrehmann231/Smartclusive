"""Build the word bank from the vocabulary spreadsheet.

    python scripts/build_vocabulary.py [path/to/SmartClusive-Vocabulary-EN-ID.xlsx]

Reads the chosen words of each category sheet (No. | English | Bahasa Indonesia)
and writes:
  - backend/data/dictionary.json   every word, with its category and picture
  - backend/data/categories.json   the category list
  - frontend/src/data/vocabulary.json   the same data, bundled with the app

Only the standard library is used, so it runs without the backend's packages.
"""

import json
import os
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

sys.path.insert(0, os.path.dirname(__file__))
from vocabulary_emoji import EMOJI  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DEFAULT_XLSX = os.path.join(ROOT, "backend", "data", "vocabulary", "SmartClusive-Vocabulary-EN-ID.xlsx")
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}

# Only these topics are used, with 25 everyday words each (chosen from the sheet).
CATEGORIES = [
    {"id": "public-places", "sheet": "Public Places", "english": "Public Places", "indonesian": "Tempat Umum",
     "emoji": "🏙️", "hue": 205},
    {"id": "public-signs", "sheet": "Public Signs", "english": "Public Signs",
     "indonesian": "Rambu & Petunjuk Umum", "emoji": "🪧", "hue": 25},
]

WORDS_PER_CATEGORY = 25
CHOSEN = {
    "public-places": [
        "hospital", "clinic", "pharmacy", "police station", "fire station", "post office", "bank", "ATM",
        "mosque", "church", "market", "supermarket", "shop", "restaurant", "café", "bus stop", "airport",
        "harbor", "parking lot", "library", "museum", "park", "beach", "hotel", "school",
    ],
    "public-signs": [
        "Entrance", "Exit", "Emergency exit", "Push", "Pull", "Open", "Closed", "No smoking", "No entry",
        "No parking", "Danger", "Warning", "Wet floor", "Fire", "Emergency", "First aid", "Restroom", "Men",
        "Women", "Stop", "Turn left", "Turn right", "Information", "Cashier", "Trash can",
    ],
}


def read_sheets(path: str) -> dict:
    """{sheet name: [[cell, ...], ...]} for a plain .xlsx file."""
    with zipfile.ZipFile(path) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS):
                shared.append("".join(t.text or "" for t in si.iter("{%s}t" % NS["m"])))
        rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        out = {}
        for sheet in ET.fromstring(z.read("xl/workbook.xml")).iter("{%s}sheet" % NS["m"]):
            target = rels[sheet.get("{%s}id" % NS["r"])].lstrip("/")
            target = target if target.startswith("xl/") else "xl/" + target
            rows = []
            for row in ET.fromstring(z.read(target)).iter("{%s}row" % NS["m"]):
                cells = []
                for c in row.findall("m:c", NS):
                    v = c.find("m:v", NS)
                    if c.get("t") == "s" and v is not None:
                        cells.append(shared[int(v.text)])
                    elif v is not None:
                        cells.append(v.text or "")
                    else:
                        cells.append("".join(t.text or "" for t in c.iter("{%s}t" % NS["m"])))
                rows.append([x.strip() for x in cells])
            out[sheet.get("name")] = rows
    return out


def spelled(english: str) -> str:
    plain = unicodedata.normalize("NFKD", english).encode("ascii", "ignore").decode()
    return "".join(ch for ch in plain.upper() if ch.isalnum())


def build(xlsx: str) -> tuple:
    sheets = read_sheets(xlsx)
    words, seen = [], set()

    def add(category: dict, english: str, indonesian: str, emoji: str):
        key = english.lower()
        if key in seen:
            raise SystemExit(f"duplicate English word: {english!r}")
        if not spelled(english):
            raise SystemExit(f"cannot fingerspell {english!r}")
        seen.add(key)
        n = len(words) + 1
        word = {
            "id": f"w{n:03d}",
            "category": category["id"],
            "english": english,
            "indonesian": indonesian,
            "emoji": emoji,
            # Neighbouring words get slightly different tints of the category colour.
            "hue": (category["hue"] + (n * 37) % 50 - 25) % 360,
        }
        words.append(word)

    for category in CATEGORIES:
        rows = sheets.get(category["sheet"])
        if not rows:
            raise SystemExit(f"sheet {category['sheet']!r} missing from {xlsx}")
        sheet = {row[1].lower(): row for row in rows[1:] if len(row) >= 3 and row[1] and row[2]}
        chosen = CHOSEN[category["id"]]
        if len(chosen) != WORDS_PER_CATEGORY:
            raise SystemExit(f"{category['id']}: {len(chosen)} words chosen, expected {WORDS_PER_CATEGORY}")
        missing = [e for e in chosen if e.lower() not in sheet]
        if missing:
            raise SystemExit(f"{missing} are not in sheet {category['sheet']!r}")
        no_pic = [e for e in chosen if not EMOJI.get(e.lower())]
        if no_pic:
            raise SystemExit(f"no picture for {no_pic} — add them to scripts/vocabulary_emoji.py")
        for e in chosen:
            row = sheet[e.lower()]
            add(category, row[1], row[2], EMOJI[e.lower()])

    categories = [
        {k: c[k] for k in ("id", "english", "indonesian", "emoji", "hue")}
        | {"count": sum(1 for w in words if w["category"] == c["id"])}
        for c in CATEGORIES
    ]
    return categories, words


def _rows(items: list) -> str:
    """A JSON list with one object per line: compact, and easy to diff."""
    return "[\n" + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in items) + "\n]"


def write_json(path: str, data) -> None:
    if isinstance(data, list):
        text = _rows(data)
    else:
        text = "{\n" + ",\n".join(f'"{k}": {_rows(v)}' for k, v in data.items()) + "\n}"
    json.loads(text)  # sanity check
    with open(path, "w", encoding="utf-8") as f:
        f.write(text + "\n")


def main() -> None:
    xlsx = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_XLSX
    categories, words = build(xlsx)
    write_json(os.path.join(ROOT, "backend", "data", "dictionary.json"), words)
    write_json(os.path.join(ROOT, "backend", "data", "categories.json"), categories)
    app_words = [{k: w[k] for k in ("id", "category", "english", "indonesian", "emoji", "hue")} for w in words]
    write_json(os.path.join(ROOT, "frontend", "src", "data", "vocabulary.json"),
               {"categories": categories, "words": app_words})
    for c in categories:
        print(f"{c['emoji']}  {c['english']:<22} {c['count']} words")
    print(f"{len(words)} words in total")


if __name__ == "__main__":
    main()
