# GharSe by Swiggy: frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (needs the backend running on :4000)
```

Switching data source: edit **src/config.js** only.
- `USE_MOCK = true`: runs entirely from `src/mock/*.json`, no backend needed.
- `USE_MOCK = false` and `API_BASE = '<backend url>'`: uses the real backend.

Screens: Plan → Kitchens → Calendar → Checkout → Today (swap, order, rating).
The "Demo clock" in the header sends `X-Demo-Now` so you can show swaps before and after the cutoff without waiting.
