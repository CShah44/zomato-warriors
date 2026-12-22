import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Bike, CalendarDays, ChefHat, CreditCard, Lightbulb, MousePointerClick, Repeat, Ticket, X } from 'lucide-react';
import { BrandMark, Wordmark, ease, spring } from './ui.jsx';

/* ==========================================================================
   First-run guidance: a short welcome tour + one-time tips on each screen.
   What the user has seen is remembered in localStorage.
   ========================================================================== */
const STORE = 'gharse.tips.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch { /* private mode: tips just reappear */ } };

const TipsCtx = createContext(null);
export const useTips = () => useContext(TipsCtx);

export function TipsProvider({ children }) {
  const [seen, setSeen] = useState(read);
  const [tourOpen, setTourOpen] = useState(false);
  const dismiss = useCallback((key) => setSeen((s) => { const n = { ...s, [key]: true }; write(n); return n; }), []);
  const replay = useCallback(() => { write({}); setSeen({}); setTourOpen(true); }, []);
  return (
    <TipsCtx.Provider value={{ seen, dismiss, replay, tourOpen, setTourOpen }}>
      {children}
    </TipsCtx.Provider>
  );
}

/* ---------- Inline tip shown once per screen ---------- */
export function Hint({ id, title, children, className = '' }) {
  const { seen, dismiss } = useTips();
  return (
    <AnimatePresence initial={true}>
      {!seen[id] && (
        <motion.div
          className={`hint ${className}`}
          role="note"
          initial={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 18 }}
          exit={{ opacity: 0, y: -6, height: 0, marginBottom: 0, transition: { duration: 0.2 } }}
          transition={{ duration: 0.35, ease, delay: 0.25 }}
        >
          <div className="hint-inner">
            <span className="hint-ico"><Lightbulb size={16} /><i className="hint-ping" /></span>
            <div className="hint-text">
              {title && <b>{title}</b>}
              <span>{children}</span>
            </div>
            <button className="hint-ok" onClick={() => dismiss(id)}>Got it</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Welcome tour ---------- */
const FLOW = [
  { icon: Ticket, label: 'Plan' },
  { icon: ChefHat, label: 'Kitchens' },
  { icon: CalendarDays, label: 'Your week' },
  { icon: CreditCard, label: 'Pay' },
  { icon: Bike, label: 'Today' },
];

const SLIDES = [
  {
    key: 'welcome',
    art: () => <div className="tour-art tour-art-brand"><BrandMark size={72} animated /></div>,
    title: <>Ghar ka khana,<br />every single day</>,
    body: 'GharSe brings tiffin centres, messes, caterers and restaurants near campus onto one monthly meal plan.',
  },
  {
    key: 'flow',
    art: () => (
      <div className="tour-art tour-flow">
        {FLOW.map(({ icon: Icon, label }, i) => (
          <motion.div key={label} className="tf-step" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.3, ease }}>
            <span className={`tf-ico ${i === 0 ? 'on' : ''}`}><Icon size={16} /></span>
            <span className="tf-label">{label}</span>
          </motion.div>
        ))}
      </div>
    ),
    title: <>Follow the five steps</>,
    body: 'The bar at the top shows where you are. Steps unlock as you go — start by picking a plan. You can browse kitchens any time.',
  },
  {
    key: 'week',
    art: () => (
      <div className="tour-art tour-week">
        {['tone-tiffin', 'tone-mess', 'tone-restaurant', 'tone-caterer', 'tone-tiffin'].map((t, i) => (
          <motion.span key={i} className={`tw-cell ${t}`} initial={{ scale: 0.4, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ ...spring, delay: 0.15 + i * 0.1 }}>
            {['🍱', '🍛', '🍽️', '🥘', '🍱'][i]}
          </motion.span>
        ))}
        <span className="tw-cursor"><MousePointerClick size={22} /></span>
      </div>
    ),
    title: <>Pick a kitchen for every meal</>,
    body: 'Tap any slot in your week to choose who cooks it — or hit Auto-plan and we’ll mix it up for you.',
  },
  {
    key: 'swap',
    art: () => (
      <div className="tour-art tour-swap">
        <span className="ts-pill"><CreditCard size={15} /> Pay once</span>
        <span className="ts-arrow"><ArrowRight size={16} /></span>
        <span className="ts-pill on"><Repeat size={15} /> Swap till 8 AM</span>
      </div>
    ),
    title: <>Pay once, swap anytime</>,
    body: 'One payment covers every kitchen. Changed your mind? Swap a meal before the morning cutoff, then track it on Today.',
  },
];

export function Tour() {
  const { tourOpen, setTourOpen, dismiss } = useTips();
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  useEffect(() => { if (tourOpen) { setI(0); setDir(1); } }, [tourOpen]);
  const close = () => { dismiss('tour'); setTourOpen(false); };
  const go = (n) => { setDir(n > i ? 1 : -1); setI(n); };
  const last = i === SLIDES.length - 1;
  const s = SLIDES[i];

  useEffect(() => {
    if (!tourOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') { if (last) close(); else go(i + 1); }
      if (e.key === 'ArrowLeft' && i > 0) go(i - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <AnimatePresence>
      {tourOpen && (
        <motion.div className="overlay tour-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div
            className="tour"
            role="dialog"
            aria-modal="true"
            aria-label="How GharSe works"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.4, ease }}
          >
            <div className="tour-top">
              <Wordmark size="sm" />
              <button className="icon-btn" onClick={close} aria-label="Skip tour"><X size={16} /></button>
            </div>
            <div className="tour-stage">
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div
                  key={s.key}
                  custom={dir}
                  variants={{ enter: (d) => ({ opacity: 0, x: 40 * d }), center: { opacity: 1, x: 0 }, exit: (d) => ({ opacity: 0, x: -30 * d }) }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease }}
                  className="tour-slide"
                >
                  <s.art />
                  <div className="eyebrow">{i + 1} of {SLIDES.length}</div>
                  <h2>{s.title}</h2>
                  <p>{s.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="tour-foot">
              <div className="tour-dots">
                {SLIDES.map((x, n) => (
                  <button key={x.key} className={`tour-dot ${n === i ? 'on' : ''}`} onClick={() => go(n)} aria-label={`Go to slide ${n + 1}`}>
                    {n === i && <motion.span layoutId="tour-dot" className="tour-dot-fill" transition={spring} />}
                  </button>
                ))}
              </div>
              <div className="tour-actions">
                {i > 0 ? <button className="btn btn-quiet btn-sm" onClick={() => go(i - 1)}><ArrowLeft size={15} /> Back</button> : <button className="btn btn-quiet btn-sm" onClick={close}>Skip</button>}
                <button className="btn btn-primary btn-sm" onClick={() => (last ? close() : go(i + 1))} autoFocus>
                  {last ? <>Let’s pick a plan <ArrowRight size={15} className="btn-arrow" /></> : <>Next <ArrowRight size={15} className="btn-arrow" /></>}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Splash ---------- */
export function Splash() {
  return (
    <motion.div className="splash" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.45, ease } }}>
      <motion.div className="splash-glow" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease }} />
      <motion.div className="splash-inner" exit={{ scale: 1.06, y: -10, transition: { duration: 0.45, ease } }}>
        <BrandMark size={96} animated />
        <div className="splash-word">
          <motion.span className="wm-name" initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.75, duration: 0.5, ease }}>
            Ghar<span className="wm-se">Se</span>
          </motion.span>
          <motion.span className="wm-by" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.05, duration: 0.4, ease }}>
            by <b>Swiggy</b>
          </motion.span>
        </div>
        <motion.p className="splash-tag" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.45, ease }}>
          Ghar ka khana, from a different kitchen every day
        </motion.p>
        <motion.div className="splash-bar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
          <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.2, duration: 0.9, ease }} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
