import { forwardRef } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, MapPin, Search, Star } from 'lucide-react';
import { TYPE_META, inr } from '../constants.js';
import { ease } from './ui.jsx';

// Wraps the first case-insensitive match of `q` in <mark>.
export function Highlight({ text, q }) {
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

// Large browsing card (Kitchens screen).
const KitchenCard = forwardRef(function KitchenCard({ kitchen, onClick, index = 0, query = '', dish }, ref) {
  const t = TYPE_META[kitchen.type];
  const isNew = kitchen.source !== 'swiggy_mcp' && kitchen.type !== 'restaurant';
  return (
    <motion.button
      ref={ref}
      layout
      type="button"
      className={`kcard tone-${t.tone}`}
      onClick={onClick}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      transition={{ duration: 0.35, ease, delay: Math.min(index, 10) * 0.035, layout: { duration: 0.35, ease } }}
      whileTap={{ scale: 0.98 }}
    >
      <div className="kcard-top">
        <span className="ktile" aria-hidden>{t.icon}</span>
        <span className={`rating ${kitchen.rating < 4 ? 'mid' : ''}`}><Star size={12} fill="currentColor" strokeWidth={0} />{kitchen.rating.toFixed(1)}</span>
      </div>
      <div className="kcard-name"><Highlight text={kitchen.name} q={query} /></div>
      <div className="kcard-meta">
        <span><MapPin size={13} />{kitchen.distanceKm} km</span>
        <span className="dot" />
        <span className="tnum">{inr(kitchen.pricePerMeal)} a meal</span>
      </div>
      {dish && (
        <motion.div className="dish-hit" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }}>
          <Search size={12} strokeWidth={2.5} /> On the menu: <Highlight text={dish} q={query} />
        </motion.div>
      )}
      <div className="kcard-foot">
        <span className="type-pill">{t.label}</span>
        {kitchen.source === 'swiggy_mcp' && <span className="live-tag"><i />Live on Swiggy</span>}
        {isNew && <span className="new-tag">New to Swiggy</span>}
        <span className="kcard-go" aria-hidden><ArrowUpRight size={16} /></span>
      </div>
    </motion.button>
  );
});
export default KitchenCard;

// Compact selectable row (pickers).
export function KitchenRow({ kitchen, selected, onClick }) {
  const t = TYPE_META[kitchen.type];
  return (
    <button type="button" className={`krow tone-${t.tone} ${selected ? 'on' : ''}`} onClick={onClick} aria-pressed={selected}>
      <span className="ktile sm" aria-hidden>{t.icon}</span>
      <span className="krow-body">
        <span className="krow-name">{kitchen.name}</span>
        <span className="krow-meta">
          <span className="type-text">{t.short}</span>
          <span className="dot" />{kitchen.distanceKm} km
          <span className="dot" /><Star size={11} fill="currentColor" strokeWidth={0} className="star-ico" />{kitchen.rating.toFixed(1)}
        </span>
      </span>
      <span className="krow-price tnum">{inr(kitchen.pricePerMeal)}</span>
      {selected && <span className="krow-current">Current</span>}
    </button>
  );
}
