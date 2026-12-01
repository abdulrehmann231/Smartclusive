"""Zero-shot classroom object guesses with CLIP ViT-B/32.

The text side is precomputed in data/clip_words.json, so only the image model runs here.
Everything is optional: without the model file or onnxruntime, guess_objects returns [].
"""
import json
import os
import threading
from typing import List, Optional

from smartclusive.config import Config, DATA_DIR

SIZE = 224
MEAN = (0.48145466, 0.4578275, 0.40821073)
STD = (0.26862954, 0.26130258, 0.27577711)
WORDS_PATH = os.path.join(DATA_DIR, "clip_words.json")

_lock = threading.Lock()
_session = None  # None = not tried, False = unavailable
_words = None


def _load_session():
    global _session
    with _lock:
        if _session is None:
            try:
                if not os.path.exists(Config.CLIP_MODEL_PATH):
                    raise FileNotFoundError(Config.CLIP_MODEL_PATH)
                import onnxruntime as ort
                _session = ort.InferenceSession(Config.CLIP_MODEL_PATH, providers=["CPUExecutionProvider"])
            except Exception as exc:
                print(f"[clip] unavailable: {exc}")
                _session = False
    return _session or None


def load_words():
    """(items, matrix): the words plus unit text vectors, one row per item."""
    global _words
    if _words is None:
        import numpy as np
        with open(WORDS_PATH, encoding="utf-8") as f:
            items = json.load(f)["items"]
        _words = items, np.asarray([i["vector"] for i in items], dtype=np.float32)
    return _words


def preprocess(rgb):
    """HxWx3 uint8 RGB to a 1x3x224x224 float tensor (center square crop)."""
    import numpy as np
    from PIL import Image
    h, w = rgb.shape[:2]
    side = min(h, w)
    top, left = (h - side) // 2, (w - side) // 2
    square = Image.fromarray(rgb[top:top + side, left:left + side]).resize((SIZE, SIZE), Image.BICUBIC)
    x = np.asarray(square, dtype=np.float32) / 255.0
    x = (x - np.asarray(MEAN, dtype=np.float32)) / np.asarray(STD, dtype=np.float32)
    return x.transpose(2, 0, 1)[None]


def rank(image_vector, limit: int = 3) -> List[dict]:
    """Best words for an image vector. "No object" prompts compete but are never returned."""
    import numpy as np
    items, matrix = load_words()
    v = np.asarray(image_vector, dtype=np.float32).reshape(-1)
    norm = float(np.linalg.norm(v))
    if norm < 1e-6:
        return []
    logits = 100.0 * (matrix @ (v / norm))
    p = np.exp(logits - logits.max())
    p /= p.sum()
    order = [i for i in np.argsort(-p) if items[i]["english"]]
    return [{"english": items[i]["english"], "indonesian": items[i]["indonesian"], "score": round(float(p[i]), 3)}
            for i in order[:limit]]


def guess_objects(image_bytes: bytes, session=None) -> List[dict]:
    """Top guesses at or above CLIP_SUGGEST, best first. Never raises."""
    session = session or _load_session()
    if session is None:
        return []
    try:
        import io
        import numpy as np
        from PIL import Image
        rgb = np.asarray(Image.open(io.BytesIO(image_bytes)).convert("RGB"))
        out = session.run(["image_embeds"], {"pixel_values": preprocess(rgb)})[0]
        return [g for g in rank(out) if g["score"] >= Config.CLIP_SUGGEST]
    except Exception as exc:
        print(f"[clip] inference failed: {exc}")
        return []


def confident(guesses: List[dict]) -> Optional[dict]:
    return guesses[0] if guesses and guesses[0]["score"] >= Config.CLIP_ACCEPT else None
