// One-time Swiggy login. Run: npm run swiggy:login
// Opens Swiggy's own login page (phone + OTP happen on Swiggy's site, never in our code).
// Saves a token to backend/.swiggy-token.json (gitignored, owner-only file permissions).
import http from 'node:http';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { BASE, registerClient, exchangeCode } from '../src/swiggy/auth.js';

const PORT = 8765;
const redirectUri = `http://localhost:${PORT}/callback`;
const b64 = (buf) => buf.toString('base64url');

const client = await registerClient(redirectUri);
const verifier = b64(crypto.randomBytes(48));
const challenge = b64(crypto.createHash('sha256').update(verifier).digest());
const state = b64(crypto.randomBytes(16));

const url = new URL(`${BASE}/auth/authorize`);
url.search = new URLSearchParams({
  response_type: 'code', client_id: client.client_id, redirect_uri: redirectUri,
  code_challenge: challenge, code_challenge_method: 'S256', state, scope: 'mcp:tools',
}).toString();

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);
  if (u.pathname !== '/callback') { res.writeHead(404).end(); return; }
  if (u.searchParams.get('state') !== state || !u.searchParams.get('code')) {
    res.writeHead(400).end('Login failed (bad state or no code). Close this tab and retry.');
    return;
  }
  try {
    await exchangeCode({ code: u.searchParams.get('code'), verifier, redirectUri, clientId: client.client_id });
    res.writeHead(200, { 'content-type': 'text/plain' }).end('Swiggy login complete. You can close this tab.');
    console.log('\n✔ Logged in. Token saved to backend/.swiggy-token.json');
  } catch (e) {
    res.writeHead(500).end('Token exchange failed, see terminal.');
    console.error('Token exchange failed:', e.message);
  }
  server.close();
});
server.listen(PORT, '127.0.0.1', () => {
  console.log('Open this URL in your browser and log in with your phone number + OTP:\n\n' + url + '\n');
  execFile('xdg-open', [url.toString()], () => {});
});
setTimeout(() => { console.error('Timed out waiting for login.'); process.exit(1); }, 5 * 60_000).unref();
