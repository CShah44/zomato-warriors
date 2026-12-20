import { useState } from 'react';
import Modal from './Modal.jsx';
import KitchenCard from './KitchenCard.jsx';
import { TYPE_META } from '../constants.js';

export default function KitchenPicker({ title, kitchens, currentId, onPick, onClose }) {
  const [type, setType] = useState('all');
  const list = kitchens.filter((k) => type === 'all' || k.type === type);
  return (
    <Modal title={title} onClose={onClose}>
      <div className="chips">
        {['all', ...Object.keys(TYPE_META)].map((t) => (
          <button key={t} className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(t)}>
            {t === 'all' ? 'All' : TYPE_META[t].label}
          </button>
        ))}
      </div>
      <div className="klist">
        {list.map((k) => (
          <KitchenCard key={k.id} kitchen={k} selected={k.id === currentId} onClick={() => onPick(k.id)} />
        ))}
      </div>
    </Modal>
  );
}
