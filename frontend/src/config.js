// ONE place to switch between the real backend and mock data.
// USE_MOCK = true  -> everything runs in the browser from src/mock/*.json (no backend needed)
// USE_MOCK = false -> talks to the backend at API_BASE
export const USE_MOCK = false;
export const API_BASE = 'http://localhost:4000'; // change to the deployed backend URL later
