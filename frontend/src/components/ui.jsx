import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useSpring, useTransform } from 'motion/react';
import { Check, CircleAlert, Info, X } from 'lucide-react';

export const ease = [0.23, 1, 0.32, 1];
export const spring = { type: 'spring', stiffness: 420, damping: 32 };
export const springSoft = { type: 'spring', stiffness: 260, damping: 26 };

/* ---------- Animated number (prices, counts) ---------- */
export function AnimatedNumber({ value, format = (n) => n }) {
  const mv = useSpring(value, { stiffness: 140, damping: 22, mass: 0.6 });
  useEffect(() => { mv.set(value); }, [mv, value]);
  const text = useTransform(mv, (v) => format(Math.round(v)));
  return <motion.span className="tnum">{text}</motion.span>;
}

/* ---------- Segmented control with sliding thumb ---------- */
export function Segmented({ id, value, onChange, options, size = 'md' }) {
  return (
    <div className={`seg seg-${size}`} role="radiogroup">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} className={`seg-item ${on ? 'on' : ''}`} onClick={() => onChange(o.value)}>
            {on && <motion.span layoutId={`seg-${id}`} className="seg-thumb" transition={spring} />}
            <span className="seg-label">{o.label}</span>
            {o.hint != null && <span className="seg-hint">{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Screen header ---------- */
export function ScreenHeader({ eyebrow, title, children, aside }) {
  return (
    <div className="screen-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {children && <p className="lede">{children}</p>}
      </div>
      {aside}
    </div>
  );
}

/* ---------- Sticky action bar ---------- */
export function ActionBar({ children }) {
  return (
    <motion.div className="actionbar" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, ease, delay: 0.1 }}>
      <div className="actionbar-inner">{children}</div>
    </motion.div>
  );
}

export function Spinner() {
  return <span className="spinner" aria-hidden />;
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const seq = useRef(0);
  const dismiss = useCallback((id) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const push = useCallback((t) => {
    const id = ++seq.current;
    setItems((xs) => [...xs.slice(-2), { id, ...t }]);
    setTimeout(() => dismiss(id), t.type === 'error' ? 5200 : 3400);
  }, [dismiss]);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              className={`toast toast-${t.type}`}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
              transition={spring}
            >
              <span className="toast-icon">{t.type === 'error' ? <CircleAlert size={16} /> : t.type === 'info' ? <Info size={16} /> : <Check size={16} strokeWidth={3} />}</span>
              <span>{t.text}</span>
              <button className="toast-x" onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={14} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Confetti burst ---------- */
const CONFETTI_COLORS = ['#fc8019', '#ffb547', '#1f9d63', '#3b5fd0', '#8a46c0', '#f2b705', '#ffffff'];
export function Confetti({ count = 70 }) {
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => {
    const angle = (Math.random() * Math.PI) + Math.PI; // upward half
    const dist = 180 + Math.random() * 260;
    return {
      i,
      x: Math.cos(angle) * dist * 1.3,
      y: Math.sin(angle) * dist,
      r: Math.random() * 720 - 360,
      c: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      w: 6 + Math.random() * 6,
      round: Math.random() > 0.6,
      d: Math.random() * 0.15,
    };
  }), [count]);
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b) => (
        <motion.span
          key={b.i}
          style={{ background: b.c, width: b.w, height: b.round ? b.w : b.w * 0.45, borderRadius: b.round ? '50%' : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 420], opacity: [1, 1, 0], rotate: b.r }}
          transition={{ duration: 1.9, delay: b.d, ease: [0.2, 0.7, 0.4, 1], times: [0, 0.45, 1] }}
        />
      ))}
    </div>
  );
}

/* ---------- Brand: GharSe mark + wordmark with a separate "by Swiggy" ---------- */
// GharSe mark: a home with a steaming bowl inside ("ghar se" = from home).
const HOUSE = 'M16 6.2 25.6 13.6Q26.2 14.1 26.2 14.9V24.2Q26.2 26 24.4 26H7.6Q5.8 26 5.8 24.2V14.9Q5.8 14.1 6.4 13.6Z';
const BOWL = 'M10.2 18.2H21.8Q21.8 23.4 16 23.4Q10.2 23.4 10.2 18.2Z';
const STEAM = ['M14 16.6q-1.1-1.1 0-2.2t0-2.2', 'M18 16.6q-1.1-1.1 0-2.2t0-2.2'];

export function BrandMark({ size = 32, animated = false }) {
  if (!animated) {
    return (
      <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="10" fill="#fc8019" />
        <path d={HOUSE} fill="#fff" />
        <path d={BOWL} fill="#fc8019" />
        {STEAM.map((d) => <path key={d} d={d} fill="none" stroke="#fc8019" strokeWidth="1.5" strokeLinecap="round" />)}
      </svg>
    );
  }
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <motion.rect width="32" height="32" rx="10" fill="#fc8019" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ originX: '50%', originY: '50%' }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} />
      <motion.path d={HOUSE} fill="#fff" stroke="#fff" strokeWidth="0.6" strokeLinejoin="round" initial={{ pathLength: 0, fillOpacity: 0 }} animate={{ pathLength: 1, fillOpacity: 1 }} transition={{ pathLength: { duration: 0.6, delay: 0.2, ease }, fillOpacity: { duration: 0.3, delay: 0.65 } }} />
      <motion.path d={BOWL} fill="#fc8019" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ originX: '50%', originY: '50%' }} transition={{ type: 'spring', stiffness: 400, damping: 16, delay: 0.85 }} />
      {STEAM.map((d, i) => (
        <motion.path key={d} d={d} fill="none" stroke="#fc8019" strokeWidth="1.5" strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0, y: 1 }}
          animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0], y: [1, 0, -1.5] }}
          transition={{ duration: 1.6, delay: 1.05 + i * 0.25, repeat: Infinity, repeatDelay: 0.2, ease: 'easeOut' }} />
      ))}
    </svg>
  );
}

export function Wordmark({ tone = 'light', size = 'md' }) {
  return (
    <span className={`wordmark wordmark-${tone} wordmark-${size}`}>
      <span className="wm-name">Ghar<span className="wm-se">Se</span></span>
      <span className="wm-by">by <b>Swiggy</b></span>
    </span>
  );
}
