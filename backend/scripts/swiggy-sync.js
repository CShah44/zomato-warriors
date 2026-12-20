// Fetches nearby restaurants + menus from the Swiggy MCP and saves a CLEAN cache file
// (src/data/swiggy-cache.json). Contains only public restaurant info: no tokens, no addresses.
// Run after `npm run swiggy:login`:  npm run swiggy:sync
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callTool } from '../src/swiggy/client.js';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/swiggy-cache.json');
const lat = Number(process.env.SYNC_LAT ?? 12.9716);
const lng = Number(process.env.SYNC_LNG ?? 77.5946);
const QUERIES = ['thali', 'north indian', 'south indian', 'biryani', 'healthy bowl', 'meals'];
const MAX_MENUS = 8;

const restaurants = new Map();
for (const q of QUERIES) {
  try {
    const d = await callTool('search_restaurants', { query: q, latitude: lat, longitude: lng });
    for (const r of d?.restaurants ?? []) {
      if (r.id && r.availabilityStatus !== 'CLOSED' && !restaurants.has(r.id)) restaurants.set(r.id, r);
    }
    console.log(`search "${q}": ${restaurants.size} restaurants so far`);
  } catch (e) { console.warn(`search "${q}" failed: ${e.message}`); }
}
if (!restaurants.size) { console.error('No restaurants found; cache not written.'); process.exit(1); }

// Menus need an address; use the account's first saved address id only in memory.
let addressId;
try { addressId = (await callTool('get_addresses', {}))?.addresses?.[0]?.id; } catch { /* optional */ }

const toNum = (x, d) => (Number.isFinite(Number(x)) ? Number(x) : d);
const kitchens = [...restaurants.values()].slice(0, 12).map((r) => ({
  id: `sw_${r.id}`, swiggyId: String(r.id), name: r.name, type: 'restaurant',
  distanceKm: toNum(r.distanceKm, 2), rating: toNum(r.avgRating, 4),
  pricePerMeal: r.costForTwo ? Math.round(toNum(String(r.costForTwo).replace(/\D/g, ''), 300) / 2) : 150,
  source: 'swiggy_mcp',
}));

const menus = {};
for (const kt of kitchens.slice(0, MAX_MENUS)) {
  try {
    const m = await callTool('get_restaurant_menu', { restaurantId: kt.swiggyId, ...(addressId ? { addressId } : { latitude: lat, longitude: lng }) });
    const items = [];
    const walk = (cats) => (cats ?? []).forEach((c) => { (c.items ?? []).forEach((i) => items.push(i)); walk(c.subcategories); });
    walk(m?.categories);
    menus[kt.id] = items.filter((i) => i.name).slice(0, 12).map((i) => ({
      id: i.id, name: i.name, price: i.price ?? null, inStock: i.inStock !== false,
    }));
    console.log(`menu ${kt.name}: ${menus[kt.id].length} items`);
  } catch (e) { console.warn(`menu ${kt.name} failed: ${e.message}`); }
}

fs.writeFileSync(OUT, JSON.stringify({ syncedAt: new Date().toISOString(), kitchens, menus }, null, 2));
console.log(`\n✔ Wrote ${kitchens.length} restaurants to src/data/swiggy-cache.json`);
