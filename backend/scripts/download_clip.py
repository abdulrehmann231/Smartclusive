"""Download the pinned CLIP image model used by smartclusive/clip_classifier.py (89 MB)."""
import hashlib
import os
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from smartclusive.config import Config

URL = ("https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/"
       "6b7c523703ae26e39be4b03774966f8571c7f523/onnx/vision_model_quantized.onnx")
SHA256 = "583fd1110a514667812fee7d684952aaf82a99b959760c8d7dca7e0ab9839299"


def digest(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    target = Config.CLIP_MODEL_PATH
    if os.path.exists(target) and digest(target) == SHA256:
        print("CLIP model already present")
        return
    part = target + ".part"
    urllib.request.urlretrieve(URL, part)
    if digest(part) != SHA256:
        os.remove(part)
        raise SystemExit("CLIP model checksum mismatch")
    os.replace(part, target)
    print("CLIP model saved to", target)


if __name__ == "__main__":
    main()
