"""Deploy the Smartclusive Flask backend to Modal (https://modal.com).

    pip install modal
    modal setup
    modal secret create smartclusive-secrets SECRET_KEY=... DATABASE_URL=... CORS_ORIGINS=...
    modal deploy backend/modal_app.py

See MODAL_DEPLOYMENT.md at the repo root for the full walkthrough.
"""
from pathlib import Path

import modal

BACKEND_DIR = Path(__file__).parent
REMOTE_DIR = "/app"
BISINDO_ASSET = "models/bisindo/mobilenetv3_bisindo.onnx"

image = (
    modal.Image.debian_slim(python_version="3.11")
    # System libraries required by opencv / mediapipe.
    .apt_install("libgl1", "libglib2.0-0")
    .pip_install_from_requirements(str(BACKEND_DIR / "requirements.txt"))
    .env(
        {
            "PYTHONUNBUFFERED": "1",
            "YOLO_CONFIG_DIR": "/tmp/Ultralytics",
            "MPLCONFIGDIR": "/tmp/matplotlib",
        }
    )
    # copy=True bakes the code into the image so the video script below can run at build time.
    .add_local_dir(
        BACKEND_DIR,
        REMOTE_DIR,
        copy=True,
        ignore=[
            ".venv",
            "**/__pycache__",
            "**/*.pyc",
            ".pytest_cache",
            "tests",
            "data/*.db",
            "static/*.mp4",
            "*.log",
            "nohup.out",
        ],
    )
    .run_commands(f"cd {REMOTE_DIR} && python scripts/generate_lesson_videos.py && python scripts/download_clip.py")
    .add_local_file(
        BACKEND_DIR.parent / "frontend" / "public" / BISINDO_ASSET,
        f"{REMOTE_DIR}/static/{BISINDO_ASSET}",
    )
)

app = modal.App("smartclusive-api", image=image)


@app.function(
    secrets=[modal.Secret.from_name("smartclusive-secrets")],
    # Without a region Modal may place the container anywhere (we saw Japan), which put
    # ~160 ms of round-trip on every Neon query. Keep it next to the database (Neon
    # us-east-2) and Modal's us-east web ingress. Costs a ~1.75x compute multiplier.
    region="us-east",
    cpu=1.0,
    memory=2048,  # torch + YOLO + mediapipe need well over 512 MB
    # Signing sessions live in process memory, so every request must hit the same container.
    max_containers=1,
    # Shut down after 5 idle minutes to save credits (next request has a cold start).
    scaledown_window=300,
    timeout=120,
)
@modal.concurrent(max_inputs=8)
@modal.wsgi_app()
def web():
    import os
    import sys

    # Relative paths (e.g. YOLO_MODEL="yolov8n.pt") resolve against the backend dir.
    os.chdir(REMOTE_DIR)
    sys.path.insert(0, REMOTE_DIR)

    from app import app as flask_app

    return flask_app
