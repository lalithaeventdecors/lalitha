// Money rules for Lalitha Events. No screens and no database here, so every rule can be tested.
// All amounts are whole paise (₹1 = 100).
export const toP = v => { const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
export const toR = p => Math.round(p || 0) / 100;
export const inr = p => { const n = Math.round(p || 0), a = Math.abs(n); return (n < 0 ? '−' : '') + '₹' + (a / 100).toLocaleString('en-IN', { minimumFractionDigits: a % 100 ? 2 : 0, maximumFractionDigits: 2 }); };
const sum = (l, f) => l.reduce((a, x) => a + (f(x) || 0), 0);
export { sum };

export const MODES = { cash: 'Cash', upi: 'UPI', neft: 'NEFT', rtgs: 'RTGS', imps: 'IMPS', cheque: 'Cheque' };
export const CASH_LIMIT = 200000 * 100;
export const OFFICE = 'office', LOCKER = 'locker', SAFE = 'safe', BANK = 'bank', STAFF = 'x:staff';
export const placeName = k => ({ office: 'Office', locker: 'House locker', safe: 'Safe', bank: 'Bank (current account)', 'x:staff': 'Staff' })[k] || String(k || '').replace(/^p:/, '');

/* ---- one payment ---- */
export const isLive = p => p.status !== 'cancelled';
// A cheque is money only after it clears.
export const counted = p => isLive(p) && (p.mode !== 'cheque' || p.cheque?.state === 'Cleared');
export const waitingCheque = p => isLive(p) && p.mode === 'cheque' && (p.cheque?.state === 'Received' || p.cheque?.state === 'Deposited');
const sign = p => p.kind === 'refund' ? -1 : 1;
const parts = (p, f) => sum((p.parts || []).filter(f), x => x.amt) * sign(p);
export const partsOf = (p, what) => (p.parts || []).filter(x => x.for === what);
export const payTotal = p => sum(p.parts || [], x => x.amt);
export const effDate = p => p.mode === 'cheque' ? (p.cheque?.clearedOn || p.date) : p.date;

/* ---- GST bill entered by the owner ---- */
export function billOf(g) {
  if (!g || !(g.amount > 0)) return { amount: 0, taxable: 0, gst: 0, total: 0, set: false };
  const r = g.tax === 'none' ? 0 : +g.rate || 0;
  const taxable = g.incl ? Math.round(g.amount * 100 / (100 + r)) : g.amount;
  const total = g.incl ? g.amount : g.amount + Math.round(g.amount * r / 100);
  return { amount: g.amount, taxable, gst: total - taxable, total, set: true, incl: !!g.incl, rate: r };
}

// Hall rent from the customer: when they also pay the GST on VPL's bank part, custRent is the full amount with that GST.
export const hallGst = h => h?.custGst === '1' ? Math.round((h.bank || 0) * (+h.pct || 0) / 100) : 0;

/* ---- everything about one event ---- */
export function eventMoney(eid, D, approved = {}) {
  const m = D.money[eid] || {}, pays = D.payments.filter(p => p.eventId === eid), live = pays.filter(counted);
  const changes = sum(m.changes || [], c => c.amt), agreed = (m.agreed || 0) + changes, bill = billOf(m.gst);
  // When GST is extra, the customer also pays the GST shown on the bill.
  const gstExtra = m.agreed && !m.incl ? bill.gst : 0, payable = agreed + gstExtra;
  const decor = sum(live, p => parts(p, x => x.for === 'decor'));
  const by = {}, byMode = {};
  for (const p of live) for (const x of p.parts) if (x.for === 'decor') {
    const k = x.to === 'acct' ? 'Current account' : x.to === 'vendor' ? 'Paid to vendor' : x.person || 'Not named';
    by[k] = (by[k] || 0) + x.amt * sign(p); byMode[p.mode] = (byMode[p.mode] || 0) + x.amt * sign(p);
  }
  const acct = sum(live, p => parts(p, x => x.for === 'decor' && x.to === 'acct' && p.mode !== 'cash'));
  const billed = approved[eid] ? Math.min(agreed, m.incl ? bill.total : bill.taxable) : 0;
  const cheques = sum(pays.filter(waitingCheque), p => parts(p, x => x.for === 'decor'));

  // Hall
  const h = m.hall || {}, custRent = h.custRent || 0, vplRent = (h.bank || 0) + Math.round((h.bank || 0) * (+h.pct || 0) / 100) + (h.cash || 0);
  const hallGot = sum(live, p => parts(p, x => x.for === 'hall'));
  const direct = sum(live, p => parts(p, x => x.for === 'hall' && x.to === 'vpl'));
  const ours = sum(D.vplPays.filter(p => p.eventId === eid && counted(p)), p => p.amt);

  // Vendors
  const V = {};
  const v = id => V[id] ??= { id, agreed: 0, paid: 0, direct: 0 };
  for (const j of D.vendorJobs) if (j.eventId === eid && j.status !== 'cancelled') v(j.vendorId).agreed += j.agreed || 0;
  for (const p of D.vendorPays) if (p.eventId === eid && counted(p)) v(p.vendorId).paid += p.amt;
  for (const p of live) for (const x of p.parts) if (x.to === 'vendor') { v(x.vendorId).paid += x.amt * sign(p); v(x.vendorId).direct += x.amt * sign(p); }
  const vendors = Object.values(V).map(x => ({ ...x, due: Math.max(0, x.agreed - x.paid), cost: Math.max(x.agreed, x.paid) }));
  const vendorCost = sum(vendors, x => x.cost);
  return {
    agreed, agreed0: m.agreed || 0, changes, incl: !!m.incl, finalised: !!m.agreed, gstExtra, payable, bill, billed, unbilled: Math.max(0, agreed - billed),
    received: decor, balance: payable - decor, by, byMode, acct, overBill: bill.set && acct > bill.total, needBill: acct > 0 && !bill.set, cheques,
    hall: { on: !!m.hall, custRent, custGst: hallGst(h), custBase: custRent - hallGst(h), received: hallGot, due: custRent - hallGot, vplRent, vplPaid: direct + ours, vplDirect: direct, vplDue: vplRent - direct - ours, margin: custRent - vplRent },
    vendors, vendorCost, vendorDue: sum(vendors, x => x.due), decorProfit: payable - bill.gst - vendorCost
  };
}

/* ---- event ledger: money in is a credit, money out is a debit ---- */
// Money a customer pays straight to a vendor or to VPL is shown on both sides, because it came in and went out.
export function ledger(eid, D) {
  const L = [], add = (p, c, what, who, cr, dr) => L.push({ id: p.id, c, date: effDate(p), mode: p.mode, what, who, cr, dr });
  for (const p of D.payments) if (p.eventId === eid && counted(p)) for (const x of p.parts) {
    const n = x.for === 'hall' ? 'Hall rent' : 'Decor payment', ref = p.kind === 'refund';
    add(p, 'payments', ref ? n + ' refunded' : n + ' received', x, ref ? 0 : x.amt, ref ? x.amt : 0);
    if (x.to === 'vendor' || x.to === 'vpl') add(p, 'payments', x.to === 'vpl' ? 'Hall rent paid to VPL by customer' : 'Vendor paid by customer', x, ref ? x.amt : 0, ref ? 0 : x.amt);
  }
  for (const p of D.vendorPays) if (p.eventId === eid && counted(p)) add(p, 'vendorPays', 'Paid to vendor', { to: 'vendor', vendorId: p.vendorId }, 0, p.amt);
  for (const p of D.vplPays) if (p.eventId === eid && counted(p)) add(p, 'vplPays', 'Hall rent paid to VPL', { to: 'vpl' }, 0, p.amt);
  L.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (b.cr > 0) - (a.cr > 0));
  let bal = 0; for (const x of L) x.bal = bal += x.cr - x.dr;
  return { rows: L, cr: sum(L, x => x.cr), dr: sum(L, x => x.dr), bal };
}

/* ---- profit or loss for one event ---- */
// Uses the agreed amounts, so it shows the result once everything is received and paid.
// If the decor amount is not finalised, or the event is cancelled, it uses the money actually received and paid.
export function profit(m, cancelled) {
  const so = cancelled || !m.finalised, h = m.hall, gst = m.bill.gst;
  const decor = so ? m.received : m.payable, hallIn = cancelled ? h.received : h.custRent, vendor = cancelled ? sum(m.vendors, v => v.paid) : m.vendorCost, vpl = cancelled ? h.vplPaid : h.vplRent;
  const income = decor - gst + hallIn, expense = vendor + vpl;
  return { decor, gst, hallIn, vendor, vpl, income, expense, profit: income - expense, partial: so };
}

/* ---- hall rent still to come in and go out, split into the bank part and the cash part ---- */
export function hallLeft(eid, D) {
  const h = D.money[eid]?.hall || {}, m = eventMoney(eid, D).hall, gst = Math.round((h.bank || 0) * (+h.pct || 0) / 100), non = p => p.mode !== 'cash';
  const live = D.payments.filter(p => p.eventId === eid && counted(p)), got = f => sum(live.filter(non), p => parts(p, x => x.for === 'hall' && f(x)));
  const split = (due, full, done) => { due = Math.max(0, due); const bank = Math.min(due, Math.max(0, full - done)); return { due, bank, cash: due - bank }; };
  return { cust: split(m.due, (h.bank || 0) + hallGst(h), got(() => true)), vpl: split(m.vplDue, (h.bank || 0) + gst, got(x => x.to === 'vpl') + sum(D.vplPays.filter(p => p.eventId === eid && counted(p) && non(p)), p => p.amt)) };
}

/* ---- hall booking form ---- */
export const sideWord = { groom: 'Groom', bride: 'Bride' };
// Only what was filled in, with the keys in order, so nothing is sent again unless something changed.
export function bookData(b, c, h) {
  if (!b) return null; const o = { ...b, address: c?.address || '', gst: toR(hallGst(h) || b.gst || 0) || '', idType: b.idType === 'Other' ? b.idOther || 'Other' : b.idType }; for (const k of ['idOther', 'history']) delete o[k];
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v).sort((x, y) => x[0] < y[0] ? -1 : 1));
}
// Other hall bookings that need the hall on the same days
export const hallClash = (D, eid, from, to) => D.events.filter(e => e.id !== eid && e.status !== 'Cancelled' && D.money[e.id]?.hall && (D.money[e.id].book?.from || e.date) <= to && (D.money[e.id].book?.to || e.date) >= from);

/* ---- one table: the full amount, what is done so far, and what is left ---- */
export function plTable(m, p, cancelled) {
  const row = (k, name, full, done) => ({ k, name, full, done, left: full - done }), h = m.hall;
  const inn = [row('decor', '', p.decor, m.received), p.gst && row('gst', '', -p.gst, 0), (p.hallIn || h.received) && row('hall', '', p.hallIn, h.received)].filter(Boolean);
  const out = [...m.vendors.map(v => row('vendor', v.id, cancelled ? v.paid : v.cost, v.paid)), (p.vpl || h.vplPaid) && row('vpl', '', p.vpl, h.vplPaid)].filter(Boolean);
  const tot = L => row('t', '', sum(L, x => x.full), sum(L, x => x.done)), a = tot(inn), b = tot(out);
  return { inn, out, inT: a, outT: b, res: row('r', '', a.full - b.full, a.done - b.done) };
}

/* ---- staff: salary earned each month, against advances and salary paid ---- */
const daysIn = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), nextM = ym => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
// The salary in use for a month. A raise starts from the month chosen, so older months keep the old salary.
export const salaryOf = (s, ym) => { const L = [...(s.pays || [])].sort((a, b) => a.from < b.from ? -1 : 1); return ([...L].reverse().find(x => x.from <= ym) || L[0] || {}).amt || 0; };
export function staffMonth(s, ym, rec = {}) {
  const n = daysIn(ym), daily = s.type === 'day', rate = salaryOf(s, ym), a = s.start.slice(0, 7) === ym ? +s.start.slice(8) : 1, b = s.left?.slice(0, 7) === ym ? +s.left.slice(8) : n;
  const rs = v => Math.round(v / 100) * 100; // part months and leave are kept to whole rupees
  const base = daily ? rs(rate * (rec.days || 0)) : b - a + 1 === n ? rate : rs(rate * Math.max(0, b - a + 1) / n), leave = daily ? 0 : Math.min(base, rs(rate * (rec.leave || 0) / n));
  return { ym, rate, base, leave, extra: rec.extra || 0, cut: rec.cut || 0, net: Math.max(0, base - leave + (rec.extra || 0) - (rec.cut || 0)), end: `${ym}-${String(b).padStart(2, '0')}`, part: !daily && b - a + 1 < n ? b - a + 1 : 0, rec };
}
export function staffBook(s, D, today) {
  const cur = today.slice(0, 7), last = s.left && s.left.slice(0, 7) < cur ? s.left.slice(0, 7) : cur, M = [], R = [];
  if (s.start) for (let ym = s.start.slice(0, 7); ym <= last; ym = nextM(ym)) {
    const m = staffMonth(s, ym, D.staffMonths.find(x => x.id === s.id + '_' + ym));
    // A month's salary counts once the month is over. Daily wages count as soon as the days are entered.
    m.run = ym === cur && !(s.left && s.left <= today); m.over = !m.run || s.type === 'day'; if (m.run) m.end = s.type === 'day' ? today : m.end; M.push(m);
  }
  const P = D.staffPays.filter(p => p.staffId === s.id && isLive(p)), open = s.open || 0;
  if (open) R.push({ date: s.start, k: 'open', cr: Math.max(0, open), dr: Math.max(0, -open) });
  for (const m of M) if (m.over && m.net) R.push({ date: m.end, k: 'earn', m, cr: m.net, dr: 0 });
  for (const p of P) R.push({ date: p.date, k: 'pay', p, cr: 0, dr: p.amt });
  const o = { open: 0, earn: 1, pay: 2 }; R.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : o[a.k] - o[b.k]);
  let bal = 0; for (const x of R) x.bal = bal += x.cr - x.dr;
  // Money paid settles the oldest month first. What is left over is an advance.
  let pool = sum(P, p => p.amt) + Math.max(0, -open), first = Math.max(0, open); const u = Math.min(pool, first); pool -= u;
  for (const m of M) { m.got = Math.min(pool, m.net); pool -= m.got; m.left = m.net - m.got; m.st = m.net && !m.left ? 'Paid' : m.run && s.type !== 'day' ? 'Running' : !m.net ? s.type === 'day' && !m.rec.days ? 'Days not entered' : 'No salary' : m.got ? 'Part paid' : 'Not paid'; }
  return { months: M, rows: R, earned: sum(R, x => x.cr), paid: sum(P, p => p.amt), bal, run: M.find(m => m.run && !m.over) || null, spare: pool };
}
// Salary that became due between two dates, for profit and loss.
export const staffCost = (D, a, b, today) => sum(D.staff, s => sum(staffBook(s, D, today).months.filter(m => m.over && m.end >= a && m.end <= b), m => m.net));

/* ---- cash trail: where every rupee of cash is now ---- */
export function cashTrail(D) {
  const L = [], add = (date, from, to, amt, what, eventId, id) => amt && L.push({ date, from, to, amt, what, eventId, id });
  for (const p of D.payments) if (p.mode === 'cash' && isLive(p)) for (const x of p.parts) if (x.to === 'person') {
    const k = 'p:' + x.person;
    p.kind === 'refund' ? add(p.date, k, '', x.amt, 'Refund to customer', p.eventId, p.id) : add(p.date, '', k, x.amt, x.for === 'hall' ? 'Hall rent received' : 'Decor payment received', p.eventId, p.id);
  }
  for (const p of D.vendorPays) if (p.mode === 'cash' && isLive(p)) add(p.date, p.from, '', p.amt, 'Paid to vendor', p.eventId, p.id);
  for (const p of D.vplPays) if (p.mode === 'cash' && isLive(p)) add(p.date, p.from, '', p.amt, 'Hall rent paid to VPL', p.eventId, p.id);
  for (const m of D.cashMoves) if (isLive(m)) add(m.date, m.from, m.to, m.amt, m.to === STAFF ? 'Paid to staff' : 'Moved', m.eventId, m.id);
  const bal = {};
  for (const x of L) { if (x.from) bal[x.from] = (bal[x.from] || 0) - x.amt; if (x.to) bal[x.to] = (bal[x.to] || 0) + x.amt; }
  L.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  return { list: L, bal };
}

/* ---- ₹2,00,000 cash rule: one customer, for one event or on one day ---- */
export function cashCheck(D, { eventId, customerId, date, amt, skip }) {
  const ours = p => p.id !== skip && p.mode === 'cash' && p.kind !== 'refund' && isLive(p) ? sum(p.parts.filter(x => x.to !== 'vpl' && x.to !== 'vendor'), x => x.amt) : 0;
  const cust = id => D.events.find(e => e.id === id)?.customerId;
  const ev = amt + sum(D.payments.filter(p => p.eventId === eventId), ours);
  const day = amt + sum(D.payments.filter(p => p.date === date && cust(p.eventId) === customerId), ours);
  return { event: ev, day, over: amt > 0 && (ev >= CASH_LIMIT || day >= CASH_LIMIT) };
}

/* ---- what the other three apps should be told ---- */
export const hash = o => { const s = JSON.stringify(o); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36) + s.length.toString(36); };
const byId = (a, b) => a.id < b.id ? -1 : 1;
const VST = s => s === 'Cancelled' ? 'cancelled' : 'confirmed';

export function wantedItems(D) {
  const out = [], cust = Object.fromEntries(D.customers.map(c => [c.id, c]));
  for (const e of D.events) {
    const c = cust[e.customerId] || {}, m = D.money[e.id] || {}, pays = D.payments.filter(p => p.eventId === e.id && counted(p)).sort(byId);
    const who = { name: c.name || '', mobile: c.mobile || '', addr: c.address || '', gst: c.gstin || '' };
    // GST app: one item for each event, holding the bill amount and every current account payment
    const list = pays.map(p => ({ id: p.id, date: effDate(p), mode: p.mode, ref: p.mode === 'cheque' ? p.cheque?.no || '' : p.ref || '', bank: (p.mode === 'cheque' ? p.cheque?.bank : p.bank) || '', amount: toR(parts(p, x => x.for === 'decor' && x.to === 'acct' && p.mode !== 'cash')) })).filter(x => x.amount);
    if (list.length || m.gst?.start) {
      const b = billOf(m.gst);
      out.push(b.set
        ? { target: 'gst', id: 'gst-' + e.id, eventId: e.id, op: 'save', data: { customer: who, work: e.occasion || 'Event decoration', eventDate: e.date || '', venue: e.venue || '', bill: { amount: toR(b.amount), incl: b.incl, rate: b.rate, tax: m.gst.tax || 'split', total: toR(b.total) }, payments: list, received: Math.round(sum(list, x => x.amount * 100)) / 100 } }
        : { target: 'gst', id: 'gst-' + e.id, eventId: e.id, op: 'hold', why: 'Enter the GST bill amount', data: { payments: list } });
    }
    // Hall app
    if (m.hall) {
      const receipts = [], payments = [];
      for (const p of pays) {
        const a = p.parts.filter(x => x.for === 'hall'); a.forEach((x, i) => {
          const id = 'evt-' + p.id + (i ? '-' + i : ''), s = sign(p) * x.amt;
          const r = { id, date: effDate(p), mode: p.mode, amount: toR(s), ref: p.mode === 'cheque' ? p.cheque?.no || '' : p.ref || '', chequeDate: p.mode === 'cheque' ? p.cheque?.date || '' : '', bankName: x.to === 'vpl' ? 'VPL' : x.person || '', note: p.note || '' };
          // The hall app has no refunds, so a refund is taken off the latest payment made to the same place.
          if (s < 0) { let left = -r.amount; for (const L of x.to === 'vpl' ? [receipts, payments] : [receipts]) { let k = left; for (const q of [...L].reverse()) if ((q.bankName === 'VPL') === (x.to === 'vpl') && k > 0) { const c = Math.min(k, q.amount); q.amount = Math.round((q.amount - c) * 100) / 100; k = Math.round((k - c) * 100) / 100; q.note = [q.note, 'after refund'].filter(Boolean).join(', '); } } return; }
          receipts.push(r); if (x.to === 'vpl') payments.push({ ...r, id: 'v' + id, receiptId: id });
        });
      }
      for (const p of D.vplPays.filter(p => p.eventId === e.id && counted(p)).sort(byId)) payments.push({ id: 'evt-' + p.id, date: effDate(p), mode: p.mode, amount: toR(p.amt), ref: p.mode === 'cheque' ? p.cheque?.no || '' : p.ref || '', chequeDate: p.mode === 'cheque' ? p.cheque?.date || '' : '', bankName: '', note: [placeName(p.from), p.note].filter(Boolean).join(', ') });
      out.push({ target: 'vpl', id: 'hall-' + e.id, eventId: e.id, op: 'save', data: { event: { date: e.hallDate || e.date || '', name: who.name, phone: who.mobile, place: 'Green City Function Hall', type: e.occasion || '', note: '', status: VST(e.status), custRent: toR(m.hall.custRent), bank: toR(m.hall.bank), pct: +m.hall.pct || 0, cash: toR(m.hall.cash), ...(m.book ? { book: bookData(m.book, cust[e.customerId], m.hall) } : {}) }, receipts: receipts.filter(r => r.amount > 0), payments: payments.filter(r => r.amount > 0) } });
    }
  }
  // MyHouse: cash taken home, taken out of home, or moved between the locker and the safe
  const home = k => k === LOCKER || k === SAFE;
  for (const m of D.cashMoves) if (isLive(m) && (home(m.to) || home(m.from))) {
    const e = D.events.find(x => x.id === m.eventId), c = e && cust[e.customerId], dir = !home(m.from) ? 'in' : home(m.to) ? 'move' : 'out';
    out.push({ target: 'house', id: 'cash-' + m.id, eventId: m.eventId || '', op: 'save', data: { dir, date: m.date, amount: toR(m.amt), place: dir === 'out' ? m.from : m.to, handler: placeName(m.handler || (dir === 'out' ? m.to : m.from)), from: placeName(m.from), fromKey: m.from, to: placeName(m.to), event: e ? [c?.name, e.occasion].filter(Boolean).join(' – ') : '', note: m.note || '' } });
  }
  for (const x of out) x.hash = hash([x.op, x.data]);
  return out;
}

// Compares what we want with what is already in the other app's inbox, and lists the writes needed.
export function inboxWrites(target, wanted, docs, me, now) {
  const W = [], want = new Map(wanted.filter(x => x.target === target).map(x => [x.id, x]));
  for (const [id, x] of want) {
    if (x.op === 'hold') continue;
    const d = docs[id]; if (d && d.hash === x.hash && d.op === 'save' && d.status !== 'withdrawn') continue;
    W.push([id, { type: { gst: 'gstBill', vpl: 'hall', house: 'cash' }[target], eventId: x.eventId, op: 'save', data: x.data, hash: x.hash, rev: (d?.rev || 0) + 1, status: 'pending', sentBy: me, sentAt: now, applied: d?.applied || null, decidedBy: '', decidedAt: '', reason: '' }]);
  }
  // Something we sent earlier is no longer wanted: ask for removal, or take it back if nobody approved it yet.
  for (const id in docs) if (!want.has(id) || want.get(id).op === 'hold') {
    const d = docs[id], gone = d.op === 'delete' || d.status === 'withdrawn'; if (gone) continue;
    W.push([id, { ...d, op: 'delete', hash: 'gone-' + (d.rev + 1), rev: d.rev + 1, status: d.applied ? 'pending' : 'withdrawn', sentBy: me, sentAt: now, applied: d.applied || null, decidedBy: '', decidedAt: '', reason: '' }]);
  }
  return W;
}

// For accounts that can't write to the other apps: what to leave in the outbox, so the Google script can pass it on.
// Only what the other app does not have yet is left there. 'todo' is true until the script has sent it.
export function outboxWrites(wanted, sent, out) {
  const W = [], want = new Map(wanted.filter(x => x.op !== 'hold').map(x => [x.id, x])), has = s => s && s.op !== 'delete' && s.status !== 'withdrawn';
  for (const [id, x] of want) {
    const o = out[id], s = sent[id], ok = has(s) && s.hash === x.hash;
    if (ok) { if (o?.todo) W.push([id, { ...o, todo: false }]); }
    else if (!(o?.op === 'save' && o.hash === x.hash && o.todo)) W.push([id, { target: x.target, op: 'save', eventId: x.eventId || '', hash: x.hash, data: x.data, todo: true }]);
  }
  for (const id in sent) if (!want.has(id) && has(sent[id]) && !(out[id]?.op === 'delete' && out[id].todo)) W.push([id, { target: sent[id].target, op: 'delete', eventId: sent[id].eventId || '', hash: '', data: null, todo: true }]);
  for (const id in out) if (!want.has(id) && !has(sent[id]) && out[id].todo) W.push([id, { ...out[id], todo: false }]);
  return W;
}

// The small status label shown beside a payment.
export const payOf = k => k.replace(/^v?evt-/, '');
export function statusOf(item, st, payId) {
  if (!item) return null;
  if (item.op === 'hold') return { k: 'hold', t: item.why };
  if (!st) return { k: 'none', t: item.todo ? 'Sending' : 'Not sent' };
  if (st.status === 'approved' && st.hash === item.hash && Object.keys(st.diff || {}).length) {
    if (!payId) return { k: 'bad', t: st.diff.event ? 'Deleted in the hall app' : 'Different in the hall app' };
    const v = Object.entries(st.diff).find(([k]) => payOf(k) === payId || payOf(k).startsWith(payId + '-')); if (v) return { k: 'bad', t: v[1] ? 'Changed in the hall app' : 'Deleted in the hall app' };
  }
  if (payId && st.pays && st.pays[payId] !== undefined && st.pays[payId] === (item.data.payments || []).concat(item.data.receipts || []).find(x => x.id === payId || x.id === 'evt-' + payId)?.amount) return { k: 'ok', t: 'Approved' };
  if (st.hash !== item.hash) return { k: 'none', t: item.todo ? 'Sending' : 'Not sent' };
  return st.status === 'approved' ? { k: 'ok', t: 'Approved' } : st.status === 'rejected' ? { k: 'bad', t: 'Rejected' + (st.reason ? ': ' + st.reason : '') } : { k: 'wait', t: 'Waiting' };
}
export const stateFrom = (target, id, d) => {
  const a = d.applied?.data, pays = {};
  for (const x of [...(a?.payments || []), ...(a?.receipts || [])]) pays[x.id.replace(/^v?evt-/, '')] = x.amount;
  return { target, itemId: id, eventId: d.eventId || '', hash: d.hash, op: d.op, status: d.status, reason: d.reason || '', decidedBy: d.decidedBy || '', decidedAt: d.decidedAt || '', billNo: d.applied?.no || '', live: !!d.applied, pays: Object.keys(pays).length ? pays : null, ...(target === 'vpl' ? { diff: d.diff || {} } : {}) };
};
