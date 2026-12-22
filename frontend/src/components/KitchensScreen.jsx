import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Search, Ticket, X } from 'lucide-react';
import { Hint } from './Onboarding.jsx';
import { api } from '../api.js';
import KitchenCard from './KitchenCard.jsx';
import MenuModal from './MenuModal.jsx';
import { TYPE_META } from '../constants.js';
import { ActionBar, AnimatedNumber, ScreenHeader, Segmented, spring } from './ui.jsx';

export default function KitchensScreen({ kitchens, plan, onBack, onNext }) {
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('distance');
  const [menuFor, setMenuFor] = useState(null);
  const [q, setQ] = useState('');
  const [dishes, setDishes] = useState({}); // kitchenId -> unique dish names
  const inputRef = useRef(null);

  // Load every weekly menu once so search can match dishes ("paneer", "biryani"), not just names.
  useEffect(() => {
    let alive = true;
    Promise.allSettled(kitchens.map((k) => api.getMenu(k.id).then((m) => [k.id, m]))).then((rs) => {
      if (!alive) return;
      const out = {};
      rs.forEach((r) => {
        if (r.status !== 'fulfilled') return;
        const [id, m] = r.value;
        out[id] = [...new Set(m.days.flatMap((d) => [...(d.lunch ?? []), ...(d.dinner ?? [])]))];
      });
      setDishes(out);
    });
    return () => { alive = false; };
  }, [kitchens]);

  // "/" jumps to search from anywhere on the screen.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) { e.preventDefault(); inputRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const needle = q.trim().toLowerCase();
  const matches = useMemo(() => {
    const out = new Map(); // kitchenId -> matching dish or null (name/type match)
    kitchens.forEach((k) => {
      if (!needle) return out.set(k.id, null);
      const t = TYPE_META[k.type];
      if (`${k.name} ${t.label} ${t.short}`.toLowerCase().includes(needle)) return out.set(k.id, null);
      const dish = dishes[k.id]?.find((d) => d.toLowerCase().includes(needle));
      if (dish) out.set(k.id, dish);
    });
    return out;
  }, [kitchens, dishes, needle]);

  const counts = useMemo(() => {
    const c = { all: 0 };
    kitchens.forEach((k) => { if (matches.has(k.id)) { c.all += 1; c[k.type] = (c[k.type] ?? 0) + 1; } });
    return c;
  }, [kitchens, matches]);
  const homeKitchens = kitchens.filter((k) => k.type !== 'restaurant').length;
  const list = kitchens
    .filter((k) => matches.has(k.id) && (type === 'all' || k.type === type))
    .sort((a, b) => (sort === 'distance' ? a.distanceKm - b.distanceKm : sort === 'rating' ? b.rating - a.rating : a.pricePerMeal - b.pricePerMeal));

  return (
    <section className="screen">
      <ScreenHeader
        eyebrow="Step 2 · Kitchens"
        title={<>Kitchens <span className="hl">near campus</span></>}
        aside={
          <div className="stat-row">
            <div className="stat"><span className="stat-num"><AnimatedNumber value={homeKitchens} /></span><span className="stat-label">home kitchens,<br />new to Swiggy</span></div>
            <div className="stat"><span className="stat-num"><AnimatedNumber value={kitchens.length - homeKitchens} /></span><span className="stat-label">restaurants<br />you already know</span></div>
          </div>
        }
      >
        Tiffin centres, messes and caterers now sit next to restaurants. Tap any kitchen to see its weekly menu.
      </ScreenHeader>

      {plan ? (
        <Hint id="kitchens" title="Have a look around">
          Tap any kitchen to see its weekly menu. Search finds dishes too. When you’re ready, plan your week.
        </Hint>
      ) : (
        <motion.div className="browse-banner" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}>
          <span className="bb-ico"><Ticket size={18} /></span>
          <div><b>Just browsing?</b> Look around freely. Pick a plan when you’re ready to fill your week.</div>
          <button className="btn btn-primary btn-sm" onClick={onBack}>Pick a plan</button>
        </motion.div>
      )}

      <div className="toolbar">
        <label className="search search-lg">
          <Search size={18} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.stopPropagation(); setQ(''); } }}
            placeholder="Search kitchens or dishes — try “paneer” or “biryani”"
            aria-label="Search kitchens or dishes"
          />
          <AnimatePresence initial={false} mode="popLayout">
            {q ? (
              <motion.button key="x" type="button" className="search-clear" onClick={() => { setQ(''); inputRef.current?.focus(); }} aria-label="Clear search" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={spring}>
                <X size={14} strokeWidth={2.5} />
              </motion.button>
            ) : (
              <motion.kbd key="k" className="kbd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>/</motion.kbd>
            )}
          </AnimatePresence>
        </label>
        <Segmented id="sort" value={sort} onChange={setSort} size="sm" options={[
          { value: 'distance', label: 'Nearest' },
          { value: 'rating', label: 'Top rated' },
          { value: 'price', label: 'Cheapest' },
        ]} />
      </div>
      <div className="toolbar">
        <div className="chips" role="tablist" aria-label="Kitchen type">
          {['all', ...Object.keys(TYPE_META)].map((t) => {
            const on = type === t;
            return (
              <button key={t} role="tab" aria-selected={on} className={`chip ${on ? 'on' : ''}`} onClick={() => setType(t)}>
                {on && <motion.span layoutId="chip-pill" className="chip-pill" transition={spring} />}
                <span className="chip-label">{t === 'all' ? 'All' : <>{TYPE_META[t].icon} {TYPE_META[t].short}</>}</span>
                <span className="chip-count tnum">{counts[t] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <AnimatePresence>
          {needle && (
            <motion.span className="result-count muted" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <b className="tnum">{list.length}</b> {list.length === 1 ? 'kitchen' : 'kitchens'} for “{q.trim()}”
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <motion.div layout className="kgrid">
        <AnimatePresence mode="popLayout" initial={true}>
          {list.map((k, i) => <KitchenCard key={k.id} kitchen={k} index={i} query={needle} dish={matches.get(k.id)} onClick={() => setMenuFor(k)} />)}
        </AnimatePresence>
      </motion.div>
      <AnimatePresence>
        {list.length === 0 && (
          <motion.div className="state-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="state-emoji">🍽️</div>
            <h3>Nothing matches “{q.trim()}”</h3>
            <p className="muted">{type !== 'all' ? `No ${TYPE_META[type].short.toLowerCase()} kitchens serve that. Try all kitchens, or ` : 'Try '}a dish like dal, paneer or biryani.</p>
            <button className="btn btn-ghost" onClick={() => { setQ(''); setType('all'); }}>Clear search</button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{menuFor && <MenuModal key={menuFor.id} kitchen={menuFor} onClose={() => setMenuFor(null)} />}</AnimatePresence>

      <ActionBar>
        <button className="btn btn-ghost" onClick={onBack}><ArrowLeft size={18} /> Plans</button>
        <button className="btn btn-primary" onClick={onNext}>{plan ? 'Plan my week' : 'Pick a plan'} <ArrowRight size={18} className="btn-arrow" /></button>
      </ActionBar>
    </section>
  );
}
