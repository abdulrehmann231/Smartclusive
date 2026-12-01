import pytest

from smartclusive.object_detection import pick_detection


def test_person_never_wins():
    assert pick_detection(["person", "book"], [.95, .5], .35) == 1
    assert pick_detection(["person"], [.95], .35) is None


def test_weak_guesses_are_dropped_and_best_is_kept():
    assert pick_detection(["cup", "book"], [.2, .3], .35) is None
    assert pick_detection(["cup", "book", "person"], [.4, .6, .9], .35) == 1


@pytest.mark.parametrize("raw, clean", [("(Orang)", "orang"), ("Botol.", "botol"), (None, ""), ("sikat  gigi", "sikat gigi"), ("kupu-kupu", "kupu-kupu")])
def test_translation_is_cleaned(raw, clean):
    from smartclusive.translator import clean_translation
    assert clean_translation(raw) == clean
