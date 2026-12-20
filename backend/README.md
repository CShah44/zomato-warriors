# MealPass backend

```bash
cd backend
npm install
cp .env.example .env      # optional
npm start                 # http://localhost:4000
npm test
```

Works fully with no Swiggy login (seed kitchens + built-in sample restaurants, simulated orders).

## Optional: real Swiggy data (do this on your own laptop only)
1. `npm run swiggy:login` – opens Swiggy's login page; enter phone + OTP there. Token is saved to `.swiggy-token.json` (gitignored, owner-only).
2. `npm run swiggy:sync` – saves nearby restaurants + menus to `src/data/swiggy-cache.json` (public restaurant info only, no account data). Commit this file; the deployed server serves from it and never needs your login.
3. Optional live cart demo on your laptop: set `LIVE_MCP=true` in `.env`. Builds a real Swiggy cart (it replaces your current Swiggy cart!) but **never places an order**: `place_food_order` is blocked in code.

Never commit or deploy `.swiggy-token.json` / `.swiggy-client.json`.

Deploy (Render/Railway): root dir `backend`, build `npm install`, start `npm start`. Leave `LIVE_MCP` unset.
