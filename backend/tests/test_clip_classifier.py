import io

import numpy as np
import pytest
from PIL import Image

from smartclusive import clip_classifier as clip
from smartclusive import object_detection as od


class Session:
    def __init__(self, vector):
        self.vector = vector
        self.shape = None

    def run(self, outputs, feeds):
        self.shape = feeds["pixel_values"].shape
        return [np.asarray([self.vector], dtype=np.float32)]


def jpeg():
    buffer = io.BytesIO()
    Image.new("RGB", (320, 200), (120, 60, 30)).save(buffer, "JPEG")
    return buffer.getvalue()


def vector(english):
    items, matrix = clip.load_words()
    return next(matrix[i] for i, item in enumerate(items) if item["english"] == english)


def test_words_are_unique_unit_vectors_with_translations():
    items, matrix = clip.load_words()
    words = [i["english"] for i in items if i["english"]]
    assert len(words) == len(set(words)) == 26
    assert all(i["indonesian"] for i in items if i["english"])
    assert np.linalg.norm(matrix, axis=1) == pytest.approx(np.ones(len(items)), abs=1e-3)


@pytest.mark.parametrize("word", ["pen", "book", "apple"])
def test_matching_vector_ranks_its_word_first(word):
    session = Session(vector(word) * 3)
    guesses = clip.guess_objects(jpeg(), session)
    assert session.shape == (1, 3, 224, 224)
    assert guesses[0]["english"] == word
    assert all(g["english"] for g in guesses)


def test_missing_model_and_bad_images_give_no_guesses(monkeypatch):
    monkeypatch.setattr(clip, "_session", False)
    assert clip.guess_objects(jpeg()) == []
    assert clip.guess_objects(b"not an image", Session(vector("pen"))) == []
    assert clip.rank(np.zeros(512)) == []


def test_preprocess_matches_clip_normalization():
    x = clip.preprocess(np.full((50, 80, 3), 255, dtype=np.uint8))
    assert x.dtype == np.float32
    assert x[0, :, 0, 0] == pytest.approx([(1 - m) / s for m, s in zip(clip.MEAN, clip.STD)], abs=1e-4)


G = {"english": "pen", "indonesian": "pulpen"}
BOX = {"x": 0, "y": 0, "w": 1, "h": 1}


@pytest.mark.parametrize("yolo, score, detected, english", [
    (None, .6, True, "pen"),
    (None, .2, False, None),
    (("toothbrush", .4, BOX), .6, True, "pen"),
    (("toothbrush", .4, BOX), .2, False, None),
    (("book", .9, BOX), .6, True, "book"),
])
def test_detection_policy(monkeypatch, yolo, score, detected, english):
    monkeypatch.setattr(od, "_best_yolo_detection", lambda _: yolo)
    monkeypatch.setattr(od, "guess_objects", lambda _: [{**G, "score": score}])
    result = od.detect_object(b"")
    assert (result["detected"], result.get("english")) == (detected, english)
    assert result["guesses"]


def test_without_clip_yolo_behaves_as_before(monkeypatch):
    monkeypatch.setattr(od, "guess_objects", lambda _: [])
    monkeypatch.setattr(od, "_best_yolo_detection", lambda _: ("book", .4, BOX))
    assert od.detect_object(b"")["english"] == "book"
    monkeypatch.setattr(od, "_best_yolo_detection", lambda _: None)
    assert od.detect_object(b"") == {"detected": False}
