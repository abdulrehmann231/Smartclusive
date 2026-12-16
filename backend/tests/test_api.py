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


@pytest.fixture
def outbox(monkeypatch):
    """Capture reset codes instead of emailing them."""
    from smartclusive import auth_service, config, mailer

    sent = []
    monkeypatch.setattr(config.Config, "MAIL_USER", "app@example.com")
    monkeypatch.setattr(config.Config, "MAIL_APP_PASSWORD", "x" * 16)
    monkeypatch.setattr(mailer, "send_reset_code",
                        lambda to, name, code, minutes: sent.append({"to": to, "code": code}))
    assert auth_service.mailer is mailer
    return sent


def _forgot(client, email):
    return client.post("/api/auth/forgot-password", json={"email": email})


def _reset(client, email, code, password="newpass"):
    return client.post("/api/auth/reset-password",
                       json={"email": email, "code": code, "password": password})


def _age_codes(seconds):
    """Pretend every reset code was sent `seconds` earlier."""
    import datetime
    from smartclusive.models import PasswordReset, db

    for row in PasswordReset.query.all():
        row.created_at -= datetime.timedelta(seconds=seconds)
        row.expires_at -= datetime.timedelta(seconds=seconds)
    db.session.commit()


def test_reset_password_with_emailed_code(client, outbox):
    old_token = _auth(client, email="reset@example.com")

    r = _forgot(client, "Reset@Example.com ")
    assert r.status_code == 200 and r.get_json() == {"ok": True}
    assert len(outbox) == 1 and outbox[0]["to"] == "reset@example.com"
    code = outbox[0]["code"]
    assert len(code) == 6 and code.isdigit()

    r = _reset(client, "reset@example.com", code)
    assert r.status_code == 200
    new_token = r.get_json()["token"]

    # The reset invalidates the previous session but signs the student in again.
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {old_token}"}).status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code == 200

    # Only the new password works, and the code cannot be used twice.
    assert client.post("/api/auth/login", json={"email": "reset@example.com", "password": "secret123"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "reset@example.com", "password": "newpass"}).status_code == 200
    r = _reset(client, "reset@example.com", code, "another1")
    assert r.status_code == 400 and r.get_json()["error"] == "invalid_code"


def test_reset_password_needs_the_code(client, outbox):
    _auth(client, email="victim@example.com")
    # The old way (email + new password) no longer works.
    r = client.post("/api/auth/reset-password", json={"email": "victim@example.com", "password": "hacked1"})
    assert r.status_code == 400 and r.get_json()["error"] == "missing_fields"
    r = _reset(client, "victim@example.com", "123456")
    assert r.status_code == 400 and r.get_json()["error"] == "invalid_code"
    assert client.post("/api/auth/login", json={"email": "victim@example.com", "password": "secret123"}).status_code == 200


def test_forgot_password_does_not_reveal_accounts(client, outbox):
    _auth(client, email="known@example.com")
    known = _forgot(client, "known@example.com")
    unknown = _forgot(client, "nobody@example.com")
    assert known.status_code == unknown.status_code == 200
    assert known.get_json() == unknown.get_json()
    assert [m["to"] for m in outbox] == ["known@example.com"]
    r = _reset(client, "nobody@example.com", "123456")
    assert r.status_code == 400 and r.get_json()["error"] == "invalid_code"


def test_reset_code_stops_after_too_many_wrong_guesses(client, outbox):
    _auth(client, email="guess@example.com")
    _forgot(client, "guess@example.com")
    code = outbox[0]["code"]
    wrong = "000000" if code != "000000" else "111111"
    for _ in range(5):
        assert _reset(client, "guess@example.com", wrong).get_json()["error"] == "invalid_code"
    # Even the right code fails now.
    assert _reset(client, "guess@example.com", code).get_json()["error"] == "invalid_code"


def _verify_code(client, email, code):
    return client.post("/api/auth/verify-reset-code", json={"email": email, "code": code})


def test_code_is_checked_before_the_new_password(client, outbox):
    _auth(client, email="step@example.com")
    _forgot(client, "step@example.com")
    code = outbox[0]["code"]
    wrong = "000000" if code != "000000" else "111111"

    r = _verify_code(client, "step@example.com", wrong)
    assert r.status_code == 400 and r.get_json()["error"] == "invalid_code"
    r = _verify_code(client, "step@example.com", code)
    assert r.status_code == 200 and r.get_json() == {"ok": True}
    # Checking does not use the code up: it still sets the password afterwards.
    assert _reset(client, "step@example.com", code).status_code == 200
    assert _verify_code(client, "step@example.com", code).status_code == 400
    assert _verify_code(client, "nobody@example.com", code).status_code == 400


def test_wrong_checks_count_towards_the_attempt_limit(client, outbox):
    _auth(client, email="check@example.com")
    _forgot(client, "check@example.com")
    code = outbox[0]["code"]
    wrong = "000000" if code != "000000" else "111111"
    for _ in range(3):
        _verify_code(client, "check@example.com", wrong)
    for _ in range(2):
        _reset(client, "check@example.com", wrong)
    assert _verify_code(client, "check@example.com", code).status_code == 400


def test_reset_code_expires(client, outbox):
    _auth(client, email="late@example.com")
    _forgot(client, "late@example.com")
    _age_codes(16 * 60)
    assert _reset(client, "late@example.com", outbox[0]["code"]).get_json()["error"] == "invalid_code"


def test_only_the_newest_code_works_and_sending_is_limited(client, outbox):
    _auth(client, email="spam@example.com")
    _forgot(client, "spam@example.com")
    _forgot(client, "spam@example.com")  # within a minute: no second email
    assert len(outbox) == 1
    for _ in range(10):
        _age_codes(61)
        _forgot(client, "spam@example.com")
    assert len(outbox) == 5  # at most 5 per hour
    first, newest = outbox[0]["code"], outbox[-1]["code"]
    if first != newest:
        assert _reset(client, "spam@example.com", first).get_json()["error"] == "invalid_code"
    assert _reset(client, "spam@example.com", newest).status_code == 200


def test_reset_rejects_short_passwords(client, outbox):
    _auth(client, email="short@example.com")
    _forgot(client, "short@example.com")
    r = _reset(client, "short@example.com", outbox[0]["code"], "abc")
    assert r.status_code == 400 and r.get_json()["error"] == "weak_password"


def test_forgot_password_without_mail_settings(client, monkeypatch):
    from smartclusive import config

    monkeypatch.setattr(config.Config, "MAIL_USER", "")
    r = _forgot(client, "someone@example.com")
    assert r.status_code == 503 and r.get_json()["error"] == "email_unavailable"


def test_reset_email_content():
    from smartclusive.mailer import build_reset_message

    msg = build_reset_message("a@example.com", "Ana", "042917", 15)
    assert msg["To"] == "a@example.com"
    assert "042917" in msg["Subject"]
    text = msg.get_body(("plain",)).get_content()
    page = msg.get_body(("html",)).get_content()
    assert "042917" in text and "042917" in page and "15" in text


def test_reset_email_escapes_the_name():
    from smartclusive.mailer import build_reset_message

    msg = build_reset_message("a@example.com", "<script>x</script>", "123456", 15)
    page = msg.get_body(("html",)).get_content()
    assert "<script>" not in page and "&lt;script&gt;" in page


def test_reset_email_is_sent_with_gmail_login(monkeypatch):
    import threading
    from smartclusive import config, mailer

    calls, done = [], threading.Event()

    class FakeSMTP:
        def __init__(self, host, port, context=None, timeout=None):
            calls.append(("connect", host, port))

        def __enter__(self):
            return self

        def __exit__(self, *exc):
            done.set()

        def login(self, user, password):
            calls.append(("login", user, password))

        def send_message(self, msg):
            calls.append(("send", msg["To"]))

    monkeypatch.setattr(config.Config, "MAIL_USER", "app@gmail.com")
    monkeypatch.setattr(config.Config, "MAIL_APP_PASSWORD", "abcdabcdabcdabcd")
    monkeypatch.setattr(mailer.smtplib, "SMTP_SSL", FakeSMTP)
    mailer.send_reset_code("kid@example.com", "Kid", "123456", 15)
    assert done.wait(5)
    assert calls == [("connect", "smtp.gmail.com", 465),
                     ("login", "app@gmail.com", "abcdabcdabcdabcd"),
                     ("send", "kid@example.com")]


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
    assert {'v-letters', 'v-numbers', 'v-words'} <= {video['id'] for video in videos}
    assert {video['lang'] for video in videos} == {'asl', 'bisindo'}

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
