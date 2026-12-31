// Every 5 minutes: copies the Lalitha Event Decors Google Calendar into the Lalitha Events app (it only reads the calendar),
// and sends waiting items from Lalitha Events to the GST app, hall app and MyHouse, where they wait for approval.
const KEY = 'AIzaSyBxr2T9cOKPwhWh6eiM0UOsFDuczTF2Ugw', DOC = 'https://firestore.googleapis.com/v1/projects/lalitha-events/databases/(default)/documents/gcal/main', ZONE = 'Asia/Kolkata';
function start() { ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t)); ScriptApp.newTrigger('sync').timeBased().everyMinutes(5).create(); sync(); }
function call(url, o) { const r = UrlFetchApp.fetch(url, Object.assign({ muteHttpExceptions: true, contentType: 'application/json' }, o)), c = r.getResponseCode(); if (c === 404) return null; if (c > 299) throw new Error(c + ' ' + r.getContentText().slice(0, 300)); return JSON.parse(r.getContentText()); }
function pass(key) { const id = ScriptApp.getIdentityToken(), aud = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(id.split('.')[1])).getDataAsString()).aud; if (!key) console.log('Client ID ' + aud); return call('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=' + (key || KEY), { method: 'post', payload: JSON.stringify({ postBody: 'providerId=google.com&id_token=' + id, requestUri: 'https://lalithaeventdecors.github.io', returnSecureToken: true }) }).idToken; }
const next = (d, n) => Utilities.formatDate(new Date(new Date(d + 'T12:00:00Z').getTime() + n * 864e5), 'UTC', 'yyyy-MM-dd');
function tidy(x) { if (!x.start || x.status === 'cancelled') return null; const all = !!x.start.date, d = (x.start.date || x.start.dateTime).slice(0, 10), end = (x.end && (x.end.date || x.end.dateTime)) || d; let to = all ? next(end.slice(0, 10), -1) : end.slice(0, 10); if (!all && to > d && end.slice(11, 16) <= '06:00') to = next(to, -1); return { id: x.id, t: x.summary || 'No title', d: d, to: to < d ? d : to, tm: all ? '' : x.start.dateTime.slice(11, 16), loc: x.location || '' }; }
function read(cal) { const out = [], now = Date.now(); let page; do { const r = Calendar.Events.list(cal, { singleEvents: true, orderBy: 'startTime', maxResults: 500, timeZone: ZONE, eventTypes: 'default', timeMin: new Date(now - 60 * 864e5).toISOString(), timeMax: new Date(now + 400 * 864e5).toISOString(), pageToken: page }); (r.items || []).forEach(x => { const y = tidy(x); if (y) out.push(y); }); page = r.nextPageToken; } while (page && out.length < 2000); return out; }
const str = s => ({ stringValue: String(s) }), val = f => f ? f.stringValue || '' : '', pack = L => ({ arrayValue: { values: L.map(e => ({ mapValue: { fields: { id: str(e.id), t: str(e.t), d: str(e.d), to: str(e.to), tm: str(e.tm), loc: str(e.loc) } } })) } });
const open = f => ((f && f.arrayValue && f.arrayValue.values) || []).map(v => ['id', 't', 'd', 'to', 'tm', 'loc'].map(k => val(v.mapValue.fields[k])));
function sync() { let bad; for (const f of [calendar, relay]) try { f(); } catch (e) { bad = e; console.error(f.name + ': ' + e.message); } if (bad) throw bad; }
function calendar() {
  const h = { Authorization: 'Bearer ' + pass() }, old = call(DOC, { headers: h }), f = (old && old.fields) || {}, list = Calendar.CalendarList.list({ maxResults: 250 }).items, c = list.find(x => x.id === val(f.cal)) || list.find(x => /lalitha\s+event/i.test(x.summaryOverride || x.summary)) || list.find(x => x.primary), ev = read(c.id), same = JSON.stringify(open(f.events)) === JSON.stringify(ev.map(e => [e.id, e.t, e.d, e.to, e.tm, e.loc]));
  if (same && f.auto && val(f.cal) === c.id && Date.now() - new Date(val(f.at)) < 14 * 6e4) return console.log('No change, ' + ev.length + ' entries');
  const at = new Date().toISOString(); call(DOC, { method: 'patch', headers: h, payload: JSON.stringify({ fields: { at: str(at), cal: str(c.id), name: str(c.summaryOverride || c.summary), auto: { booleanValue: true }, events: pack(ev), updatedBy: str('calendar'), updatedAt: str(at) } }) }); console.log('Saved ' + ev.length + ' entries from ' + (c.summaryOverride || c.summary));
}

/* ---- sending ---- */
const ME = 'lalithaeventdecors@gmail.com', TYPE = { gst: 'gstBill', vpl: 'hall', house: 'cash' }, APPS = { gst: ['lalitha-billing', 'AIzaSyB9-j8SpBVZZMK1ij8Xa6v3qRPadjJ4KR8'], vpl: ['vpl-rent', 'AIzaSyDzkV-FO9Kr21JIRSnPFaViLSb1qxW_yBo'], house: ['myhouse-45326', 'AIzaSyAUfCaCoMVRI_bZukjeSqHr6hMP__A7lRA'] };
const base = pid => 'https://firestore.googleapis.com/v1/projects/' + pid + '/databases/(default)/documents';
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encF(v) } };
const encF = o => Object.keys(o).reduce((r, k) => { if (o[k] !== undefined) r[k] = enc(o[k]); return r; }, {});
const dec = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? decF(v.mapValue.fields || {}) : 'timestampValue' in v ? v.timestampValue : null;
const decF = f => Object.keys(f).reduce((r, k) => { r[k] = dec(f[k]); return r; }, {});
const bear = t => ({ Authorization: 'Bearer ' + t });
function find(pid, tok, col, field, op, value) { return (call(base(pid) + ':runQuery', { method: 'post', headers: bear(tok), payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: op, value: enc(value) } }, limit: 300 } }) }) || []).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), t: x.document.updateTime, d: decF(x.document.fields || {}) })); }
// Writes only the fields named, so what was already approved in the other app is never touched.
function save(pid, tok, path, d, keys, extra) { const q = keys ? '?' + keys.map(k => 'updateMask.fieldPaths=' + k).join('&') + (extra || '') : ''; return call(base(pid) + '/' + path + q, { method: 'patch', headers: bear(tok), payload: JSON.stringify({ fields: encF(d) }) }); }
// What to write in the other app's inbox for one waiting item. Nothing if it is already there, or something newer is.
function plan(o, d, at) {
  if (d && d.sentAt > o.updatedAt) return null; const rev = ((d && d.rev) || 0) + 1, z = { rev: rev, sentBy: ME, sentAt: at, decidedBy: '', decidedAt: '', reason: '' };
  if (o.op === 'save') return d && d.hash === o.hash && d.op === 'save' && d.status !== 'withdrawn' ? null : Object.assign(z, { type: TYPE[o.target], eventId: o.eventId, op: 'save', data: o.data, hash: o.hash, status: 'pending' });
  return !d || d.op === 'delete' || d.status === 'withdrawn' ? null : Object.assign(z, { op: 'delete', hash: 'gone-' + rev, status: d.applied ? 'pending' : 'withdrawn' });
}
function state(target, id, d) {
  const a = d.applied && d.applied.data, pays = {}; ((a && a.payments) || []).concat((a && a.receipts) || []).forEach(x => { pays[x.id.replace(/^v?evt-/, '')] = x.amount; });
  return Object.assign({ target: target, itemId: id, eventId: d.eventId || '', hash: d.hash, op: d.op, status: d.status, reason: d.reason || '', decidedBy: d.decidedBy || '', decidedAt: d.decidedAt || '', billNo: (d.applied && d.applied.no) || '', live: !!d.applied, pays: Object.keys(pays).length ? pays : null }, target === 'vpl' ? { diff: d.diff || {} } : {});
}
function relay() {
  const LE = 'lalitha-events', P = PropertiesService.getScriptProperties(), t0 = Date.now(), at = new Date(t0).toISOString(), tok = pass(KEY), wait = find(LE, tok, 'outbox', 'todo', 'EQUAL', true); let sent = 0, bad = '';
  for (const t in APPS) try {
    const pid = APPS[t][0], k = pass(APPS[t][1]), since = P.getProperty('seen_' + t) || new Date(t0 - 3 * 864e5).toISOString(), S = {}, done = [];
    for (const o of wait.filter(o => o.d.target === t)) {
      const url = 'eventsInbox/' + encodeURIComponent(o.id), was = call(base(pid) + '/' + url, { headers: bear(k) }), d = was ? decF(was.fields || {}) : null, x = plan(o.d, d, at);
      if (x) { if (!d) x.applied = null; save(pid, k, url, x, Object.keys(x).concat(t === 'vpl' && d ? ['diff'] : [])); sent++; }
      const n = Object.assign({}, d || {}, x || {}); if (x) delete n.diff; if (n.hash) S[o.id] = n; done.push(o);
    }
    // Answers given in the other app since the last time
    for (const f of ['decidedAt'].concat(t === 'vpl' ? ['diffAt'] : [])) for (const r of find(pid, k, 'eventsInbox', f, 'GREATER_THAN', since)) S[r.id] = S[r.id] || r.d;
    for (const id in S) save(LE, tok, 'syncState/' + encodeURIComponent(id), Object.assign(state(t, id, S[id]), { updatedBy: ME, updatedAt: at }));
    // Ticked off only if nobody changed the item meanwhile. If they did, it goes next time.
    for (const o of done) try { save(LE, tok, 'outbox/' + encodeURIComponent(o.id), { todo: false, updatedBy: ME, updatedAt: at }, ['todo', 'updatedBy', 'updatedAt'], '&currentDocument.updateTime=' + encodeURIComponent(o.t)); } catch (e) { console.log(o.id + ' changed meanwhile'); }
    P.setProperty('seen_' + t, new Date(t0 - 12e4).toISOString());
  } catch (e) { bad += t + ': ' + e.message + ' '; }
  console.log('Sent ' + sent + ' of ' + wait.length); if (bad) throw new Error(bad);
}
