# Bloom — Your GATE 2027 Journey 🌸

*Little steps. Daily growth. One big dream.*

Bloom is a personal GATE CSE 2027 study companion. The frontend uses React, TypeScript, Vite, Tailwind and Framer Motion. The backend uses Express and MongoDB. Both deploy together as **one** Render web service.

## Project layout

```
bloom/
├── server/index.js     Express API (auth + per-user data) and serves the built React app
├── client/             React app (Vite)
│   └── src/
│       ├── pages/       Login, Home, Syllabus, Plan, Focus, Revision, Pyq, Mocks, Analytics, Calendar, Dream, Milestones, Settings
│       ├── components/  RiverScene (animated SVG), Layout/nav, BackendStatus, overlays, task parts, charts, UI primitives
│       ├── data/        Full GATE CSE syllabus, 110 original quotes, milestones
│       ├── store/       Zustand store, auth store, persistence/sync layer
│       └── lib/         API client, dates, stats, audio
├── render.yaml         Render blueprint
└── .env.example
```

## Accounts and data

- **Sign up and sign in** use an email and password. Passwords are hashed with scrypt. Sessions use signed tokens that last 30 days.
- **Each user's data lives in MongoDB** in the `users` and `state` collections, with one `state` document per user per section. Bloom loads it from the server on sign-in, so it follows you to any device.
- **The browser keeps a cache for each user.** It makes the app open fast and keep working offline. Changes are saved to the server within about a second, and changes made offline sync later. Signing out clears this device's cache.
- **`SIGNUP_CODE` is optional.** If you set it, nobody can create an account without the code.

### API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Server and database status, including MongoDB ping latency |
| POST | `/api/auth/register` | Create an account: `{ name, email, password, code? }` |
| POST | `/api/auth/login` | Sign in: `{ email, password }` returns `{ token, user }` |
| GET / PATCH | `/api/auth/me` | Get the current user, or update their name |
| POST | `/api/auth/password` | Change password: `{ current, next }` |
| GET | `/api/state` | All of the signed-in user's data |
| PUT | `/api/state/:key` | Save one section. Older writes are ignored. |

## Run locally

```bash
cp .env.example .env        # set MONGODB_URI and JWT_SECRET
npm install
npm run build               # installs + builds the client
npm start                   # http://localhost:5000
```

For live-reload development, run `npm run dev`. The API runs on :5000 and Vite runs on http://localhost:5173.

## Deploy on Render (one service)

1. Push this folder to a GitHub repo.
2. In Render, choose **New → Blueprint** and pick the repo. It reads `render.yaml`.
   *Or* choose **New → Web Service** with build command `npm install && npm run build` and start command `npm start`.
3. Set the environment variables:
   - `MONGODB_URI`: your MongoDB Atlas connection string. **Required.**
   - `JWT_SECRET`: the Blueprint generates this automatically. On a manual Web Service, set a long random string. If you leave it unset, everyone is signed out whenever the server restarts.
   - `SIGNUP_CODE`: optional invite code.
4. In MongoDB Atlas, go to **Network Access** and allow `0.0.0.0/0`. Render's outgoing IPs aren't fixed.

To check that the backend works, open `/api/health` or look at the status line under the login form. **Settings → Backend status** shows the API and MongoDB status live. On Render's free plan, the service sleeps when idle, so the first load after a break takes a few seconds.
