import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { DAY_NAMES, addDays, prettyDate } from '../dates.js';
import { MEAL_TEXT, TYPE_META, inr, passCode, perMeal } from '../constants.js';
import { AnimatedNumber, springSoft } from './ui.jsx';

/**
 * The MealPass: a physical-feeling pass that follows the user through the flow.
 * - plan: selected plan or null (shows a blank pass)
 * - stamps: { "<date>|<meal>": kitchen } for filled slots
 * - today: date string to highlight (Today screen)
 */
export default function MealPass({ plan, weekStart, stamps = {}, today, tilt = true, status, compact }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [5, -5]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), { stiffness: 200, damping: 20 });
  const glareX = useTransform(mx, [-0.5, 0.5], ['20%', '80%']);
  const glare = useTransform(glareX, (x) => `radial-gradient(420px circle at ${x} 0%, rgba(255,255,255,.14), transparent 60%)`);

  const onMove = (e) => {
    if (!tilt) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => { mx.set(0); my.set(0); };

  const meals = !plan ? ['lunch', 'dinner'] : plan.meals === 'both' ? ['lunch', 'dinner'] : [plan.meals];
  const days = plan?.daysPerWeek ?? 7;
  const total = days * meals.length;
  const filled = Object.keys(stamps).length;
  const code = passCode(`${plan?.id ?? 'none'}${weekStart}`);

  return (
    <div className={`pass-wrap ${compact ? 'compact' : ''}`} onMouseMove={onMove} onMouseLeave={onLeave}>
      <motion.div className="pass" style={tilt ? { rotateX: rx, rotateY: ry } : undefined}>
        <div className="pass-half pass-head">
          <motion.div className="pass-glare" style={{ background: glare }} />
          <div className="pass-top">
            <div className="pass-brand">
              <span className="pass-logo" aria-hidden><i /><i /><i /></span>
              <span>Swiggy <b>MealPass</b></span>
            </div>
            <span className="pass-code mono">{code}</span>
          </div>

          <div className="pass-plan">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={plan?.id ?? 'empty'}
                className="pass-plan-name"
                initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
                transition={{ duration: 0.28 }}
              >
                {plan ? <>{plan.daysPerWeek} days <span className="pass-dot">·</span> {MEAL_TEXT[plan.meals]}</> : 'Choose a plan'}
              </motion.div>
            </AnimatePresence>
            <div className="pass-price">
              {plan ? <AnimatedNumber value={plan.pricePerMonth} format={inr} /> : <span className="pass-blank">₹ — —</span>}
              <span className="pass-per">/month</span>
              {plan && <span className="pass-chip mono">≈ <AnimatedNumber value={perMeal(plan)} format={inr} /> a meal</span>}
            </div>
          </div>
        </div>

        <div className="pass-half pass-week">
          <div className="pass-week-head mono">
            <span>WEEK OF {prettyDate(weekStart).toUpperCase()}</span>
            <span>{status ?? (plan ? `${filled}/${total} STAMPED` : '— / —')}</span>
          </div>
          <div className="stamps" style={{ gridTemplateColumns: `28px repeat(7, 1fr)` }}>
            <span />
            {DAY_NAMES.map((d, i) => {
              const date = addDays(weekStart, i);
              return <span key={d} className={`stamp-day mono ${i >= days ? 'off' : ''} ${date === today ? 'today' : ''}`}>{d[0]}</span>;
            })}
            {meals.map((meal) => (
              <Row key={meal} meal={meal} weekStart={weekStart} days={days} stamps={stamps} today={today} />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Row({ meal, weekStart, days, stamps, today }) {
  return (
    <>
      <span className="stamp-meal mono">{meal === 'lunch' ? 'L' : 'D'}</span>
      {DAY_NAMES.map((d, i) => {
        const date = addDays(weekStart, i);
        const k = stamps[`${date}|${meal}`];
        const off = i >= days;
        return (
          <span key={d} className={`stamp-slot ${off ? 'off' : ''} ${date === today ? 'today' : ''}`}>
            <AnimatePresence mode="popLayout" initial={false}>
              {k ? (
                <motion.span
                  key={k.id}
                  className={`stamp tone-${TYPE_META[k.type].tone}`}
                  title={k.name}
                  initial={{ scale: 1.8, opacity: 0, rotate: -25 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={springSoft}
                >
                  {TYPE_META[k.type].icon}
                </motion.span>
              ) : (
                <motion.span key="empty" className="stamp-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
              )}
            </AnimatePresence>
          </span>
        );
      })}
    </>
  );
}
