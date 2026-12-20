import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { PLANS } from './data/seed.js';
import { getKitchens, getKitchen, getMenu, getSwiggyDetails } from './catalog.js';
import {
  ApiError, isDate, nowFrom, todayIST, cutoffInfo, validateSchedule,
} from './logic.js';
import { callTool, isLoggedIn } from './swiggy/client.js';

// Express 4 does not catch rejected promises, so async handlers are wrapped.
const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const uid = (p) => `${p}_${crypto.randomBytes(5).toString('hex')}`;

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  // ---- in-memory state (resets on restart; fine for a prototype) ----
  const subscriptions = new Map(); // id -> { id, planId, schedule }
  const orders = new Map(); // id -> { id, date, meal, kitchenId, createdAt, rating?, cart? }
  let latestSub = null;

  const sub = (req) => {
    const id = req.get('x-subscription-id') ?? req.query.subscriptionId ?? latestSub;
    const s = id && subscriptions.get(id);
    if (!s) throw new ApiError(404, 'NO_SUBSCRIPTION', 'No subscription found. Create one with POST /subscriptions first.');
    return s;
  };
  const stepMs = () => Number(process.env.DEMO_STEP_SECONDS ?? 15) * 1000;
  const statusOf = (o, now = new Date()) => {
    const el = now.getTime() - o.createdAt;
    return el < stepMs() ? 'placed' : el < 2 * stepMs() ? 'out_for_delivery' : 'delivered';
  };
  const publicOrder = (o) => ({
    id: o.id, date: o.date, meal: o.meal, kitchenId: o.kitchenId, status: statusOf(o),
    ...(o.rating ? { rating: o.rating } : {}), ...(o.cart ? { cart: o.cart } : {}),
  });

  // ---- core contract endpoints ----
  app.get('/', (_req, res) => res.json({
    name: 'MealPass API', status: 'running',
    try: ['/kitchens', '/plans', '/kitchens/k_annapurna/menu', '/health'],
    docs: 'See docs/API.md for every endpoint',
  }));
  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.get('/kitchens', (_req, res) => res.json(getKitchens()));

  app.get('/kitchens/:id/menu', (req, res) => {
    const menu = getMenu(req.params.id);
    if (!menu) throw new ApiError(404, 'KITCHEN_NOT_FOUND', `No menu for kitchen ${req.params.id}`);
    res.json(menu);
  });

  app.get('/plans', (_req, res) => res.json(PLANS));

  app.post('/subscriptions', (req, res) => {
    const { planId, schedule } = req.body ?? {};
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) throw new ApiError(400, 'UNKNOWN_PLAN', `Unknown planId: ${planId}`);
    const clean = validateSchedule(schedule, plan, (id) => Boolean(getKitchen(id)));
    const id = uid('sub');
    subscriptions.set(id, { id, planId, schedule: clean });
    latestSub = id;
    res.status(201).json({ subscriptionId: id });
  });

  app.put('/schedule/:date/:meal', (req, res) => {
    const { date, meal } = req.params;
    const { kitchenId } = req.body ?? {};
    if (!isDate(date) || !['lunch', 'dinner'].includes(meal)) throw new ApiError(400, 'INVALID_SLOT', 'Bad date or meal');
    if (!getKitchen(kitchenId)) throw new ApiError(400, 'UNKNOWN_KITCHEN', `Unknown kitchenId: ${kitchenId}`);
    const s = sub(req);
    const slot = s.schedule.slots.find((x) => x.date === date && x.meal === meal);
    if (!slot) throw new ApiError(404, 'SLOT_NOT_FOUND', `No ${meal} slot on ${date} in this subscription`);
    const { cutoffAt, cutoffPassed } = cutoffInfo(date, meal, nowFrom(req));
    if (cutoffPassed) throw new ApiError(409, 'CUTOFF_PASSED', `Cutoff for ${meal} on ${date} was ${cutoffAt}; it can no longer be changed`);
    const placed = [...orders.values()].some((o) => o.date === date && o.meal === meal);
    if (placed) throw new ApiError(409, 'ALREADY_ORDERED', 'This meal has already been ordered');
    slot.kitchenId = kitchenId;
    res.json(s.schedule);
  });

  app.post('/orders/simulate', asyncH(async (req, res) => {
    const { date, meal } = req.body ?? {};
    if (!isDate(date) || !['lunch', 'dinner'].includes(meal)) throw new ApiError(400, 'INVALID_SLOT', 'date (YYYY-MM-DD) and meal (lunch|dinner) are required');
    const s = sub(req);
    const slot = s.schedule.slots.find((x) => x.date === date && x.meal === meal);
    if (!slot) throw new ApiError(404, 'SLOT_NOT_FOUND', `No ${meal} slot on ${date} in this subscription`);
    const existing = [...orders.values()].find((o) => o.date === date && o.meal === meal && o.subId === s.id);
    if (existing) return res.json(publicOrder(existing)); // idempotent

    const order = { id: uid('ord'), subId: s.id, date, meal, kitchenId: slot.kitchenId, createdAt: Date.now() };
    order.cart = await buildCart(slot.kitchenId);
    orders.set(order.id, order);
    res.status(201).json(publicOrder(order));
  }));

  // ---- extra endpoints (additive; they don't change the contract) ----
  app.get('/subscriptions/:id', (req, res) => {
    const s = subscriptions.get(req.params.id);
    if (!s) throw new ApiError(404, 'NO_SUBSCRIPTION', 'Unknown subscription');
    res.json({ subscriptionId: s.id, planId: s.planId, schedule: s.schedule });
  });

  app.get('/schedule', (req, res) => res.json(sub(req).schedule));

  // Everything the "Today" screen needs: today's meals, cutoff, whether swap is allowed, order status.
  app.get('/today', (req, res) => {
    const s = sub(req);
    const now = nowFrom(req);
    const date = todayIST(now);
    const meals = s.schedule.slots.filter((x) => x.date === date).map((slot) => {
      const order = [...orders.values()].find((o) => o.date === date && o.meal === slot.meal && o.subId === s.id);
      const c = cutoffInfo(date, slot.meal, now);
      return {
        date, meal: slot.meal, kitchen: getKitchen(slot.kitchenId),
        cutoffAt: c.cutoffAt, canSwap: !c.cutoffPassed && !order,
        order: order ? publicOrder(order) : null,
      };
    });
    res.json({ date, meals });
  });

  app.get('/orders', (req, res) => {
    const s = sub(req);
    res.json([...orders.values()].filter((o) => o.subId === s.id).map(publicOrder));
  });
  app.get('/orders/:id', (req, res) => {
    const o = orders.get(req.params.id);
    if (!o) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Unknown order');
    res.json(publicOrder(o));
  });
  app.post('/orders/:id/rating', (req, res) => {
    const o = orders.get(req.params.id);
    if (!o) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Unknown order');
    const r = Number(req.body?.rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) throw new ApiError(400, 'INVALID_RATING', 'rating must be an integer 1-5');
    if (statusOf(o) !== 'delivered') throw new ApiError(409, 'NOT_DELIVERED', 'You can rate a meal only after it is delivered');
    o.rating = r;
    res.json(publicOrder(o));
  });
  app.post('/demo/reset', (_req, res) => { subscriptions.clear(); orders.clear(); latestSub = null; res.json({ ok: true }); });

  // ---- order simulation through the Swiggy MCP (cart only, NEVER places a real order) ----
  async function buildCart(kitchenId) {
    const simulated = { mode: 'simulated', note: 'Order simulated locally; no Swiggy call made.' };
    const details = getSwiggyDetails(kitchenId);
    if (!details || process.env.LIVE_MCP !== 'true' || !(await isLoggedIn())) return simulated;
    try {
      const item = details.items.find((i) => i.id && i.inStock);
      if (!item) return simulated;
      const addr = (await callTool('get_addresses', {}))?.addresses?.[0]?.id;
      await callTool('update_food_cart', {
        restaurantId: details.swiggyId, ...(addr ? { addressId: addr } : {}),
        cartItems: [{ menu_item_id: item.id, quantity: 1 }],
      });
      const cart = await callTool('get_food_cart', { ...(addr ? { addressId: addr } : {}) });
      const toPay = cart?.pricing?.to_pay ?? cart?.data?.pricing?.to_pay ?? null;
      return { mode: 'swiggy_mcp', item: item.name, toPay, note: 'Real Swiggy cart built via MCP; order NOT placed (demo safety).' };
    } catch (e) {
      console.warn('[mcp] cart build failed, falling back to simulation:', e.message);
      return { ...simulated, note: 'Swiggy MCP unavailable; simulated locally.' };
    }
  }

  // ---- errors ----
  app.use((req, _res, next) => next(new ApiError(404, 'NOT_FOUND', `No route ${req.method} ${req.path}`)));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof ApiError) return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Request body is not valid JSON' } });
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
  });
  return app;
}
