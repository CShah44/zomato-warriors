import { useState } from 'react';
import KitchenCard from './KitchenCard.jsx';
import MenuModal from './MenuModal.jsx';
import { TYPE_META } from '../constants.js';

export default function KitchensScreen({ kitchens, onBack, onNext }) {
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('distance');
  const [menuFor, setMenuFor] = useState(null);
  const list = kitchens
    .filter((k) => type === 'all' || k.type === type)
    .sort((a, b) => (sort === 'distance' ? a.distanceKm - b.distanceKm : sort === 'rating' ? b.rating - a.rating : a.pricePerMeal - b.pricePerMeal));
  return (
    <section>
      <h2>Kitchens near campus</h2>
      <p className="muted">Tiffin centres, messes and caterers now sit next to restaurants. Tap one to see its weekly menu.</p>
      <div className="toolbar">
        <div className="chips">
          {['all', ...Object.keys(TYPE_META)].map((t) => (
            <button key={t} className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(t)}>
              {t === 'all' ? `All (${kitchens.length})` : TYPE_META[t].label}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="distance">Nearest first</option>
          <option value="rating">Top rated</option>
          <option value="price">Lowest price</option>
        </select>
      </div>
      <div className="klist">
        {list.map((k) => <KitchenCard key={k.id} kitchen={k} onClick={() => setMenuFor(k)} />)}
      </div>
      {menuFor && <MenuModal kitchen={menuFor} onClose={() => setMenuFor(null)} />}
      <div className="actions">
        <button className="btn ghost" onClick={onBack}>← Plans</button>
        <button className="btn" onClick={onNext}>Plan my week →</button>
      </div>
    </section>
  );
}
