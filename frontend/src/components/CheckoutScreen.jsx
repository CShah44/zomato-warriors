import { useState } from 'react';
import { DAY_NAMES, prettyDate, slotsFor } from '../dates.js';
import { MEAL_LABEL, inr } from '../constants.js';
import { api } from '../api.js';

export default function CheckoutScreen({ plan, weekStart, kitchens, assignments, onBack, onPaid }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const byId = Object.fromEntries(kitchens.map((k) => [k.id, k]));
  const slots = slotsFor(plan, weekStart).map((s) => ({ ...s, kitchenId: assignments[`${s.date}|${s.meal}`] }));
  const perKitchen = {};
  slots.forEach((s) => { perKitchen[s.kitchenId] = (perKitchen[s.kitchenId] ?? 0) + 1; });
  const mealWord = plan.meals === 'both' ? 'lunch + dinner' : plan.meals;

  const pay = async () => {
    setBusy(true); setErr(null);
    try {
      const { subscriptionId } = await api.createSubscription(plan.id, { weekStart, slots });
      onPaid(subscriptionId, slots);
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <section>
      <h2>Checkout</h2>
      <p className="muted">One payment. Swiggy splits it and pays each kitchen behind the scenes.</p>
      <div className="checkout">
        <div className="card">
          <h3>Your week</h3>
          <table className="summary">
            <tbody>
              {slots.map((s) => (
                <tr key={`${s.date}${s.meal}`}>
                  <td>{DAY_NAMES[(new Date(`${s.date}T00:00:00Z`).getUTCDay() + 6) % 7]} {prettyDate(s.date)}</td>
                  <td className="muted">{MEAL_LABEL[s.meal]}</td>
                  <td><b>{byId[s.kitchenId]?.name}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card pay">
          <h3>Payment summary</h3>
          <div className="row"><span>{plan.daysPerWeek} days/week · {mealWord}</span><b>{inr(plan.pricePerMonth)}</b></div>
          <div className="row muted small"><span>Kitchens this week</span><span>{Object.keys(perKitchen).length}</span></div>
          <hr />
          <div className="row total"><span>Pay once</span><b>{inr(plan.pricePerMonth)}</b></div>
          <div className="split">
            <div className="muted small">How Swiggy splits it this week</div>
            {Object.entries(perKitchen).map(([id, n]) => (
              <div className="row small" key={id}><span>{byId[id]?.name}</span><span>{n} meal{n > 1 ? 's' : ''}</span></div>
            ))}
          </div>
          {err && <div className="error">{err}</div>}
          <button className="btn wide" disabled={busy} onClick={pay}>{busy ? 'Processing…' : `Pay ${inr(plan.pricePerMonth)}`}</button>
          <div className="muted small center">Prototype: no real payment is taken.</div>
        </div>
      </div>
      <div className="actions"><button className="btn ghost" onClick={onBack}>← Calendar</button></div>
    </section>
  );
}
