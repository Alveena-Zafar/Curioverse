# CURIOVERSE

Scroll into curiosity. Dive into knowledge. Challenge your perspective.

Curioverse is a MERN app that turns endless scrolling into learning. Its core is a deterministic, explainable recommendation engine: every item in your feed comes with a "why", so you can see exactly why it was picked.

## Features
- Explainable feed with a score breakdown and a "why" for every item
- Challenge, Echo and Deeper follow-ups (Challenge shows an alternative view)
- Neural Trace and list view of your interest profile
- Judge Lab with 8 test scenarios for the engine
- Optional accounts (guests work without signing up)
- Themes and accessibility settings
- Playwright smoke tests

## Live Demo
- **Frontend:** https://curioverse-ayela.vercel.app
- **Backend API:** https://curioverse-2qj0.onrender.com

## Tech Stack
React + Vite (client) · Node.js + Express (server) · MongoDB (Atlas) · Playwright (tests)

## How the recommendation engine works
Implemented in `server/src/engine.js`:

`R = .30L + .25S + .15D + .10P + .10X + .10Q + trend (capped at .05) - N`

The scored items are then re-ranked with MMR (lambda 0.7) for diversity.
- The long-term profile moves slowly. The short-term profile decays exponentially per event.
- Skip affects that item only.
- Challenge never penalises a topic.
- Show less / dislike penalise a topic.

## Run locally

### Server
```bash
cd server
npm i
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm test
npm start                   # http://localhost:8080
```
Without `MONGODB_URI`, the server uses an in-memory fallback (dev only, data is lost on restart).

### Client
```bash
cd client
npm i
npm run dev                 # http://localhost:5173 (proxies /api)
```

## Environment variables
See `server/.env.example`: `PORT`, `MONGODB_URI`, `MONGODB_DB`, `CORS_ORIGIN`, `JWT_SECRET`. Never commit the real `.env` file.

## Deploy (Render + Vercel)
- **Database:** Create a MongoDB Atlas cluster, allow access (`0.0.0.0/0` in Network Access), and copy the connection string into `MONGODB_URI`.
- **API (Render):** Create a new **Web Service** from this GitHub repo:
  - Root Directory: `server`
  - Build Command: `npm install`
  - Start Command: `node src/index.js`
  - Environment Variables: `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, and `CORS_ORIGIN` (set to your Vercel frontend URL once deployed).
- **Frontend (Vercel):** Import the same GitHub repo as a new project:
  - Root Directory: `client`
  - Framework Preset: `Vite` (Build: `npm run build`, Output: `dist`)
  - Environment Variable: `VITE_API_URL=https://<your-render-api-url>` (no trailing slash)
- **Verify:** `BASE_URL=https://<your-vercel-url> npx playwright test`

## API examples
```text
GET  /api/feed/u-demo1?limit=3
POST /api/events   {"userId":"u-demo1","contentId":"ai2","action":"challenge","eventId":"e1"}
POST /api/trends   {"scores":{"Economics":1}}
POST /api/judge/shift
GET  /api/health
```

## Accounts
Optional. Guests (random ID stored in the browser) work without signing up. `POST /api/auth/register` and `POST /api/auth/login` return a 7-day HS256 token (scrypt-hashed passwords, built-in crypto, no extra packages). Once a profile is claimed by an account, its API calls need `Authorization: Bearer <token>`. Registering keeps the current guest progress. Set `JWT_SECRET` in production. Login is rate-limited (8 failures per 15 min per IP + username, in-memory).

## Roadmap
- Blindspot
- Dedicated Perspective Shift page
- Rabbit Hole
- Synapse / Curioverse Duel
- Live deployment (Render + Vercel)

## Team
Built for a hackathon by:
- Alveena Zafar
- Ayela Hamid
- Rajeeha Kashif

## Team Collaboration
Built Curioverse collaboratively as a team of three, working together on development, brainstorming, testing, and implementation. We combined our skills and ideas to create an interactive, explainable learning and recommendation platform.
