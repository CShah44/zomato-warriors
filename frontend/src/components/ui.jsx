import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useSpring, useTransform } from 'motion/react';
import { Check, CircleAlert, X } from 'lucide-react';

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
              <span className="toast-icon">{t.type === 'error' ? <CircleAlert size={16} /> : <Check size={16} strokeWidth={3} />}</span>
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
export function BrandMark({ size = 32 }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="10" fill="#fc8019" />
      <path d="M8.5 14.5 16 8l7.5 6.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="10" y="16.5" width="12" height="3.4" rx="1.7" fill="#fff" />
      <rect x="10" y="21.6" width="12" height="3.4" rx="1.7" fill="#fff" opacity=".75" />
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
