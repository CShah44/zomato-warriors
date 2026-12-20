// Minimal MCP (JSON-RPC over HTTP) client for the Swiggy Food server.
// SAFETY: only an allowlist of tools can be called. `place_food_order` is deliberately NOT
// on it, so this backend can never place a real order or spend real money.
import { BASE, getAccessToken } from './auth.js';

const ALLOWED_TOOLS = new Set([
  'get_addresses', 'search_restaurants', 'get_restaurant_menu', 'search_menu',
  'update_food_cart', 'get_food_cart', 'flush_food_cart',
]);

let sessionId = null;
let initialised = false;
let rpcId = 1;

function parseBody(text, contentType) {
  if (contentType?.includes('text/event-stream')) {
    const datas = text.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim());
    for (const d of datas.reverse()) { try { return JSON.parse(d); } catch { /* next */ } }
    throw new Error('Unparseable SSE response');
  }
  return JSON.parse(text);
}

async function rpc(method, params, token, { notify = false } = {}) {
  const headers = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    authorization: `Bearer ${token}`,
  };
  if (sessionId) headers['mcp-session-id'] = sessionId;
  const body = notify ? { jsonrpc: '2.0', method, params } : { jsonrpc: '2.0', id: rpcId++, method, params };
  const res = await fetch(`${BASE}/food`, { method: 'POST', headers, body: JSON.stringify(body) });
  const sid = res.headers.get('mcp-session-id');
  if (sid) sessionId = sid;
  const text = await res.text();
  if (res.status === 401 || res.status === 419) throw new Error(`Swiggy auth expired (HTTP ${res.status}); run npm run swiggy:login`);
  if (!res.ok) throw new Error(`Swiggy MCP HTTP ${res.status}: ${text.slice(0, 200)}`);
  if (notify || !text) return null;
  const msg = parseBody(text, res.headers.get('content-type'));
  if (msg.error) throw new Error(`Swiggy MCP error: ${msg.error.message}`);
  return msg.result;
}

async function ensureInit(token) {
  if (initialised) return;
  await rpc('initialize', {
    protocolVersion: '2025-03-26', capabilities: {},
    clientInfo: { name: 'mealpass-backend', version: '1.0.0' },
  }, token);
  await rpc('notifications/initialized', {}, token, { notify: true });
  initialised = true;
}

export async function isLoggedIn() { return Boolean(await getAccessToken()); }

export async function callTool(name, args = {}) {
  if (!ALLOWED_TOOLS.has(name)) throw new Error(`Tool "${name}" is blocked by MealPass safety allowlist`);
  const token = await getAccessToken();
  if (!token) throw new Error('Not logged in to Swiggy. Run: npm run swiggy:login');
  try {
    await ensureInit(token);
    const result = await rpc('tools/call', { name, arguments: args }, token);
    if (result?.isError) throw new Error(`Tool ${name} failed: ${JSON.stringify(result.content ?? result).slice(0, 300)}`);
    const data = result?.structuredContent ?? tryParseContent(result);
    return data?.data ?? data;
  } catch (e) {
    initialised = false; sessionId = null; // force a fresh handshake next time
    throw e;
  }
}

function tryParseContent(result) {
  const t = result?.content?.find((c) => c.type === 'text')?.text;
  if (!t) return result;
  try { return JSON.parse(t); } catch { return { text: t }; }
}
