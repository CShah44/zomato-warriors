import { TYPE_META, inr } from '../constants.js';

export default function KitchenCard({ kitchen, onClick, selected, action }) {
  const t = TYPE_META[kitchen.type];
  return (
    <div className={`kcard ${selected ? 'selected' : ''} ${onClick ? 'clickable' : ''}`} onClick={onClick}>
      <div className="kicon">{t.icon}</div>
      <div className="kbody">
        <div className="kname">{kitchen.name}</div>
        <div className="kmeta">
          <span className={`pill pill-${kitchen.type}`}>{t.label}</span>
          <span>📍 {kitchen.distanceKm} km</span>
          <span>⭐ {kitchen.rating}</span>
          <span>{inr(kitchen.pricePerMeal)}/meal</span>
        </div>
        {kitchen.source === 'swiggy_mcp' && <div className="swiggy-tag">Live from Swiggy</div>}
      </div>
      {action}
    </div>
  );
}
