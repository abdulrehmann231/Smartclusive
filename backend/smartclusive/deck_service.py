import datetime
from sqlalchemy.exc import IntegrityError

from smartclusive.models import db, DeckWord, WordSign
from smartclusive.dictionary import get_dictionary
from smartclusive.images import word_image


SIGN_LANGS = ("bisindo", "asl")


def valid_lang(value):
    """A supported sign language, or None for clients that do not send one."""
    value = str(value or "").strip().lower()
    return value if value in SIGN_LANGS else None


def _signs(student) -> dict:
    out = {}
    for sign in WordSign.query.filter_by(student_id=student.id).all():
        out.setdefault(sign.english, []).append(sign)
    return out


def _with_signs(word, signs) -> dict:
    return {**word.to_dict(), "signs": [s.to_dict() for s in sorted(signs.get(word.english, []), key=lambda s: s.lang)]}


def get_deck(student) -> list:
    signs = _signs(student)
    words = DeckWord.query.filter_by(student_id=student.id).order_by(DeckWord.learned_at.desc()).all()
    return [_with_signs(w, signs) for w in words]


def record_sign(student, english: str, lang) -> bool:
    """Mark a word as learned in a sign language. True when that is new."""
    if lang is None:
        return False
    if WordSign.query.filter_by(student_id=student.id, english=english, lang=lang).first():
        return False
    db.session.add(WordSign(student_id=student.id, english=english, lang=lang, mastery=0))
    try:
        db.session.commit()
    except IntegrityError:  # saved twice at the same moment
        db.session.rollback()
        return False
    return True


def add_to_deck(student, indonesian: str, english: str, lang=None) -> dict:
    english_clean = english.strip().lower()
    existing = DeckWord.query.filter_by(student_id=student.id, english=english_clean).first()
    if existing:
        new_sign = record_sign(student, english_clean, lang)
        return {"added": False, "duplicate": True, "signAdded": new_sign,
                "word": _with_signs(existing, _signs(student))}

    dic = get_dictionary().by_english(english_clean)
    image = word_image(english_clean, dic["emoji"], dic["hue"]) if dic else word_image(english_clean, "📝", 199)

    word = DeckWord(
        student_id=student.id,
        indonesian=indonesian.strip(),
        english=english_clean,
        image=image,
        mastery=0,
        learned_at=datetime.datetime.utcnow(),
    )
    db.session.add(word)
    db.session.commit()
    new_sign = record_sign(student, english_clean, lang)
    return {"added": True, "duplicate": False, "signAdded": new_sign,
            "word": _with_signs(word, _signs(student))}


def bump_mastery(student, english: str, delta: int = 1, cap: int = 5, lang=None) -> None:
    english = english.lower()
    word = DeckWord.query.filter_by(student_id=student.id, english=english).first()
    if not word:
        return
    word.mastery = min(cap, max(0, word.mastery + delta))
    if lang:
        record_sign(student, english, lang)
        sign = WordSign.query.filter_by(student_id=student.id, english=english, lang=lang).first()
        sign.mastery = min(cap, max(0, sign.mastery + delta))
    db.session.commit()


def eligible_words(student, lang=None) -> list:
    """Deck words; with a language, those learned in it plus words saved before languages existed."""
    words = DeckWord.query.filter_by(student_id=student.id).all()
    if lang is None:
        return [w.to_dict() for w in words]
    signs = _signs(student)
    return [w.to_dict() for w in words
            if not signs.get(w.english) or any(s.lang == lang for s in signs[w.english])]
