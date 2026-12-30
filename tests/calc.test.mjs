import test from 'node:test'; import a from 'node:assert/strict';
import * as C from '../js/calc.js';
const R = n => n * 100, base = () => ({ customers: [{ id: 'c', name: 'Ravi', mobile: '9' }], events: [{ id: 'e', customerId: 'c', occasion: 'Wedding', date: '2027-01-10', status: 'Confirmed' }], money: { e: { agreed: R(500000), incl: true, gst: { amount: R(118000), incl: true, rate: 18, tax: 'split' } } }, payments: [], vendorPays: [], vplPays: [], vendorJobs: [], cashMoves: [] });
const pay = (id, mode, parts, x = {}) => ({ id, eventId: 'e', date: '2026-12-25', mode, parts, status: 'ok', ...x });
const send = (t, D, docs) => { for (const [id, d] of C.inboxWrites(t, C.wantedItems(D), docs, 'me', 't')) docs[id] = d; return docs };
const approve = d => { d.status = 'approved'; d.applied = { data: d.data } };

test('rupees and paise', () => { a.equal(C.toP('1,00,000.50'), 10000050); a.equal(C.inr(10000050), '₹1,00,000.50'); a.equal(C.inr(R(100000)), '₹1,00,000'); a.equal(C.toP('0.1') + C.toP('0.2'), C.toP('0.3')) });
test('bill including and excluding GST', () => { const i = C.billOf({ amount: R(118000), incl: true, rate: 18 }); a.deepEqual([i.taxable, i.gst, i.total], [R(100000), R(18000), R(118000)]); const x = C.billOf({ amount: R(100000), incl: false, rate: 18 }); a.deepEqual([x.taxable, x.gst, x.total], [R(100000), R(18000), R(118000)]) });
test('2: advance makes one item, second payment updates the same item', () => {
  const D = base(); D.payments.push(pay('p1', 'neft', [{ for: 'decor', to: 'acct', amt: R(50000) }])); const docs = send('gst', D, {});
  a.deepEqual(Object.keys(docs), ['gst-e']); a.equal(docs['gst-e'].status, 'pending'); a.equal(docs['gst-e'].data.bill.amount, 118000); approve(docs['gst-e']);
  D.payments.push(pay('p2', 'upi', [{ for: 'decor', to: 'acct', amt: R(20000) }])); send('gst', D, docs);
  a.equal(Object.keys(docs).length, 1); a.equal(docs['gst-e'].rev, 2); a.equal(docs['gst-e'].data.received, 70000); a.equal(docs['gst-e'].applied.data.received, 50000);
  const it = C.wantedItems(D).find(x => x.target === 'gst'), st = C.stateFrom('gst', 'gst-e', docs['gst-e']); a.equal(C.statusOf(it, st, 'p1').k, 'ok'); a.equal(C.statusOf(it, st, 'p2').k, 'wait');
  a.equal(C.inboxWrites('gst', C.wantedItems(D), docs, 'me', 't').length, 0) });
test('no GST bill amount: held, not sent', () => { const D = base(); delete D.money.e.gst; D.payments.push(pay('p1', 'neft', [{ for: 'decor', to: 'acct', amt: R(5) }])); a.deepEqual(send('gst', D, {}), {}); a.equal(C.statusOf(C.wantedItems(D)[0]).k, 'hold') });
test('3: cheque waits until cleared, bounce restores balance', () => {
  const D = base(), p = pay('p1', 'cheque', [{ for: 'decor', to: 'acct', amt: R(50000) }], { cheque: { no: '1', state: 'Deposited' } }); D.payments.push(p);
  a.deepEqual(send('gst', D, {}), {}); a.equal(C.eventMoney('e', D).balance, R(500000)); p.cheque.state = 'Cleared'; a.equal(C.eventMoney('e', D).balance, R(450000)); const docs = send('gst', D, {}); a.equal(docs['gst-e'].data.received, 50000);
  approve(docs['gst-e']); p.cheque.state = 'Bounced'; a.equal(C.eventMoney('e', D).balance, R(500000)); send('gst', D, docs); a.equal(docs['gst-e'].op, 'delete'); a.equal(docs['gst-e'].status, 'pending') });
test('4: split payment goes to the right apps', () => {
  const D = base(); D.money.e.hall = { custRent: R(250000), bank: R(100000), pct: 18, cash: R(75000) };
  D.payments.push(pay('p1', 'neft', [{ for: 'decor', to: 'acct', amt: R(60000) }, { for: 'hall', to: 'person', person: 'Father', amt: R(40000) }])); const w = C.wantedItems(D);
  a.equal(w.find(x => x.target === 'gst').data.received, 60000); a.equal(w.find(x => x.target === 'vpl').data.receipts[0].amount, 40000); a.equal(w.find(x => x.target === 'vpl').data.payments.length, 0) });
test('5: paid directly to vendor', () => { const D = base(); D.vendorJobs.push({ id: 'j', eventId: 'e', vendorId: 'v', agreed: R(80000) }); D.payments.push(pay('p1', 'cash', [{ for: 'decor', to: 'vendor', vendorId: 'v', amt: R(30000) }])); const m = C.eventMoney('e', D); a.equal(m.balance, R(470000)); a.equal(m.vendors[0].due, R(50000)); a.deepEqual(C.cashTrail(D).bal, {}); a.equal(C.wantedItems(D).length, 0) });
test('6: cash to safe', () => { const D = base(); D.payments.push(pay('p1', 'cash', [{ for: 'decor', to: 'person', person: 'Brother', amt: R(30000) }])); D.cashMoves.push({ id: 'm', date: '2026-12-25', from: 'p:Brother', to: 'safe', handler: 'p:Father', amt: R(30000), eventId: 'e' }); const w = C.wantedItems(D); a.equal(w.length, 1); a.deepEqual([w[0].data.place, w[0].data.handler, w[0].data.amount], ['safe', 'Father', 30000]); a.deepEqual(C.cashTrail(D).bal, { 'p:Brother': 0, safe: R(30000) }); a.equal(C.eventMoney('e', D).received, R(30000)) });
test('8: rejected stays rejected until changed', () => { const D = base(); D.payments.push(pay('p1', 'neft', [{ for: 'decor', to: 'acct', amt: R(5) }])); const docs = send('gst', D, {}); Object.assign(docs['gst-e'], { status: 'rejected', reason: 'Wrong' }); a.equal(C.inboxWrites('gst', C.wantedItems(D), docs, 'me', 't').length, 0); a.match(C.statusOf(C.wantedItems(D)[0], C.stateFrom('gst', 'gst-e', docs['gst-e']), 'p1').t, /Wrong/) });
test('9: cash warning at 2,00,000', () => { const D = base(); D.payments.push(pay('p1', 'cash', [{ for: 'decor', to: 'person', person: 'Father', amt: R(150000) }])); const q = amt => C.cashCheck(D, { eventId: 'e', customerId: 'c', date: '2027-01-01', amt }).over; a.equal(q(R(50000)), true); a.equal(q(R(49999)), false) });
test('11: hall rent to VPL and to us', () => {
  const D = base(); D.money.e.hall = { custRent: R(250000), bank: R(100000), pct: 18, cash: R(75000) };
  D.payments.push(pay('p1', 'cash', [{ for: 'hall', to: 'vpl', amt: R(50000) }])); let m = C.eventMoney('e', D).hall; a.deepEqual([m.due, m.vplDue], [R(200000), R(143000)]); a.deepEqual(C.cashTrail(D).bal, {});
  D.payments.push(pay('p2', 'cash', [{ for: 'hall', to: 'person', person: 'Father', amt: R(50000) }])); m = C.eventMoney('e', D).hall; a.deepEqual([m.due, m.vplDue], [R(150000), R(143000)]);
  const w = C.wantedItems(D); a.equal(w.filter(x => x.target === 'gst').length, 0); a.equal(w[0].data.receipts.length, 2); a.deepEqual(w[0].data.payments.map(x => x.receiptId), ['evt-p1']); a.equal(C.eventMoney('e', D).received, 0) });
test('refund and cancel', () => { const D = base(); D.payments.push(pay('p1', 'upi', [{ for: 'decor', to: 'acct', amt: R(100) }]), pay('p2', 'upi', [{ for: 'decor', to: 'acct', amt: R(40) }], { kind: 'refund' })); a.equal(C.eventMoney('e', D).received, R(60)); D.payments[0].status = 'cancelled'; a.equal(C.eventMoney('e', D).received, R(-40)) });
test('GST extra adds the bill GST to what the customer owes', () => { const D = base(); D.money.e.incl = false; D.money.e.gst = { amount: R(100000), incl: false, rate: 18 }; const m = C.eventMoney('e', D, { e: 1 }); a.equal(m.payable, R(518000)); a.equal(m.unbilled, R(400000)) });
test('hall refund comes off the latest payment', () => { const D = base(); D.money.e.hall = { custRent: R(100), bank: 0, pct: 0, cash: 0 }; D.payments.push(pay('a', 'cash', [{ for: 'hall', to: 'person', person: 'F', amt: R(50) }]), pay('b', 'cash', [{ for: 'hall', to: 'person', person: 'F', amt: R(30) }]), pay('c', 'cash', [{ for: 'hall', to: 'person', person: 'F', amt: R(40) }], { kind: 'refund' })); const w = C.wantedItems(D).find(x => x.target === 'vpl'); a.deepEqual(w.data.receipts.map(r => r.amount), [40]); a.equal(C.eventMoney('e', D).hall.received, R(40)) });
test('taking cash out of the safe, and moving locker to safe', () => { const D = base(), mv = (id, from, to) => ({ id, date: '2026-12-26', from, to, amt: R(100), eventId: '' }); D.cashMoves.push(mv('a', 'safe', 'p:Father'), mv('b', 'locker', 'safe'), mv('c', 'bank', 'office'), mv('d', 'office', 'locker')); const w = Object.fromEntries(C.wantedItems(D).map(x => [x.id, x.data])); a.deepEqual(Object.keys(w), ['cash-a', 'cash-b', 'cash-d']); a.deepEqual([w['cash-a'].dir, w['cash-a'].place, w['cash-a'].handler], ['out', 'safe', 'Father']); a.deepEqual([w['cash-b'].dir, w['cash-b'].fromKey, w['cash-b'].place], ['move', 'locker', 'safe']); a.equal(w['cash-d'].dir, 'in'); a.deepEqual(C.cashTrail(D).bal, { safe: 0, 'p:Father': R(100), locker: 0, bank: R(-100), office: 0 }); });
test('ledger and profit agree when all is received and paid', () => {
  const D = base(); D.money.e = { agreed: R(200000), incl: true, gst: { amount: R(118000), incl: true, rate: 18 }, hall: { custRent: R(250000), bank: R(100000), pct: 18, cash: R(75000) } }; D.vendorJobs.push({ id: 'j', eventId: 'e', vendorId: 'v', agreed: R(60000) });
  D.payments.push(pay('1', 'neft', [{ for: 'decor', to: 'acct', amt: R(180000) }]), pay('2', 'cash', [{ for: 'decor', to: 'vendor', vendorId: 'v', amt: R(20000) }]), pay('3', 'cash', [{ for: 'hall', to: 'vpl', amt: R(75000) }]), pay('4', 'upi', [{ for: 'hall', to: 'person', person: 'F', amt: R(175000) }]), pay('5', 'cheque', [{ for: 'decor', to: 'acct', amt: R(9) }], { cheque: { state: 'Deposited' } }));
  D.vendorPays.push({ id: 'x', eventId: 'e', vendorId: 'v', amt: R(40000), date: '2026-12-26', mode: 'cash', from: 'p:F' }); D.vplPays.push({ id: 'y', eventId: 'e', amt: R(118000), date: '2026-12-26', mode: 'neft', from: 'bank' });
  const l = C.ledger('e', D), p = C.profit(C.eventMoney('e', D)); a.deepEqual([l.cr, l.dr, l.bal], [R(450000), R(253000), R(197000)]); a.equal(l.rows.length, 8); a.equal(l.rows.at(-1).bal, l.bal); a.equal(p.profit, l.bal - R(18000)); });
test('loss, not finalised, and cancelled', () => { const D = base(); D.vendorJobs.push({ id: 'j', eventId: 'e', vendorId: 'v', agreed: R(600000) }); let p = C.profit(C.eventMoney('e', D)); a.equal(p.profit, R(500000 - 18000 - 600000)); D.money.e = {}; D.payments.push(pay('1', 'upi', [{ for: 'decor', to: 'acct', amt: R(10) }])); p = C.profit(C.eventMoney('e', D)); a.equal(p.partial, true); a.equal(p.decor, R(10)); a.equal(C.profit(C.eventMoney('e', D), true).profit, R(10)); });

test('ledger table: full, done and left add up, and match the ledger and the profit', () => {
  const D = base(), m = C.eventMoney('e', D), p = C.profit(m), T = C.plTable(m, p), L = C.ledger('e', D);
  a.equal(T.res.full, p.profit); a.equal(T.res.done, L.bal); a.equal(T.inT.full, p.income); a.equal(T.outT.full, p.expense); a.equal(T.res.full, T.res.done + T.res.left);
});

const sd = (s, pays = [], months = []) => { const D = base(); D.staff = [{ id: 's', type: 'month', start: '2026-10-01', pays: [{ from: '2026-10', amt: R(15500) }], ...s }]; D.staffPays = pays.map((p, i) => ({ id: 'p' + i, staffId: 's', mode: 'cash', from: 'p:F', ...p })); D.staffMonths = months; return D; };
test('staff: salary counts after the month, payments settle the oldest month first', () => {
  const D = sd({}, [{ amt: R(5000), date: '2026-10-10' }, { amt: R(10500), date: '2026-11-02' }, { amt: R(4000), date: '2026-11-20' }, { amt: R(1000), date: '2026-12-05', status: 'cancelled' }]), b = C.staffBook(D.staff[0], D, '2026-12-30');
  a.deepEqual(b.months.map(m => [m.st, m.left]), [['Paid', 0], ['Part paid', R(11500)], ['Running', R(15500)]]); a.equal(b.bal, R(11500)); a.equal(b.rows.at(-1).bal, b.bal); a.equal(b.earned, R(31000)); a.equal(b.paid, R(19500));
  a.equal(C.staffBook(D.staff[0], D, '2027-01-01').bal, R(27000)); a.equal(C.staffCost(D, '2026-11-01', '2026-12-31', '2026-12-30'), R(15500)); });
test('staff: joining and leaving in the middle, leave days, extra, cut and a raise', () => {
  const D = sd({ start: '2026-10-17', left: '2026-12-10', pays: [{ from: '2026-10', amt: R(15500) }, { from: '2026-12', amt: R(31000) }] }, [], [{ id: 's_2026-11', leave: 2, extra: R(500), cut: R(200) }]), b = C.staffBook(D.staff[0], D, '2027-02-01');
  a.deepEqual(b.months.map(m => m.net), [R(7500), R(15500 - 1033 + 300), R(10000)]); a.equal(b.months.length, 3); });
test('staff: old advance, advance bigger than salary, daily wages', () => {
  let D = sd({ open: -R(20000) }), b = C.staffBook(D.staff[0], D, '2026-12-30'); a.equal(b.bal, R(11000)); a.deepEqual(b.months.map(m => m.st), ['Paid', 'Part paid', 'Running']);
  D = sd({ start: '2026-12-01', pays: [{ from: '2026-12', amt: R(10000) }] }, [{ amt: R(12000), date: '2026-12-10' }]); b = C.staffBook(D.staff[0], D, '2026-12-30'); a.equal(b.bal, -R(12000)); a.equal(b.spare, R(2000)); a.equal(b.months[0].st, 'Paid');
  D = sd({ type: 'day', start: '2026-12-01', pays: [{ from: '2026-12', amt: R(700) }] }, [{ amt: R(3000), date: '2026-12-10' }], [{ id: 's_2026-12', days: 10.5 }]); b = C.staffBook(D.staff[0], D, '2026-12-30'); a.equal(b.bal, R(4350)); a.equal(b.months[0].st, 'Part paid'); });
test('staff cash leaves the cash trail', () => { const D = base(); D.cashMoves.push({ id: 'm', amt: R(100), date: '2026-12-01', from: 'p:F', to: 'x:staff' }); a.equal(C.cashTrail(D).bal['p:F'], -R(100)); });

test('hall booking form goes to the hall app only when filled, and clashes are found', () => {
  const D = base(); D.money.e.hall = { custRent: R(250000), bank: 0, pct: 0, cash: 0 }; const w = () => C.wantedItems(D).find(x => x.target === 'vpl').data.event; a.equal('book' in w(), false);
  D.money.e.book = { no: '84', from: '2027-01-06', to: '2027-01-07', email: '', gst: R(18), idType: 'Other', idOther: 'Passport', idNo: 'X1' }; a.deepEqual(w().book, { ...(D.customers[0].address ? { address: D.customers[0].address } : {}), from: '2027-01-06', gst: 18, idNo: 'X1', idType: 'Passport', no: '84', to: '2027-01-07' });
  D.events.push({ id: 'z', customerId: 'c', date: '2027-01-07', status: 'Confirmed' }); D.money.z = { hall: {} }; a.deepEqual(C.hallClash(D, 'z', '2027-01-07', '2027-01-08').map(e => e.id), ['e']); a.equal(C.hallClash(D, 'z', '2027-01-08', '2027-01-08').length, 0); });

test('hall rent with GST from the customer leaves nothing short', () => {
  const D = base(); D.money.e.hall = { custRent: R(193000), custGst: '1', bank: R(100000), pct: 18, cash: R(75000) }; const h = C.eventMoney('e', D).hall; a.deepEqual([h.custBase, h.custGst, h.custRent, h.margin], [R(175000), R(18000), R(193000), 0]);
  D.money.e.book = { no: '1' }; const v = C.wantedItems(D).find(x => x.target === 'vpl').data.event; a.deepEqual([v.custRent, v.book.gst], [193000, 18000]); });

test('hall rent left, split into bank and cash', () => {
  const D = base(); D.money.e.hall = { custRent: R(193000), custGst: '1', bank: R(100000), pct: 18, cash: R(75000) }; const f = () => { const l = C.hallLeft('e', D); return [l.cust.bank, l.cust.cash, l.vpl.bank, l.vpl.cash].map(x => x / 100); };
  a.deepEqual(f(), [118000, 75000, 118000, 75000]); D.payments.push(pay('a', 'cash', [{ for: 'hall', to: 'vpl', amt: R(50000) }])); a.deepEqual(f(), [118000, 25000, 118000, 25000]);
  D.payments.push(pay('b', 'neft', [{ for: 'hall', to: 'person', person: 'F', amt: R(118000) }])); a.deepEqual(f(), [0, 25000, 118000, 25000]); D.payments.push(pay('c', 'upi', [{ for: 'hall', to: 'person', person: 'F', amt: R(25000) }])); a.deepEqual(f(), [0, 0, 118000, 25000]); });

test('deleted or changed in the hall app shows in the status', () => {
  const D = base(); D.money.e.hall = { custRent: R(100), bank: 0, pct: 0, cash: R(100) }; D.payments.push(pay('a', 'cash', [{ for: 'hall', to: 'vpl', amt: R(60) }]), pay('b', 'cash', [{ for: 'hall', to: 'person', person: 'F', amt: R(40) }]));
  const w = C.wantedItems(D).find(x => x.target === 'vpl'), d = { eventId: 'e', hash: w.hash, op: 'save', status: 'approved', applied: { data: w.data } }, s = x => C.stateFrom('vpl', 'hall-e', { ...d, diff: x });
  a.equal(C.statusOf(w, s({})).k, 'ok'); a.equal(C.statusOf(w, s({ event: 'gone' })).t, 'Deleted in the hall app'); const z = s({ 'evt-a': 0, 'vevt-a': 0 }); a.equal(C.statusOf(w, z, 'a').k, 'bad'); a.equal(C.statusOf(w, z, 'b').k, 'ok'); a.equal(C.statusOf(w, s({ 'evt-b': 30 }), 'b').t, 'Changed in the hall app'); });
