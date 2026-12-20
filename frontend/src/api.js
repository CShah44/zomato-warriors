import { API_BASE, USE_MOCK } from './config.js';
import kitchensJson from './mock/kitchens.json';
import plansJson from './mock/plans.json';
import menusJson from './mock/menus.json';

// "Demo clock": sent as X-Demo-Now so cutoffs can be shown without waiting for real time.
let demoNow = null;
export const setDemoNow = (v) => { demoNow = v; };

// ---------------- real backend ----------------
async function http(method, path, body) {
  const headers = { 'content-type': 'application/json' };
  if (demoNow) headers['x-demo-now'] = demoNow;
  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error(`Cannot reach the backend at ${API_BASE}. Is it running?`);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error?.message ?? `Request failed (${res.status})`);
    err.code = json.error?.code;
    throw err;
  }
  return json;
}

const real = {
  getKitchens: () => http('GET', '/kitchens'),
  getMenu: (id) => http('GET', `/kitchens/${id}/menu`),
  getPlans: () => http('GET', '/plans'),
  createSubscription: (planId, schedule) => http('POST', '/subscriptions', { planId, schedule }),
  swap: (date, meal, kitchenId) => http('PUT', `/schedule/${date}/${meal}`, { kitchenId }),
  simulateOrder: (date, meal) => http('POST', '/orders/simulate', { date, meal }),
  getToday: () => http('GET', '/today'),
  getOrder: (id) => http('GET', `/orders/${id}`),
  rate: (id, rating) => http('POST', `/orders/${id}/rating`, { rating }),
};

// ---------------- mock (same shapes as the contract) ----------------
const mockState = { schedule: null, orders: [] };
const CUT = { lunch: 8, dinner: 10 };
const cutoffAt = (date, meal) => new Date(`${date}T${String(CUT[meal]).padStart(2, '0')}:00:00+05:30`);
const nowMock = () => (demoNow ? new Date(demoNow) : new Date());
const istDate = (d) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const orderStatus = (o) => {
  const el = Date.now() - o.createdAt;
  return el < 15000 ? 'placed' : el < 30000 ? 'out_for_delivery' : 'delivered';
};
const pubOrder = (o) => ({ id: o.id, date: o.date, meal: o.meal, kitchenId: o.kitchenId, status: orderStatus(o), ...(o.rating ? { rating: o.rating } : {}), cart: { mode: 'simulated', note: 'Mock mode' } });
const fail = (code, message) => Object.assign(new Error(message), { code });

const mock = {
  getKitchens: async () => (await wait(), kitchensJson),
  getMenu: async (id) => { await wait(); if (!menusJson[id]) throw fail('KITCHEN_NOT_FOUND', 'No menu for this kitchen'); return menusJson[id]; },
  getPlans: async () => (await wait(), plansJson),
  createSubscription: async (planId, schedule) => { await wait(); mockState.schedule = JSON.parse(JSON.stringify(schedule)); mockState.orders = []; return { subscriptionId: 'sub_mock' }; },
  swap: async (date, meal, kitchenId) => {
    await wait();
    const slot = mockState.schedule.slots.find((s) => s.date === date && s.meal === meal);
    if (!slot) throw fail('SLOT_NOT_FOUND', 'No such slot');
    if (nowMock() >= cutoffAt(date, meal)) throw fail('CUTOFF_PASSED', `Cutoff for ${meal} on ${date} has passed; it can no longer be changed`);
    slot.kitchenId = kitchenId;
    return mockState.schedule;
  },
  simulateOrder: async (date, meal) => {
    await wait();
    let o = mockState.orders.find((x) => x.date === date && x.meal === meal);
    if (!o) {
      const slot = mockState.schedule.slots.find((s) => s.date === date && s.meal === meal);
      o = { id: `ord_${Math.random().toString(16).slice(2, 8)}`, date, meal, kitchenId: slot.kitchenId, createdAt: Date.now() };
      mockState.orders.push(o);
    }
    return pubOrder(o);
  },
  getToday: async () => {
    await wait();
    const now = nowMock(), date = istDate(now);
    const meals = mockState.schedule.slots.filter((s) => s.date === date).map((s) => {
      const o = mockState.orders.find((x) => x.date === date && x.meal === s.meal);
      const c = cutoffAt(date, s.meal);
      return { date, meal: s.meal, kitchen: kitchensJson.find((k) => k.id === s.kitchenId), cutoffAt: c.toISOString(), canSwap: now < c && !o, order: o ? pubOrder(o) : null };
    });
    return { date, meals };
  },
  getOrder: async (id) => pubOrder(mockState.orders.find((o) => o.id === id)),
  rate: async (id, rating) => {
    const o = mockState.orders.find((x) => x.id === id);
    if (orderStatus(o) !== 'delivered') throw fail('NOT_DELIVERED', 'You can rate a meal only after it is delivered');
    o.rating = rating; return pubOrder(o);
  },
};

export const api = USE_MOCK ? mock : real;
