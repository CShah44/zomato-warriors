// Seed data for kitchens that are NOT on Swiggy (tiffin centres, messes, caterers),
// plus a small built-in fallback of restaurants used when no Swiggy cache exists.

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const k = (id, name, type, distanceKm, rating, pricePerMeal, source = 'seed') => ({
  id, name, type, distanceKm, rating, pricePerMeal, source,
});

export const SEED_KITCHENS = [
  k('k_annapurna', 'Annapurna Tiffin Centre', 'tiffin', 0.6, 4.4, 70),
  k('k_amma', "Amma's Home Tiffin", 'tiffin', 0.9, 4.6, 80),
  k('k_sharma', 'Sharma Ji Ka Dabba', 'tiffin', 1.2, 4.1, 65),
  k('k_hostel', 'Campus Boys Hostel Mess', 'mess', 0.2, 3.6, 55),
  k('k_green', 'Green Leaf Veg Mess', 'mess', 0.5, 4.2, 60),
  k('k_royal', 'Royal Caterers', 'caterer', 2.1, 4.3, 110),
  k('k_spice', 'Spice Route Caterers', 'caterer', 2.8, 4.0, 95),
  k('k_punjabi', 'Punjabi Rasoi Tiffins', 'tiffin', 1.5, 4.3, 85),
];

// Fallback "restaurant" kitchens if `npm run swiggy:sync` has never been run.
export const FALLBACK_RESTAURANTS = [
  k('r_demo_biryani', 'Dum Biryani House', 'restaurant', 1.8, 4.3, 160),
  k('r_demo_southern', 'Southern Thali Co.', 'restaurant', 1.1, 4.2, 140),
  k('r_demo_bowl', 'The Bowl Company', 'restaurant', 2.4, 4.1, 180),
];

const w = (lunch, dinner) => ({ lunch, dinner });

// Weekly menu templates. Each kitchen gets a rotation over 7 days.
const ROT = {
  northVeg: [
    w(['Dal Tadka', 'Jeera Rice', '4 Roti', 'Aloo Gobi'], ['Rajma', 'Rice', '3 Roti', 'Salad']),
    w(['Chole', 'Rice', '4 Roti', 'Raita'], ['Paneer Bhurji', '3 Roti', 'Dal Fry']),
    w(['Kadhi Pakora', 'Rice', '4 Roti'], ['Mix Veg', 'Dal', '3 Roti', 'Rice']),
    w(['Lauki Sabzi', 'Dal', '4 Roti', 'Rice'], ['Matar Paneer', '3 Roti', 'Rice']),
    w(['Rajma', 'Rice', '4 Roti', 'Salad'], ['Veg Pulao', 'Raita', 'Papad']),
    w(['Chole Bhature', 'Lassi'], ['Dal Makhani', 'Naan', 'Jeera Rice']),
    w(['Veg Thali', 'Sweet'], ['Khichdi', 'Papad', 'Pickle']),
  ],
  south: [
    w(['Sambar Rice', 'Curd Rice', 'Poriyal'], ['Idli x4', 'Sambar', 'Chutney']),
    w(['Lemon Rice', 'Rasam', 'Papad'], ['Dosa x2', 'Sambar', 'Chutney']),
    w(['Bisi Bele Bath', 'Raita'], ['Chapati x3', 'Kurma']),
    w(['Meals (Rice, Sambar, Rasam, Curd)'], ['Pongal', 'Vada', 'Chutney']),
    w(['Tomato Rice', 'Curd Rice', 'Pickle'], ['Uttapam x2', 'Chutney']),
    w(['Veg Biryani', 'Raita'], ['Parotta x2', 'Veg Kurma']),
    w(['Full Meals', 'Payasam'], ['Dosa x2', 'Sambar']),
  ],
  mess: [
    w(['Dal', 'Rice', '3 Roti', 'Sabzi'], ['Dal', 'Rice', '3 Roti', 'Sabzi']),
    w(['Rajma', 'Rice', '3 Roti'], ['Aloo Matar', '3 Roti', 'Rice']),
    w(['Sambar', 'Rice', '3 Roti', 'Sabzi'], ['Egg Curry / Paneer', '3 Roti', 'Rice']),
    w(['Chole', 'Rice', '3 Roti'], ['Mix Dal', 'Rice', '3 Roti']),
    w(['Kadhi', 'Rice', '3 Roti'], ['Veg Fried Rice', 'Manchurian']),
    w(['Pav Bhaji', 'Rice'], ['Chicken Curry / Paneer', 'Rice', '3 Roti']),
    w(['Poori Sabzi', 'Halwa'], ['Dal Khichdi', 'Papad']),
  ],
  caterer: [
    w(['Paneer Butter Masala', 'Dal Makhani', 'Naan x2', 'Pulao'], ['Veg Biryani', 'Raita', 'Gulab Jamun']),
    w(['Chicken Curry', 'Jeera Rice', 'Roti x2'], ['Kadai Paneer', 'Naan x2', 'Dal']),
    w(['Veg Kolhapuri', 'Dal Tadka', 'Roti x3', 'Rice'], ['Egg Biryani', 'Raita']),
    w(['Butter Chicken', 'Naan x2', 'Rice'], ['Malai Kofta', 'Naan x2', 'Rice']),
    w(['Chole', 'Kulcha x2', 'Rice'], ['Hyderabadi Veg Biryani', 'Mirchi Salan']),
    w(['Special Thali', 'Sweet'], ['Chicken Biryani', 'Raita']),
    w(['Sunday Feast Thali', 'Dessert'], ['Paneer Tikka', 'Naan', 'Dal']),
  ],
};

const MENU_KIND = {
  k_annapurna: 'northVeg', k_amma: 'south', k_sharma: 'northVeg', k_hostel: 'mess',
  k_green: 'mess', k_royal: 'caterer', k_spice: 'caterer', k_punjabi: 'northVeg',
  r_demo_biryani: 'caterer', r_demo_southern: 'south', r_demo_bowl: 'northVeg',
};

export function buildMenu(kitchenId) {
  const kind = MENU_KIND[kitchenId];
  if (!kind) return null;
  return {
    kitchenId,
    days: DAYS.map((day, i) => ({ day, lunch: ROT[kind][i].lunch, dinner: ROT[kind][i].dinner })),
  };
}

// Placeholder prices; update once the survey gives the median willingness to pay.
export const PLANS = [
  { id: 'plan_5_lunch', daysPerWeek: 5, meals: 'lunch', pricePerMonth: 2400 },
  { id: 'plan_5_dinner', daysPerWeek: 5, meals: 'dinner', pricePerMonth: 2400 },
  { id: 'plan_5_both', daysPerWeek: 5, meals: 'both', pricePerMonth: 4500 },
  { id: 'plan_7_lunch', daysPerWeek: 7, meals: 'lunch', pricePerMonth: 3300 },
  { id: 'plan_7_dinner', daysPerWeek: 7, meals: 'dinner', pricePerMonth: 3300 },
  { id: 'plan_7_both', daysPerWeek: 7, meals: 'both', pricePerMonth: 6200 },
];
