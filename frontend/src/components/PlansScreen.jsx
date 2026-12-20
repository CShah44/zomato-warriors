import { inr } from '../constants.js';

const mealText = { lunch: 'Lunch only', dinner: 'Dinner only', both: 'Lunch + Dinner' };

export default function PlansScreen({ plans, planId, onSelect, onNext }) {
  return (
    <section>
      <h2>Pick your plan</h2>
      <p className="muted">One monthly price. You choose a different kitchen for every day.</p>
      {[5, 7].map((days) => (
        <div key={days}>
          <h3 className="group">{days} days a week</h3>
          <div className="grid3">
            {plans.filter((p) => p.daysPerWeek === days).map((p) => (
              <button key={p.id} className={`plan ${planId === p.id ? 'selected' : ''}`} onClick={() => onSelect(p.id)}>
                <div className="plan-meals">{mealText[p.meals]}</div>
                <div className="plan-price">{inr(p.pricePerMonth)}<span>/month</span></div>
                <div className="muted small">{days === 5 ? 'Mon – Fri' : 'Every day'}</div>
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="actions"><button className="btn" disabled={!planId} onClick={onNext}>Browse kitchens →</button></div>
    </section>
  );
}
