// Runs the Google script against a small copy of Firestore's web interface, together with the app's own queue.
import test from 'node:test'; import a from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import * as C from '../js/calc.js';
const R = n => n * 100;
function world() {
  const db = {}, props = {}; let clock = Date.parse('2026-12-31T06:00:00Z'), n = 0; const fail = new Set(), out = (c, b) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(b) });
  const D8 = class extends Date { constructor(...x) { x.length ? super(...x) : super(clock); } static now() { return clock; } };
  const fetch = (u, o = {}) => {
    if (u.includes('identitytoolkit')) return out(200, { idToken: 't' }); const m = u.match(/projects\/([^/]+)\/databases\/\(default\)\/documents(:runQuery)?\/?([^?]*)\??(.*)/), pid = m[1]; if (fail.has(pid)) return out(403, { error: 'no' });
    if (m[2]) { const q = JSON.parse(o.payload).structuredQuery, f = q.where.fieldFilter, v = Object.values(f.value)[0]; return out(200, [{ readTime: 'x' }, ...Object.entries(db).filter(([k, d]) => k.startsWith(`${pid}|${q.from[0].collectionId}/`) && d.f[f.field.fieldPath] && (f.op === 'EQUAL' ? Object.values(d.f[f.field.fieldPath])[0] === v : Object.values(d.f[f.field.fieldPath])[0] > v)).map(([k, d]) => ({ document: { name: 'x/' + k.split('/').pop(), updateTime: d.t, fields: d.f } }))]); }
    const k = pid + '|' + decodeURIComponent(m[3]), d = db[k]; if (o.method !== 'patch') return d ? out(200, { fields: d.f }) : out(404, {});
    const q = new URLSearchParams(m[4]), keys = q.getAll('updateMask.fieldPaths'), pre = q.get('currentDocument.updateTime'); if (pre && d?.t !== pre) return out(400, { error: 'precondition' });
    const f = JSON.parse(o.payload).fields; let r = f; if (keys.length) { r = { ...(d?.f || {}) }; for (const x of keys) if (x in f) r[x] = f[x]; else delete r[x]; } db[k] = { f: r, t: 't' + ++n }; return out(200, {});
  };
  const ctx = { console: { log() {}, error() {} }, Date: D8, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => props[k] = v }) }, ScriptApp: { getIdentityToken: () => 'x.e30.y' }, Utilities: { base64DecodeWebSafe: s => s, newBlob: () => ({ getDataAsString: () => '{"aud":"c"}' }) }, UrlFetchApp: { fetch } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(new URL('../calendar-sync/Code.gs', import.meta.url), 'utf8') + ';globalThis.X={relay,enc,dec,encF,decF}', ctx); const X = ctx.X, plain = v => JSON.parse(JSON.stringify(v));
  const col = (pid, c) => Object.fromEntries(Object.entries(db).filter(([k]) => k.startsWith(`${pid}|${c}/`)).map(([k, d]) => [k.split('/').pop(), plain(X.decF(d.f))])), put = (pid, p, d) => { db[pid + '|' + p] = { f: X.encF(d), t: 't' + ++n }; };
  const queue = D => { for (const [id, x] of C.outboxWrites(C.wantedItems(D), col('lalitha-events', 'syncState'), col('lalitha-events', 'outbox'))) put('lalitha-events', 'outbox/' + id, { ...x, updatedBy: 'm@g.com', updatedAt: new D8().toISOString() }); };
  return { db, col, put, queue, fail, X, plain, tick: s => clock += s * 1000, run: () => X.relay(), now: () => new D8().toISOString(), st: (D, id) => { const w = C.wantedItems(D).find(x => x.id === id), o = col('lalitha-events', 'outbox')[id]; return C.statusOf(w && { ...w, todo: o?.todo }, col('lalitha-events', 'syncState')[id]).t; } };
}
const data = () => ({ customers: [{ id: 'c', name: 'Ravi', mobile: '9' }], vendors: [], vendorJobs: [], vendorPays: [], vplPays: [], quotes: [], settings: { main: {} }, syncState: {}, events: [{ id: 'e', customerId: 'c', occasion: 'Reception', date: '2027-01-07', status: 'Confirmed' }], money: { e: { hall: { custRent: R(193000), custGst: '1', bank: R(100000), pct: 18, cash: R(75000) } } },
  payments: [{ id: 'p', eventId: 'e', kind: 'in', date: '2026-12-30', mode: 'cash', status: 'ok', parts: [{ for: 'hall', to: 'vpl', amt: R(5000) }] }], cashMoves: [{ id: 'm', amt: R(30000), date: '2026-12-31', from: 'locker', to: 'p:Kanthi', eventId: 'e', status: 'ok' }] });
const HALL = 'hall-e', app = pid => w => w.col(pid, 'eventsInbox'), hall = app('vpl-rent'), home = app('myhouse-45326');
const approve = (w, pid, id) => { const d = w.col(pid, 'eventsInbox')[id]; w.put(pid, 'eventsInbox/' + id, { ...d, status: 'approved', decidedBy: 'boss', decidedAt: w.now(), applied: d.op === 'delete' ? null : { data: d.data, linked: false } }); };
test('an item from any phone reaches the right app once, and the answer comes back', () => {
  const w = world(), D = data(), cash = C.wantedItems(D).find(x => x.target === 'house').id; w.queue(D); a.equal(w.st(D, cash), 'Sending'); w.tick(60); w.run();
  a.deepEqual(home(w)[cash].data, w.plain(C.wantedItems(D).find(x => x.id === cash).data)); a.equal(home(w)[cash].sentBy, 'lalithaeventdecors@gmail.com'); a.equal(home(w)[cash].applied, null); a.equal(hall(w)[HALL].status, 'pending'); a.equal(w.st(D, cash), 'Waiting');
  const before = JSON.stringify(w.db); w.tick(300); w.queue(D); w.run(); a.equal(JSON.stringify(w.db), before); approve(w, 'myhouse-45326', cash); w.tick(300); w.run(); a.equal(w.st(D, cash), 'Approved'); w.queue(D); a.equal(w.col('lalitha-events', 'outbox')[cash].todo, false); });
test('a change keeps what was approved, and a removal asks for approval or is taken back', () => {
  const w = world(), D = data(); w.queue(D); w.tick(60); w.run(); approve(w, 'vpl-rent', HALL); w.tick(300); w.run(); const ap = JSON.stringify(hall(w)[HALL].applied);
  D.payments[0].parts[0].amt = R(6000); w.queue(D); w.tick(60); w.run(); a.equal(hall(w)[HALL].rev, 2); a.equal(hall(w)[HALL].status, 'pending'); a.equal(JSON.stringify(hall(w)[HALL].applied), ap);
  D.payments[0].status = 'cancelled'; D.money.e.hall = null; D.cashMoves[0].status = 'cancelled'; w.queue(D); w.tick(60); w.run(); a.deepEqual([hall(w)[HALL].op, hall(w)[HALL].status], ['delete', 'pending']); a.equal(Object.values(home(w))[0].status, 'withdrawn');
  w.queue(D); a.ok(Object.values(w.col('lalitha-events', 'outbox')).every(o => !o.todo)); });
test('one app not answering does not stop the others, and its items go later', () => {
  const w = world(), D = data(); w.queue(D); w.fail.add('vpl-rent'); w.tick(60); a.throws(() => w.run()); a.equal(Object.keys(home(w)).length, 1); a.equal(w.st(D, HALL), 'Sending'); w.fail.clear(); w.tick(300); w.run(); a.equal(w.st(D, HALL), 'Waiting'); });
test('a late item never replaces a newer one sent by the main account', () => {
  const w = world(), D = data(); w.queue(D); w.tick(60); D.payments[0].parts[0].amt = R(7000); const x = C.wantedItems(D).find(y => y.id === HALL); w.put('vpl-rent', 'eventsInbox/' + HALL, { op: 'save', type: 'hall', eventId: 'e', hash: x.hash, data: w.plain(x.data), rev: 1, status: 'pending', sentAt: w.now(), applied: null, decidedAt: '' }); w.tick(60); w.run(); a.equal(hall(w)[HALL].hash, x.hash); a.equal(w.st(D, HALL), 'Waiting'); });
test('a report from the hall app comes back too', () => {
  const w = world(), D = data(); w.queue(D); w.tick(60); w.run(); approve(w, 'vpl-rent', HALL); w.tick(300); w.run(); w.tick(3000); w.run(); w.put('vpl-rent', 'eventsInbox/' + HALL, { ...hall(w)[HALL], diff: { event: 'gone' }, diffAt: w.now() }); w.tick(300); w.run(); a.equal(w.st(D, HALL), 'Deleted in the hall app'); });
