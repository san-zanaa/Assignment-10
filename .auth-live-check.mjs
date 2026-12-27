import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';

const suffix = randomBytes(6).toString('hex'), database = `ecocycle_auth_test_${suffix}`;
const original = process.env.MONGODB_URI || process.env.MONGODB_URL;
if (!original) throw new Error('Database not configured');
const uri = original.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+)\/[^?]*/, `$1/${database}`);
const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
assert.equal(mongo.db().databaseName, database);
const origin = 'http://localhost:3431', api = 'http://localhost:3432', password = randomBytes(16).toString('hex');
const seedEmail = `seed-admin-${suffix}@example.test`, seedPassword = randomBytes(16).toString('hex');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let frontend, backend, browser, ws, browserProfile, connected = false, dbUsed = false, frontendLog = '';
const request = (base, path, options = {}) => fetch(base + path, { ...options, redirect: 'manual', signal: AbortSignal.timeout(25000) });
function cookies(response) {
  const jar = new Map();
  for (const value of response.headers.getSetCookie()) {
    const pair = value.split(';')[0], key = pair.slice(0, pair.indexOf('='));
    if (/max-age=0(?:;|$)/i.test(value) || !pair.slice(pair.indexOf('=') + 1)) jar.delete(key); else jar.set(key, pair.slice(pair.indexOf('=') + 1));
  }
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
}
const jsonHeaders = { origin, 'content-type': 'application/json' };
async function post(path, body, headers = jsonHeaders) {
  let response;
  try {
    response = await request(origin, path, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch (error) {
    console.error(`request failed for ${path}: ${error.name}: ${error.message}`);
    throw error;
  }
  if (response.status === 429) { const retry = Number(response.headers.get('X-Retry-After') || 10); await sleep((Math.max(1, retry) + 1) * 1000); response = await request(origin, path, { method: 'POST', headers, body: JSON.stringify(body) }); }
  return response;
}
async function signUp(name, extra = {}) {
  const email = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${suffix}@example.test`;
  const response = await post('/api/auth/sign-up/email', { name, email, password, ...extra });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    console.error(`signup failed ${response.status}: ${body.slice(0, 300)}`);
  }
  return { email, response };
}
async function signIn(email) {
  const { response } = { response: await post('/api/auth/sign-in/email', { email, password }) };
  if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(`Sign in failed ${response.status} ${body.code || ''}`); }
  const cookie = cookies(response);
  assert.ok(cookie, `Session cookie from: ${JSON.stringify([...response.headers.getSetCookie()].map(c => c.slice(0, 100)))}`);
  let sessionResponse = await request(origin, '/api/auth/get-session', { headers: { cookie } });
  let sessionText = await sessionResponse.text();
  let session = null;
  try { session = JSON.parse(sessionText) } catch {}
  if (!session?.user) {
    await sleep(500);
    sessionResponse = await request(origin, '/api/auth/get-session', { headers: { cookie } });
    sessionText = await sessionResponse.text();
    try { session = JSON.parse(sessionText) } catch {}
    if (!session?.user && frontendLog) console.error('frontend log tail: ' + frontendLog.slice(-2000));
    if (!session?.user) {
      const rawToken = cookie.split(';').find(p => p.startsWith('better-auth.session_token='))?.slice('better-auth.session_token='.length) || '';
      const firstPart = decodeURIComponent(rawToken.split('.')[0]);
      const doc = await mongo.db().collection('session').findOne({ $or: [{ token: firstPart }, { token: decodeURIComponent(rawToken) }] });
      const userCount = await mongo.db().collection('user').countDocuments();
      const sessionCount = await mongo.db().collection('session').countDocuments();
      const samples = await mongo.db().collection('session').find({}, { projection: { token: 1, userId: 1, expiresAt: 1 } }).limit(5).toArray();
      console.error(`db diagnostics: db=${mongo.db().databaseName} users=${userCount} sessions=${sessionCount} cookie=${JSON.stringify(cookie)} docs=${JSON.stringify(samples.map(s => ({ t: String(s.token).slice(0, 40), e: s.expiresAt })))}`);
      const raw2 = await fetch(origin + '/api/auth/get-session', { headers: { cookie, origin } });
      console.error(`raw get-session: ${raw2.status} ${JSON.stringify(Object.fromEntries(raw2.headers))} body=${(await raw2.text()).slice(0, 200)}`);
    }
  }
  assert.ok(session?.user, `Live session (${sessionResponse.status}): ${sessionText.slice(0, 200)} | set-cookie=${JSON.stringify([...response.headers.getSetCookie()].map(c => c.slice(0, 160)))}`);
  const tokenResponse = await request(origin, '/api/auth/token', { headers: { cookie } });
  assert.equal(tokenResponse.status, 200, 'JWT');
  return { id: session.user.id, cookie, token: (await tokenResponse.json()).token, email };
}
const bearer = account => ({ Authorization: `Bearer ${account.token}` });
const apiStatus = (path, account, method = 'GET', body) => request(api, path, { method, headers: account ? { ...bearer(account), ...(body ? { 'content-type': 'application/json' } : {}) } : {}, body: body ? JSON.stringify(body) : undefined }).then(r => r.status);
const userDoc = email => mongo.db().collection('user').findOne({ email }, { projection: { role: 1, email: 1 } });

try {
  await mongo.connect(); connected = true; await mongo.db().command({ ping: 1 });
  const env = {
    ...process.env, MONGODB_URI: uri, MONGODB_URL: uri, BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
    BETTER_AUTH_URL: origin, CLIENT_URL: origin, JWT_ISSUER: origin, JWT_AUDIENCE: 'ecocycle-api', API_URL: api, PORT: '3432',
  };
  backend = spawn(process.execPath, ['index.js'], { cwd: 'D:/assignment-10-server', env, windowsHide: true, stdio: 'ignore' });
  frontend = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--port', '3431'], { env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  frontend.stdout.on('data', c => { frontendLog += c });
  frontend.stderr.on('data', c => { frontendLog += c });
  for (let i = 0; i < 60; i++) { try { if ((await request(api, '/api/ready')).ok && (await request(origin, '/login')).ok) break } catch {} await sleep(300) }
  assert.equal((await request(api, '/api/ready')).status, 200, 'API ready');
  dbUsed = true;

  // 11. Direct API requests without a token are rejected on every role surface.
  for (const path of ['/api/customer/dashboard', '/api/admin/requests', '/api/operator/dashboard']) assert.equal(await apiStatus(path), 401, `anonymous ${path}`);
  console.log('API: anonymous access rejected with 401 on customer, admin and operator routes.');

  // 9. Public signup always creates a customer, whatever role the body carries.
  const customer = await signUp('Auth Customer');
  assert.ok(customer.response.ok, 'customer signup');
  const customerDoc = await userDoc(customer.email);
  assert.ok(customerDoc.role === undefined || customerDoc.role === 'customer', `signup role must not be elevated, got ${customerDoc.role}`);
  const customerAccount = await signIn(customer.email);
  assert.equal(await apiStatus('/api/customer/dashboard', customerAccount), 200, 'customer api');
  assert.equal(await apiStatus('/api/admin/requests', customerAccount), 403, 'customer on admin api');
  assert.equal(await apiStatus('/api/operator/dashboard', customerAccount), 403, 'customer on operator api');
  console.log(`API: public signup created a ${customerDoc.role || 'role-less (default customer)'} account with customer-only API access.`);

  // 10. A role supplied through signup data can never elevate privileges.
  for (const injected of ['admin', 'operator']) {
    const attempt = await signUp(`Injected ${injected}`, { role: injected });
    if (attempt.response.ok) {
      const doc = await userDoc(attempt.email);
      assert.ok(doc.role === undefined || doc.role === 'customer', `injected role ${injected} stored as ${doc.role}`);
      const account = await signIn(attempt.email);
      assert.equal(await apiStatus('/api/admin/requests', account), 403, 'injected admin blocked');
      assert.equal(await apiStatus('/api/operator/dashboard', account), 403, 'injected operator blocked');
    } else {
      const doc = await userDoc(attempt.email);
      assert.ok(!doc || (doc.role !== 'admin' && doc.role !== 'operator'), 'rejected signup created nothing privileged');
    }
  }
  console.log('API: signup role injection (ADMIN/OPERATOR) cannot elevate privileges.');

  // 4. Invalid credentials are rejected.
  const badPassword = await post('/api/auth/sign-in/email', { email: customer.email, password: 'definitely-wrong-1' });
  assert.ok(!badPassword.ok, 'wrong password accepted');
  assert.equal(await apiStatus('/api/customer/dashboard', null), 401, 'no session from failed sign-in');
  console.log('API: invalid email/password rejected.');

  // 6/14. Admin seed (secure one-time command) and admin-created operator accounts.
  function runNode(args, extraEnv) {
    return new Promise(resolve => {
      const child = spawn(process.execPath, args, { cwd: process.cwd(), env: { ...process.env, ...extraEnv }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      let out = ''; child.stdout.on('data', chunk => out += chunk); child.stderr.on('data', chunk => out += chunk);
      child.on('close', code => resolve({ code, out: out.trim() }));
    });
  }
  const seedEnv = { MONGODB_URI: uri, MONGODB_URL: uri, BETTER_AUTH_URL: origin, ADMIN_EMAIL: seedEmail, ADMIN_PASSWORD: seedPassword, ADMIN_NAME: 'Seed Administrator' };
  const seed = await runNode(['scripts/seed-admin.mjs'], seedEnv);
  assert.equal(seed.code, 0, `seed failed: ${seed.out}`);
  const seededDoc = await userDoc(seedEmail);
  assert.equal(seededDoc.role, 'admin', 'seeded admin role');
  const seedAgain = await runNode(['scripts/seed-admin.mjs'], seedEnv);
  assert.notEqual(seedAgain.code, 0, 'seed must be one-time');
  assert.match(seedAgain.out, /one-time/, 'seed explains refusal');

  const admin = await signIn(seedEmail);
  assert.equal(await apiStatus('/api/admin/requests', admin), 200, 'admin api');
  assert.equal(await apiStatus('/api/operator/dashboard', admin), 403, 'admin on operator api');
  assert.equal(await apiStatus('/api/customer/dashboard', admin), 403, 'admin on customer api');

  const operatorEmail = `created-operator-${suffix}@example.test`;
  const create = await request(origin, '/api/auth/admin/create-user', { method: 'POST', headers: { ...jsonHeaders, cookie: admin.cookie }, body: JSON.stringify({ name: 'Created Operator', email: operatorEmail, password, role: 'operator' }) });
  assert.ok(create.ok, `admin create-user ${create.status}`);
  const operator = await signIn(operatorEmail);
  assert.equal(await apiStatus('/api/operator/dashboard', operator), 200, 'operator api');
  assert.equal(await apiStatus('/api/admin/requests', operator), 403, 'operator on admin api');
  assert.equal(await apiStatus('/api/customer/dashboard', operator), 403, 'operator on customer api');
  // Operator accounts cannot use the Better Auth admin surface to escalate.
  const escalate = await request(origin, '/api/auth/admin/create-user', { method: 'POST', headers: { ...jsonHeaders, cookie: operator.cookie }, body: JSON.stringify({ name: 'Escalation', email: `escalation-${suffix}@example.test`, password, role: 'operator' }) });
  assert.ok(escalate.status === 401 || escalate.status === 403, `operator create-user ${escalate.status}`);
  console.log('API: one-time admin seed, admin sign-in, admin-created operator sign-in and operator escalation denial passed.');

  // 15/9. Existing accounts without a stored role keep working as customers.
  const legacy = await signUp('Legacy Customer');
  assert.ok(legacy.response.ok, 'legacy signup');
  await mongo.db().collection('user').updateOne({ email: legacy.email }, { $unset: { role: '' } });
  const legacyAccount = await signIn(legacy.email);
  assert.equal(await apiStatus('/api/customer/dashboard', legacyAccount), 200, 'legacy customer api');
  assert.equal(await apiStatus('/api/admin/requests', legacyAccount), 403, 'legacy on admin api');
  console.log('API: pre-existing account without a stored role still works as a customer.');

  // Invalid stored roles are denied by the backend on every surface.
  const invalid = await signUp('Invalid Role');
  assert.ok(invalid.response.ok, 'invalid signup');
  await mongo.db().collection('user').updateOne({ email: invalid.email }, { $set: { role: 'vendor' } });
  const invalidAccount = await signIn(invalid.email);
  for (const path of ['/api/customer/dashboard', '/api/admin/requests', '/api/operator/dashboard']) assert.equal(await apiStatus(path, invalidAccount), 403, `invalid role ${path}`);
  console.log('API: unrecognized stored role denied on customer, admin and operator routes.');

  // 13. Logout invalidates the session server-side, not just in the browser.
  const sessionBefore = await request(origin, '/api/auth/get-session', { headers: { cookie: customerAccount.cookie } });
  assert.ok(sessionBefore.ok, 'session before sign-out');
  const signOut = await request(origin, '/api/auth/sign-out', { method: 'POST', headers: { ...jsonHeaders, cookie: customerAccount.cookie } });
  assert.ok(signOut.ok, 'sign-out');
  assert.equal(await apiStatus('/api/customer/dashboard', customerAccount), 401, 'token after logout');
  const sessionAfter = await (await request(origin, '/api/auth/get-session', { headers: { cookie: cookies(signOut) } })).json();
  assert.ok(!sessionAfter?.user, 'session cleared after logout');
  console.log('API: logout invalidates the session and later API calls are rejected.');

  // Browser: redirects, role isolation, navigation, errors and persistence.
  browserProfile = mkdtempSync(join(process.cwd(), '.auth-browser-'));
  browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-background-networking', `--user-data-dir=${browserProfile}`, '--remote-debugging-port=9391', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  let target;
  for (let i = 0; i < 40; i++) { try { target = (await (await fetch('http://127.0.0.1:9391/json/list')).json()).find(item => item.type === 'page'); if (target) break } catch {} await sleep(250) }
  assert.ok(target, 'browser target');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject });
  let id = 0;
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const current = ++id, timer = setTimeout(() => reject(new Error('CDP timeout ' + method)), 15000);
    const listener = event => { const result = JSON.parse(event.data); if (result.id === current) { clearTimeout(timer); ws.removeEventListener('message', listener); if (result.error) reject(new Error(result.error.message)); else resolve(result.result) } };
    ws.addEventListener('message', listener); ws.send(JSON.stringify({ id: current, method, params }));
  });
  const evaluate = async expression => (await call('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  const until = async expression => { for (let n = 0; n < 120; n++) { if (await evaluate(`Boolean(${expression})`)) return; await sleep(250) } throw new Error('UI condition failed: ' + expression + ' / ' + (await evaluate('document.body.innerText.slice(0,400)'))) };
  await call('Network.enable');
  const clearCookies = () => call('Network.clearBrowserCookies');
  // Navigate to `requestPath` and wait for `expectedPath` on a fresh document,
  // so a stale page can never satisfy the condition before a redirect commits.
  const goto = async (expectedPath, requestPath = expectedPath) => {
    await evaluate('window.__authNavStale=true');
    await call('Page.navigate', { url: origin + requestPath });
    await until(`window.__authNavStale!==true && location.pathname===${JSON.stringify(expectedPath)} && document.querySelector('main')`);
  };
  const change = async (field, value) => {
    await evaluate(`(()=>{const el=document.getElementById(${JSON.stringify(field)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await sleep(150);
  };
  const click = async text => { await evaluate(`[...document.querySelectorAll('main button')].find(button=>button.textContent.trim()===${JSON.stringify(text)}).click()`); await sleep(250) };
  const sidebarHrefs = () => evaluate(`[...document.querySelectorAll('aside a')].map(a=>a.getAttribute('href'))`);
  const bodyIncludes = text => evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);

  // 5. Unauthenticated visitors are redirected to the common login page.
  await clearCookies();
  await goto('/login', '/dashboard');
  await goto('/login', '/admin/dashboard');
  await goto('/login', '/operator/dashboard');
  console.log('Browser: anonymous /dashboard, /admin/dashboard and /operator/dashboard all redirect to /login.');

  // 4. Sign-in validation and error messages are preserved.
  await goto('/login');
  await change('email', customer.email); await change('password', 'wrong-password-1');
  await click('Sign in');
  await until(`document.body.innerText.includes('That email and password combination is not correct')`);
  console.log('Browser: invalid credentials show the existing sign-in error message.');

  // 1. Customer login redirects to /dashboard with customer navigation only.
  await change('password', password);
  await click('Sign in');
  await until(`location.pathname==='/dashboard'`);
  let hrefs = await sidebarHrefs();
  assert.ok(hrefs.includes('/dashboard/request-pickup'), 'customer nav pickup');
  assert.ok(!hrefs.some(h => h.startsWith('/admin/')) && !hrefs.some(h => h.startsWith('/operator/')), `customer nav leaks: ${hrefs}`);
  console.log('Browser: customer login redirects to /dashboard with customer-only navigation.');

  // 6. Customer cannot open admin or operator dashboards; /login redirects back.
  await goto('/admin/dashboard'); await until(`document.body.innerText.includes('This dashboard is not for your account')`);
  await goto('/operator/dashboard'); await until(`document.body.innerText.includes('This dashboard is not for your account')`);
  await goto('/dashboard', '/login');
  console.log('Browser: customer denied on admin and operator dashboards; /login redirects to /dashboard.');

  // 13. Logout returns to /login and protects the dashboard again.
  await evaluate(`[...document.querySelectorAll('aside button')].find(button=>button.textContent.trim()==='Logout').click()`);
  await until(`location.pathname==='/login'`);
  await goto('/login', '/dashboard');
  console.log('Browser: logout lands on /login and the dashboard redirects to /login again.');

  // 2. Admin login redirects to /admin/dashboard with admin navigation only.
  await change('email', seedEmail); await change('password', seedPassword);
  await click('Sign in');
  await until(`location.pathname==='/admin/dashboard'`);
  hrefs = await sidebarHrefs();
  for (const href of ['/admin/requests', '/admin/customers', '/admin/operators', '/admin/categories', '/admin/service-areas', '/admin/payments', '/admin/recycling', '/admin/analytics', '/admin/settings']) assert.ok(hrefs.includes(href), `admin nav missing ${href}`);
  assert.ok(!hrefs.some(h => h.startsWith('/dashboard/')) && !hrefs.some(h => h.startsWith('/operator/')), `admin nav leaks: ${hrefs}`);
  await until(`document.body.innerText.includes('Welcome back')`);
  console.log('Browser: admin login redirects to /admin/dashboard with admin-only navigation and overview.');

  // 12. Refresh preserves the session.
  await evaluate('location.reload()');
  await until(`location.pathname==='/admin/dashboard' && document.querySelector('aside')`);
  // 6. Authenticated users on /login are sent to their own dashboard.
  await goto('/admin/dashboard', '/login');
  // 8/7. Admin is denied the operator and customer dashboards.
  await goto('/operator/dashboard'); await until(`document.body.innerText.includes('This dashboard is not for your account')`);
  await goto('/dashboard'); await until(`document.body.innerText.includes('This dashboard is not for your account')`);
  console.log('Browser: admin session survives refresh, /login redirects, and admin is denied customer/operator dashboards.');

  // 3. Operator login redirects to /operator/dashboard with operator navigation only.
  await evaluate(`[...document.querySelectorAll('aside button')].find(button=>button.textContent.trim()==='Logout').click()`);
  await until(`location.pathname==='/login'`);
  await change('email', operatorEmail); await change('password', password);
  await click('Sign in');
  await until(`location.pathname==='/operator/dashboard'`);
  hrefs = await sidebarHrefs();
  assert.ok(hrefs.includes('/operator/requests') && hrefs.includes('/operator/profile'), 'operator nav');
  assert.ok(!hrefs.some(h => h.startsWith('/admin/')) && !hrefs.some(h => h.startsWith('/dashboard/')), `operator nav leaks: ${hrefs}`);
  await goto('/admin/dashboard'); await until(`document.body.innerText.includes('This dashboard is not for your account')`);
  await goto('/dashboard'); await until(`document.body.innerText.includes('This dashboard is not for your account')`);
  console.log('Browser: operator login redirects to /operator/dashboard with operator-only navigation and is denied other dashboards.');

  // 9. Public signup through the form creates a customer and lands on /dashboard.
  await clearCookies();
  await goto('/register');
  const signupEmail = `ui-signup-${suffix}@example.test`;
  await change('name', 'Browser Signup'); await change('email', signupEmail);
  await change('password', password); await change('confirm-password', password);
  await evaluate(`[...document.querySelectorAll('main button')].find(button=>button.textContent.trim()==='Create account').click()`);
  await until(`location.pathname==='/dashboard'`);
  const uiSignupDoc = await userDoc(signupEmail);
  assert.ok(uiSignupDoc.role === undefined || uiSignupDoc.role === 'customer', `UI signup role ${uiSignupDoc.role}`);
  hrefs = await sidebarHrefs();
  assert.ok(!hrefs.some(h => h.startsWith('/admin/')) && !hrefs.some(h => h.startsWith('/operator/')), 'UI signup nav');
  console.log('Browser: public registration creates a customer and redirects to /dashboard.');

  // Unrecognized roles are refused at sign-in and denied on protected pages.
  await clearCookies();
  await goto('/login');
  await change('email', invalid.email); await change('password', password);
  await click('Sign in');
  await until(`document.body.innerText.includes('This account does not have a valid role')`);
  await goto('/dashboard');
  await until(`document.body.innerText.includes('Account role unavailable')`);
  assert.ok(await bodyIncludes('Sign out'), 'denial offers sign out');
  console.log('Browser: invalid-role account is refused at sign-in and denied with a safe error on protected pages.');
} catch (error) {
  console.error(`Auth integration failed: ${error.name}: ${error.message}`);
  process.exitCode = 1;
} finally {
  ws?.close(); browser?.kill(); frontend?.kill(); backend?.kill();
  if (connected && dbUsed && mongo.db().databaseName === database && /^ecocycle_auth_test_[a-f0-9]{12}$/.test(database)) {
    try { await mongo.db().dropDatabase(); console.log('Isolated fixture database removed.'); }
    catch { console.error('Fixture database cleanup failed.'); process.exitCode = 1; }
  }
  await mongo.close(); await sleep(800);
  if (browserProfile && dirname(browserProfile) === process.cwd() && basename(browserProfile).startsWith('.auth-browser-')) {
    try { rmSync(browserProfile, { recursive: true, force: true }) } catch {}
  }
}
