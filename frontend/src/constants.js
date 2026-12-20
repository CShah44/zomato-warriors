export const TYPE_META = {
  tiffin: { label: 'Tiffin centre', icon: '🍱' },
  mess: { label: 'Mess', icon: '🍛' },
  caterer: { label: 'Caterer', icon: '🥘' },
  restaurant: { label: 'Restaurant', icon: '🍽️' },
};
export const MEAL_LABEL = { lunch: 'Lunch', dinner: 'Dinner' };
export const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
