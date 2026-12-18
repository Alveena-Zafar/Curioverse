# CURIOVERSE
Scroll into curiosity. Dive into knowledge. Challenge your perspective.

MERN app whose core is a deterministic, explainable recommendation engine (`server/src/engine.js`):
`R = .30L + .25S + .15D + .10P + .10X + .10Q + trend(capped at .05) - N`, then MMR re-ranking (lambda .7).
Long-term profile moves slowly; short-term profile decays exponentially per event. Skip is item-level only, Challenge never penalises a topic, show-less/dislike penalise a topic.

## Run locally
```
cd server && npm i && cp .env.example .env   # no MONGODB_URI = in-memory fallback (dev only)
npm test && npm start                         # :8080
cd ../client && npm i && npm run dev          # :5173 (proxies /api)
```
## Deploy (AWS)
- Mongo: create MongoDB Atlas cluster, allow your server IP, put the URI in `MONGODB_URI`.
- API: AWS App Runner or Elastic Beanstalk (Node 20), start `npm start`, health check `/api/health`, env vars from `.env.example`.
- Frontend: `VITE_API_URL=https://<api-domain> npm run build`, upload `client/dist` to S3 + CloudFront (error page -> `/index.html` for routing). Set API `CORS_ORIGIN` to the CloudFront URL.
- Verify with `BASE_URL=https://<frontend> npx playwright test`.

## API examples
`GET /api/feed/u-demo1?limit=3` -> `{"ok":true,"items":[{"id":"ps1","score":0.61,"breakdown":{"L":0,...},"why":"Selected for quality, and to introduce a broad range of topics."}]}`
`POST /api/events {"userId":"u-demo1","contentId":"ai2","action":"challenge","eventId":"e1"}` -> profile + `followUp` (alternative view).
`POST /api/trends {"scores":{"Economics":1}}` · `POST /api/judge/shift` · `GET /api/health`

## Status
Done: engine, API, Mongo persistence, feed, challenge/echo/deeper follow-ups, Neural Trace + list view, Judge Lab (8 scenarios), themes, accessibility settings, Playwright smoke tests.
Not built yet: Blindspot, dedicated Perspective Shift page, Rabbit Hole, Synapse/Curioverse Duel, live AWS deployment.

## Accounts
Optional. Guests (random ID in the browser) work as before. `POST /api/auth/register|login` return a 7-day HS256 token (scrypt-hashed passwords, built-in `crypto`, no extra packages). Once a profile is claimed by an account, its API calls need `Authorization: Bearer <token>`. Registering keeps the current guest progress. Set `JWT_SECRET` in production. Login is rate-limited (8 failures / 15 min per IP+username, in-memory).
Limits: no password reset or email verification yet; guest profiles are not protected.
