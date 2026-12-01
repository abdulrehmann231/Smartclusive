# Deploy the backend to Modal

The Flask backend runs on [Modal](https://modal.com) as a serverless web endpoint
(`backend/modal_app.py`). The frontend stays on Vercel and calls it via `VITE_API_URL`.

Modal's free Starter plan includes $30/month of compute credits, and you don't need a card to sign up.
The container shuts down after 5 idle minutes, so a demo or student project stays inside the credits.

## 1. Free Postgres (Neon)

Modal containers have no persistent disk, so SQLite would be wiped on every restart.

1. Sign up at [neon.tech](https://neon.tech) and create a project.
2. Copy the connection string (`postgresql://...?sslmode=require`).

Tables are created automatically on first start (`db.create_all()`).

## 2. Install the Modal CLI and log in

```bash
pip install modal
modal setup          # opens the browser to log in
```

## 3. Create the secret

```bash
modal secret create smartclusive-secrets \
  SECRET_KEY="<long random string>" \
  DATABASE_URL="<Neon connection string>" \
  CORS_ORIGINS="https://<your-frontend>.vercel.app"
```

On Windows PowerShell put it on one line (or replace `\` with a backtick).
Generate a key with `python -c "import secrets; print(secrets.token_hex(32))"`.

For "Forgot password" emails, add a Gmail account and its app password
(Google Account → Security → 2-Step Verification → App passwords):
`MAIL_USER="yourproject@gmail.com"` and `MAIL_APP_PASSWORD="abcd efgh ijkl mnop"` (spaces are fine).
Without them the forgot-password page says email sending is not set up. Changing the
Gmail account's password revokes the app password, so create a new one if that happens.

Optional variables can go in the same secret, e.g. `DETECT_DEMO_FALLBACK=1`,
`ASL_CONFIDENCE_THRESHOLD=0.55`.

## 4. Deploy

From the repo root:

```bash
modal deploy backend/modal_app.py
```

The first build installs torch/mediapipe and takes several minutes; later deploys reuse the cache.
The output prints the URL, e.g. `https://<workspace>--smartclusive-api-web.modal.run`.

Check it: `https://<url>/health` should return `"status": "ok"`.
Logs: `modal app logs smartclusive-api` or the Modal dashboard.

## 5. Point the frontend at it

In Vercel → Project → Settings → Environment Variables:

| Key | Value |
|---|---|
| `VITE_API_URL` | the Modal URL (no trailing slash) |
| `VITE_DEMO_MODE` | `false` |

Redeploy the frontend (Vite bakes these in at build time).

## Notes

- **Single container:** `max_containers=1` is required. Signing sessions live in memory, so all
  requests must reach the same process. Don't raise it without moving sessions to shared storage.
- **Cold start:** the first request after idling takes ~20–40 s while torch/YOLO load.
- **Credits:** don't set `min_containers=1`. An always-on container costs more than the free credits.
- **Socket.IO:** WebSockets aren't served; the frontend uses the REST endpoints, so nothing breaks.
- **Updating:** change code, then run `modal deploy backend/modal_app.py` again.
