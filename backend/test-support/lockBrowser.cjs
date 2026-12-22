// Local browser integration test. Requires Chrome and the frontend's installed dependencies.
// Run outside the sandbox when local ports or headless Chrome are restricted.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'craving-lock-test-'));
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  /^(PATH|SystemRoot|WINDIR|TEMP|TMP|ComSpec|USERPROFILE|APPDATA|LOCALAPPDATA)$/i.test(key)));
const children = [];
let logs = '';
function start(args, cwd, env, exe = process.execPath) {
  const child = spawn(exe, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(child);
  child.stdout.on('data', d => { logs = (logs + d).slice(-12000); });
  child.stderr.on('data', d => { logs = (logs + d).slice(-12000); });
  return child;
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function availablePort(port = 0) {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  const selected = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return selected;
}
async function until(fn, description, ms = 90000) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { const value = await fn(); if (value) return value; } catch (e) { last = e; }
    await pause(400);
  }
  throw Error('Timed out: ' + description + (last ? ' (' + last.message + ')' : ''));
}
async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const m = JSON.parse(event.data);
    if (!m.id) return;
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.error) p.reject(Error(m.error.message)); else p.resolve(m.result);
  };
  return { close: () => ws.close(), send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, { resolve, reject });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  } };
}
async function run() {
  // Refuse to use ports already occupied by another service.
  for (const port of [18765, 8089, 19222]) await availablePort(port);
  let db;
  const mongod = process.env.LOCK_TEST_MONGOD;
  const mongoPort = mongod ? await availablePort() : 0;
  const uri = 'mongodb://127.0.0.1:' + mongoPort + '/lock-test';
  if (mongod) {
    const dbPath = path.join(profile, 'mongo-data');
    fs.mkdirSync(dbPath);
    start(['--dbpath', dbPath, '--bind_ip', '127.0.0.1', '--port', String(mongoPort),
      '--setParameter', 'diagnosticDataCollectionEnabled=false', '--quiet'], root, cleanEnv, mongod);
    const { MongoClient } = require(path.join(root, 'backend/node_modules/mongodb'));
    const bcrypt = require(path.join(root, 'backend/node_modules/bcryptjs'));
    db = await until(async () => {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 800 });
      try { await client.connect(); return client; } catch { await client.close(); return null; }
    }, 'isolated MongoDB');
    const options = await db.db('admin').command({ getCmdLineOpts: 1 });
    assert.equal(path.resolve(options.parsed.storage.dbPath), path.resolve(dbPath), 'MongoDB must use the test directory');
    await db.db().collection('restaurants').insertOne({
      id: 'lock-test', name: 'Lock Test Restaurant', ownerName: 'Test Owner',
      email: 'owner@lock.test', username: 'lockowner', passwordHash: bcrypt.hashSync('LockTestPassword123!', 4),
      active: true, plan: 'full', tokenVersion: 0,
    });
    await db.db().collection('restaurant_state').insertOne({
      restaurantId: 'lock-test', rev: 1,
      data: { menu: [{ id: 'qa-dish', name: 'Test dish', price: 100 }], inventory: [], orders: [], expenses: [] },
    });
  }
  const backendEnv = {
    ...cleanEnv, CRAVING_LOCK_TEST: '1', MONGODB_URI: mongod ? uri : 'mongodb://127.0.0.1:27017/lock-test',
    MONGODB_DB: 'lock-test',
    JWT_SECRET: 'isolated-lock-test-secret-at-least-32-characters',
    PLATFORM_ADMIN_EMAIL: 'platform@lock.test', PLATFORM_ADMIN_PASSWORD: 'PlatformTestPassword123!',
    FRONTEND_ORIGIN: 'http://localhost:8089', PORT: '18765', NODE_ENV: 'test',
  };
  const startBackend = () => start([
    ...(!mongod ? ['--require', path.join(__dirname, 'lockMongo.cjs')] : []),
    path.join(root, 'backend/server-v2.js'),
  ], __dirname, backendEnv);
  let backend = startBackend();
  start([path.join(root, 'frontend/node_modules/expo/bin/cli'), 'start', '--web', '--port', '8089'],
    path.join(root, 'frontend'), { ...cleanEnv, CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_TEST_API_URL: 'http://localhost:18765' });
  start(['--headless=new', '--remote-debugging-port=19222', '--user-data-dir=' + profile, '--no-first-run', 'about:blank'],
    root, cleanEnv, process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
  const version = await until(async () => {
    const r = await fetch('http://127.0.0.1:19222/json/version'); return r.ok && r.json();
  }, 'headless Chrome');
  const browser = await connect(version.webSocketDebuggerUrl);
  async function page() {
    const { browserContextId } = await browser.send('Target.createBrowserContext');
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId });
    const info = await until(async () => (await (await fetch('http://127.0.0.1:19222/json/list')).json())
      .find(x => x.id === targetId), 'browser target');
    const c = await connect(info.webSocketDebuggerUrl);
    await c.send('Page.enable');
    async function evaluate(expression) {
      const r = await c.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
      return r.result.value;
    }
    const body = () => evaluate('document.body?.innerText || ""');
    const wait = text => until(async () => (await body()).includes(text), 'text ' + text)
      .catch(async e => { throw Error(e.message + '; page: ' + (await body()).slice(0, 1400)); });
    async function click(text, touch = false) {
      const point = await until(() => evaluate(`(() => {
        const text = ${JSON.stringify(text)};
        const all = [...document.querySelectorAll('button,[role="button"],[role="tab"],[role="menuitem"],a')]
          .filter(e => e.getBoundingClientRect().width && e.getBoundingClientRect().height && getComputedStyle(e).visibility !== 'hidden');
        const el = all.find(e => (e.getAttribute('aria-label') || '').trim() === text)
          || all.find(e => (e.innerText || '').trim() === text)
          || all.find(e => (e.getAttribute('aria-label') || '').startsWith(text + ' ·'))
          || [...document.querySelectorAll('span,div')].find(e => e.children.length === 0 && e.textContent.trim() === text)?.closest('button,[role="button"],[role="tab"],a');
        if (!el) return null;
        el.scrollIntoView({block:'center',behavior:'instant'}); const r = el.getBoundingClientRect();
        const x=r.x+r.width/2, y=r.y+r.height/2, hit=document.elementFromPoint(x,y);
        return r.width && r.height && hit && (el === hit || el.contains(hit)) ? {x,y} : null;
      })()`), 'button ' + text, 30000).catch(async e => { throw Error(e.message + '; page: ' + (await body()).slice(0, 1800)); });
      if (touch) {
        await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
        await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
      }
    }
    async function fill(index, value) {
      const ok = await evaluate(`(() => {const e=document.querySelectorAll('input')[${index}]; if(!e)return false; e.focus(); e.select(); return true;})()`);
      assert.ok(ok, 'input ' + index);
      await c.send('Input.insertText', { text: value });
    }
    await c.send('Page.navigate', { url: 'http://localhost:8089' });
    return { c, evaluate, body, wait, click, fill };
  }
  try {
    const admin = await page();
    await admin.wait('Sign in');
    await admin.fill(0, 'platform@lock.test'); await admin.fill(1, 'PlatformTestPassword123!');
    await admin.click('Sign in');
    await admin.wait('Organizations'); await admin.click('Organizations');
    await admin.wait('Lock Test Restaurant');
    // The organization card offers an Edit action.
    await admin.click('Edit');
    await admin.wait('App lock');
    const user = await page();
    await user.wait('Sign in');
    await user.fill(0, 'owner@lock.test'); await user.fill(1, 'LockTestPassword123!');
    await user.click('Sign in'); await user.wait('NEW ORDER');
    assert.ok(!(await user.body()).includes('Lock system'), 'disabled initially');
    await admin.click('Enable app lock'); await admin.wait('Temporary PIN');
    const temporaryPin = await admin.evaluate(`document.querySelector('input[aria-label="Temporary PIN"]')?.value`);
    assert.match(temporaryPin || '', /^\d{6}$/);
    await admin.click('Done');
    if (db) {
      assert.equal((await db.db().collection('restaurants').findOne({ id: 'lock-test' })).appLock.enabled, true);
      backend.kill();
      await until(() => backend.exitCode != null || backend.signalCode != null, 'backend shutdown', 15000);
      backend = startBackend();
      await until(async () => (await fetch('http://127.0.0.1:18765/health')).ok, 'backend restart', 45000);
      console.log('PASS MongoDB enabled setting survives backend restart');
    }
    await admin.c.send('Page.reload'); await admin.wait('Disable app lock');
    console.log('PASS dashboard enable and refresh');
    await user.wait('Lock system');
    console.log('PASS running user app receives enabled setting');
    await user.click('Menu'); await user.click('Reports');
    await user.wait('Enter temporary PIN');
    await user.fill(0, temporaryPin); await user.click('Continue');
    await user.wait('Create your PIN'); await user.fill(0, '4826'); await user.click('Continue');
    await user.wait('Confirm your PIN'); await user.fill(0, '4826'); await user.click('Continue');
    await user.wait('Reports'); await user.click('Back');
    await user.wait('Lock system');
    console.log('PASS management PIN setup in user app');
    await user.click('New order. Choose Dine In, Takeaway or Delivery');
    await user.click('Takeaway. Go to menu');
    await user.click('Test dish');
    await user.click('Add to order');
    await user.wait('Current order');
    assert.ok((await user.body()).includes('Test dish'), 'order contains test dish');
    await user.c.send('Page.navigate', { url: 'http://localhost:8089/' });
    await user.wait('Lock system');
    await user.click('Lock system'); await user.wait('Screen locked');
    const clock = await user.body();
    assert.match(clock, /\d{1,2}:\d{2}:\d{2} (AM|PM)/);
    assert.match(clock, /\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}/);
    assert.match(clock, /Sign in to continue. Your current order is kept on this device./);
    await pause(1200);
    assert.notEqual((await user.body()).match(/\d{1,2}:\d{2}:\d{2} (AM|PM)/)[0],
      clock.match(/\d{1,2}:\d{2}:\d{2} (AM|PM)/)[0], 'clock advances');
    await user.c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA' });
    await user.wait('Email, username or Restaurant ID');
    console.log('PASS clock and keyboard sign-in');
    await user.c.send('Page.reload'); await user.wait('Screen locked');
    await user.evaluate('history.back()');
    await user.wait('Screen locked');
    assert.ok(!(await user.body()).includes('Checkout'), 'back must not expose checkout');
    await user.c.send('Page.navigate', { url: 'http://localhost:8089/' });
    await user.wait('Screen locked');
    console.log('PASS refresh and back');
    await user.click('Screen locked. Tap to sign in.');
    await user.wait('Email, username or Restaurant ID');
    await user.fill(1, 'WrongPassword123!'); await user.click('Sign in');
    await user.wait('Email, username, or password is incorrect.');
    await user.fill(1, 'LockTestPassword123!'); await user.click('Sign in');
    await user.wait('Lock system');
    await user.wait('Continue takeaway');
    await user.click('Continue takeaway'); await user.wait('Current order');
    assert.ok((await user.body()).includes('Test dish'), 'restored order contains the test dish');
    await user.c.send('Page.navigate', { url: 'http://localhost:8089/' });
    await user.wait('Lock system');
    console.log('PASS current order restored after sign-in');
    await user.c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await user.c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await user.click('Lock system', true); await user.wait('Screen locked');
    await user.click('Screen locked. Tap to sign in.', true); await user.wait('Email, username or Restaurant ID');
    await user.fill(1, 'LockTestPassword123!'); await user.click('Sign in'); await user.wait('Lock system');
    console.log('PASS mobile viewport sign-in');
    await admin.click('Disable app lock');
    if (db) {
      await until(async () => (await db.db().collection('restaurants').findOne({ id: 'lock-test' })).appLock?.enabled === false,
        'MongoDB disabled setting');
      console.log('PASS MongoDB disabled setting persisted');
    }
    await admin.c.send('Page.reload'); await admin.wait('Enable app lock');
    await user.wait('NEW ORDER');
    await until(async () => !(await user.body()).includes('Lock system'), 'disabled setting propagation', 45000);
    await user.click('Menu', true); await user.click('Reports', true);
    await user.wait('Reports');
    assert.ok(!(await user.body()).includes('Enter management PIN'), 'disabled reports open without PIN');
    console.log('PASS disable propagated to user');
  } finally {
    await browser.send('Browser.close').catch(() => {});
    browser.close();
    if (db) await db.close();
  }
}
run().catch(e => { console.error(e.message); console.error(logs.slice(-3000)); process.exitCode = 1; }).finally(async () => {
  for (const child of children) if (!child.killed) child.kill();
  await Promise.all(children.map(child => child.exitCode != null || child.signalCode != null
    ? Promise.resolve() : Promise.race([new Promise(resolve => child.once('exit', resolve)), pause(5000)])));
  const tempRoot = path.resolve(os.tmpdir());
  if (path.dirname(path.resolve(profile)) === tempRoot && path.basename(profile).startsWith('craving-lock-test-')) {
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch {}
  }
});
