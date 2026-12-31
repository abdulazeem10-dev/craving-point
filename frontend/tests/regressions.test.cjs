const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const fs = require('node:fs');
const Module = require('node:module');
const { test } = require('node:test');
const ts = require('typescript');

// Run the real stores in Node, substituting only the platform storage and HTTP transport.
require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(outputText, filename);
};
const storage = new Map();
const copies = new Map();
let diskFailure = false;
const asyncStorage = {
  getItem: async key => storage.get(key) ?? null,
  setItem: async (key, value) => { storage.set(key, value); },
  removeItem: async key => { storage.delete(key); },
};
const localDb = {
  readLocal: async key => copies.get(key) ?? null,
  writeLocal: async (key, value) => {
    if (diskFailure) throw new Error('Disk full');
    copies.set(key, structuredClone(value));
  },
  deleteLocal: async key => { copies.delete(key); },
};
const loadModule = Module._load;
Module._load = function (name, parent, ...args) {
  if (name === '@react-native-async-storage/async-storage') return asyncStorage;
  if (name.endsWith('/localDb') || name === './localDb') return localDb;
  return loadModule.call(this, name, parent, ...args);
};
const { accountKey, validSession, api } = require('../src/api/client');
const { useAuthStore } = require('../src/store/authStore');
const { askToken } = require('../src/api/session');
const { useOrderStore } = require('../src/store/orderStore');
const { commit, saveNow, signOut, startSession, useDocStore } = require('../src/sync/docStore');
const { pagesFor } = require('../src/store/access');
const { isValidPhone } = require('../src/utils/phone');
const { toRestaurant } = require('../src/sync/convert');
const { createBackup } = require('../src/utils/backup');
const { receiptLogoRaster, receiptWatermarkPath, watermarkOpacity } = require('../src/print/receiptLogo');
const { billHtml, billItems, billSample, layoutBill, readBillFormat } = require('../src/print/billFormat');
const { buildReport } = require('../src/utils/report');
const { useIdleStore, checkIdle, recordActivity, resumeActivity, lockSystem } = require('../src/store/idleStore');
const { foodImageUri } = require('../src/utils/foodImage');
const { pickedImageSource } = require('../src/utils/photoSource');
Module._load = loadModule;

test('bill formats keep portions, add-on quantities, amounts and optional details consistent', () => {
  const items = billItems([
    { qty: 1, name: 'C. Fried Rice', size: 'Half', unitPrice: 200, addOns: [{ name: 'Double Chicken', price: 60 }, { name: 'Cheese', price: 30 }] },
    { qty: 1, name: 'C. Fried Rice (Half)', size: '', unitPrice: 170, addOns: [{ name: 'Double Chicken', price: 60 }] },
  ]);
  assert.deepEqual(items, [
    { label: '2 Half C. Fried Rice', amount: 220 },
    { label: '+ 2 Double Chicken', amount: 120, indent: true },
    { label: '+ 1 Cheese', amount: 30, indent: true },
  ]);
  const shop = { name: 'Al Farook', subtitle: 'Restaurant', address: 'Shop No. 7', phone: '98200 00000', gst: '27ABCDE1234F1Z5' };
  const order = { ...billSample, items, total: 370, type: 'Delivery', payment: 'Not paid' };
  for (const paper of [58, 80]) {
    const standard = layoutBill(order, shop, readBillFormat({}), paper);
    const compact = layoutBill(order, shop, readBillFormat({ look: 'Compact' }), paper);
    const large = layoutBill(order, shop, readBillFormat({ look: 'Large' }), paper);
    assert.ok(compact.height < standard.height && standard.height < large.height);
    const html = billHtml(layoutBill(order, shop, readBillFormat({
      look: 'Large', showType: false, showAddress: true, showPhone: true, showGst: true, lastLine: 'Thanks & see you',
    }), paper), paper);
    assert.match(html, /2 HALF C\. FRIED RICE/);
    assert.match(html, /NOT PAID/);
    assert.match(html, /Phone: 98200 00000/);
    assert.match(html, /GSTIN: 27ABCDE1234F1Z5/);
    assert.match(html, /Thanks &amp; see you/);
    assert.doesNotMatch(html, /DELIVERY/);
  }
});

const token = (claims) => 'header.' + Buffer.from(JSON.stringify({
  exp: Math.floor(Date.now() / 1000) + 3600, restaurantId: 'restaurant-1', ...claims,
})).toString('base64url') + '.signature';
const owner = token({ role: 'restaurant_admin' });
const staff = token({ role: 'restaurant_staff', staffId: 'staff-1', permissions: ['reports'], ver: 1 });
const other = token({ role: 'restaurant_admin', restaurantId: 'restaurant-2' });
const data = { menu: [{ id: 'qa-dish', name: 'QA dish', price: 90 }], inventory: [], orders: [], expenses: [] };
const ownerProfile = { role: 'restaurant_admin', name: 'QA Owner' };
const staffProfile = { role: 'restaurant_staff', permissions: ['reports'], name: 'QA Owner' };
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('Cloudinary images are sized for display without rewriting other hosts', () => {
  const uri = 'https://res.cloudinary.com/example/image/upload/v123/meal.jpg';
  assert.match(foodImageUri(uri, 92), /\/f_auto,q_auto,c_fill,w_240,h_180\/v123\/meal.jpg$/);
  assert.match(foodImageUri(uri, 500), /w_720,h_540/);
  const other = 'https://example.com/image/upload/meal.jpg';
  assert.equal(foodImageUri(other, 92), other);
  assert.equal(foodImageUri('invalid', 92), 'invalid');
});

test('web photo processing uses file contents while native keeps its local URI', () => {
  const asset = { uri: 'blob:temporary', base64: 'YWJj', mimeType: 'image/png' };
  assert.equal(pickedImageSource(asset, true), 'data:image/png;base64,YWJj');
  assert.equal(pickedImageSource(asset, false), 'blob:temporary');
  assert.equal(pickedImageSource({ uri: 'file:///photo.jpg' }, true), 'file:///photo.jpg');
  const config = JSON.parse(fs.readFileSync(require.resolve('../vercel.json'), 'utf8'));
  const policy = config.headers.flatMap(h => h.headers).find(h => h.key === 'Content-Security-Policy').value;
  assert.match(policy, /img-src [^;]*blob:/);
  assert.doesNotMatch(policy, /script-src [^;]*blob:/);
});
function server(profile, state = data) {
  global.fetch = async (url, options) => {
    const path = new URL(url).pathname;
    if (path === '/api/profile') return response(profile);
    if (path === '/api/state/rev') return response({ rev: 1 });
    if (path === '/api/state') return options.method === 'PUT' ? response({ rev: 2, state: { ...state, _rev: 2 } }) : response({ ...state, _rev: 1 });
    if (path === '/api/auth/logout') return response({ ok: true });
    throw new Error('Unexpected request ' + path);
  };
}

test('account and version keys isolate owner, staff and other restaurant, and expiry is validated', () => {
  assert.notEqual(accountKey(owner), accountKey(staff));
  assert.notEqual(accountKey(owner), accountKey(other));
  assert.notEqual(accountKey(staff), accountKey(token({ role: 'restaurant_staff', staffId: 'staff-2' })));
  assert.notEqual(accountKey(staff), accountKey(token({ role: 'restaurant_staff', staffId: 'staff-1', ver: 2 })));
  assert.notEqual(accountKey(staff), accountKey(token({ role: 'restaurant_staff', staffId: 'staff-1', ver: 1, permissions: ['billing'] })));
  assert.equal(validSession(owner), true);
  assert.equal(validSession(token({ role: 'restaurant_admin', exp: 1 })), false);
  assert.equal(validSession('malformed'), false);
});

test('malformed HTTP success and invalid login token are rejected', async () => {
  global.fetch = async () => new Response('<html>Unavailable</html>');
  await assert.rejects(api('/profile'), { status: 502 });
  global.fetch = async () => response({ token: 'invalid', role: 'restaurant_admin' });
  await assert.rejects(askToken('qa', 'qa'), { status: 502 });
});

test('reports staff cannot read an unscoped owner copy or invoke owner-only backup and mutations', async () => {
  const privateData = { ...data, inventory: [{ id: 'private-stock' }] };
  copies.set('restaurant-1', { data: privateData, profile: ownerProfile, syncBase: { rev: 1, items: {} }, pendingSync: false });
  server(staffProfile, { ...data, menu: [] });
  useAuthStore.getState().signIn(staff, false, '');
  await startSession();
  assert.equal(useDocStore.getState().profile.role, 'restaurant_staff');
  assert.deepEqual(useDocStore.getState().data.inventory, []);
  assert.deepEqual(useDocStore.getState().data.menu, []);
  assert.equal(pagesFor(staffProfile).settings, false);
  assert.equal(pagesFor(staffProfile).backup, false);
  assert.throws(createBackup, /owner/);
  commit(() => ({ expenses: [{ id: 'unauthorized' }] }));
  assert.deepEqual(useDocStore.getState().data.expenses, []);
  assert.equal(await signOut(), true);
});

test('local and server failure reports an unsaved change, then recovers after storage returns', async () => {
  server(ownerProfile);
  useAuthStore.getState().signIn(owner, false, '');
  await startSession();
  assert.equal(useDocStore.getState().loaded, true);
  diskFailure = true;
  global.fetch = async () => { throw new Error('offline'); };
  commit(() => ({ expenses: [{ id: 'qa-expense', amount: 9 }] }));
  assert.equal(await saveNow(), false);
  assert.equal(useDocStore.getState().pendingSync, true);
  assert.match(useDocStore.getState().storageError, /Disk full/);
  diskFailure = false;
  assert.equal(await saveNow(), true);
  assert.equal(copies.get(accountKey(owner)).data.expenses[0].id, 'qa-expense');
  assert.equal(await signOut(), true);
});

test('cart and customer details are cleared only when switching account', () => {
  const cart = useOrderStore.getState();
  cart.bindCart(accountKey(owner));
  cart.setCartCustomer({ name: 'QA customer', phone: '9876543210', address: 'QA address' });
  cart.bindCart(null);
  assert.equal(useOrderStore.getState().cartCustomer.name, 'QA customer');
  cart.bindCart(accountKey(owner));
  assert.equal(useOrderStore.getState().cartCustomer.name, 'QA customer');
  cart.bindCart(accountKey(other));
  assert.equal(useOrderStore.getState().cartCustomer, null);
  assert.deepEqual(useOrderStore.getState().cart, []);
  cart.bindCart(accountKey(owner));
  assert.equal(useOrderStore.getState().cartCustomer.name, 'QA customer');
});

test('telephone and receipt defaults respect validation and restaurant identity', () => {
  for (const value of ['0000000000', '9999999999', '123', 'abcdef123']) assert.equal(isValidPhone(value), false);
  for (const value of ['9876543210', '+91 98765 43210', '022 2345 6789']) assert.equal(isValidPhone(value), true);
  const receipt = toRestaurant({}, { name: 'Another Restaurant' });
  assert.equal(receipt.name, 'Another Restaurant');
  assert.equal(receipt.phone, '');
  assert.equal(receipt.addressLine, '');
  assert.equal(toRestaurant({}, { name: 'Another Restaurant', phone: '9876543210' }).phone, '9876543210');
  assert.equal(toRestaurant({ phone: '' }, { phone: '9876543210' }).phone, '');
});

test('patched CSS selector and property list dependencies preserve their consumer APIs', () => {
  const plist = require('simple-plist');
  const cssSelect = require('css-select');
  const details = { name: 'QA', count: 2 };
  assert.deepEqual(plist.parse(plist.stringify(details)), details);
  const svg = { type: 'tag', name: 'svg', attribs: {}, children: [{ type: 'tag', name: 'path', attribs: { class: 'qa' }, children: [] }] };
  assert.equal(cssSelect.default('.qa', svg).length, 1);
});

test('receipt watermark uses only the monochrome logo ink at 20 percent opacity', () => {
  assert.equal(watermarkOpacity, 0.2);
  assert.equal(receiptLogoRaster().length, 256 * 192 / 8);
  assert.match(receiptWatermarkPath(), /^M\d+ \d+h\d+v1h-\d+z/);
  assert.ok(receiptWatermarkPath().length > 1000);
});

test('a day with archived sales and a retained unpaid order reports both exactly once', () => {
  const day = new Date(2026, 10, 1).getTime();
  const blank = { orders: 0, amount: 0 };
  const paid = { orders: 1, amount: 100 };
  const stored = { date: '2026-11-01', archiveVersion: 2, total: paid, paid, takeaway: paid, dinein: blank,
    delivery: blank, cancelled: blank, notPaid: blank, payments: { Cash: 100 } };
  const live = { no: 1, type: 'delivery', createdAt: day + 1000, status: 'closed', total: 40, amountPaid: 0, paid: false,
    parts: [], lines: [{ billName: 'QA', qty: 1, unitPrice: 40 }] };
  const report = buildReport([live], { from: day, to: day + 86400000 - 1 }, { days: { '2026-11-01': stored } });
  assert.equal(report.total.amount, 140);
  assert.equal(report.paid.amount, 100);
  assert.equal(report.unpaid.amount, 40);
  assert.equal(report.received.cash, 100);
});

test('management proof is sent only to its own session and can be cleared safely', async () => {
  const { setManagementProof, clearManagementProof } = require('../src/api/client');
  let headers;
  global.fetch = async (_url, options) => { headers = options.headers; return response({ ok: true }); };
  setManagementProof(owner, 'proof-one');
  await api('/staff', { token: owner });
  assert.equal(headers['X-App-Lock'], 'proof-one');
  await api('/staff', { token: other });
  assert.equal(headers['X-App-Lock'], undefined);
  clearManagementProof('different-proof');
  await api('/staff', { token: owner });
  assert.equal(headers['X-App-Lock'], 'proof-one');
  clearManagementProof('proof-one');
  await api('/staff', { token: owner });
  assert.equal(headers['X-App-Lock'], undefined);
});


test('idle lock cannot be bypassed by the first touch after a suspended timer', () => {
  const now = Date.now;
  try {
    Date.now = () => 1_000_000;
    useIdleStore.setState({ minutes: 1, lastActivity: 900_000, locked: false });
    recordActivity();
    assert.equal(useIdleStore.getState().locked, true);
    recordActivity();
    assert.equal(useIdleStore.getState().locked, true);
    resumeActivity();
    assert.equal(useIdleStore.getState().locked, false);
    assert.equal(useIdleStore.getState().lastActivity, 1_000_000);
    Date.now = () => 1_060_000;
    checkIdle();
    assert.equal(useIdleStore.getState().locked, true);
  } finally { Date.now = now; resumeActivity(); }
});

test('manual lock persists the order owner and survives activity until sign-in', () => {
  useAuthStore.getState().signIn(owner, false, 'owner');
  try {
    resumeActivity();
    lockSystem();
    const saved = JSON.parse(storage.get('craving-point/idle-lock')).state;
    assert.equal(saved.locked, true);
    assert.equal(saved.lockOwner, accountKey(owner));
    recordActivity();
    checkIdle();
    assert.equal(useIdleStore.getState().locked, true);
    resumeActivity();
    assert.equal(useIdleStore.getState().lockOwner, null);
  } finally { resumeActivity(); useAuthStore.getState().clear(); }
});
