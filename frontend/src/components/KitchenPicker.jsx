import { useState } from 'react';
import { motion } from 'motion/react';
import { Search } from 'lucide-react';
import Modal from './Modal.jsx';
import { KitchenRow } from './KitchenCard.jsx';
import { TYPE_META } from '../constants.js';
import { spring } from './ui.jsx';

export default function KitchenPicker({ title, subtitle, kitchens, currentId, onPick, onClose }) {
  const [type, setType] = useState('all');
  const [q, setQ] = useState('');
  const list = kitchens
    .filter((k) => (type === 'all' || k.type === type) && k.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose}>
      <div className="picker-tools">
        <label className="search">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search kitchens" aria-label="Search kitchens" />
        </label>
        <div className="chips chips-sm">
          {['all', ...Object.keys(TYPE_META)].map((t) => (
            <button key={t} className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(t)}>
              {type === t && <motion.span layoutId="picker-pill" className="chip-pill" transition={spring} />}
              <span className="chip-label">{t === 'all' ? 'All' : TYPE_META[t].short}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="krows">
        {list.map((k) => <KitchenRow key={k.id} kitchen={k} selected={k.id === currentId} onClick={() => onPick(k.id)} />)}
        {list.length === 0 && <div className="empty">No kitchens match “{q}”.</div>}
      </div>
    </Modal>
  );
}
