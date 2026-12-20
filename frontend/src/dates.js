const iso = (d) => d.toISOString().slice(0, 10);
export const addDays = (date, n) => iso(new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000));
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function upcomingMonday() {
  const t = new Date();
  const d = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
  const dow = (d.getUTCDay() + 6) % 7;
  if (dow !== 0) d.setUTCDate(d.getUTCDate() + 7 - dow);
  return iso(d);
}
export const prettyDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const prettyTime = (isoStr) =>
  new Date(isoStr).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export function slotsFor(plan, weekStart) {
  const meals = plan.meals === 'both' ? ['lunch', 'dinner'] : [plan.meals];
  const out = [];
  for (let i = 0; i < plan.daysPerWeek; i++) for (const meal of meals) out.push({ date: addDays(weekStart, i), meal });
  return out;
}
