import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { api } from '../api.js';

export default function MenuModal({ kitchen, onClose }) {
  const [menu, setMenu] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    api.getMenu(kitchen.id).then(setMenu).catch(() => setErr('Menu not available for this kitchen yet.'));
  }, [kitchen.id]);
  return (
    <Modal title={`${kitchen.name} · weekly menu`} onClose={onClose}>
      {err && <p className="muted">{err}</p>}
      {!menu && !err && <p className="muted">Loading…</p>}
      {menu && (
        <table className="menu-table">
          <thead><tr><th>Day</th><th>Lunch</th><th>Dinner</th></tr></thead>
          <tbody>
            {menu.days.map((d) => (
              <tr key={d.day}><td><b>{d.day}</b></td><td>{d.lunch.join(' · ')}</td><td>{d.dinner.join(' · ')}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
