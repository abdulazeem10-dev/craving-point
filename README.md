# Craving Point POS

| Folder | What it is |
|---|---|
| `frontend/` | The ordering app (Expo). One code base makes the website and the Android app. Keeps its data on the device. |
| `backend/` | Node.js API with MongoDB. The new frontend does not use it yet. |
| `mobile/` | The Android restaurant POS app. |
| `docs/` | Setup and deployment guides |
| `branding/`, `tools/` | Logos, menu photos and the scripts that made them |

## Backend on this PC

1. Copy `backend/.env.example` to `backend/.env` and fill it in. `.env` is never committed.
2. In `backend/`: `npm install`, then `npm start`.
3. Open http://localhost:10000/health

`frontend/README.md` covers the frontend. `docs/DEPLOY.md` covers MongoDB Atlas and Render.
