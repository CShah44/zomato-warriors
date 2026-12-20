import { useEffect, useMemo, useState } from 'react';
import { api, setDemoNow } from './api.js';
import { upcomingMonday } from './dates.js';
import PlansScreen from './components/PlansScreen.jsx';
import KitchensScreen from './components/KitchensScreen.jsx';
import CalendarScreen from './components/CalendarScreen.jsx';
import CheckoutScreen from './components/CheckoutScreen.jsx';
import TodayScreen from './components/TodayScreen.jsx';

const STEPS = ['plans', 'kitchens', 'calendar', 'checkout', 'today'];
const LABELS = { plans: '1 Plan', kitchens: '2 Kitchens', calendar: '3 Calendar', checkout: '4 Checkout', today: '5 Today' };

export default function App() {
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
    mon7: ['Mon 7:00 AM (before lunch cutoff)', `${weekStart}T07:00:00+05:30`],
    mon9: ['Mon 9:00 AM (lunch cutoff passed)', `${weekStart}T09:00:00+05:30`],
    mon11: ['Mon 11:00 AM (dinner cutoff passed)', `${weekStart}T11:00:00+05:30`],
  };
  useEffect(() => { setDemoNow(clocks[clock][1]); }, [clock]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    Promise.all([api.getPlans(), api.getKitchens()])
      .then(([p, k]) => { setPlans(p); setKitchens(k); })
      .catch((e) => setError(e.message));
  }, []);

  const plan = plans.find((p) => p.id === planId);
  const canGo = (s) => s === 'plans' || (s === 'kitchens' && plan) || (s === 'calendar' && plan) || (s === 'checkout' && plan) || (s === 'today' && subscribed);
  const pick = (id) => { setPlanId(id); setAssignments({}); };

  return (
    <div className="app">
      <header>
        <div className="brand">🧡 Swiggy <b>MealPass</b></div>
        <nav>
          {STEPS.map((s) => (
            <button key={s} className={`nav ${step === s ? 'on' : ''}`} disabled={!canGo(s)} onClick={() => setStep(s)}>{LABELS[s]}</button>
          ))}
        </nav>
        <label className="clock" title="Demo only: pretends it is a different time so cutoffs can be shown">
          🕒 Demo clock
          <select value={clock} onChange={(e) => setClock(e.target.value)}>
            {Object.entries(clocks).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
      </header>
      <main>
        {error && <div className="error">{error}</div>}
        {!error && plans.length === 0 && <p className="muted">Loading…</p>}
        {plans.length > 0 && step === 'plans' && <PlansScreen plans={plans} planId={planId} onSelect={pick} onNext={() => setStep('kitchens')} />}
        {plan && step === 'kitchens' && <KitchensScreen kitchens={kitchens} onBack={() => setStep('plans')} onNext={() => setStep('calendar')} />}
        {plan && step === 'calendar' && <CalendarScreen plan={plan} weekStart={weekStart} kitchens={kitchens} assignments={assignments} setAssignments={setAssignments} onBack={() => setStep('kitchens')} onNext={() => setStep('checkout')} />}
        {plan && step === 'checkout' && <CheckoutScreen plan={plan} weekStart={weekStart} kitchens={kitchens} assignments={assignments} onBack={() => setStep('calendar')} onPaid={() => { setSubscribed(true); setStep('today'); }} />}
        {step === 'today' && subscribed && <TodayScreen kitchens={kitchens} clockKey={clock} />}
      </main>
    </div>
  );
}
