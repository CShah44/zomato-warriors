import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Eraser, Pencil, Plus, Sparkles } from 'lucide-react';
import KitchenPicker from './KitchenPicker.jsx';
import GharSePass from './GharSePass.jsx';
import { DAY_NAMES, addDays, prettyDate, slotsFor } from '../dates.js';
import { MEAL_ICON, MEAL_LABEL, TYPE_META, inr } from '../constants.js';
import { ActionBar, AnimatedNumber, ScreenHeader, ease, springSoft } from './ui.jsx';
import { Hint } from './Onboarding.jsx';

const key = (date, meal) => `${date}|${meal}`;
const dayName = (date) => DAY_NAMES[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];

export default function CalendarScreen({ plan, weekStart, kitchens, stamps, assignments, setAssignments, onBack, onNext }) {
  const [picking, setPicking] = useState(null);
  const [filling, setFilling] = useState(false);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const slots = slotsFor(plan, weekStart);
  const meals = plan.meals === 'both' ? ['lunch', 'dinner'] : [plan.meals];
  const byId = Object.fromEntries(kitchens.map((k) => [k.id, k]));
  const filled = slots.filter((s) => assignments[key(s.date, s.meal)]).length;
  const left = slots.length - filled;
  const picked = Object.values(stamps);
  const distinct = new Set(picked.map((k) => k.id)).size;
  const typeMix = Object.keys(TYPE_META).map((t) => [t, picked.filter((k) => k.type === t).length]).filter(([, n]) => n > 0);

  // Fills the week one stamp at a time, so the cascade is visible.
  const autoFill = () => {
    const pool = [...kitchens].sort((a, b) => b.rating - a.rating).slice(0, 7);
    const plan_ = slots.map((s, i) => [key(s.date, s.meal), pool[(i + (s.meal === 'dinner' ? 3 : 0)) % pool.length].id]);
    timers.current.forEach(clearTimeout);
    setFilling(true);
    setAssignments({});
    plan_.forEach(([k, id], i) => {
      timers.current.push(setTimeout(() => {
        setAssignments((a) => ({ ...a, [k]: id }));
        if (i === plan_.length - 1) setFilling(false);
      }, 90 + i * 70));
    });
  };

  return (
    <section className="screen">
      <div className="split-layout">
        <div>
          <ScreenHeader eyebrow={`Step 3 · Week of ${prettyDate(weekStart)}`} title={<>Plan your <span className="hl">week</span></>}>
            Pick a kitchen for every meal. Tiffin on Monday, mess on Tuesday, biryani on Friday — it’s your call.
          </ScreenHeader>

          <Hint id="calendar" title="Fill every slot">
            Tap a slot to choose who cooks that meal, or press <b>Auto-plan</b> for a varied week. Watch your pass collect stamps.
          </Hint>

          <div className="toolbar">
            <div className="progress-pill">
              <svg viewBox="0 0 36 36" className="ring" aria-hidden>
                <circle cx="18" cy="18" r="15" className="ring-track" />
                <motion.circle cx="18" cy="18" r="15" className="ring-fill" initial={false} animate={{ pathLength: filled / slots.length }} transition={springSoft} />
              </svg>
              <span><b className="tnum"><AnimatedNumber value={filled} /></b> of {slots.length} meals planned</span>
            </div>
            <div className="toolbar-actions">
              {filled > 0 && <button className="btn btn-quiet btn-sm" onClick={() => { timers.current.forEach(clearTimeout); setFilling(false); setAssignments({}); }}><Eraser size={15} /> Clear</button>}
              <button className="btn btn-soft btn-sm magic" onClick={autoFill} disabled={filling}>
                <Sparkles size={15} className="magic-ico" /> {filling ? 'Planning…' : 'Auto-plan a varied week'}
              </button>
            </div>
          </div>

          <div className="cal" style={{ '--cols': meals.length }}>
            <div />
            {meals.map((m) => <div key={m} className="cal-head">{MEAL_ICON[m]} {MEAL_LABEL[m]}</div>)}
            {Array.from({ length: plan.daysPerWeek }, (_, i) => {
              const date = addDays(weekStart, i);
              return (
                <div className="cal-row" key={date}>
                  <motion.div className="cal-day" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease }}>
                    <b>{DAY_NAMES[i]}</b><span className="mono">{prettyDate(date)}</span>
                  </motion.div>
                  {meals.map((meal, j) => {
                    const k = byId[assignments[key(date, meal)]];
                    const t = k && TYPE_META[k.type];
                    return (
                      <motion.button
                        key={meal}
                        type="button"
                        className={`cal-cell ${k ? `filled tone-${t.tone}` : ''}`}
                        onClick={() => setPicking({ date, meal })}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.04 + j * 0.02, duration: 0.3, ease }}
                        whileTap={{ scale: 0.97 }}
                        aria-label={`${DAY_NAMES[i]} ${MEAL_LABEL[meal]}: ${k ? k.name : 'empty'}`}
                      >
                        <AnimatePresence mode="popLayout" initial={false}>
                          {k ? (
                            <motion.span key={k.id} className="cell-inner" initial={{ opacity: 0, scale: 0.85, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: -6 }} transition={springSoft}>
                              <span className="ktile sm" aria-hidden>{t.icon}</span>
                              <span className="cell-text">
                                <span className="cell-name">{k.name}</span>
                                <span className="cell-sub">{t.short} · {inr(k.pricePerMeal)}</span>
                              </span>
                              <span className="cell-edit" aria-hidden><Pencil size={13} /></span>
                            </motion.span>
                          ) : (
                            <motion.span key="empty" className="cell-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                              <span className="cell-plus"><Plus size={14} strokeWidth={2.5} /></span> Add kitchen
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        <aside className="pass-aside">
          <GharSePass plan={plan} weekStart={weekStart} stamps={stamps} />
          <div className="variety card">
            <div className="variety-head">
              <span className="eyebrow">Variety this week</span>
              <span className="variety-num"><AnimatedNumber value={distinct} /> <small>kitchens</small></span>
            </div>
            <div className="mixbar">
              {typeMix.length === 0 && <span className="mixbar-empty" />}
              {typeMix.map(([tp, n]) => (
                <motion.span key={tp} layout className={`mix tone-${TYPE_META[tp].tone}`} style={{ flexGrow: n }} transition={springSoft} />
              ))}
            </div>
            <div className="mix-legend">
              {typeMix.length === 0 ? <span className="muted">Your mix shows up here as you plan.</span> : typeMix.map(([tp, n]) => (
                <span key={tp} className={`legend tone-${TYPE_META[tp].tone}`}><i />{TYPE_META[tp].short} <b className="tnum">{n}</b></span>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {picking && (
          <KitchenPicker
            key="picker"
            title={`${dayName(picking.date)} ${MEAL_LABEL[picking.meal].toLowerCase()}`}
            subtitle={`${prettyDate(picking.date)} · pick the kitchen that cooks this meal`}
            kitchens={kitchens}
            currentId={assignments[key(picking.date, picking.meal)]}
            onClose={() => setPicking(null)}
            onPick={(id) => { setAssignments({ ...assignments, [key(picking.date, picking.meal)]: id }); setPicking(null); }}
          />
        )}
      </AnimatePresence>

      <ActionBar>
        <button className="btn btn-ghost" onClick={onBack}><ArrowLeft size={18} /> Kitchens</button>
        <button className="btn btn-primary" disabled={left > 0} onClick={onNext}>
          {left > 0 ? `Add ${left} more meal${left > 1 ? 's' : ''}` : <>Review & pay <ArrowRight size={18} className="btn-arrow" /></>}
        </button>
      </ActionBar>
    </section>
  );
}
