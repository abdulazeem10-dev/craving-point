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
Module._load = loadModule;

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
  cart.bindCart(accountKey(owner));
  assert.equal(useOrderStore.getState().cartCustomer.name, 'QA customer');
  cart.bindCart(accountKey(other));
  assert.equal(useOrderStore.getState().cartCustomer, null);
  assert.deepEqual(useOrderStore.getState().cart, []);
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
