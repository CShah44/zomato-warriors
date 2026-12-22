import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { DAY_NAMES, prettyDate, slotsFor } from '../dates.js';
import { MEAL_ICON, MEAL_TEXT, TYPE_META, inr } from '../constants.js';
import { api } from '../api.js';
import GharSePass from './GharSePass.jsx';
import { Hint } from './Onboarding.jsx';
import { ActionBar, AnimatedNumber, Confetti, ScreenHeader, Spinner, ease, springSoft, useToast } from './ui.jsx';

const dayName = (date) => DAY_NAMES[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];

export default function CheckoutScreen({ plan, weekStart, kitchens, stamps, assignments, onBack, onPaid }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const toast = useToast();
  const byId = Object.fromEntries(kitchens.map((k) => [k.id, k]));
  const slots = slotsFor(plan, weekStart).map((s) => ({ ...s, kitchenId: assignments[`${s.date}|${s.meal}`] }));
  const perKitchen = {};
  slots.forEach((s) => { perKitchen[s.kitchenId] = (perKitchen[s.kitchenId] ?? 0) + 1; });
  const shares = Object.entries(perKitchen).map(([id, n]) => ({ k: byId[id], n })).filter((x) => x.k).sort((a, b) => b.n - a.n);
  const byDate = [];
  slots.forEach((s) => {
    const last = byDate[byDate.length - 1];
    if (last?.date === s.date) last.items.push(s); else byDate.push({ date: s.date, items: [s] });
  });

  const pay = async () => {
    setBusy(true);
    try {
      await api.createSubscription(plan.id, { weekStart, slots });
      setDone(true);
    } catch (e) { toast({ type: 'error', text: e.message }); setBusy(false); }
  };

  return (
    <section className="screen">
      <ScreenHeader eyebrow="Step 4 · Checkout" title={<>One payment, <span className="hl">{shares.length} kitchens</span></>}>
        You pay Swiggy once. Swiggy splits it and pays each kitchen for the meals it cooks.
      </ScreenHeader>

      <Hint id="checkout" title="Almost there">
        Check your week on the left. The bar shows how your one payment is shared between kitchens. No real money is taken.
      </Hint>

      <div className="checkout">
        <motion.div className="receipt" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}>
          <div className="receipt-head">
            <span className="eyebrow">Your week</span>
            <span className="mono muted">{prettyDate(weekStart)} → {prettyDate(byDate[byDate.length - 1].date)}</span>
          </div>
          <ol className="receipt-days">
            {byDate.map((d, i) => (
              <motion.li key={d.date} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05, duration: 0.3, ease }}>
                <div className="rd-day"><b>{dayName(d.date)}</b><span className="mono">{prettyDate(d.date)}</span></div>
                <div className="rd-meals">
                  {d.items.map((s) => {
                    const k = byId[s.kitchenId];
                    return (
                      <div key={s.meal} className={`rd-meal tone-${TYPE_META[k.type].tone}`}>
                        <span className="rd-when">{MEAL_ICON[s.meal]}</span>
                        <span className="rd-name">{k.name}</span>
                        <span className="rd-type">{TYPE_META[k.type].short}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.li>
            ))}
          </ol>
          <div className="receipt-zig" aria-hidden />
        </motion.div>

        <motion.div className="paycard card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease, delay: 0.08 }}>
          <div className="pay-line">
            <div>
              <div className="pay-plan">{plan.daysPerWeek} days · {MEAL_TEXT[plan.meals]}</div>
              <div className="muted small">Monthly GharSe plan · renews every 30 days</div>
            </div>
            <b className="tnum">{inr(plan.pricePerMonth)}</b>
          </div>

          <div className="split-viz">
            <div className="split-head">
              <span className="eyebrow">How Swiggy splits it this week</span>
              <span className="muted small tnum">{slots.length} meals</span>
            </div>
            <div className="split-bar">
              {shares.map(({ k, n }, i) => (
                <motion.span
                  key={k.id}
                  className={`split-seg tone-${TYPE_META[k.type].tone}`}
                  style={{ flexGrow: n, transformOrigin: 'left' }}
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ delay: 0.25 + i * 0.07, duration: 0.5, ease }}
                  title={`${k.name}: ${n}`}
                />
              ))}
            </div>
            <ul className="split-list">
              {shares.map(({ k, n }) => (
                <li key={k.id} className={`tone-${TYPE_META[k.type].tone}`}>
                  <i /><span className="split-name">{k.name}</span>
                  <span className="muted tnum">{n} meal{n > 1 ? 's' : ''}</span>
                  <b className="tnum">{Math.round((n / slots.length) * 100)}%</b>
                </li>
              ))}
            </ul>
          </div>

          <div className="pay-total">
            <span>Pay once</span>
            <b className="tnum"><AnimatedNumber value={plan.pricePerMonth} format={inr} /></b>
          </div>
          <motion.button className="btn btn-primary btn-xl" disabled={busy} onClick={pay} whileTap={{ scale: 0.98 }}>
            {busy ? <><Spinner /> Issuing your pass…</> : <><Lock size={17} /> Pay {inr(plan.pricePerMonth)}</>}
          </motion.button>
          <div className="pay-note"><ShieldCheck size={14} /> Prototype — no real payment is taken.</div>
        </motion.div>
      </div>

      <ActionBar>
        <button className="btn btn-ghost" onClick={onBack} disabled={busy}><ArrowLeft size={18} /> Edit week</button>
        <div className="ab-summary right"><b className="tnum">{inr(plan.pricePerMonth)}</b><span className="muted">{shares.length} kitchens · {slots.length} meals this week</span></div>
      </ActionBar>

      <AnimatePresence>
        {done && (
          <motion.div className="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <Confetti />
            <motion.div className="success-inner" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...springSoft, delay: 0.1 }}>
              <motion.div className="success-pass" initial={{ y: -60, rotate: -6, scale: 0.9 }} animate={{ y: 0, rotate: -2, scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.15 }}>
                <GharSePass plan={plan} weekStart={weekStart} stamps={stamps} status="ACTIVE" />
              </motion.div>
              <h2>You’re on GharSe 🎉</h2>
              <p className="muted">{slots.length} meals from {shares.length} kitchens, all set for the week of {prettyDate(weekStart)}.</p>
              <motion.button className="btn btn-primary btn-xl" onClick={onPaid} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} autoFocus>
                See today’s meals <ArrowRight size={18} className="btn-arrow" />
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
