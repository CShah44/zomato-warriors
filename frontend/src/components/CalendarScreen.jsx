import { useState } from 'react';
import KitchenPicker from './KitchenPicker.jsx';
import { DAY_NAMES, addDays, prettyDate, slotsFor } from '../dates.js';
import { MEAL_LABEL, TYPE_META } from '../constants.js';

export default function CalendarScreen({ plan, weekStart, kitchens, assignments, setAssignments, onBack, onNext }) {
  const [picking, setPicking] = useState(null); // slot key
  const slots = slotsFor(plan, weekStart);
  const meals = plan.meals === 'both' ? ['lunch', 'dinner'] : [plan.meals];
  const byId = Object.fromEntries(kitchens.map((k) => [k.id, k]));
  const key = (date, meal) => `${date}|${meal}`;
  const filled = slots.filter((s) => assignments[key(s.date, s.meal)]).length;
  const distinct = new Set(Object.values(assignments)).size;

  const autoFill = () => {
    const pool = [...kitchens].sort((a, b) => b.rating - a.rating).slice(0, 7);
    const next = {};
    slots.forEach((s, i) => { next[key(s.date, s.meal)] = pool[(i + (s.meal === 'dinner' ? 3 : 0)) % pool.length].id; });
    setAssignments(next);
  };

  return (
    <section>
      <h2>Your weekly calendar</h2>
      <p className="muted">Week of {prettyDate(weekStart)}. Choose a kitchen for every meal, and mix tiffin, mess and restaurants however you like.</p>
      <div className="toolbar">
        <span className="progress">{filled} / {slots.length} meals planned · {distinct} different kitchens</span>
        <button className="btn small ghost" onClick={autoFill}>✨ Auto-suggest a varied week</button>
      </div>
      <div className="cal" style={{ gridTemplateColumns: `90px repeat(${meals.length}, 1fr)` }}>
        <div />
        {meals.map((m) => <div key={m} className="cal-head">{MEAL_LABEL[m]}</div>)}
        {Array.from({ length: plan.daysPerWeek }, (_, i) => {
          const date = addDays(weekStart, i);
          return (
            <div className="cal-row" key={date}>
              <div className="cal-day"><b>{DAY_NAMES[i]}</b><span>{prettyDate(date)}</span></div>
              {meals.map((meal) => {
                const k = byId[assignments[key(date, meal)]];
                return (
                  <button key={meal} className={`cal-cell ${k ? 'filled' : ''}`} onClick={() => setPicking({ date, meal })}>
                    {k ? (<><span className="cell-icon">{TYPE_META[k.type].icon}</span><span className="cell-name">{k.name}</span><span className="cell-sub">{TYPE_META[k.type].label}</span></>)
                       : <span className="cell-empty">+ Choose kitchen</span>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      {picking && (
        <KitchenPicker
          title={`${DAY_NAMES[(new Date(`${picking.date}T00:00:00Z`).getUTCDay() + 6) % 7]} ${prettyDate(picking.date)} · ${MEAL_LABEL[picking.meal]}`}
          kitchens={kitchens}
          currentId={assignments[key(picking.date, picking.meal)]}
          onClose={() => setPicking(null)}
          onPick={(id) => { setAssignments({ ...assignments, [key(picking.date, picking.meal)]: id }); setPicking(null); }}
        />
      )}
      <div className="actions">
        <button className="btn ghost" onClick={onBack}>← Kitchens</button>
        <button className="btn" disabled={filled < slots.length} onClick={onNext}>
          {filled < slots.length ? `Fill ${slots.length - filled} more to continue` : 'Continue to checkout →'}
        </button>
      </div>
    </section>
  );
}
