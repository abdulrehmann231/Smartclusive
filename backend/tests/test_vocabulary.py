import json
import os

import pytest

from app import create_app
from smartclusive.dictionary import get_dictionary
from smartclusive.images import fingerspelling_for

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


@pytest.fixture
def client():
    app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:"})
    with app.app_context():
        from smartclusive.models import db
        db.create_all()
        yield app.test_client()


def _headers(client):
    r = client.post("/api/auth/register",
                    json={"name": "Vocab Student", "email": "vocab@example.com", "password": "secret123"})
    return {"Authorization": f"Bearer {r.get_json()['token']}"}


def test_every_word_has_a_category_and_picture():
    d = get_dictionary()
    ids = {c["id"] for c in d.categories}
    assert {"public-places", "public-signs", "school-things", "school-instructions", "school-environment"} <= ids
    for c in d.categories:
        assert c["count"] == len(d.in_category(c["id"]))
    assert len(d.all()) >= 500
    for w in d.all():
        assert w["category"] in ids
        assert w["emoji"]
        assert fingerspelling_for(w["english"])["word"]
    assert len({w["english"].lower() for w in d.all()}) == len(d.all())
    assert len({w["id"] for w in d.all()}) == len(d.all())


def test_app_copy_matches_backend():
    with open(os.path.join(ROOT, "frontend", "src", "data", "vocabulary.json"), encoding="utf-8") as f:
        app = json.load(f)
    d = get_dictionary()
    assert [w["english"] for w in app["words"]] == [w["english"] for w in d.all()]
    assert [c["id"] for c in app["categories"]] == [c["id"] for c in d.categories]


def test_fingerspelling_drops_accents():
    assert fingerspelling_for("café")["word"] == "CAFE"
    assert fingerspelling_for("Do you understand?")["word"] == "DOYOUUNDERSTAND"


def test_categories_endpoint(client):
    r = client.get("/api/categories")
    assert r.status_code == 200
    assert any(c["id"] == "school-things" for c in r.get_json()["categories"])


def test_card_from_a_category(client):
    h = _headers(client)
    for _ in range(5):
        r = client.get("/api/cards/next?category=public-signs", headers=h)
        assert r.status_code == 200
        card = r.get_json()
        assert card["category"] == "public-signs"
        assert len(card["options"]) == 4
        assert len({o["english"].lower() for o in card["options"]}) == 4
        for o in card["options"]:
            assert o["emoji"]
            assert get_dictionary().by_english(o["english"])["category"] == "public-signs"


def test_unknown_category(client):
    r = client.get("/api/cards/next?category=nope", headers=_headers(client))
    assert r.status_code == 404


def test_card_for_a_chosen_word_and_shared_meaning(client):
    h = _headers(client)
    # "Masuk" means both Entrance and Go inside: the card id decides which one is right.
    r = client.get("/api/cards/next?word=Go inside", headers=h)
    card = r.get_json()
    assert card["indonesian"] == "Masuk"
    r = client.post("/api/cards/guess", headers=h,
                    json={"indonesian": "Masuk", "wordId": card["wordId"], "optionId": "opt-Go inside"})
    data = r.get_json()
    assert data["correct"] is True
    assert data["fingerspelling"]["word"] == "GOINSIDE"


def test_small_category_still_has_four_options(client):
    h = _headers(client)
    card = client.get("/api/cards/next?category=starter", headers=h).get_json()
    assert len(card["options"]) == 4
