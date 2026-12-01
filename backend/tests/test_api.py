import base64
import io
import os
import pytest

from PIL import Image

from app import create_app


@pytest.fixture
def client():
    app = create_app(
        {"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:"}
    )
    with app.app_context():
        from smartclusive.models import db
        db.create_all()
        yield app.test_client()


def _png_bytes() -> bytes:
    img = Image.new("RGB", (64, 64), color=(120, 180, 240))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _auth(client, email="test@example.com"):
    r = client.post(
        "/api/auth/register",
        json={"name": "Test Student", "email": email, "password": "secret123"},
    )
    assert r.status_code == 201, r.get_json()
    return r.get_json()["token"]


def test_register_and_login(client):
    r = client.post(
        "/api/auth/register",
        json={"name": "A", "email": "a@example.com", "password": "pw"},
    )
    assert r.status_code == 201
    data = r.get_json()
    assert "token" in data
    assert data["student"]["email"] == "a@example.com"

    # Duplicate email rejected.
    r = client.post(
        "/api/auth/register",
        json={"name": "A", "email": "a@example.com", "password": "pw"},
    )
    assert r.status_code == 409
    assert r.get_json()["error"] == "email_taken"

    # Wrong credentials rejected.
    r = client.post(
        "/api/auth/login", json={"email": "a@example.com", "password": "wrong"}
    )
    assert r.status_code == 401

    r = client.post("/api/auth/login", json={"email": "a@example.com", "password": "pw"})
    assert r.status_code == 200


def test_reset_password(client):
    old_token = _auth(client, email="reset@example.com")

    # Unknown email is rejected.
    r = client.post(
        "/api/auth/reset-password",
        json={"email": "nobody@example.com", "password": "newpass"},
    )
    assert r.status_code == 404
    assert r.get_json()["error"] == "email_not_found"

    r = client.post(
        "/api/auth/reset-password",
        json={"email": "reset@example.com", "password": "newpass"},
    )
    assert r.status_code == 200
    new_token = r.get_json()["token"]

    # The reset invalidates the previous session but signs the student in again.
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {old_token}"}).status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code == 200

    # Only the new password works.
    r = client.post(
        "/api/auth/login", json={"email": "reset@example.com", "password": "secret123"}
    )
    assert r.status_code == 401
    r = client.post(
        "/api/auth/login", json={"email": "reset@example.com", "password": "newpass"}
    )
    assert r.status_code == 200


def test_me_requires_auth(client):
    assert client.get("/api/auth/me").status_code == 401
    token = _auth(client)
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.get_json()["student"]["email"] == "test@example.com"


def test_deck_flow(client):
    token = _auth(client)
    h = {"Authorization": f"Bearer {token}"}

    r = client.get("/api/deck", headers=h)
    assert r.status_code == 200
    assert r.get_json()["words"] == []

    r = client.post(
        "/api/deck",
        headers=h,
        json={"indonesian": "kucing", "english": "cat"},
    )
    assert r.status_code == 200
    assert r.get_json()["added"] is True

    r = client.post(
        "/api/deck",
        headers=h,
        json={"indonesian": "kucing", "english": "cat"},
    )
    assert r.status_code == 200
    assert r.get_json()["duplicate"] is True

    r = client.get("/api/deck", headers=h)
    assert len(r.get_json()["words"]) == 1


def test_card_and_guess(client):
    token = _auth(client)
    h = {"Authorization": f"Bearer {token}"}

    r = client.get("/api/cards/next", headers=h)
    assert r.status_code == 200
    card = r.get_json()
    assert "cardId" in card
    assert len(card["options"]) == 4

    # Derive the correct option from the dictionary.
    from smartclusive.dictionary import get_dictionary
    correct_word = get_dictionary().by_indonesian(card["indonesian"])
    assert correct_word is not None
    correct_id = f"opt-{correct_word['english']}"

    r = client.post(
        "/api/cards/guess",
        headers=h,
        json={"indonesian": card["indonesian"], "optionId": correct_id},
    )
    assert r.status_code == 200
    data = r.get_json()
    assert data["correct"] is True
    assert "fingerspelling" in data


def test_quiz_requires_min_deck(client):
    token = _auth(client)
    h = {"Authorization": f"Bearer {token}"}
    r = client.post("/api/quiz/start?mode=sign_word", headers=h)
    assert r.status_code == 422
    assert r.get_json()["error"] == "deck_too_small"


def test_quiz_word_flow(client):
    token = _auth(client)
    h = {"Authorization": f"Bearer {token}"}

    words = [
        ("kucing", "cat"),
        ("anjing", "dog"),
        ("buku", "book"),
    ]
    for idn, eng in words:
        assert client.post("/api/deck", headers=h, json={"indonesian": idn, "english": eng}).status_code == 200

    r = client.post("/api/quiz/start?mode=sign_word", headers=h)
    assert r.status_code == 200
    quiz = r.get_json()
    assert len(quiz["items"]) > 0

    for item in quiz["items"]:
        r = client.post(
            f"/api/quiz/{quiz['quizId']}/answer",
            headers=h,
            json={"itemId": item["id"], "correct": True},
        )
        assert r.status_code == 200

    r = client.post(f"/api/quiz/{quiz['quizId']}/finish", headers=h)
    assert r.status_code == 200
    result = r.get_json()
    assert result["correct"] == len(quiz["items"])
    assert result["total"] == len(quiz["items"])


def test_videos_flow(client):
    token = _auth(client)
    h = {"Authorization": f"Bearer {token}"}

    r = client.get("/api/videos", headers=h)
    assert r.status_code == 200
    videos = r.get_json()["videos"]
    assert {video['id'] for video in videos} == {'v-letters', 'v-numbers', 'v-words'}

    r = client.post(f"/api/videos/{videos[0]['id']}/complete", headers=h)
    assert r.status_code == 200
    data = r.get_json()
    assert data["completed"] is True
    assert "quiz" in data

    r = client.get("/api/videos", headers=h)
    assert r.get_json()["videos"][0]["completed"] is True


def test_detect_demo_fallback(client):
    token = _auth(client)
    h = {"Authorization": f"Bearer {token}"}

    data = {"image": (io.BytesIO(_png_bytes()), "snap.png")}
    r = client.post("/api/detect", headers=h, data=data, content_type="multipart/form-data")
    assert r.status_code == 200
    result = r.get_json()
    # Demo fallback may or may not be active depending on env, but the request should not crash.
    if result.get("detected"):
        assert "box" in result
        assert "fingerspelling" in result


def test_sign_rest_session(client):
    token = _auth(client)
    h = {"Authorization": f"Bearer {token}"}

    r = client.post("/api/sign/start", headers=h, json={"target": "CAT", "kind": "word"})
    assert r.status_code == 200
    sid = r.get_json()["sessionId"]

    r = client.get(f"/api/sign/state?sessionId={sid}", headers=h)
    assert r.status_code == 200
    assert r.get_json()["target"] == "CAT"

    # Send a dummy frame with no hand; verifier should remain at the first letter.
    frame_b64 = base64.b64encode(_png_bytes()).decode()
    r = client.post(
        "/api/sign/frame", headers=h, json={"sessionId": sid, "image": frame_b64}
    )
    assert r.status_code == 200
    assert r.get_json()["expected"] == "C"

    r = client.post("/api/sign/stop", headers=h, json={"sessionId": sid})
    assert r.status_code == 200


def test_sign_sessions_are_private(client):
    owner = {"Authorization": f"Bearer {_auth(client, 'owner@example.com')}"}
    other = {"Authorization": f"Bearer {_auth(client, 'other@example.com')}"}
    result = client.post('/api/sign/start', headers=owner, json={'target': 'A', 'kind': 'letter'})
    sid = result.get_json()['sessionId']
    assert client.get(f'/api/sign/state?sessionId={sid}', headers=other).status_code == 404
    result = client.post('/api/sign/frame', headers=other, json={
        'sessionId': sid, 'image': base64.b64encode(_png_bytes()).decode(), 'frameId': 0,
    })
    assert result.status_code == 404
    client.post('/api/sign/stop', headers=other, json={'sessionId': sid})
    assert client.get(f'/api/sign/state?sessionId={sid}', headers=owner).status_code == 200
    client.post('/api/sign/stop', headers=owner, json={'sessionId': sid})


def test_sign_request_validation(client):
    headers = {"Authorization": f"Bearer {_auth(client)}"}
    assert client.post('/api/sign/start', headers=headers, json={'target': '!!!', 'kind': 'word'}).status_code == 400
    result = client.post('/api/sign/frame', headers=headers, json={'sessionId': 'missing', 'image': 'not-base64'})
    assert result.status_code == 400


def test_diagnostic_routes_are_authenticated_and_isolated(client, monkeypatch):
    from smartclusive import diagnostics
    from test_diagnostics import DiagnosticRecognizer
    manager = diagnostics.DiagnosticSessions(DiagnosticRecognizer())
    monkeypatch.setattr(diagnostics, '_manager', manager)
    assert client.post('/api/sign/test/start').status_code == 401
    token = _auth(client)
    headers = {'Authorization': f'Bearer {token}'}
    sid = client.post('/api/sign/test/start', json={'target': 'S'}, headers=headers).get_json()['sessionId']
    body = {'sessionId': sid, 'frameId': 0, 'image': base64.b64encode(b'frame').decode()}
    response = client.post('/api/sign/test/frame', json=body, headers=headers)
    assert response.status_code == 200
    assert response.get_json()['candidates'][0]['label'] == 'D'
    other = {'Authorization': f'Bearer {_auth(client, "other@example.com")}'}
    assert client.post('/api/sign/test/frame', json=body, headers=other).status_code == 404
    assert client.post('/api/sign/test/frame', json={**body, 'frameId': True}, headers=headers).status_code == 400
    assert client.post('/api/sign/test/frame', json={**body, 'image': '%'}, headers=headers).status_code == 400
    assert client.post('/api/sign/test/stop', json={'sessionId': sid}, headers=headers).status_code == 200
    assert manager.sessions == {}


def _deck_langs(client, h):
    words = client.get("/api/deck", headers=h).get_json()["words"]
    return {w["english"]: {s["lang"]: s["mastery"] for s in w["signs"]} for w in words}


def _add(client, h, english, lang=None):
    body = {"english": english, "indonesian": english + "-id"}
    if lang is not None:
        body["lang"] = lang
    return client.post("/api/deck", headers=h, json=body).get_json()


def test_deck_is_tracked_per_sign_language(client):
    h = {"Authorization": f"Bearer {_auth(client)}"}
    assert _add(client, h, "cat", "bisindo")["signAdded"] is True
    again = _add(client, h, "cat", "bisindo")
    assert (again["duplicate"], again["signAdded"]) == (True, False)
    assert _add(client, h, "cat", "asl")["signAdded"] is True
    assert _add(client, h, "dog")["signAdded"] is False
    assert _add(client, h, "cow", "klingon")["signAdded"] is False
    assert _deck_langs(client, h) == {"cat": {"asl": 0, "bisindo": 0}, "dog": {}, "cow": {}}
    other = {"Authorization": f"Bearer {_auth(client, 'other@example.com')}"}
    assert _deck_langs(client, other) == {}


def test_quiz_uses_and_updates_one_sign_language(client):
    h = {"Authorization": f"Bearer {_auth(client)}"}
    for english in ("cat", "dog", "cow"):
        _add(client, h, english, "bisindo")
    _add(client, h, "book", "asl")
    r = client.post("/api/quiz/start?mode=sign_word&lang=asl", headers=h)
    assert r.status_code == 422 and r.get_json()["needed"] == 2
    quiz = client.post("/api/quiz/start?mode=sign_word&lang=bisindo", headers=h).get_json()
    assert {i["prompt"] for i in quiz["items"]} == {"CAT", "DOG", "COW"}
    item = quiz["items"][0]
    client.post(f"/api/quiz/{quiz['quizId']}/answer", headers=h, json={"itemId": item["id"], "correct": True})
    client.post(f"/api/quiz/{quiz['quizId']}/finish", headers=h, json={})
    langs = _deck_langs(client, h)
    assert langs[item["prompt"].lower()] == {"bisindo": 1}
    assert langs["book"] == {"asl": 0}
    # Clients that send no language still see every word.
    assert client.post("/api/quiz/start?mode=sign_word", headers=h).status_code == 200


def test_untagged_words_count_for_both_languages(client):
    h = {"Authorization": f"Bearer {_auth(client)}"}
    for english in ("cat", "dog", "cow"):
        _add(client, h, english)
    for lang in ("bisindo", "asl"):
        assert client.post(f"/api/quiz/start?mode=sign_word&lang={lang}", headers=h).status_code == 200
