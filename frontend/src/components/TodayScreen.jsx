import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight, ChefHat, Lock, MapPin, PackageCheck, ShoppingBag, Star } from 'lucide-react';
import KitchenPicker from './KitchenPicker.jsx';
import GharSePass from './GharSePass.jsx';
import { Hint } from './Onboarding.jsx';
import { api } from '../api.js';
import { MEAL_ICON, MEAL_LABEL, TYPE_META } from '../constants.js';
import { DAY_NAMES, prettyDate, prettyTime } from '../dates.js';
import { ScreenHeader, Spinner, ease, spring, springSoft, useToast } from './ui.jsx';

const STEPS = [
  { id: 'placed', label: 'Order placed', icon: ShoppingBag },
  { id: 'out_for_delivery', label: 'On the way', icon: ChefHat },
  { id: 'delivered', label: 'Delivered', icon: PackageCheck },
];
const WINDOW_MS = 3 * 3600e3; // ring shows the last 3 hours before cutoff

function useNow(demoIso) {
  const [tick, setTick] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t); }, []);
  const base = useMemo(() => ({ demo: demoIso ? Date.parse(demoIso) : null, at: Date.now() }), [demoIso]);
  return base.demo != null ? base.demo + (tick - base.at) : tick;
}

const fmtLeft = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(sec).padStart(2, '0')}`;
};

export default function TodayScreen({ kitchens, clockKey, demoIso, plan, weekStart, stamps }) {
  const [today, setToday] = useState(null);
  const [picking, setPicking] = useState(null);
  const [busy, setBusy] = useState(null);
  const toast = useToast();
  const now = useNow(demoIso);
  const load = useCallback(() => api.getToday().then((t) => { setToday(t); return t; }).catch((e) => toast({ type: 'error', text: e.message })), [toast]);

  useEffect(() => { load(); }, [load, clockKey]);
  useEffect(() => {
    const active = today?.meals.some((m) => m.order && m.order.status !== 'delivered');
    if (!active) return undefined;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [today, load]);

  const swap = async (kitchenId) => {
    const { date, meal } = picking; setPicking(null);
    try {
      await api.swap(date, meal, kitchenId);
      toast({ type: 'ok', text: `${MEAL_LABEL[meal]} swapped to ${kitchens.find((k) => k.id === kitchenId)?.name}.` });
      await load();
    } catch (e) { toast({ type: 'error', text: e.code === 'CUTOFF_PASSED' ? `Too late — ${e.message}` : e.message }); }
  };
  const order = async (m) => {
    setBusy(m.meal);
    try { await api.simulateOrder(m.date, m.meal); toast({ type: 'ok', text: 'Order placed via Swiggy MCP.' }); await load(); }
    catch (e) { toast({ type: 'error', text: e.message }); }
    finally { setBusy(null); }
  };
  const rate = async (id, r) => {
    try { await api.rate(id, r); toast({ type: 'ok', text: `Thanks! You rated it ${r}★.` }); await load(); }
    catch (e) { toast({ type: 'error', text: e.message }); }
  };

  // Swaps happen on the server, so today's kitchens there win over the planned ones.
  const liveStamps = useMemo(() => {
    const out = { ...stamps };
    today?.meals.forEach((m) => { if (m.kitchen?.type) out[`${m.date}|${m.meal}`] = m.kitchen; });
    return out;
  }, [stamps, today]);

  const dow = today ?DAY_NAMES[(new Date(`${today.date}T00:00:00Z`).getUTCDay() + 6) % 7] : '';
  const clockText = new Date(now).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata' });

  return (
    <section className="screen">
      <div className="split-layout">
        <div>
          <ScreenHeader
            eyebrow={today ? `${dow}, ${prettyDate(today.date)}` : 'Today'}
            title={<>Today’s <span className="hl">meals</span></>}
            aside={<div className="live-clock"><span className="live-dot" /><span className="mono tnum">{clockText}</span><span className="muted small">{demoIso ? 'demo time' : 'IST'}</span></div>}
          >
            Swap a meal until the morning cutoff. After that, the kitchen starts cooking.
          </ScreenHeader>

          <Hint id="today" title="Try the demo clock">
            Swap a kitchen or place today’s order. Use the <b>Demo clock</b> at the top to jump past the lunch cutoff and see swaps lock.
          </Hint>

          {!today && <div className="sk sk-meal" />}
          {today && today.meals.length === 0 && (
            <div className="state-card">
              <div className="state-emoji">🗓️</div>
              <h3>No meals scheduled for this date</h3>
              <p className="muted">Your pass starts on {prettyDate(weekStart)}. Set the demo clock in the top bar to a Monday time to see today’s meals.</p>
            </div>
          )}

          <div className="meals">
            {today?.meals.map((m, i) => (
              <MealCard key={m.meal} m={m} i={i} now={now} busy={busy === m.meal} onSwap={() => setPicking(m)} onOrder={() => order(m)} onRate={rate} />
            ))}
          </div>
        </div>

        <aside className="pass-aside">
          <GharSePass plan={plan} weekStart={weekStart} stamps={liveStamps} today={today?.date} status="ACTIVE" />
          <p className="pass-caption">Today’s column is highlighted on your pass.</p>
        </aside>
      </div>

      <AnimatePresence>
        {picking && (
          <KitchenPicker key="swap" title={`Swap ${MEAL_LABEL[picking.meal].toLowerCase()}`} subtitle={`Open until ${prettyTime(picking.cutoffAt)}. Pick a different kitchen for today.`} kitchens={kitchens} currentId={picking.kitchen.id} onClose={() => setPicking(null)} onPick={swap} />
        )}
      </AnimatePresence>
    </section>
  );
}

function MealCard({ m, i, now, busy, onSwap, onOrder, onRate }) {
  const o = m.order;
  const t = TYPE_META[m.kitchen.type];
  const left = Date.parse(m.cutoffAt) - now;
  const open = m.canSwap && left > 0;
  const frac = Math.max(0, Math.min(1, left / WINDOW_MS));
  const stepIdx = o ? STEPS.findIndex((s) => s.id === o.status) : -1;
  const urgent = open && left < 30 * 60e3;

  return (
    <motion.article className={`meal-card tone-${t.tone}`} layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease, delay: i * 0.08 }}>
      <div className="meal-head">
        <span className="meal-tag">{MEAL_ICON[m.meal]} {MEAL_LABEL[m.meal]}</span>
        {!o && (
          <div className={`cutoff ${open ? (urgent ? 'urgent' : 'open') : 'closed'}`}>
            <svg viewBox="0 0 40 40" className="cutoff-ring" aria-hidden>
              <circle cx="20" cy="20" r="16" className="ring-track" />
              <motion.circle cx="20" cy="20" r="16" className="ring-fill" initial={false} animate={{ pathLength: open ? frac : 0 }} transition={{ duration: 0.6, ease }} />
            </svg>
            {open ? <span className="cutoff-ico"><ArrowLeftRight size={13} /></span> : <span className="cutoff-ico"><Lock size={13} /></span>}
            <div className="cutoff-text">
              <span className="mono tnum">{open ? fmtLeft(left) : prettyTime(m.cutoffAt)}</span>
              <small>{open ? `to swap · until ${prettyTime(m.cutoffAt)}` : 'swap closed'}</small>
            </div>
          </div>
        )}
        {o && <span className="ordered-tag mono">#{o.id.slice(-6).toUpperCase()}</span>}
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={m.kitchen.id} className="meal-kitchen" initial={{ opacity: 0, x: 24, rotateX: -20 }} animate={{ opacity: 1, x: 0, rotateX: 0 }} exit={{ opacity: 0, x: -24 }} transition={springSoft}>
          <span className="ktile lg" aria-hidden>{t.icon}</span>
          <div>
            <div className="meal-kname">{m.kitchen.name}</div>
            <div className="meal-kmeta">{t.label}<span className="dot" /><MapPin size={13} />{m.kitchen.distanceKm} km<span className="dot" /><Star size={12} fill="currentColor" strokeWidth={0} className="star-ico" />{m.kitchen.rating}</div>
          </div>
        </motion.div>
      </AnimatePresence>

      {!o && (
        <div className="meal-actions">
          <button className="btn btn-ghost" disabled={!m.canSwap} onClick={onSwap}>
            {m.canSwap ? <><ArrowLeftRight size={16} /> Swap kitchen</> : <><Lock size={15} /> Swap closed</>}
          </button>
          <motion.button className="btn btn-primary" onClick={onOrder} disabled={busy} whileTap={{ scale: 0.97 }}>
            {busy ? <><Spinner /> Placing…</> : <><ShoppingBag size={16} /> Place today’s order</>}
          </motion.button>
        </div>
      )}

      {o && (
        <motion.div className="tracker" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.35, ease }}>
          <div className="track">
            <div className="track-rail" />
            <motion.div className="track-fill" initial={{ scaleX: 0 }} animate={{ scaleX: stepIdx / (STEPS.length - 1) }} transition={{ duration: 0.9, ease }} />
            <motion.div className="rider-lane" initial={{ x: '0%' }} animate={{ x: `${(stepIdx / (STEPS.length - 1)) * 100}%` }} transition={{ duration: 0.9, ease }}>
              <span className={`rider ${o.status === 'out_for_delivery' ? 'moving' : ''}`}>{o.status === 'delivered' ? '🏠' : '🛵'}</span>
            </motion.div>
          </div>
          <div className="track-steps">
            {STEPS.map((s, idx) => {
              const Icon = s.icon;
              const on = idx <= stepIdx;
              return (
                <div key={s.id} className={`tstep ${on ? 'on' : ''} ${idx === stepIdx ? 'now' : ''}`}>
                  <motion.span className="tstep-dot" animate={{ scale: idx === stepIdx ? [1, 1.18, 1] : 1 }} transition={{ duration: 0.5 }}><Icon size={13} /></motion.span>
                  {s.label}
                </div>
              );
            })}
          </div>
          {o.cart?.mode === 'swiggy_mcp' && <div className="mcp-note"><span className="live-tag"><i />Swiggy MCP</span> Real cart built{o.cart.toPay != null ? ` · ₹${o.cart.toPay}` : ''}</div>}
          {o.cart?.mode === 'simulated' && <div className="mcp-note muted">Order simulated through the Swiggy MCP flow.</div>}

          <AnimatePresence>
            {o.status === 'delivered' && <Rating key="rate" order={o} onRate={onRate} />}
          </AnimatePresence>
        </motion.div>
      )}
    </motion.article>
  );
}

function Rating({ order, onRate }) {
  const [hover, setHover] = useState(0);
  const rated = order.rating ?? 0;
  const shown = rated || hover;
  return (
    <motion.div className="rate" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}>
      <span className="rate-q">{rated ? 'Thanks for rating!' : 'How was it?'}</span>
      <div className="stars" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <motion.button
            key={n}
            className={`star ${shown >= n ? 'on' : ''}`}
            disabled={Boolean(rated)}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onClick={() => onRate(order.id, n)}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            whileHover={rated ? undefined : { scale: 1.2, rotate: -8 }}
            whileTap={{ scale: 0.85 }}
            animate={rated && rated >= n ? { scale: [1, 1.35, 1], rotate: [0, 15, 0] } : {}}
            transition={rated ? { delay: n * 0.06, duration: 0.4 } : spring}
          >
            <Star size={26} fill="currentColor" strokeWidth={0} />
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
