// Kitchen catalogue = seed kitchens + Swiggy MCP restaurants (from cache) or built-in fallbacks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_KITCHENS, FALLBACK_RESTAURANTS, DAYS, buildMenu } from './data/seed.js';

const CACHE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'data/swiggy-cache.json');

function loadCache() {
  try { return JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { return null; }
}

export function getKitchens() {
  const cache = loadCache();
  const restaurants = cache?.kitchens?.length ? cache.kitchens : FALLBACK_RESTAURANTS;
  // Strip internal fields so the response matches the contract exactly.
  return [...SEED_KITCHENS, ...restaurants].map(({ id, name, type, distanceKm, rating, pricePerMeal, source }) => (
    { id, name: name.replace(/\s*\(Ad\)\s*$/i, ''), type, distanceKm, rating, pricePerMeal, source }
  ));
}

export function getKitchen(id) { return getKitchens().find((k) => k.id === id) ?? null; }

export function getMenu(kitchenId) {
  const seeded = buildMenu(kitchenId);
  if (seeded) return seeded;
  const items = loadCache()?.menus?.[kitchenId];
  if (!items?.length) return null;
  const names = items.map((i) => i.name);
  const pick = (offset) => [0, 1, 2].map((j) => names[(offset + j) % names.length]);
  return {
    kitchenId,
    days: DAYS.map((day, i) => ({ day, lunch: pick(i * 3), dinner: pick(i * 3 + 1) })),
  };
}

// Raw cached Swiggy details for live cart building (internal use only).
export function getSwiggyDetails(kitchenId) {
  const cache = loadCache();
  const k = cache?.kitchens?.find((x) => x.id === kitchenId);
  if (!k) return null;
  return { swiggyId: k.swiggyId, items: cache.menus?.[kitchenId] ?? [] };
}
