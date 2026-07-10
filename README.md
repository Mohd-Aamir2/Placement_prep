# Daily Grind Tracker — Full Stack (Auth + Database)

Real backend with signup/login and per-user data storage in MongoDB. Replaces the
Claude Artifact's browser-only storage with an actual Node/Express API + database.

```
daily-grind-app/
├── backend/
│   ├── config/
│   │   └── db.js                  MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      signup / login / me logic
│   │   └── trackerController.js   get / set / delete / list logic
│   ├── middleware/
│   │   └── authMiddleware.js      verifies JWT on protected routes
│   ├── models/
│   │   ├── User.js                Mongoose schema + bcrypt helpers
│   │   └── Progress.js            per-user key/value schema
│   ├── routes/
│   │   ├── authRoutes.js          /api/auth/*  → authController
│   │   └── trackerRoutes.js       /api/storage/* → trackerController
│   ├── server.js                  app setup, mounts routes, starts server
│   ├── package.json
│   └── .env.example
└── frontend/
    └── index.html                 login/signup screens + the full tracker UI
```

Standard MVC-style layout: **routes** just wire URLs to controllers, **controllers**
hold the actual logic, **models** define the database schema, **middleware** guards
routes, **config** keeps setup code (like the DB connection) out of `server.js`.

## 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env   # makes your own local .env from the template - this is the file your code actually reads
```

Edit `.env`:
- `MONGO_URI` — local MongoDB (`mongodb://127.0.0.1:27017/daily-grind`) or a free
  [MongoDB Atlas](https://www.mongodb.com/atlas) cluster connection string.
- `JWT_SECRET` — generate one:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `CORS_ORIGIN` — the URL(s) your frontend will be served from.

Run it:
```bash
npm start
```
You should see `MongoDB connected` and `Daily Grind API running on http://localhost:5000`.

Health check: open `http://localhost:5000/api/health` → `{"ok":true}`

## 2. Frontend setup

Just a static file — open it via a local server (not `file://`, since fetch + CORS
need a proper origin). Easiest options:

```bash
cd frontend
npx serve .
# or
python3 -m http.server 5500
```

Then open `http://localhost:5500` in your browser.

If your backend isn't on `localhost:5000`, edit `API_BASE` near the top of the
`<script>` in `index.html`.

## 3. How auth works

- **Signup** (`POST /api/auth/signup`) — hashes the password with bcrypt (10 salt
  rounds), creates the user, returns a JWT.
- **Login** (`POST /api/auth/login`) — verifies the bcrypt hash, returns a JWT.
  Rate-limited to 20 attempts / 15 min per IP to slow down brute force.
- The frontend stores the JWT in `localStorage` and sends it as
  `Authorization: Bearer <token>` on every request.
- All tracker data (`day:*`, `goals`, `taskConfig`, `customSessions`, `milestones`)
  is saved in the `Progress` collection, scoped to `userId` — so each person who
  signs up gets their own private tracker.
- Passwords are never returned in any API response (`toSafeJSON()` strips the hash).

## 4. Deploying — Backend on Render, Frontend elsewhere

### 4a. Backend → Render

1. Push this project to a GitHub repo.
2. On [render.com](https://render.com) → **New +** → **Web Service** → connect your repo.
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add environment variables (Render dashboard → Environment tab) — same keys as
   your local `.env`:
   ```
   MONGO_URI=your-mongodb-atlas-connection-string
   JWT_SECRET=your-generated-secret
   JWT_EXPIRES_IN=30d
   CORS_ORIGIN=https://your-frontend-url.com   (set this AFTER step 4b)
   PORT=5000
   ```
   (`MONGO_URI` → use a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster,
   since Render doesn't host a database for you.)
5. Deploy. Render gives you a URL like `https://daily-grind-api.onrender.com`.
   Check it's alive: `https://daily-grind-api.onrender.com/api/health` → `{"ok":true}`.

### 4b. Frontend → any static host (Netlify / Vercel / GitHub Pages)

1. Open `frontend/index.html` and update the `API_BASE` line near the top of the
   `<script>` block:
   ```js
   const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
     ? 'http://localhost:5000/api'
     : 'https://daily-grind-api.onrender.com/api';   // <- your Render URL from step 4a
   ```
2. Deploy the `frontend/` folder as a static site (drag-and-drop on Netlify,
   `vercel deploy` in the folder, or push to a `gh-pages` branch — any of these
   work since it's a single static HTML file).
3. Copy the deployed frontend URL (e.g. `https://daily-grind.netlify.app`).

### 4c. Connect the two

Go back to Render → your backend's environment variables → set:
```
CORS_ORIGIN=https://daily-grind.netlify.app
```
Redeploy the backend (Render does this automatically when you save env vars).
Now open your frontend URL, sign up, and it should talk to the Render API.

> **Free-tier note**: Render's free web services sleep after 15 min of no
> traffic and take ~30-50 seconds to wake up on the next request — the first
> login after idle time may feel slow. That's normal, not a bug.

## 5. Security notes

- Passwords are hashed with bcrypt — never stored in plain text.
- JWTs expire (`JWT_EXPIRES_IN`, default 30 days).
- `.env` is never committed — keep `JWT_SECRET` and `MONGO_URI` private (set them
  as environment variables in Render's dashboard for production, not in a file).
- CORS is locked to the origin(s) you list in `CORS_ORIGIN`.
