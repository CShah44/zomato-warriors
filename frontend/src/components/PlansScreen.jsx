import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, ChefHat } from 'lucide-react';
import { Hint } from './Onboarding.jsx';
import { MEAL_ICON, MEAL_TEXT, inr, perMeal } from '../constants.js';
import GharSePass from './GharSePass.jsx';
import { ActionBar, AnimatedNumber, ScreenHeader, Segmented, ease, spring } from './ui.jsx';

const MEAL_BLURB = {
  lunch: 'A hot lunch between classes',
  dinner: 'Dinner after the library closes',
  both: 'Both meals, sorted for the week',
};
const MEAL_GLYPH = { lunch: MEAL_ICON.lunch, dinner: MEAL_ICON.dinner, both: `${MEAL_ICON.lunch}${MEAL_ICON.dinner}` };

export default function PlansScreen({ plans, planId, onSelect, onNext, onBrowse, weekStart, stamps }) {
  const selected = plans.find((p) => p.id === planId);
  const [days, setDays] = useState(selected?.daysPerWeek ?? 5);
  const group = plans.filter((p) => p.daysPerWeek === days);
  const best = group.reduce((a, b) => (perMeal(b) < perMeal(a) ? b : a), group[0]);

  const switchDays = (d) => {
    setDays(d);
    if (selected) {
      const twin = plans.find((p) => p.daysPerWeek === d && p.meals === selected.meals);
      if (twin) onSelect(twin.id);
    }
  };

  return (
    <section className="screen">
      <div className="split-layout">
        <div>
          <ScreenHeader eyebrow="Step 1 · Your plan" title={<>Ghar ka khana.<br /><span className="hl">A different kitchen</span> every day.</>}>
            Home-style meals from the tiffin aunty, your hostel mess and that biryani place. One monthly plan, a different kitchen each day.
          </ScreenHeader>

          <Hint id="plans" title="Start here">
            Choose 5 or 7 days, then tap a meal plan below. Your pass on the right fills in as you go.
          </Hint>

          <div className="field-label">How many days a week?</div>
          <Segmented
            id="days"
            value={days}
            onChange={switchDays}
            size="lg"
            options={[{ value: 5, label: '5 days', hint: 'Mon – Fri' }, { value: 7, label: '7 days', hint: 'Every day' }]}
          />

          <div className="field-label">Which meals?</div>
          <div className={`plan-grid ${selected ? '' : 'nudge'}`} role="radiogroup">
            {group.map((p, i) => {
              const on = p.id === planId;
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={`plan-card ${on ? 'on' : ''}`}
                  onClick={() => onSelect(p.id)}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease, delay: 0.05 + i * 0.06 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {on && <motion.span layoutId="plan-ring" className="plan-ring" transition={spring} />}
                  <div className="plan-top">
                    <span className="plan-glyph" aria-hidden>{MEAL_GLYPH[p.meals]}</span>
                    {p.id === best?.id && <span className="badge badge-saffron">Best value</span>}
                    <span className={`radio ${on ? 'on' : ''}`} aria-hidden>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring}><Check size={12} strokeWidth={3.5} /></motion.span>}</span>
                  </div>
                  <div className="plan-name">{MEAL_TEXT[p.meals]}</div>
                  <div className="plan-blurb">{MEAL_BLURB[p.meals]}</div>
                  <div className="plan-foot">
                    <span className="plan-price"><AnimatedNumber value={p.pricePerMonth} format={inr} /><small>/mo</small></span>
                    <span className="plan-per mono">≈ <AnimatedNumber value={perMeal(p)} format={inr} />/meal</span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <button type="button" className="browse-link" onClick={onBrowse}>
            <ChefHat size={16} /> Not sure yet? <b>Browse the kitchens first</b> <ArrowRight size={14} className="btn-arrow" />
          </button>

          <ul className="perks">
            <li><span>🔁</span>Swap any meal until the morning cutoff</li>
            <li><span>💳</span>One payment, split across kitchens by Swiggy</li>
            <li><span>🛵</span>Delivered with the campus batch, so it costs less</li>
          </ul>
        </div>

        <aside className="pass-aside">
          <GharSePass plan={selected} weekStart={weekStart} stamps={stamps} />
          <p className="pass-caption">{selected ? 'Your pass updates as you plan the week.' : 'Pick a plan to issue your pass.'}</p>
        </aside>
      </div>

      <ActionBar>
        <div className="ab-summary">
          {selected
            ? <><b>{selected.daysPerWeek} days · {MEAL_TEXT[selected.meals]}</b><span className="muted">{inr(selected.pricePerMonth)} a month</span></>
            : <span className="muted">Choose a plan to continue</span>}
        </div>
        <button className="btn btn-primary" onClick={onNext}>
          Browse kitchens <ArrowRight size={18} className="btn-arrow" />
        </button>
      </ActionBar>
    </section>
  );
}
