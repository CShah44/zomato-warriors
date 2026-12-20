import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

process.env.DEMO_STEP_SECONDS = '0.05';
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => { server.closeAllConnections(); server.close(); });

const call = async (method, path, body, headers = {}) => {
  const r = await fetch(base + path, {
    method, headers: { 'content-type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, body: await r.json() };
};

test('full journey', async () => {
  const kitchens = (await call('GET', '/kitchens')).body;
  assert.ok(kitchens.length >= 10);
  assert.deepEqual(Object.keys(kitchens[0]).sort(), ['distanceKm', 'id', 'name', 'pricePerMeal', 'rating', 'source', 'type']);
  assert.ok(kitchens.some((k) => k.source === 'seed'));

  const menu = (await call('GET', `/kitchens/${kitchens[0].id}/menu`)).body;
  assert.equal(menu.days.length, 7);
  assert.equal((await call('GET', '/kitchens/nope/menu')).status, 404);

  const plans = (await call('GET', '/plans')).body;
  assert.equal(plans.length, 6);

  const schedule = { weekStart: '2026-12-21', slots: [
    { date: '2026-12-21', meal: 'lunch', kitchenId: kitchens[0].id },
    { date: '2026-12-22', meal: 'lunch', kitchenId: kitchens[1].id },
  ] };
  assert.equal((await call('POST', '/subscriptions', { planId: 'plan_5_dinner', schedule })).status, 400); // wrong meal
  assert.equal((await call('POST', '/subscriptions', { planId: 'plan_5_lunch', schedule: { ...schedule, weekStart: '2026-12-22' } })).status, 400); // not Monday
  const created = await call('POST', '/subscriptions', { planId: 'plan_5_lunch', schedule });
  assert.equal(created.status, 201);

  // swap before cutoff works, after cutoff is rejected
  const early = { 'x-demo-now': '2026-12-21T06:00:00+05:30' };
  const swapped = await call('PUT', '/schedule/2026-12-21/lunch', { kitchenId: kitchens[2].id }, early);
  assert.equal(swapped.status, 200);
  assert.equal(swapped.body.slots[0].kitchenId, kitchens[2].id);
  const late = await call('PUT', '/schedule/2026-12-21/lunch', { kitchenId: kitchens[3].id }, { 'x-demo-now': '2026-12-21T09:00:00+05:30' });
  assert.equal(late.status, 409);
  assert.equal(late.body.error.code, 'CUTOFF_PASSED');

  const today = (await call('GET', '/today', null, early)).body;
  assert.equal(today.meals[0].canSwap, true);

  const order = await call('POST', '/orders/simulate', { date: '2026-12-21', meal: 'lunch' });
  assert.equal(order.status, 201);
  assert.equal(order.body.status, 'placed');
  const again = await call('POST', '/orders/simulate', { date: '2026-12-21', meal: 'lunch' });
  assert.equal(again.body.id, order.body.id); // idempotent
  assert.equal((await call('POST', '/orders/simulate', { date: '2026-12-25', meal: 'lunch' })).status, 404);

  assert.equal((await call('POST', `/orders/${order.body.id}/rating`, { rating: 5 })).status, 409);
  await new Promise((r) => setTimeout(r, 150));
  assert.equal((await call('GET', `/orders/${order.body.id}`)).body.status, 'delivered');
  assert.equal((await call('POST', `/orders/${order.body.id}/rating`, { rating: 5 })).body.rating, 5);
});

test('malformed json and unknown routes give clean errors', async () => {
  const r = await fetch(base + '/subscriptions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
  assert.equal(r.status, 400);
  assert.equal((await call('GET', '/nope')).status, 404);
});

test('safety: place_food_order is blocked', async () => {
  const { callTool } = await import('../src/swiggy/client.js');
  await assert.rejects(() => callTool('place_food_order', {}), /blocked/);
});
