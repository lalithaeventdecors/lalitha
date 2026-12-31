// Live data. Two versions with the same functions: the real one (Google and Firestore) and practice mode (this browser only).
import { EVENTS, GOOGLE_CLIENT_ID, TARGETS, SENDERS } from './config.js';
import { wantedItems, inboxWrites, stateFrom, outboxWrites } from './calc.js';

export const OWNERS = ['lalithaeventdecors@gmail.com'];
export const OPEN = ['customers', 'events', 'reqs', 'tasks', 'vendors', 'settings'];
export const MONEY = ['money', 'quotes', 'payments', 'vendorPays', 'vplPays', 'vendorJobs', 'cashMoves', 'syncState', 'gcal'];
export const STAFF = ['staff', 'staffPays', 'staffMonths']; // owner only
const MAPS = ['money', 'syncState', 'settings', 'gcal', 'outbox'];
export const isSetUp = () => EVENTS.apiKey && !EVENTS.apiKey.startsWith('PASTE') || !!window.__TEST;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const blank = () => Object.fromEntries([...OPEN, ...MONEY, ...STAFF, 'members', 'outbox'].map(c => [c, MAPS.includes(c) ? {} : []]));

class Base {
  D = blank(); me = ''; role = ''; fns = []; inbox = { gst: null, vpl: null, house: null }; link = { gst: 'off', vpl: 'off', house: 'off' };
  on(f) { this.fns.push(f); }
  fire(what) { clearTimeout(this.ft); this.ft = setTimeout(() => { this.fns.forEach(f => f(what)); this.syncSoon(); }, 30); }
  get owner() { return this.role === 'owner'; }
  get canMoney() { return ['owner', 'manager', 'view'].includes(this.role); }
  get canPay() { return ['owner', 'manager'].includes(this.role); }
  get canPlan() { return ['owner', 'manager', 'staff'].includes(this.role); }
  get staffOk() { return this.owner && !this.staffOff && (this.demo || STAFF.every(c => this.got[c])); }
  get sender() { return this.owner && (this.demo || SENDERS.includes(this.me)); }
  log(what, ref, extra) { this.put('log', uid(), { at: new Date().toISOString(), by: this.me, what, ref: ref || '', ...(extra ? { extra } : {}) }); }
  // Sends new or changed items to the other apps, and copies their answers back so everyone can see them.
  syncSoon() { if (!this.canPay) return; clearTimeout(this.st); this.st = setTimeout(() => { if (this.sender) this.syncNow(); this.queueNow(); }, 900); }
  // Any owner or manager: leaves unsent items in the outbox. The Google script sends them within about 5 minutes.
  get queue() { return this.canPay && this.got?.outbox === 'server'; }
  queueNow() {
    if (!this.queue || !this.fresh || !this.allLoaded()) return; // 'fresh': this device has the newest version
    const direct = t => this.sender && this.link[t] === 'ready';
    for (const [id, x] of outboxWrites(wantedItems(this.D), this.D.syncState, this.D.outbox)) if (!x.todo || !direct(x.target)) this.put('outbox', id, x);
  }
  syncNow() {
    if (!this.allLoaded()) return;            // never act on half-loaded records
    const W = wantedItems(this.D), now = new Date().toISOString();
    for (const t in this.inbox) {
      const docs = this.inbox[t]; if (!docs) continue;
      for (const [id, d] of inboxWrites(t, W, docs, this.me, now)) this.send(t, id, d);
      for (const id in docs) { const s = stateFrom(t, id, docs[id]), o = this.D.syncState[id]; if (!o || !same(s, o)) this.put('syncState', id, s); }
    }
  }
  resend(t, id) { const d = this.inbox[t]?.[id]; if (d) this.send(t, id, { ...d, ...(d.diff ? { diff: {} } : {}), rev: d.rev + 1, status: 'pending', reason: '', decidedBy: '', decidedAt: '', sentAt: new Date().toISOString() }); }
}
const flat = v => v && typeof v === 'object' ? JSON.stringify(Object.entries(v).sort()) : v;
const same = (s, o) => Object.keys(s).every(k => flat(s[k]) === flat(o[k])); // looks only at our own fields, not at who saved it

/* ================= the real one ================= */
export class FireStore extends Base {
  got = {}; unsub = []; inflight = 0; pend = {}; auths = {}; dbs = {};
  allLoaded() { return [...OPEN, ...MONEY].every(c => this.got[c] === 'server'); }
  get status() { return !navigator.onLine ? 'Offline' : this.inflight || Object.values(this.pend).some(Boolean) ? 'Saving' : [...OPEN].every(c => this.got[c] === 'server') ? 'Synced' : 'Connecting'; }
  async start(show) {
    this.show = show; const F = this.F = await import('../lib/firebase.js'), T = window.__TEST;
    const make = (cfg, name) => {
      const app = F.initializeApp(cfg, name), auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver });
      const db = F.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: name === 'main' ? F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) : F.memoryLocalCache(), ...(T ? { experimentalForceLongPolling: true } : {}) });
      if (T) { F.connectAuthEmulator(auth, T.auth, { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', T.fs); }
      return [auth, db];
    };
    [this.auths.main, this.dbs.main] = make(T ? T.events : EVENTS, 'main'); this.make = make;
    addEventListener('online', () => this.fire()); addEventListener('offline', () => this.fire());
    F.onAuthStateChanged(this.auths.main, u => this.user(u));
  }
  async user(u) {
    const F = this.F; this.unsub.forEach(f => f()); this.unsub = [];
    if (!u) { this.me = this.role = ''; return this.askSignIn(); }
    this.me = (u.email || '').toLowerCase(); this.name = u.displayName || this.me.split('@')[0];
    if (OWNERS.includes(this.me)) return this.open('owner');
    this.unsub.push(F.onSnapshot(F.doc(this.dbs.main, 'members', this.me), { includeMetadataChanges: true }, s => {
      if (!s.exists()) { if (s.metadata.fromCache) return; if (this.role) return this.signOut(); return this.show({ stage: 'denied', email: this.me }); }
      const r = s.data().role; if (this.role && this.role !== r) return location.reload(); if (!this.role) this.open(r);
    }, () => this.role ? this.signOut() : this.show({ stage: 'denied', email: this.me })));
  }
  open(role) {
    const F = this.F, db = this.dbs.main; this.role = role; this.show({ stage: 'ready' });
    const cols = [...OPEN, ...(this.canMoney ? MONEY : []), ...(this.owner ? ['members', ...STAFF] : []), ...(this.canPay ? ['outbox'] : [])];
    for (const c of cols) this.unsub.push(F.onSnapshot(F.collection(db, c), { includeMetadataChanges: true }, s => {
      const L = s.docs.map(d => ({ ...d.data(), id: d.id })); this.D[c] = MAPS.includes(c) ? Object.fromEntries(L.map(x => [x.id, x])) : L;
      if (!s.metadata.fromCache) this.got[c] = 'server'; else this.got[c] ??= s.empty ? undefined : 'cache';
      this.pend[c] = s.metadata.hasPendingWrites; this.fire();
    }, e => { console.error(c, e); if (c === 'outbox') return; if (STAFF.includes(c)) { this.staffOff = e.code || 'error'; return this.fire(); } this.show({ stage: 'warn', message: e.code === 'permission-denied' ? 'You do not have permission to see some records. Ask the owner to check the Firestore rules.' : 'The records could not be loaded. Check your internet.' }); }));
    if (this.sender) for (const t in TARGETS) this.connect(t);
  }
  connect(t) {
    const F = this.F, T = window.__TEST; [this.auths[t], this.dbs[t]] = this.make(T ? T[t] : TARGETS[t].config, t); this.link[t] = 'connecting';
    F.onAuthStateChanged(this.auths[t], async u => {
      this['u_' + t]?.(); this.inbox[t] = null;
      if (u && (u.email || '').toLowerCase() !== this.me) { await F.signOut(this.auths[t]); return; }
      if (!u) {
        if (this.idToken) { const k = this.idToken; try { await F.signInWithCredential(this.auths[t], F.GoogleAuthProvider.credential(k)); return; } catch (e) { console.warn(t, e.code); } }
        this.link[t] = 'connect'; return this.fire();
      }
      this['u_' + t] = F.onSnapshot(F.collection(this.dbs[t], 'eventsInbox'), { includeMetadataChanges: true }, s => {
        if (s.metadata.fromCache && !this.inbox[t]) return; this.inbox[t] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); this.link[t] = 'ready'; this.fire();
      }, e => { console.warn(t, e.code); this.inbox[t] = null; this.link[t] = e.code === 'permission-denied' ? 'rules' : 'error'; this.fire(); });
    });
  }
  async connectClick(t) { const F = this.F, p = new F.GoogleAuthProvider(); p.setCustomParameters({ login_hint: this.me }); await F.signInWithPopup(this.auths[t], p); }
  askSignIn(message) {
    const popup = async () => { const F = this.F, p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); try { const r = await F.signInWithPopup(this.auths.main, p); this.idToken = F.GoogleAuthProvider.credentialFromResult(r)?.idToken; } catch (e) { if (!/closed-by-user|cancelled/.test(e.code)) this.askSignIn(why(e)); } };
    this.show({ stage: 'signin', message, popup: null });
    if (window.__TEST) return;
    if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith('PASTE')) return this.show({ stage: 'signin', message, popup });
    this.gsi ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => ok(google.accounts.id); s.onerror = no; document.head.append(s); setTimeout(no, 10000); }).then(id => { id.initialize({ client_id: GOOGLE_CLIENT_ID, ux_mode: 'popup', callback: a => this.enter(a.credential) }); return id; });
    this.gsi.then(id => this.auths.main.currentUser || this.show({ stage: 'signin', message, button: box => id.renderButton(box, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 270 }) }), () => this.show({ stage: 'signin', message, popup }));
  }
  async enter(token) { const F = this.F; this.idToken = token; this.show({ stage: 'signin', message: 'Signing in…', busy: true }); try { await F.signInWithCredential(this.auths.main, F.GoogleAuthProvider.credential(token)); } catch (e) { this.askSignIn(why(e)); } }
  async signOut() { const F = this.F; try { window.google?.accounts?.id?.disableAutoSelect(); for (const k in this.auths) await F.signOut(this.auths[k]); await F.terminate(this.dbs.main); await F.clearIndexedDbPersistence(this.dbs.main); } catch (e) { console.warn(e); } location.reload(); }
  track(p) { this.inflight++; this.fire(); p.catch(e => { console.error(e); this.show({ stage: 'warn', message: e.code === 'permission-denied' ? 'Not saved. You do not have permission for that change.' : 'Not saved. Check your internet and try again.' }); }).finally(() => { this.inflight--; this.fire(); }); }
  put(c, id, d) { const { id: _, ...x } = d; if (c === 'outbox') return void this.F.setDoc(this.F.doc(this.dbs.main, c, id), { ...JSON.parse(JSON.stringify(x)), updatedBy: this.me, updatedAt: new Date().toISOString() }).catch(e => console.warn('outbox', e.code)); this.track(this.F.setDoc(this.F.doc(this.dbs.main, c, id), { ...x, updatedBy: this.me, updatedAt: new Date().toISOString() })); }
  patch(c, id, d) { this.track(this.F.setDoc(this.F.doc(this.dbs.main, c, id), { ...d, updatedBy: this.me, updatedAt: new Date().toISOString() }, { merge: true })); }
  del(c, id) { this.track(this.F.deleteDoc(this.F.doc(this.dbs.main, c, id))); }
  send(t, id, d) { this.F.setDoc(this.F.doc(this.dbs[t], 'eventsInbox', id), JSON.parse(JSON.stringify(d))).catch(e => { console.warn('send', t, id, e.code); }); }
  watch(c, field, val, cb) { const F = this.F; return F.onSnapshot(F.query(F.collection(this.dbs.main, c), F.where(field, '==', val)), s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))), () => cb([])); }
  async all(c) { return (await this.F.getDocs(this.F.collection(this.dbs.main, c))).docs.map(d => ({ ...d.data(), id: d.id })); }
}
const why = e => ({ 'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.', 'auth/unauthorized-domain': 'This website is not in the Firebase list of authorised domains yet. See SETUP.md, step 2.', 'auth/network-request-failed': 'Google could not be reached. Check your internet.' })[e.code] || 'Sign-in did not work. Try again. (' + (e.code || e.message) + ')';

/* ================= practice mode ================= */
export class DemoStore extends Base {
  demo = true; status = 'Practice'; X = { log: [], photos: [], inbox: { gst: {}, vpl: {}, house: {} } }; watchers = [];
  allLoaded() { return true; }
  async start(show) {
    this.show = show; this.me = 'practice@lalitha'; this.name = 'Practice'; this.role = sessionStorage.getItem('le-role') || 'owner';
    let s = null; try { s = JSON.parse(localStorage.getItem('le-demo')); } catch {}
    if (s) this.load(s); else { const { seed } = await import('./demo.js'); this.load(seed()); this.keep(); }
    try { this.ch = new BroadcastChannel('le-demo'); this.ch.onmessage = () => { try { this.load(JSON.parse(localStorage.getItem('le-demo'))); this.fire(); this.tell(); } catch {} }; } catch {}
    show({ stage: 'ready' }); this.fire();
  }
  load(s) { this.D = Object.assign(blank(), s.D); this.X = s.X; this.inbox = this.X.inbox; this.link = { gst: 'ready', vpl: 'ready', house: 'ready' }; }
  keep() { try { localStorage.setItem('le-demo', JSON.stringify({ D: this.D, X: this.X })); this.ch?.postMessage(1); } catch { this.show?.({ stage: 'warn', message: 'Practice storage is full. Use fewer photos, or start practice again in Settings.' }); } this.tell(); this.fire(); }
  tell() { this.watchers.forEach(f => f()); }
  put(c, id, d) { const x = JSON.parse(JSON.stringify({ ...d, id, updatedBy: this.me })); if (c === 'log' || c === 'photos') { const L = this.X[c], i = L.findIndex(y => y.id === id); i < 0 ? L.push(x) : L[i] = x; } else if (MAPS.includes(c)) this.D[c] = { ...this.D[c], [id]: x }; else { const i = this.D[c].findIndex(y => y.id === id); this.D[c] = i < 0 ? [...this.D[c], x] : this.D[c].map(y => y.id === id ? x : y); } this.keep(); }
  patch(c, id, d) { const o = MAPS.includes(c) ? this.D[c][id] : this.D[c].find(y => y.id === id), m = (a, b) => { const r = { ...a }; for (const k in b) r[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && r[k] && typeof r[k] === 'object' ? m(r[k], b[k]) : b[k]; return r; }; this.put(c, id, m(o || {}, d)); }
  del(c, id) { if (this.X[c]) this.X[c] = this.X[c].filter(y => y.id !== id); else if (MAPS.includes(c)) { const { [id]: _, ...r } = this.D[c]; this.D[c] = r; } else this.D[c] = this.D[c].filter(y => y.id !== id); this.keep(); }
  send(t, id, d) { this.inbox[t][id] = JSON.parse(JSON.stringify(d)); this.keep(); }
  watch(c, f, v, cb) { const g = () => cb(this.X[c].filter(x => x[f] === v)); this.watchers.push(g); g(); return () => this.watchers = this.watchers.filter(x => x !== g); }
  async all(c) { return this.X[c] || Object.values(this.D[c]); }
  decide(t, id, ok, reason) { const d = this.inbox[t][id]; Object.assign(d, { status: ok ? 'approved' : 'rejected', reason: reason || '', decidedBy: 'practice', decidedAt: new Date().toISOString() }); if (ok) d.applied = d.op === 'delete' ? null : { data: d.data, no: t === 'gst' ? d.applied?.no || String(101 + Object.values(this.inbox.gst).filter(x => x.applied).length) : '' }; this.keep(); }
  signOut() { sessionStorage.removeItem('le-demo-on'); location.href = location.pathname; }
}
