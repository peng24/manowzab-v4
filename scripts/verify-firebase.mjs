// Run only against local emulators; never accepts a production project or endpoint.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInAnonymously, signOut } from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator, ref, get, set, onValue, runTransaction, goOffline } from 'firebase/database';
import { bookingItems, syncDeliverySession, completeDeliveryState, undoDeliveryState } from '../src/utils/deliveryState.js';
import { createServer } from 'vite';
import { createPinia, setActivePinia } from 'pinia';

const projectId = 'demo-manowzab-review';
const namespace = `${projectId}-default-rtdb`;
const databaseHost = '127.0.0.1:9009';
const authHost = '127.0.0.1:9098';
const apps = [];
let passed = 0;
let server;
let appFirebase;
let appAuthStore;
let succeeded = false;
const listeners = [];

async function adminWrite(path, body) {
  const response = await fetch(`http://${databaseHost}/${path}.json?ns=${namespace}`, {
    method: 'PUT', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
  });
  assert.equal(response.ok, true, await response.text());
}

function client(name) {
  const app = initializeApp({ projectId, apiKey: 'demo-review-key', databaseURL: `https://${namespace}.firebaseio.com` }, `${name}-${Date.now()}`);
  apps.push(app);
  const auth = getAuth(app);
  const db = getDatabase(app);
  connectAuthEmulator(auth, `http://${authHost}`, { disableWarnings: true });
  connectDatabaseEmulator(db, '127.0.0.1', 9009);
  return { app, auth, db };
}

async function check(name, fn) {
  let timeout;
  try {
    await Promise.race([fn(), new Promise((_resolve, reject) => {
      timeout = setTimeout(() => reject(new Error(`Timed out: ${name}`)), 15_000);
    })]);
  } finally { clearTimeout(timeout); }
  passed++;
  console.log(`PASS ${name}`);
}

try {
  const rules = JSON.parse(await readFile(new URL('../database.rules.json', import.meta.url), 'utf8'));
  await adminWrite('.settings/rules', rules);
  const admin = client('admin');
  const other = client('other-admin');
  const outsider = client('outsider');
  const anonymous = client('anonymous');
  const guest = client('guest');
  const password = 'Emulator-only-password-123';
  const create = (target, email) => createUserWithEmailAndPassword(target.auth, email, password);
  const [a, b] = await Promise.all([
    create(admin, `admin-${Date.now()}@example.invalid`),
    create(other, `other-${Date.now()}@example.invalid`),
    create(outsider, `outsider-${Date.now()}@example.invalid`),
    signInAnonymously(anonymous.auth),
  ]);
  await adminWrite('admin_users', { [a.user.uid]: true, [b.user.uid]: true });

  await check('Email/password signs in and rejects incorrect passwords', async () => {
    const email = a.user.email;
    await signOut(admin.auth);
    await assert.rejects(signInWithEmailAndPassword(admin.auth, email, 'incorrect-password'));
    await signInWithEmailAndPassword(admin.auth, email, password);
    assert.equal((await get(ref(admin.db, `admin_users/${a.user.uid}`))).val(), true);
  });

  const protectedNodes = Object.keys(rules.rules).filter(key => !key.startsWith('.') && key !== 'admin_users');
  for (const node of protectedNodes) {
    await check(`Rules protect ${node} for guests, anonymous and non-admin users`, async () => {
      await set(ref(admin.db, `${node}/review`), { test: true });
      for (const target of [guest, anonymous, outsider]) {
        await assert.rejects(get(ref(target.db, node)));
        await assert.rejects(set(ref(target.db, `${node}/review`), { modified: true }));
      }
      assert.deepEqual((await get(ref(other.db, `${node}/review`))).val(), { test: true });
    });
  }
  await check('Clients cannot grant themselves or other users administrator access', async () => {
    await assert.rejects(set(ref(outsider.db, `admin_users/${outsider.auth.currentUser.uid}`), true));
    await assert.rejects(set(ref(admin.db, 'admin_users/new-admin'), true));
    await assert.rejects(get(ref(outsider.db, `admin_users/${a.user.uid}`)));
  });

  // Load the actual app stores through Vite, with the same dev-only emulator
  // configuration as the browser, rather than copying their booking logic here.
  globalThis.localStorage = (() => {
    const data = new Map();
    return { getItem: key => data.get(key) || null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) };
  })();
  globalThis.sessionStorage = globalThis.localStorage;
  Object.assign(process.env, {
    VITE_FIREBASE_API_KEY: 'demo-review-key', VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_AUTH_DOMAIN: `${projectId}.firebaseapp.com`,
    VITE_FIREBASE_DATABASE_URL: `https://${namespace}.firebaseio.com`,
    VITE_USE_FIREBASE_EMULATORS: 'true', VITE_YOUTUBE_API_KEYS: '', VITE_GOOGLE_API_KEYS: '',
  });
  server = await createServer({ mode: 'review', server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  appFirebase = await server.ssrLoadModule('/src/composables/useFirebase.js');
  assert.equal(appFirebase.auth.app.options.projectId, projectId);
  await signInWithEmailAndPassword(appFirebase.auth, a.user.email, password);
  setActivePinia(createPinia());
  const { useAuthStore } = await server.ssrLoadModule('/src/stores/auth.js');
  appAuthStore = useAuthStore();
  const waitFor = async predicate => {
    for (let i = 0; i < 100; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.fail('Timed out waiting for app state');
  };
  await check('Actual auth store restores only an approved Firebase session', async () => {
    await waitFor(() => appAuthStore.isAuthenticated);
    assert.equal(appAuthStore.currentUser.uid, a.user.uid);
  });
  const { useSystemStore } = await server.ssrLoadModule('/src/stores/system.js');
  const { useStockStore } = await server.ssrLoadModule('/src/stores/stock.js');
  const system = useSystemStore();
  const stockStore = useStockStore();
  system.currentVideoId = 'review-live';
  await adminWrite('stock/review-live', null);
  await check('Actual stock store books, queues, deduplicates and promotes the next buyer', async () => {
    assert.equal((await stockStore.processOrder(15, 'Alice', 'buyer-alice', 'manual', 150)).action, 'claimed');
    assert.equal((await stockStore.processOrder(15, 'Bob', 'buyer-bob')).action, 'queued');
    assert.equal((await stockStore.processOrder(15, 'Bob', 'buyer-bob')).action, 'already_queued');
    const promoted = await stockStore.processCancel(15, 'buyer-alice', 'Alice');
    assert.equal(promoted.nextOwner, 'Bob');
    const item = (await get(ref(appFirebase.db, 'stock/review-live/15'))).val();
    assert.equal(item.owner, 'Bob');
    assert.equal(item.price, 150);
    await stockStore.processCancel(15, 'buyer-bob', 'Bob');
    assert.deepEqual((await get(ref(appFirebase.db, 'stock/review-live/15'))).val(), { price: 150 });
  });

  const { captureItemEdit, commitItemEdit } = await server.ssrLoadModule('/src/utils/itemEdit.js');
  const { deleteSessions } = await server.ssrLoadModule('/src/utils/historyCleanup.js');
  const { saveCustomerSpecialShippingFee } = await server.ssrLoadModule('/src/utils/flashSpecialAreasSync.js');
  const read = async path => (await get(ref(admin.db, path))).val();
  await check('Stale price edit preserves concurrent queue, rejects conflicting edits and wrong videos', async () => {
    const path = 'stock/review-live/45';
    const first = { owner: 'Twin', uid: 'UCcustomerA', time: 1, price: 90 };
    const base = captureItemEdit('review-live', 45, first, '');
    await adminWrite(path, first);
    const detach = onValue(ref(appFirebase.db, path), () => {});
    try {
      await get(ref(appFirebase.db, path));
      assert.equal((await stockStore.processOrder(45, 'Twin', 'UCcustomerB')).action, 'queued');
      await stockStore.updateItemData(45, { ...first, queue: [], price: 120 }, true, base);
      assert.equal((await read(path)).queue[0].uid, 'UCcustomerB');
      assert.equal((await read(path)).price, 120);
      await assert.rejects(commitItemEdit('review-live', 45, base, { owner: null }));
      await assert.rejects(commitItemEdit('other-live', 45, base, { ...first, price: 150 }));
      await stockStore.processCancel(45, 'UCcustomerB', 'Twin');
      assert.equal((await read(path)).uid, 'UCcustomerA');
    } finally { detach(); }
  });
  await check('Cleanup excludes held, active and recent sessions', async () => {
    const ids = ['held-test', 'active-test', 'recent-test', 'old-test'];
    for (const id of ids) await adminWrite('history/' + id, { timestamp: Date.now() - (id === 'recent-test' ? 45 : 95) * 86400000 });
    await adminWrite('system/activeVideo', 'active-test');
    await adminWrite('delivery_customers/held-test', { name: 'Held', sessions: { 'held-test': { status: 'pending', count: 1 } } });
    assert.deepEqual(await deleteSessions(ids, () => ''), ['old-test']);
    assert.equal(await read('history/old-test'), null);
    for (const id of ids.slice(0,3)) assert.ok(await read('history/' + id));
    assert.deepEqual(await deleteSessions(['held-test'], () => '', false), []);
  });
  await check('Special fee edits target only matching IDs across different address lists', async () => {
    const a = { id: 'a', address: 'one' }, b = { id: 'b', address: 'two', specialShippingFee: 70 };
    const record = { name: 'demo', addresses: [a], selectedAddressId: 'a' };
    await adminWrite('delivery_customers/fee-test', record);
    await adminWrite('address_book/demo', { ...record, addresses: [b, a] });
    const result = await saveCustomerSpecialShippingFee({ ...record, id: 'fee-test' }, 120);
    assert.equal(result.ok, true);
    assert.deepEqual(await read('address_book/demo/addresses'), [b, { ...a, specialShippingFee: 120 }]);
    const stale = await saveCustomerSpecialShippingFee({ ...record, id: 'fee-test', selectedAddressId: 'b' }, 90);
    assert.equal(stale.ok, false);
    assert.equal((await read('address_book/demo/addresses'))[1].specialShippingFee, 120);
  });
  await check('CSV export covers all pages and deduplicates the live window', async () => {
    const { useChatStore } = await server.ssrLoadModule('/src/stores/chat.js');
    const chat = useChatStore();
    const detach = chat.syncFromFirebase("review-csv");
    detach();
    const start = Date.now() - 3600000;
    await adminWrite('history/review-csv/timestamp', start);
    for (const count of [250, 3100]) {
      const records = Object.fromEntries(Array.from({ length: count }, (_, n) => [
        'k' + String(n).padStart(4, '0'),
        { id: 'msg' + n, text: 'Hello', authorName: 'Demo', timestamp: start + 60000 + n }
      ]));
      await adminWrite('chats/review-csv', records);
      chat.fullChatLog = [{ id: "msg0", comment: "duplicate", timestamp: start + 60000 }];
      const csv = await chat.buildChatCSV('review-csv');
      assert.ok(!csv.includes("duplicate"));
      assert.equal(csv.trimEnd().split('\n').length, count + 1);
      assert.ok(csv.includes('"msg0","Demo","Hello","1:00"'));
      assert.ok(csv.includes('"msg' + (count - 1) + '"'));
    }
  });
  await check('Same display names do not share a delivery record or cancel each other', async () => {
    const { resolveDeliveryUid, setLiveDeliveryCustomersCache } = await server.ssrLoadModule('/src/utils/deliverySync.js');
    try {
      setLiveDeliveryCustomersCache({ UCcustomerA: { name: 'Twin', status: 'pending' } });
      assert.equal(await resolveDeliveryUid('UCcustomerB', 'Twin'), 'UCcustomerB');
      setLiveDeliveryCustomersCache({ UCcustomerA: { name: 'Twin' }, UCcustomerB: { name: 'Twin' } });
      await assert.rejects(resolveDeliveryUid('manual-1', 'Twin'));
      await stockStore.processCancel(45, 'UCcustomerB', 'Twin');
      assert.equal((await read('stock/review-live/45')).uid, 'UCcustomerA');
    } finally { setLiveDeliveryCustomersCache(null); }
  });
  await check('Quick order then cancel leaves history and stock at zero', async () => {
    system.currentVideoId = 'quick-test';
    const stop = stockStore.connectToStock('quick-test');
    try {
      await waitFor(() => stockStore.loadedVideoId === 'quick-test');
      await new Promise(resolve => setTimeout(resolve, 5300));
      assert.equal((await read('history/quick-test')).totalSales, 0);
      await stockStore.processOrder(3, 'Fast', 'fast-demo', 'manual', 120);
      await stockStore.processCancel(3, 'fast-demo', 'Fast');
      await new Promise(resolve => setTimeout(resolve, 5300));
      assert.equal(stockStore.soldCount, 0);
      assert.equal((await read('history/quick-test')).totalSales, 0);
    } finally { stop(); system.currentVideoId = 'review-live'; }
  });

  const ownerName = 'Emulator Buyer';
  const stock = { 1: { owner: ownerName, uid: 'buyer', time: 100, price: 100 }, 2: { owner: ownerName, uid: 'buyer', time: 200, price: 200 } };
  const path = 'delivery_customers/review-buyer';
  await adminWrite(path, null);
  const observed = new Map();
  // Match the application: each active screen keeps a real-time customer listener.
  await Promise.all([admin, other].map(target => new Promise((resolve, reject) => {
    listeners.push(onValue(ref(target.db, path), snapshot => { observed.set(target, snapshot.val()); resolve(); }, reject));
  })));
  // Assert server state, since an active client's listener cache may trail another
  // client's just-committed transaction by one event-loop turn.
  const current = async () => {
    const response = await fetch(`http://${databaseHost}/${path}.json?ns=${namespace}`, {
      headers: { Authorization: 'Bearer owner' }, signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.ok, true);
    return response.json();
  };
  const sync = (target, videoId, board) => runTransaction(ref(target.db, path), value => syncDeliverySession(value, {
    ownerName, videoId, items: bookingItems(board, ownerName), now: Date.now(),
  }));

  await check('Concurrent sessions preserve aggregate count and price', async () => {
    await Promise.all([sync(admin, 'live1', { 1: stock[1] }), sync(other, 'live2', { 2: stock[2] })]);
    assert.equal((await current()).itemCount, 2);
    assert.equal((await current()).totalPrice, 300);
  });
  await check('Two clients complete the same delivery exactly once', async () => {
    const expected = await current();
    await waitFor(() => [admin, other].every(target => observed.get(target)?.itemCount === expected.itemCount));
    const results = await Promise.all([admin, other].map((target, index) => runTransaction(ref(target.db, path),
      value => completeDeliveryState(value, expected, Date.now(), `cycle-${index}`))));
    assert.equal(results.filter(result => result.committed).length, 1);
    assert.equal((await current()).totalBookings, 2);
    assert.equal((await current()).itemCount, 0);
  });
  await check('Editing shipped stock does not reopen delivery', async () => {
    await sync(admin, 'live1', { 1: { ...stock[1], price: 500 } });
    assert.equal((await current()).status, 'done');
    assert.equal((await current()).itemCount, 0);
  });
  await check('Two clients undo the same delivery exactly once', async () => {
    const expected = await current();
    await waitFor(() => [admin, other].every(target => observed.get(target)?.lastDoneId === expected.lastDoneId));
    const results = await Promise.all([admin, other].map(target => runTransaction(ref(target.db, path),
      value => undoDeliveryState(value, expected.lastDoneId, Date.now()))));
    assert.equal(results.filter(result => result.committed).length, 1);
    assert.equal((await current()).totalBookings, 0);
    assert.equal((await current()).itemCount, 2);
  });
  await check('Actual legacy shipping review preserves ten items (including partial/extra stock) and prevents duplicate completion', async () => {
    const { completeDelivery, restoreDelivery } = await server.ssrLoadModule('/src/utils/deliveryActions.js');
    const legacyPath = 'delivery_customers/review-legacy';
    const legacy = { name: 'Legacy Buyer', status: 'pending', itemCount: 10, sessions: {
      recent: { count: 2, totalPrice: 200, status: 'pending', items: {
        32: { bookingKey: '32:100', price: 100 }, 42: { bookingKey: '42:200', price: 100 },
      } },
      aAs6hsbgtpg: { count: 2, totalPrice: 200, status: 'pending' },
      'review-legacy-old': { count: 6, totalPrice: 600, status: 'pending' },
    } };
    await adminWrite(legacyPath, legacy);
    await adminWrite('stock/aAs6hsbgtpg', Object.fromEntries(
      [1, 2, 3, 4, 5, 6].map(id => [id, { owner: 'Legacy Buyer', uid: 'buyer', time: id * 100, price: 100 }]),
    ));
    await adminWrite('stock/review-legacy-old', { 1: { owner: 'Other', time: 100 } });
    const expected = { id: 'review-legacy', ...legacy };
    let review;
    try { await completeDelivery(expected); assert.fail('Legacy review should be required'); }
    catch (error) { assert.equal(error.missingCount, 8); review = error.review; }
    const results = await Promise.allSettled([completeDelivery(expected, review), completeDelivery(expected, review)]);
    assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
    const done = (await get(ref(appFirebase.db, legacyPath))).val();
    assert.equal(done.totalBookings, 10);
    assert.deepEqual(done.lastDoneSnapshot.legacyCountConfirmed, { aAs6hsbgtpg: 2, 'review-legacy-old': 6 });
    await restoreDelivery({ id: 'review-legacy', ...done });
    const restored = (await get(ref(appFirebase.db, legacyPath))).val();
    assert.equal(restored.itemCount, 10);
    assert.equal(restored.totalPrice, 1000);
    assert.equal(restored.totalBookings, 0);
  });
  await check('Revoking an administrator grant blocks subsequent writes', async () => {
    await adminWrite(`admin_users/${b.user.uid}`, false);
    await assert.rejects(set(ref(other.db, 'stock/review'), { test: 'revoked' }));
  });
  await check('Actual auth store removes access when its server grant is revoked', async () => {
    await adminWrite(`admin_users/${a.user.uid}`, false);
    await waitFor(() => !appAuthStore.isAuthenticated);
    await appAuthStore.logout();
    assert.equal(appFirebase.auth.currentUser, null);
  });
  console.log(`Firebase Emulator verification: ${passed} checks passed`);
  succeeded = true;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  // Firebase's Node transport can retain shutdown handles after goOffline.
  // Bound CLI cleanup without allowing a failed assertion to exit successfully.
  setTimeout(() => process.exit(succeeded ? 0 : 1), 2000);
  listeners.forEach(unsubscribe => unsubscribe());
  appAuthStore?.$dispose();
  if (appFirebase) { goOffline(appFirebase.db); await deleteApp(appFirebase.auth.app); }
  await server?.close();
  await Promise.all(apps.map(async app => { goOffline(getDatabase(app)); await deleteApp(app); }));
}
