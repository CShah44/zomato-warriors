import { useCallback, useEffect, useState } from 'react';
import KitchenPicker from './KitchenPicker.jsx';
import { api } from '../api.js';
import { MEAL_LABEL, TYPE_META } from '../constants.js';
import { prettyDate, prettyTime } from '../dates.js';

const STEPS = [['placed', 'Order placed'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered']];

export default function TodayScreen({ kitchens, clockKey }) {
  const [today, setToday] = useState(null);
  const [msg, setMsg] = useState(null);
  const [picking, setPicking] = useState(null);
  const load = useCallback(() => api.getToday().then((t) => { setToday(t); return t; }).catch((e) => setMsg({ type: 'error', text: e.message })), []);

  useEffect(() => { load(); }, [load, clockKey]);
  // Poll while any order is still moving.
  useEffect(() => {
    const active = today?.meals.some((m) => m.order && m.order.status !== 'delivered');
    if (!active) return undefined;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [today, load]);

  const swap = async (kitchenId) => {
    const { date, meal } = picking; setPicking(null);
    try { await api.swap(date, meal, kitchenId); setMsg({ type: 'ok', text: `Swapped ${MEAL_LABEL[meal]} kitchen.` }); await load(); }
    catch (e) { setMsg({ type: 'error', text: e.code === 'CUTOFF_PASSED' ? `Too late: ${e.message}` : e.message }); }
  };
  const order = async (m) => {
    try { await api.simulateOrder(m.date, m.meal); setMsg({ type: 'ok', text: 'Order placed via Swiggy MCP (simulated).' }); await load(); }
    catch (e) { setMsg({ type: 'error', text: e.message }); }
  };
  const rate = async (id, r) => { try { await api.rate(id, r); await load(); } catch (e) { setMsg({ type: 'error', text: e.message }); } };

  return (
    <section>
      <h2>Today</h2>
      {today && <p className="muted">{prettyDate(today.date)} · your meals for the day</p>}
      {msg && <div className={msg.type === 'ok' ? 'notice' : 'error'} onClick={() => setMsg(null)}>{msg.text}</div>}
      {today && today.meals.length === 0 && <div className="card muted">No meals scheduled for this date. Change the demo clock at the top.</div>}
      {today?.meals.map((m) => {
        const o = m.order;
        const stepIdx = o ? STEPS.findIndex(([s]) => s === o.status) : -1;
        return (
          <div className="card today" key={m.meal}>
            <div className="today-head">
              <span className="pill pill-meal">{MEAL_LABEL[m.meal]}</span>
              <span className="muted small">{o ? 'Ordered' : m.canSwap ? `Swap until ${prettyTime(m.cutoffAt)}` : `Cutoff passed at ${prettyTime(m.cutoffAt)}`}</span>
            </div>
            <div className="today-kitchen">
              <span className="big-icon">{TYPE_META[m.kitchen.type].icon}</span>
              <div><div className="kname">{m.kitchen.name}</div><div className="muted small">{TYPE_META[m.kitchen.type].label} · {m.kitchen.distanceKm} km · ⭐ {m.kitchen.rating}</div></div>
            </div>
            {!o && (
              <div className="actions left">
                <button className="btn ghost" disabled={!m.canSwap} onClick={() => setPicking(m)}>🔄 Swap kitchen</button>
                <button className="btn" onClick={() => order(m)}>Place today's order</button>
              </div>
            )}
            {!m.canSwap && !o && <div className="muted small">Swapping is closed for this meal.</div>}
            {o && (
              <>
                <div className="steps">
                  {STEPS.map(([s, label], i) => <div key={s} className={`step ${i <= stepIdx ? 'done' : ''}`}><i />{label}</div>)}
                </div>
                {o.cart?.mode === 'swiggy_mcp' && <div className="muted small">Real Swiggy cart built via MCP{o.cart.toPay != null ? ` · ₹${o.cart.toPay}` : ''}</div>}
                {o.status === 'delivered' && (
                  <div className="rate">
                    <span>{o.rating ? 'Thanks for rating!' : 'How was your meal?'}</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} className={`star ${o.rating >= n ? 'on' : ''}`} disabled={Boolean(o.rating)} onClick={() => rate(o.id, n)}>★</button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
      {picking && (
        <KitchenPicker title={`Swap ${MEAL_LABEL[picking.meal]} kitchen`} kitchens={kitchens} currentId={picking.kitchen.id} onClose={() => setPicking(null)} onPick={swap} />
      )}
    </section>
  );
}
