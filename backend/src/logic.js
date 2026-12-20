// Pure helpers: dates, cutoffs, validation.
import { DAYS } from './data/seed.js';

const IST = '+05:30';
const cutoffs = () => ({
  lunch: process.env.CUTOFF_LUNCH ?? '08:00',
  dinner: process.env.CUTOFF_DINNER ?? '10:00',
});

export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const dayName = (date) => DAYS[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export const cutoffInstant = (date, meal) => new Date(`${date}T${cutoffs()[meal]}:00${IST}`);

export function nowFrom(req) {
  const h = req.get('x-demo-now');
  if (h && process.env.DEMO_MODE !== 'false') {
    const d = new Date(h);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}
export function todayIST(now) {
  return new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
}
export const cutoffInfo = (date, meal, now) => {
  const c = cutoffInstant(date, meal);
  return { cutoffAt: c.toISOString(), cutoffPassed: now >= c };
};

export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export function validateSchedule(schedule, plan, kitchenExists) {
  if (!schedule || typeof schedule !== 'object') throw new ApiError(400, 'INVALID_SCHEDULE', 'schedule is required');
  const { weekStart, slots } = schedule;
  if (!isDate(weekStart) || dayName(weekStart) !== 'Mon') {
    throw new ApiError(400, 'INVALID_SCHEDULE', 'schedule.weekStart must be a Monday as YYYY-MM-DD');
  }
  if (!Array.isArray(slots)) throw new ApiError(400, 'INVALID_SCHEDULE', 'schedule.slots must be an array');
  const seen = new Set();
  for (const s of slots) {
    if (!isDate(s?.date)) throw new ApiError(400, 'INVALID_SLOT', `Bad slot date: ${s?.date}`);
    if (!['lunch', 'dinner'].includes(s.meal)) throw new ApiError(400, 'INVALID_SLOT', `Bad meal: ${s.meal}`);
    if (plan.meals !== 'both' && plan.meals !== s.meal) {
      throw new ApiError(400, 'MEAL_NOT_IN_PLAN', `Plan ${plan.id} does not include ${s.meal}`);
    }
    const idx = (Date.parse(s.date) - Date.parse(weekStart)) / 86400000;
    if (idx < 0 || idx > 6) throw new ApiError(400, 'INVALID_SLOT', `${s.date} is outside the week of ${weekStart}`);
    if (plan.daysPerWeek === 5 && idx > 4) throw new ApiError(400, 'DAY_NOT_IN_PLAN', `${s.date} is a weekend; this is a 5-day plan`);
    if (!kitchenExists(s.kitchenId)) throw new ApiError(400, 'UNKNOWN_KITCHEN', `Unknown kitchenId: ${s.kitchenId}`);
    const key = `${s.date}|${s.meal}`;
    if (seen.has(key)) throw new ApiError(400, 'DUPLICATE_SLOT', `Duplicate slot ${key}`);
    seen.add(key);
  }
  return { weekStart, slots: slots.map(({ date, meal, kitchenId }) => ({ date, meal, kitchenId })) };
}
