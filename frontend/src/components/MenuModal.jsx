import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, Star } from 'lucide-react';
import Modal from './Modal.jsx';
import { api } from '../api.js';
import { MEAL_ICON, TYPE_META, inr } from '../constants.js';
import { ease, spring } from './ui.jsx';

export default function MenuModal({ kitchen, onClose }) {
  const [menu, setMenu] = useState(null);
  const [err, setErr] = useState(null);
  const [day, setDay] = useState(0);
  const t = TYPE_META[kitchen.type];
  useEffect(() => {
    api.getMenu(kitchen.id).then(setMenu).catch(() => setErr('This kitchen hasn’t shared its weekly menu yet.'));
  }, [kitchen.id]);
  const d = menu?.days[day];

  return (
    <Modal
      title={kitchen.name}
      subtitle={<span className="modal-meta">{t.icon} {t.label}<span className="dot" /><MapPin size={13} /> {kitchen.distanceKm} km<span className="dot" /><Star size={12} fill="currentColor" strokeWidth={0} className="star-ico" /> {kitchen.rating}<span className="dot" />{inr(kitchen.pricePerMeal)} a meal</span>}
      onClose={onClose}
    >
      {err && <div className="empty"><div className="state-emoji">📜</div>{err}</div>}
      {!menu && !err && <div className="menu-skel"><div className="sk sk-line" /><div className="sk sk-block" /><div className="sk sk-block" /></div>}
      {menu && (
        <>
          <div className="day-tabs" role="tablist">
            {menu.days.map((x, i) => (
              <button key={x.day} role="tab" aria-selected={day === i} className={`day-tab ${day === i ? 'on' : ''}`} onClick={() => setDay(i)}>
                {day === i && <motion.span layoutId="day-tab" className="day-tab-pill" transition={spring} />}
                <span>{x.day}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={day} className="menu-days" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2, ease }}>
              {['lunch', 'dinner'].map((meal) => (
                <div key={meal} className="menu-col">
                  <div className="menu-col-head">{MEAL_ICON[meal]} {meal === 'lunch' ? 'Lunch' : 'Dinner'}</div>
                  <ul className="dish-list">
                    {(d?.[meal] ?? []).map((dish, i) => (
                      <motion.li key={dish + i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i, duration: 0.25, ease }}>{dish}</motion.li>
                    ))}
                  </ul>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </Modal>
  );
}
