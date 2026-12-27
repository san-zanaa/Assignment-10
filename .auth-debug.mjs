import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';

const suffix = randomBytes(6).toString('hex'), database = `ecocycle_auth_dbg_${suffix}`;
const original = process.env.MONGODB_URI || process.env.MONGODB_URL;
const uri = original.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+)\/[^?]*/, `$1/${database}`);
const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
const origin = 'http://localhost:3441';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let frontend;
try {
  await mongo.connect();
  const env = { ...process.env, MONGODB_URI: uri, MONGODB_URL: uri, BETTER_AUTH_SECRET: randomBytes(32).toString('hex'), BETTER_AUTH_URL: origin, CLIENT_URL: origin, JWT_ISSUER: origin, JWT_AUDIENCE: 'ecocycle-api' };
  frontend = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--port', '3441'], { env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  frontend.stdout.on('data', c => log += c);
  frontend.stderr.on('data', c => log += c);
  for (let i = 0; i < 60; i++) { try { if ((await fetch(origin + '/login')).ok) break } catch {} await sleep(300) }

  const email = `dbg-${suffix}@example.test`, password = 'password123456';
  const post = (path, body, headers = {}) => fetch(origin + path, { method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), redirect: 'manual' });
  let r = await post('/api/auth/sign-up/email', { name: 'Dbg', email, password });
  console.log('signup', r.status, (await r.text()).slice(0, 150));
  r = await post('/api/auth/sign-in/email', { email, password });
  const setCookies = [...r.headers.getSetCookie()];
  console.log('signin', r.status, setCookies.map(c => c.slice(0, 120)));
  const cookie = setCookies.map(v => v.split(';')[0]).join('; ');
  let g = await fetch(origin + '/api/auth/get-session', { headers: { cookie, origin } });
  console.log('get-session with origin', g.status, (await g.text()).slice(0, 200));
  g = await fetch(origin + '/api/auth/get-session', { headers: { cookie } });
  console.log('get-session no origin', g.status, (await g.text()).slice(0, 200));
  // try only the session token cookie
  const sessionCookie = setCookies.find(c => c.startsWith('better-auth.session_token=') || c.startsWith('__Secure-better-auth.session_token='));
  console.log('session cookie present:', Boolean(sessionCookie));
  if (sessionCookie) {
    const v = sessionCookie.split(';')[0];
    g = await fetch(origin + '/api/auth/get-session', { headers: { cookie: v } });
    console.log('get-session token only', g.status, (await g.text()).slice(0, 200));
  }
  if (log) console.log('server log:', log.slice(0, 500));
} catch (e) {
  console.error('debug failed:', e.message);
  process.exitCode = 1;
} finally {
  frontend?.kill();
  try { if (mongo.db().databaseName === database) await mongo.db().dropDatabase() } catch {}
  await mongo.close();
  await sleep(500);
}
