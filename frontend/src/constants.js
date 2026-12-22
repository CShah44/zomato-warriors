// `tone` maps to the --tone-<name> CSS variables in styles.css.
export const TYPE_META = {
  tiffin: { label: 'Tiffin centre', short: 'Tiffin', icon: '🍱', tone: 'tiffin' },
  mess: { label: 'Mess', short: 'Mess', icon: '🍛', tone: 'mess' },
  caterer: { label: 'Caterer', short: 'Caterer', icon: '🥘', tone: 'caterer' },
  restaurant: { label: 'Restaurant', short: 'Restaurant', icon: '🍽️', tone: 'restaurant' },
};
export const MEAL_LABEL = { lunch: 'Lunch', dinner: 'Dinner' };
export const MEAL_ICON = { lunch: '☀️', dinner: '🌙' };
export const MEAL_TEXT = { lunch: 'Lunch only', dinner: 'Dinner only', both: 'Lunch + Dinner' };
export const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

// Average meals in a month for a plan (weeks per month ≈ 30/7).
export const mealsPerMonth = (plan) => plan.daysPerWeek * (plan.meals === 'both' ? 2 : 1) * (30 / 7);
export const perMeal = (plan) => Math.round(plan.pricePerMonth / mealsPerMonth(plan));

// Stable short pass code from a string, e.g. "GS-4F2A".
export const passCode = (seed) => {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return `GS-${(h >>> 0).toString(16).slice(0, 4).toUpperCase()}`;
};
