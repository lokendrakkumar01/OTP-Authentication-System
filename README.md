# Verity OTP sign-in (local development)

## Start the app

Use two VS Code terminals.

**Terminal 1 — backend**

```powershell
cd E:\OTP-Authentication-System\backend
npm install
npm run dev
```

**Terminal 2 — frontend**

```powershell
cd E:\OTP-Authentication-System\frontend\frontend
npm install
npm run dev
```

Open the frontend URL printed by Vite (normally `http://localhost:5173`). The backend health endpoint is `http://localhost:5000/api/health`; the Vite development server proxies `/api` calls to it.

## Required service configuration

- Frontend MSG91 widget ID and widget token are in `frontend/frontend/.env.local`. Vite exposes `VITE_` values to browser code; treat the widget token as public and rotate it if it is not intended for browser use.
- Add your MongoDB Atlas connection string to `backend/.env` as `MONGODB_URI`.
- Add your private MSG91 Auth Key to `backend/.env` as `MSG91_AUTH_KEY`. This is used server-side to validate the widget's verification access token. Do not put it in a `VITE_` variable.
- `backend/.env` already has a generated local JWT secret. Keep the file private and ignored by Git.

After changing frontend environment values, restart Vite. The local flow is: MSG91 widget sends/verifies the OTP → backend validates MSG91's access token → MongoDB creates or updates the user → backend sets an HTTP-only session cookie.
