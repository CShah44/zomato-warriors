# MealPass backend API (for the frontend)

Base URL: put it in ONE config file. Local: `http://localhost:4000`. Deployed URL comes from D.
All requests/responses are JSON. CORS is open. No login: there is a single demo user.

Errors always look like `{ "error": { "code": "CUTOFF_PASSED", "message": "..." } }` with an HTTP status 400/404/409.

## Types

```text
Kitchen   { id, name, type: "tiffin"|"mess"|"caterer"|"restaurant", distanceKm, rating, pricePerMeal, source: "seed"|"swiggy_mcp" }
Menu      { kitchenId, days: [{ day: "Mon".."Sun", lunch: [string], dinner: [string] }] }
Plan      { id, daysPerWeek: 5|7, meals: "lunch"|"dinner"|"both", pricePerMonth }
Schedule  { weekStart: "YYYY-MM-DD" (a Monday), slots: [{ date: "YYYY-MM-DD", meal: "lunch"|"dinner", kitchenId }] }
Order     { id, date, meal, kitchenId, status: "placed"|"out_for_delivery"|"delivered", rating?, cart? }
```

## Core endpoints (the agreed contract)

| Method & path | Body | Returns |
|---|---|---|
| `GET /kitchens` | | `Kitchen[]` |
| `GET /kitchens/:id/menu` | | `Menu` (404 `KITCHEN_NOT_FOUND`) |
| `GET /plans` | | `Plan[]` (6 plans) |
| `POST /subscriptions` | `{ planId, schedule }` | `201 { subscriptionId }` |
| `PUT /schedule/:date/:meal` | `{ kitchenId }` | `Schedule` (swap; `409 CUTOFF_PASSED` after cutoff) |
| `POST /orders/simulate` | `{ date, meal }` | `201 Order` (goes through the Swiggy MCP layer) |

Notes
- `POST /subscriptions`: `schedule.weekStart` must be a Monday. Slots may be partial. A 5-day plan only accepts Mon–Fri dates; a `lunch` or `dinner` plan only accepts that meal. Errors: `UNKNOWN_PLAN`, `INVALID_SCHEDULE`, `MEAL_NOT_IN_PLAN`, `DAY_NOT_IN_PLAN`, `UNKNOWN_KITCHEN`, `DUPLICATE_SLOT`.
- Swap cutoffs (IST): **lunch 08:00, dinner 10:00 on the same day**. Swapping also fails with `ALREADY_ORDERED` once the meal is ordered.
- `POST /orders/simulate` is safe to call twice (returns the same order). `Order.status` moves `placed` → `out_for_delivery` → `delivered` by itself every ~15 seconds, so poll `GET /orders/:id` to show progress. `Order.cart` is extra info, e.g. `{ mode: "swiggy_mcp" | "simulated", note }`; you can ignore it or show "via Swiggy MCP".
- The backend remembers the latest subscription, so you don't need to send its id. (Optional: header `X-Subscription-Id`.)

## Extra endpoints (added for the screens; they don't change the contract)

| Method & path | Returns |
|---|---|
| `GET /schedule` | the current `Schedule` |
| `GET /subscriptions/:id` | `{ subscriptionId, planId, schedule }` |
| `GET /today` | `{ date, meals: [{ date, meal, kitchen: Kitchen, cutoffAt (ISO), canSwap, order: Order\|null }] }`. Use for **Screen 5 (Today)**: show `cutoffAt`, enable **Swap kitchen** only when `canSwap` |
| `GET /orders` | `Order[]` |
| `GET /orders/:id` | `Order` |
| `POST /orders/:id/rating` `{ rating: 1-5 }` | `Order` (`409 NOT_DELIVERED` until delivered) |
| `POST /demo/reset` | `{ ok: true }` clears subscription + orders (handy before recording) |
| `GET /health` | `{ ok: true }` |

## Demo trick: pretend it's another time

Send the header `X-Demo-Now: 2026-12-21T07:00:00+05:30` on `GET /today` and `PUT /schedule/...` to show a swap that still works (before cutoff) or a rejected one (after cutoff), without waiting for real time.

## Example

```bash
curl localhost:4000/plans
curl -X POST localhost:4000/subscriptions -H 'content-type: application/json' \
  -d '{"planId":"plan_5_lunch","schedule":{"weekStart":"2026-12-21","slots":[{"date":"2026-12-21","meal":"lunch","kitchenId":"k_annapurna"}]}}'
curl -X PUT localhost:4000/schedule/2026-12-21/lunch -H 'content-type: application/json' \
  -H 'X-Demo-Now: 2026-12-21T06:00:00+05:30' -d '{"kitchenId":"k_amma"}'
curl -X POST localhost:4000/orders/simulate -H 'content-type: application/json' -d '{"date":"2026-12-21","meal":"lunch"}'
```

Kitchen ids to know: `k_annapurna`, `k_amma`, `k_sharma`, `k_punjabi` (tiffin), `k_hostel`, `k_green` (mess), `k_royal`, `k_spice` (caterer); restaurants have ids starting `sw_` (from Swiggy) or `r_demo_`.
