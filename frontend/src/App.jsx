import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Bike, CalendarDays, Check, ChefHat, CircleHelp, Clock3, CreditCard, Lock, Ticket } from 'lucide-react';
import { api, setDemoNow } from './api.js';
import { upcomingMonday } from './dates.js';
import { BrandMark, ToastProvider, Wordmark, ease, spring, useToast } from './components/ui.jsx';
import { Splash, TipsProvider, Tour, useTips } from './components/Onboarding.jsx';
import PlansScreen from './components/PlansScreen.jsx';
import KitchensScreen from './components/KitchensScreen.jsx';
import CalendarScreen from './components/CalendarScreen.jsx';
import CheckoutScreen from './components/CheckoutScreen.jsx';
import TodayScreen from './components/TodayScreen.jsx';

const STEPS = [
  { id: 'plans', label: 'Plan', icon: Ticket },
  { id: 'kitchens', label: 'Kitchens', icon: ChefHat },
  { id: 'calendar', label: 'Your week', icon: CalendarDays },
  { id: 'checkout', label: 'Pay', icon: CreditCard },
  { id: 'today', label: 'Today', icon: Bike },
];

const SPLASH_MS = 2400;

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <TipsProvider>
          <Shell />
        </TipsProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

function Shell() {
  const toast = useToast();
  const { seen, setTourOpen, replay } = useTips();
  const [splashDone, setSplashDone] = useState(false);
  const [step, setStep] = useState('plans');
  const [plans, setPlans] = useState([]);
  const [kitchens, setKitchens] = useState([]);
  const [planId, setPlanId] = useState(null);
  const [assignments, setAssignments] = useState({});
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState(null);
  const weekStart = useMemo(upcomingMonday, []);
  const [clock, setClock] = useState('mon7');

  const clocks = {
    real: ['Real time', null],
    mon7: ['Mon 7:00 AM · before cutoffs', `${weekStart}T07:00:00+05:30`],
    mon9: ['Mon 9:00 AM · lunch locked', `${weekStart}T09:00:00+05:30`],
    mon11: ['Mon 11:00 AM · both locked', `${weekStart}T11:00:00+05:30`],
  };
  setDemoNow(clocks[clock][1]); // set synchronously so the next request already carries it

  const load = () => {
    setError(null);
    Promise.all([api.getPlans(), api.getKitchens()])
      .then(([p, k]) => { setPlans(p); setKitchens(k); })
      .catch((e) => setError(e.message));
  };
  useEffect(load, []);

  // Splash stays up for its animation (and until data arrives), then hands over to the tour on a first visit.
  const loaded = plans.length > 0 || Boolean(error);
  const [minTimePassed, setMinTimePassed] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMinTimePassed(true), SPLASH_MS); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!splashDone && loaded && minTimePassed) {
      setSplashDone(true);
      if (!seen.tour && !error) setTimeout(() => setTourOpen(true), 450);
    }
  }, [loaded, minTimePassed, splashDone]); // eslint-disable-line react-hooks/exhaustive-deps

  const plan = plans.find((p) => p.id === planId);
  const byId = useMemo(() => Object.fromEntries(kitchens.map((k) => [k.id, k])), [kitchens]);
  const stamps = useMemo(() => {
    const out = {};
    for (const [key, id] of Object.entries(assignments)) if (byId[id]) out[key] = byId[id];
    return out;
  }, [assignments, byId]);

  const canGo = (s) => s === 'plans' || s === 'kitchens' || (['calendar', 'checkout'].includes(s) && plan) || (s === 'today' && subscribed);
  const lockedReason = (s) => (s === 'today' ? 'Today unlocks once your plan is paid for.' : 'Pick a plan first — then you can plan your week.');
  const pick = (id) => {
    const next = plans.find((p) => p.id === id);
    // Keep assignments that still fit the new plan.
    setAssignments((a) => Object.fromEntries(Object.entries(a).filter(([k]) => {
      const [date, meal] = k.split('|');
      const dayIdx = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${weekStart}T00:00:00Z`)) / 864e5;
      return dayIdx < next.daysPerWeek && (next.meals === 'both' || next.meals === meal);
    })));
    setPlanId(id);
  };

  // Direction-aware page transitions.
  const idx = STEPS.findIndex((s) => s.id === step);
  const prevIdx = useRef(idx);
  const dir = idx >= prevIdx.current ? 1 : -1;
  useEffect(() => { prevIdx.current = idx; }, [idx]);
  const go = (s) => { setStep(s); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const common = { plan, weekStart, kitchens, stamps };

  return (
        <div className="app">
          <header className="topbar">
            <div className="topbar-inner">
              <button className="brand" onClick={() => go('plans')} aria-label="GharSe by Swiggy, home">
                <BrandMark />
                <Wordmark />
              </button>

              <nav className="stepper" aria-label="Steps">
                {STEPS.map((s, i) => {
                  const on = s.id === step;
                  const done = s.id === 'plans' ? Boolean(plan) && !on : i < idx || (subscribed && i < 4);
                  const Icon = s.icon;
                  return (
                    <button key={s.id} className={`step-btn ${on ? 'on' : ''} ${done ? 'done' : ''}`} aria-disabled={!canGo(s.id)} onClick={() => (canGo(s.id) ? go(s.id) : toast({ type: 'info', text: lockedReason(s.id) }))} aria-current={on ? 'step' : undefined} title={canGo(s.id) ? undefined : lockedReason(s.id)}>
                      {on && <motion.span layoutId="step-pill" className="step-pill" transition={spring} />}
                      <span className="step-ico">
                        <AnimatePresence mode="popLayout" initial={false}>
                          {done && !on
                            ? <motion.span key="c" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={spring}><Check size={14} strokeWidth={3} /></motion.span>
                            : <motion.span key={canGo(s.id) ? 'i' : 'l'} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>{canGo(s.id) ? <Icon size={15} strokeWidth={2.2} /> : <Lock size={13} strokeWidth={2.4} />}</motion.span>}
                        </AnimatePresence>
                      </span>
                      <span className="step-label">{s.label}</span>
                    </button>
                  );
                })}
              </nav>

              <label className="clock" title="Demo only: pretends it is a different time so cutoffs can be shown">
                <span className="clock-dot" aria-hidden />
                <Clock3 size={15} />
                <span className="clock-label">Demo clock</span>
                <select value={clock} onChange={(e) => setClock(e.target.value)}>
                  {Object.entries(clocks).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
                </select>
              </label>
              <button className="icon-btn help-btn" onClick={replay} aria-label="How GharSe works" title="How GharSe works"><CircleHelp size={18} /></button>
            </div>
          </header>

          <main>
            {error && (
              <div className="state-card">
                <div className="state-emoji">🔌</div>
                <h3>Can’t reach the kitchen</h3>
                <p className="muted">{error}</p>
                <button className="btn" onClick={load}>Try again</button>
              </div>
            )}
            {!error && plans.length === 0 && <LoadingSkeleton />}
            {plans.length > 0 && (
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div
                  key={step}
                  custom={dir}
                  variants={{
                    enter: (d) => ({ opacity: 0, x: 28 * d }),
                    center: { opacity: 1, x: 0 },
                    exit: (d) => ({ opacity: 0, x: -20 * d }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.3, ease }}
                >
                  {step === 'plans' && <PlansScreen {...common} plans={plans} planId={planId} onSelect={pick} onNext={() => go('kitchens')} onBrowse={() => go('kitchens')} />}
                  {step === 'kitchens' && <KitchensScreen kitchens={kitchens} plan={plan} onBack={() => go('plans')} onNext={() => go(plan ? 'calendar' : 'plans')} />}
                  {plan && step === 'calendar' && <CalendarScreen {...common} assignments={assignments} setAssignments={setAssignments} onBack={() => go('kitchens')} onNext={() => go('checkout')} />}
                  {plan && step === 'checkout' && <CheckoutScreen {...common} assignments={assignments} onBack={() => go('calendar')} onPaid={() => { setSubscribed(true); go('today'); }} />}
                  {step === 'today' && subscribed && <TodayScreen {...common} clockKey={clock} demoIso={clocks[clock][1]} />}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
          <Tour />
          <AnimatePresence>{!splashDone && <Splash key="splash" />}</AnimatePresence>
        </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="skeleton-wrap" aria-busy="true" aria-label="Loading">
      <div className="sk sk-eyebrow" />
      <div className="sk sk-title" />
      <div className="sk sk-line" />
      <div className="sk-grid">
        <div className="sk sk-card" /><div className="sk sk-card" /><div className="sk sk-card" />
      </div>
    </div>
  );
}
