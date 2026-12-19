import json
import os
import random
from typing import Optional

from smartclusive.config import DATA_DIR
from smartclusive.images import fingerspelling_for, word_image

# The word bank is built from the vocabulary spreadsheet by scripts/build_vocabulary.py.


class Dictionary:
    def __init__(self, path: Optional[str] = None, categories_path: Optional[str] = None):
        self.path = path or os.path.join(DATA_DIR, "dictionary.json")
        with open(self.path, "r", encoding="utf-8") as f:
            self.words = json.load(f)
        cpath = categories_path or os.path.join(os.path.dirname(self.path), "categories.json")
        if os.path.exists(cpath):
            with open(cpath, "r", encoding="utf-8") as f:
                self.categories = json.load(f)
        else:
            self.categories = []
        for i, w in enumerate(self.words):
            w.setdefault("id", f"w{i + 1:03d}")
            w.setdefault("category", "starter")
        self._by_english = {w["english"].lower(): w for w in self.words}
        # Several words share an Indonesian meaning ("masuk" is both Entrance and Go inside):
        # the first one wins here, cards are looked up by id instead.
        self._by_indonesian = {}
        for w in self.words:
            self._by_indonesian.setdefault(w["indonesian"].lower(), w)
        self._by_id = {w["id"]: w for w in self.words}

    def all(self) -> list:
        return self.words

    def by_english(self, english: str) -> Optional[dict]:
        return self._by_english.get((english or "").lower())

    def by_indonesian(self, indonesian: str) -> Optional[dict]:
        return self._by_indonesian.get((indonesian or "").lower())

    def by_id(self, word_id: str) -> Optional[dict]:
        return self._by_id.get(word_id or "")

    def in_category(self, category: Optional[str]) -> list:
        if not category:
            return self.words
        return [w for w in self.words if w["category"] == category]

    def pick(self, category: Optional[str] = None, english: Optional[str] = None,
             exclude: Optional[set] = None) -> Optional[dict]:
        """The word for the next card: a chosen word, else a random one, preferring unseen words."""
        if english:
            return self.by_english(english)
        pool = self.in_category(category)
        if not pool:
            return None
        fresh = [w for w in pool if w["english"].lower() not in (exclude or set())]
        return random.choice(fresh or pool)

    def option(self, word: dict) -> dict:
        return {
            "id": f"opt-{word['english']}",
            "english": word["english"],
            "emoji": word["emoji"],
            "image": word_image(word["english"], word["emoji"], word["hue"]),
        }

    def card_options_for(self, correct: dict) -> list:
        """Return exactly four distinct options with one correct answer.

        Wrong answers come from the same category, so they look alike and the card
        teaches more words of the topic the student picked.
        """
        key = correct["english"].lower()
        chosen = []
        for e in correct.get("distractors") or []:
            w = self.by_english(e)
            if w and w["english"].lower() != key and w not in chosen:
                chosen.append(w)
        same = [w for w in self.in_category(correct.get("category"))
                if w["english"].lower() != key and w not in chosen
                and w["indonesian"].lower() != correct["indonesian"].lower()
                and w["emoji"] != correct["emoji"]]
        random.shuffle(same)
        chosen.extend(same[: max(0, 3 - len(chosen))])
        while len(chosen) < 3:
            other = random.choice(self.words)
            if other["english"].lower() != key and other not in chosen:
                chosen.append(other)
        options = [correct] + chosen[:3]
        random.shuffle(options)
        return [self.option(o) for o in options]

    def fingerspelling(self, english: str) -> dict:
        return fingerspelling_for(english)


_dictionary: Optional[Dictionary] = None


def get_dictionary() -> Dictionary:
    global _dictionary
    if _dictionary is None:
        _dictionary = Dictionary()
    return _dictionary
