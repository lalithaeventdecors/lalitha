// Made-up records for practice mode. None of these people are real.
const R = n => n * 100, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export function seed() {
  const h = () => [];
  return { X: { log: [], photos: [], inbox: { gst: {}, vpl: {}, house: {} } }, D: {
    members: [{ id: 'manager@example.com', role: 'manager', name: 'Office manager' }],
    settings: { main: { people: ['Father', 'Brother'], upi: ['Lalitha Event Decors current account'] } },
    customers: [{ id: 'c1', name: 'Practice – Ramesh Kumar', mobile: '9000000001', address: 'Gajuwaka, Visakhapatnam', gstin: '' }, { id: 'c2', name: 'Practice – Sita Devi', mobile: '9000000002', address: 'Kurmannapalem', gstin: '' }, { id: 'c3', name: 'Practice – Anil Traders', mobile: '9000000003', address: 'Steel Plant Township', gstin: '' }],
    vendors: [{ id: 'v1', name: 'Practice Flowers', mobile: '9000000011', work: 'Flowers' }, { id: 'v2', name: 'Practice Lighting', mobile: '9000000012', work: 'Lighting' }],
    events: [
      { id: 'e1', customerId: 'c1', occasion: 'Wedding', date: day(12), time: '18:30', venue: 'Green City Function Hall', guests: 600, status: 'Confirmed', functions: [{ id: 'f1', name: 'Haldi', date: day(11), time: '10:00', venue: 'Home' }, { id: 'f2', name: 'Wedding', date: day(12), time: '18:30', venue: 'Green City Function Hall' }], notes: 'Family wants fresh flowers only near the stage.' },
      { id: 'e2', customerId: 'c2', occasion: 'Housewarming', date: day(5), time: '07:00', venue: 'Kurmannapalem', guests: 120, status: 'Confirmed', functions: [] },
      { id: 'e3', customerId: 'c3', occasion: 'Exhibition', date: day(12), time: '09:00', venue: 'Beach Road', guests: 300, status: 'Quoted', functions: [] }],
    reqs: [{ id: 'r1', eventId: 'e1', fnId: 'f2', area: 'Stage or mandap', theme: 'Temple mandap', colours: 'Red, marigold', qty: '1', notes: '40 ft stage with brass lamps' }, { id: 'r2', eventId: 'e1', fnId: 'f1', area: 'Backdrop', theme: 'Yellow drapes', colours: 'Yellow, white', qty: '1', notes: '' }],
    tasks: [{ id: 't1', eventId: 'e1', title: 'Confirm flower order', who: 'Brother', due: day(8), done: false }, { id: 't2', eventId: 'e2', title: 'Load entrance arch', who: 'Suresh', due: day(4), done: false }],
    money: { e1: { agreed: R(350000), incl: true, changes: [], gst: { amount: R(236000), incl: true, rate: 18, tax: 'split' }, hall: { custRent: R(250000), bank: R(100000), pct: 18, cash: R(75000) } }, e2: { agreed: R(60000), incl: true, changes: [{ amt: R(5000), reason: 'Extra flower strings', at: day(-1), by: 'practice' }], gst: { amount: R(60000), incl: true, rate: 18, tax: 'split' } } },
    quotes: [{ id: 'q1', eventId: 'e3', v: 1, items: [{ p: 'Stall backdrop', qty: 6, rate: R(4500) }, { p: 'Entrance arch', qty: 1, rate: R(18000) }], incl: false, rate: 18, note: 'Transport included.', date: day(-2) }],
    payments: [
      { id: 'p1', eventId: 'e1', kind: 'in', date: day(-6), mode: 'neft', ref: 'PRACTICE001', bank: 'HDFC', parts: [{ for: 'decor', to: 'acct', amt: R(50000) }], status: 'ok', by: 'practice', history: h() },
      { id: 'p2', eventId: 'e1', kind: 'in', date: day(-4), mode: 'cash', parts: [{ for: 'decor', to: 'person', person: 'Father', amt: R(40000) }], status: 'ok', by: 'practice', history: h() },
      { id: 'p3', eventId: 'e1', kind: 'in', date: day(-3), mode: 'cheque', cheque: { bank: 'SBI', no: '100234', date: day(-3), state: 'Deposited', deposited: day(-2) }, parts: [{ for: 'decor', to: 'acct', amt: R(75000) }], status: 'ok', by: 'practice', history: h() },
      { id: 'p4', eventId: 'e1', kind: 'in', date: day(-3), mode: 'cash', parts: [{ for: 'hall', to: 'vpl', amt: R(75000) }], status: 'ok', by: 'practice', history: h() },
      { id: 'p5', eventId: 'e2', kind: 'in', date: day(-1), mode: 'upi', ref: 'PRACTICE002', payer: 'Sita Devi', upiAcct: 'Lalitha Event Decors current account', parts: [{ for: 'decor', to: 'acct', amt: R(20000) }], status: 'ok', by: 'practice', history: h() }],
    vendorJobs: [{ id: 'j1', eventId: 'e1', vendorId: 'v1', work: 'Stage flowers', agreed: R(85000) }, { id: 'j2', eventId: 'e1', vendorId: 'v2', work: 'Stage lights', agreed: R(40000) }],
    vendorPays: [{ id: 'vp1', eventId: 'e1', vendorId: 'v1', date: day(-2), mode: 'cash', amt: R(15000), from: 'p:Father', status: 'ok' }],
    vplPays: [], cashMoves: [], syncState: {} } };
}
// Made-up Google Calendar entries for practice mode.
export const google = () => [
  { id: 'g1', t: 'Practice - Site visit, Kiran family', d: day(2), to: day(2), tm: '11:00', loc: 'Gajuwaka' },
  { id: 'g2', t: 'Housewarming - Practice – Sita Devi', d: day(5), to: day(5), tm: '07:00', loc: 'Kurmannapalem' },
  { id: 'g3', t: 'Practice - Lakshmi wedding, 2 days', d: day(16), to: day(17), tm: '', loc: 'Anakapalle' }];
