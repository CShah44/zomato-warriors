// Swiggy MCP OAuth 2.1 (PKCE) helpers. Tokens live only in local files that are gitignored.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const TOKEN_FILE = path.join(ROOT, '.swiggy-token.json');
export const CLIENT_FILE = path.join(ROOT, '.swiggy-client.json');
export const BASE = 'https://mcp.swiggy.com';

export function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}
export function writeSecret(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2), { mode: 0o600 });
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}: ${text.slice(0, 300)}`);
  return json;
}

export async function registerClient(redirectUri) {
  const existing = readJson(CLIENT_FILE);
  if (existing?.client_id && existing.redirect_uri === redirectUri) return existing;
  const reg = await postJson(`${BASE}/auth/register`, {
    client_name: 'MealPass prototype (local)',
    redirect_uris: [redirectUri],
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
    scope: 'mcp:tools',
  });
  const client = { client_id: reg.client_id, redirect_uri: redirectUri };
  writeSecret(CLIENT_FILE, client);
  return client;
}

export async function exchangeCode({ code, verifier, redirectUri, clientId }) {
  const tok = await postJson(`${BASE}/auth/token`, {
    grant_type: 'authorization_code', code, code_verifier: verifier,
    redirect_uri: redirectUri, client_id: clientId,
  });
  saveTokens(tok);
  return tok;
}

export function saveTokens(tok) {
  writeSecret(TOKEN_FILE, {
    access_token: tok.access_token,
    refresh_token: tok.refresh_token ?? tok.access_token,
    expires_at: Date.now() + (tok.expires_in ?? 432000) * 1000,
  });
}

export async function getAccessToken() {
  const t = readJson(TOKEN_FILE);
  if (!t) return null;
  if (Date.now() < t.expires_at - 60_000) return t.access_token;
  try {
    const fresh = await postJson(`${BASE}/auth/token`, {
      grant_type: 'refresh_token', refresh_token: t.refresh_token,
    });
    saveTokens(fresh);
    return fresh.access_token;
  } catch (e) {
    console.warn('[swiggy] token refresh failed, run `npm run swiggy:login` again:', e.message);
    return null;
  }
}
