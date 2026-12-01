import json
import random
from pathlib import Path

import numpy as np
import pytest

from smartclusive.recognition import build_features, compute_palm_features, normalize_landmarks


def hand(seed=1):
    rng = random.Random(seed)
    return [[rng.random(), rng.random(), rng.random() - .5] for _ in range(21)]


def test_schema_3_ignores_frame_shape_and_hand_size():
    pixels = np.array(hand()) * 100

    def view(w, h, zoom=1):
        return build_features((pixels * zoom / [w, h, w]).tolist(), 'Right', w, h)

    assert view(640, 480) == pytest.approx(view(500, 500), abs=1e-3)
    assert view(640, 480, 3) == pytest.approx(view(640, 480), abs=1e-3)


def test_schema_2_is_unchanged():
    pts = hand()
    assert build_features(pts, 'Right', 640, 480, 2) == normalize_landmarks(pts) + compute_palm_features(pts)


@pytest.mark.parametrize('handed', ['Left', 'Right'])
def test_notebook_matches_backend(handed):
    path = Path(__file__).parents[2] / 'openspec/changes/add-signlang-learning-suite/train_asl_landmarks.ipynb'
    cells = [''.join(c['source']) for c in json.loads(path.read_text(encoding='utf-8'))['cells']]
    source = next(s for s in cells if 'def build_features' in s)
    scope = {'np': np, 'FEAT_COLS': []}
    exec(source[source.index('def normalize_landmarks'):source.index('def pad_image')], scope)
    for seed in range(10):
        pts = hand(seed)
        assert scope['build_features'](pts, handed, 640, 480).tolist() == pytest.approx(
            build_features(pts, handed, 640, 480), abs=1e-3)
