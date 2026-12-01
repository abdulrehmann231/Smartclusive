import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
STATIC_DIR = os.path.join(BASE_DIR, "static")

for d in (DATA_DIR, STATIC_DIR):
    os.makedirs(d, exist_ok=True)


def _database_url() -> str:
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url:
        return f"sqlite:///{os.path.join(DATA_DIR, 'smartclusive.db')}"
    # Hosts hand out "postgres://" (rejected by SQLAlchemy 2) or a bare "postgresql://"
    # (SQLAlchemy 2.1 maps it to psycopg 3). Pin the installed psycopg2 driver.
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg2://" + url[len(prefix):]
    return url


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me")
    SQLALCHEMY_DATABASE_URI = _database_url()
    # Serverless Postgres (e.g. Neon) drops idle connections; check before reuse.
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # ASL recognizer assets (produced by train_asl_landmarks.ipynb)
    ASL_MODEL_PATH = os.environ.get(
        "ASL_MODEL_PATH", os.path.join(DATA_DIR, "asl_landmark_model_v2.joblib")
    )
    ASL_LABELS_PATH = os.environ.get(
        "ASL_LABELS_PATH", os.path.join(DATA_DIR, "labels_v2.json")
    )
    ASL_TEMPLATES_PATH = os.environ.get(
        "ASL_TEMPLATES_PATH", os.path.join(DATA_DIR, "asl_templates.json")
    )

    # Provisional rejection policy; calibrate on signer-held-out webcam data.
    ASL_CONFIDENCE_THRESHOLD = float(os.environ.get("ASL_CONFIDENCE_THRESHOLD", "0.55"))
    ASL_MARGIN_THRESHOLD = float(os.environ.get("ASL_MARGIN_THRESHOLD", "0.15"))

    # Password reset emails, sent with Gmail SMTP and an app password
    # (Google Account -> Security -> 2-Step Verification -> App passwords).
    # Without MAIL_USER and MAIL_APP_PASSWORD, "forgot password" replies email_unavailable.
    MAIL_USER = os.environ.get("MAIL_USER", "").strip()
    MAIL_APP_PASSWORD = os.environ.get("MAIL_APP_PASSWORD", "").replace(" ", "")
    MAIL_FROM_NAME = os.environ.get("MAIL_FROM_NAME", "Smartclusive")
    MAIL_SMTP_HOST = os.environ.get("MAIL_SMTP_HOST", "smtp.gmail.com")
    MAIL_SMTP_PORT = int(os.environ.get("MAIL_SMTP_PORT", "465"))
    RESET_CODE_MINUTES = int(os.environ.get("RESET_CODE_MINUTES", "15"))

    # CORS: comma-separated list of allowed origins. Defaults to "*" for local dev.
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*")

    # Object detection
    YOLO_MODEL = os.environ.get("YOLO_MODEL", "yolov8n.pt")
    # Optional CLIP classifier (python scripts/download_clip.py). Thresholds are provisional.
    CLIP_MODEL_PATH = os.environ.get("CLIP_MODEL_PATH", os.path.join(DATA_DIR, "clip_vision.onnx"))
    CLIP_ACCEPT = float(os.environ.get("CLIP_ACCEPT", "0.45"))
    CLIP_SUGGEST = float(os.environ.get("CLIP_SUGGEST", "0.15"))
    # CLIP only knows the classroom words, so a sure YOLO result (any COCO object) wins.
    YOLO_SURE = float(os.environ.get("YOLO_SURE", "0.6"))
    # Ignore weak guesses; the learner can pick the word instead.
    DETECT_MIN_CONFIDENCE = float(os.environ.get("DETECT_MIN_CONFIDENCE", "0.35"))
    # If the real detector cannot find anything, return demo detections only when explicitly enabled.
    # The default is false so users see an honest "not classified" message instead of a fake label.
    DETECT_DEMO_FALLBACK = os.environ.get("DETECT_DEMO_FALLBACK", "0") == "1"

    MIN_DECK_SIZE = int(os.environ.get("MIN_DECK_SIZE", "3"))
    VIDEO_QUIZ_LENGTH = int(os.environ.get("VIDEO_QUIZ_LENGTH", "3"))
    QUIZ_WORD_COUNT = int(os.environ.get("QUIZ_WORD_COUNT", "5"))
