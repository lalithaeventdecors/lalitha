// Small building blocks: icons, dialogs and forms.
import { toP, toR, inr } from './calc.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const I = { home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', plus: '<path d="M12 5v14M5 12h14"/>', pay: '<path d="M7 4h10M7 8h10M7 4c7 0 7 8 0 8h-.5L14 20"/>', more: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>', truck: '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>', cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v.01M18 15v.01"/>', chq: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h7M6 14h4M15 15l2 1 3-3"/>', ok: '<path d="M4 12l5 5L20 6"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0114 0M16 5a3.5 3.5 0 010 6.6M18 14a7 7 0 014 6"/>', cog: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', wa: '<path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-3.7-.9z"/><path d="M9 9c0 3 3 6 6 6"/>', dl: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>', back: '<path d="M15 5l-7 7 7 7"/>', sync: '<path d="M20 11a8 8 0 00-14.500-4L4 9M4 4v5h5M4 13a8 8 0 0014.500 4L20 15M20 20v-5h-5"/>', fwd: '<path d="M9 5l7 7-7 7"/>', ed: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', hall: '<path d="M3 21h18M5 21V9l7-5 7 5v12M10 21v-6h4v6"/>', link: '<path d="M8 12h8M9 8H7a4 4 0 000 8h2M15 8h2a4 4 0 010 8h-2"/>', cam: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>' };
export const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;
let tt; export function toast(m) { const t = $('#toast'); t.textContent = m; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); clearTimeout(tt); tt = setTimeout(() => t.hidePopover(), 3800); }
const p2 = n => String(n).padStart(2, '0');
export const ymd = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
export const today = () => ymd(new Date());
export const dmy = s => { const [y, m, d] = String(s || '').slice(0, 10).split('-'); return d ? `${d}-${m}-${y}` : ''; };
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const inR0 = p => toR(p).toLocaleString('en-IN', { maximumFractionDigits: 2, useGrouping: false });
export const tm = t => { if (!t) return ''; const [h, m] = t.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`; };

// Every dialog is its own element, so closing one can never clear the next one.
export function sheet(html, onClick) { const d = document.createElement('dialog'); d.innerHTML = `<div class="fm">${html}</div>`; document.body.append(d); d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) return d.close(); onClick?.(e, d); }; d.onclose = () => 0; d.addEventListener('close', () => setTimeout(() => d.remove())); d.showModal(); return d; }
export function ask(title, text, yes = 'Yes', opt = {}) {
  return new Promise(r => { let v = null; const d = sheet(`<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}${opt.reason ? `<label class="f">${esc(opt.reason)}<input id="rs" autocomplete="off"></label><p class="er" role="alert"></p>` : ''}<div class="ft"><button class="btn" data-x>${opt.no || 'Go back'}</button><button class="btn p" data-y>${esc(yes)}</button></div>`, e => { if (!e.target.closest('[data-y]')) return; if (opt.reason) { const s = $('#rs', d).value.trim(); if (!s) { $('.er', d).textContent = 'Please type a reason.'; return; } v = s; } else v = true; d.close(); }); const o = d.onclose; d.onclose = () => { o(); r(v); }; });
}

// A list to choose from, with an amount at the right of each line. items = [{id, t, s, r, rs, red}]
const pickIn = x => x ? `<span class="x"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.r ? `<span class="r"><b class="n${x.red ? ' red' : ''}">${esc(x.r)}</b><small>${esc(x.rs)}</small></span>` : ''}` : '<span class="x">Choose</span>';
export function choose(f, val, done) {
  const all = f.o(), row = x => `<button type="button" class="li pi" data-id="${esc(x.id)}"${x.id === val ? ' aria-current="true"' : ''}>${pickIn(x)}</button>`, list = q => all.filter(x => !q || (x.t + ' ' + x.s).toLowerCase().includes(q)).map(row).join('') || '<p class="m">Nothing found.</p>';
  const d = sheet(`<h2>${esc(f.l)}</h2>${all.length > 6 ? '<input class="sr" type="search" placeholder="Search name or date" aria-label="Search">' : ''}${f.req ? '' : '<button type="button" class="li pi" data-id=""><span class="x">No event</span></button>'}<div class="ls" data-l>${list('')}</div><div class="ft"><button type="button" class="btn" data-x>Close</button></div>`, e => { const b = e.target.closest('[data-id]'); if (b) { d.close(); done(all.find(x => x.id === b.dataset.id)); } });
  const q = $('.sr', d); if (q) q.oninput = () => $('[data-l]', d).innerHTML = list(q.value.trim().toLowerCase());
}

/* Form: fields = [{k, l, t, o, show, req, half, hint, list}]. Money is typed in rupees and returned in paise. */
export function form({ title, sub = '', fields, v = {}, info, save, yes = 'Save', extra = '', onExtra }) {
  const id = k => 'f_' + k;
  const one = f => {
    if (f.t === 'html') return `<div data-f="${f.k}">${f.h}</div>`;
    const val = v[f.k] ?? f.def ?? '', at = `id="${id(f.k)}" name="${f.k}"`, h = f.hint ? `<small>${esc(f.hint)}</small>` : '', L = o => (typeof o === 'function' ? o(v) : o).map(x => Array.isArray(x) ? x : [x, x]);
    if (f.t === 'seg') return `<fieldset class="f${f.half ? ' h' : ''}" data-f="${f.k}" style="border:0;padding:0;margin:0"><legend style="padding:0;margin-bottom:5px">${esc(f.l)}</legend><div class="sg">${L(f.o).map(([a, b]) => `<label><input type="radio" name="${f.k}" value="${esc(a)}"${String(val) === String(a) ? ' checked' : ''}><span>${esc(b)}</span></label>`).join('')}</div>${h}</fieldset>`;
    if (f.t === 'check') return `<label class="fck" data-f="${f.k}"><input type="checkbox" ${at}${val ? ' checked' : ''}><span>${esc(f.l)}${h ? '<br>' + h : ''}</span></label>`;
    if (f.t === 'pick') { const it = f.o().find(x => x.id === val); return `<div class="f" data-f="${f.k}"><span id="n_${f.k}">${esc(f.l)}</span><input type="hidden" ${at} value="${esc(val)}"><button type="button" class="pk" data-pk="${f.k}" aria-labelledby="n_${f.k} v_${f.k}"><span id="v_${f.k}">${pickIn(it)}</span></button>${h}</div>`; }
    const inp = f.t === 'select' ? `<select ${at}><option value="">Choose</option>${L(f.o).map(([a, b]) => `<option value="${esc(a)}"${String(val) === String(a) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`
      : f.t === 'area' ? `<textarea ${at}>${esc(val)}</textarea>`
      : `<input ${at} autocomplete="off" ${f.t === 'money' ? 'inputmode="decimal"' : f.t === 'num' ? 'inputmode="numeric"' : f.t === 'tel' ? 'type="tel"' : ['date', 'time', 'email'].includes(f.t) ? `type="${f.t}"` : ''} value="${esc(f.t === 'money' ? (val ? inR0(val) : '') : val)}"${f.list ? ` list="l_${f.k}"` : ''}>${f.list ? `<datalist id="l_${f.k}">${L(f.list).map(([a]) => `<option value="${esc(a)}">`).join('')}</datalist>` : ''}`;
    return `<label class="f${f.half ? ' h' : ''}" data-f="${f.k}"><span>${esc(f.l)}${f.t === 'money' ? ' (₹)' : ''}</span>${inp}${h}</label>`;
  };
  const d = sheet(`<h2>${esc(title)}</h2>${sub ? `<p class="m">${esc(sub)}</p>` : ''}${fields.map(one).join('')}<div class="if"></div><p class="er" role="alert"></p><div class="ft"><button type="button" class="btn" data-x>Cancel</button>${extra}<button type="button" class="btn p" data-s>${esc(yes)}</button></div>`, async (e, D) => {
    const pk = e.target.closest('[data-pk]'); if (pk) { const f = fields.find(x => x.k === pk.dataset.pk), el = $('#' + id(f.k), D); return choose(f, el.value, x => { el.value = x?.id || ''; $('#v_' + f.k, D).innerHTML = pickIn(x); el.dispatchEvent(new Event('input', { bubbles: true })); pk.focus(); }); }
    if (onExtra && e.target.closest('[data-e]')) return onExtra(D, read());
    if (!e.target.closest('[data-s]') || busy) return; const x = read(), b = $('[data-s]', D);
    const miss = fields.find(f => f.req && vis(f, x) && (x[f.k] === '' || x[f.k] === 0 || x[f.k] == null)); const bad = t => { $('.er', D).textContent = t; $('.er', D).scrollIntoView({ block: 'center' }); };
    if (miss) return bad('Please fill in: ' + miss.l + '.');
    busy = true; b.disabled = true; try { const r = await save(x, D); if (typeof r === 'string') bad(r); else if (r !== false) D.close(); } catch (er) { console.error(er); bad('That did not work. Please try again.'); } busy = false; if (b.isConnected) b.disabled = false;
  });
  let busy = false; const vis = (f, x) => !f.show || f.show(x);
  const read = () => { const x = {}; for (const f of fields) { if (f.t === 'html') continue; if (f.t === 'seg') x[f.k] = $(`input[name="${f.k}"]:checked`, d)?.value ?? ''; else { const el = $('#' + id(f.k), d); x[f.k] = f.t === 'check' ? el.checked : f.t === 'money' ? toP(el.value) : f.t === 'num' ? (parseFloat(el.value) || 0) : el.value.trim(); } } return x; };
  const upd = () => { const x = read(); for (const f of fields) if (f.show) $(`[data-f="${f.k}"]`, d).hidden = !vis(f, x); $('.if', d).innerHTML = info?.(x) || ''; $('.if', d).hidden = !$('.if', d).innerHTML; };
  d.oninput = d.onchange = e => { $('.er', d).textContent = ''; const f = fields.find(f => f.k === e.target.name); if (f?.on) f.on(read(), (k, val) => { const el = $('#' + id(k), d); if (el) el.value = val; }); upd(); }; upd(); $('.fm', d).scrollTop = 0; d.formRead = read; d.formUpd = upd; return d;
}
export const kv = L => `<div class="kv">${L.filter(Boolean).map(([a, b, c]) => `<div class="${c || ''}"><span>${esc(a)}</span><span class="n">${typeof b === 'number' ? inr(b) : b}</span></div>`).join('')}</div>`;
export const empty = (t, s, b = '') => `<div class="em"><b>${esc(t)}</b><span>${esc(s)}</span>${b}</div>`;

/* ---- drawings ---- */
// A marigold: two rings of petals and a heart. a = outer colour, b = inner colour.
const ring = (n, d, r, x, y) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832; return `<circle cx="${(x + d * Math.cos(t)).toFixed(1)}" cy="${(y + d * Math.sin(t)).toFixed(1)}" r="${r}"/>`; }).join('');
const marigold = (x, y, k = 1, a = '#ee8a12', b = '#f9b62e') => `<g fill="${a}">${ring(9, 5 * k, 2.6 * k, x, y)}</g><g fill="${b}">${ring(7, 2.7 * k, 2.2 * k, x, y)}</g><circle cx="${x}" cy="${y}" r="${1.7 * k}" fill="#c9600c"/>`;
// Garland of 12 flowers. One opens for each twelfth of the amount received.
export function garland(got, total) {
  const f = total > 0 ? got / total : 0, n = got >= total && total > 0 ? 12 : Math.min(11, Math.max(got > 0 ? 1 : 0, Math.floor(f * 12))), X = i => 10 + i * 25.45, Y = i => 9 + 9 * Math.sin((i % 4) / 3 * Math.PI) * (1);
  let d = `M${X(0)} ${Y(0)}`; for (let i = 1; i < 12; i++) d += ` L${X(i).toFixed(1)} ${Y(i).toFixed(1)}`;
  return `<svg class="gar" viewBox="0 0 300 28" role="img" aria-label="${Math.round(Math.max(0, f) * 100)}% received"><path class="st" d="${d}"/>${Array.from({ length: 12 }, (_, i) => i < n ? marigold(+X(i).toFixed(1), +Y(i).toFixed(1), 1.12) : `<circle class="of" cx="${X(i).toFixed(1)}" cy="${Y(i).toFixed(1)}" r="5"/>`).join('')}</svg>`;
}
// The mandap on Home: canopy, tied drapes, flower strings, lamps and steps.
export function mandap() {
  const str = (x, y0, n, k = .62) => `<path d="M${x} ${y0 - 6}V${y0 + n * 8}" stroke="#f9d99a" stroke-width=".6"/>` + Array.from({ length: n }, (_, i) => marigold(x, y0 + i * 8.4, k, i % 3 === 2 ? '#fff1d6' : '#ee8a12', i % 3 === 2 ? '#ffffff' : '#f9b62e')).join('');
  const lamp = x => `<path d="M${x - 7} 216q7 9 14 0z" fill="#c98a2b"/><path d="M${x} 203q4.600 7 0 12q-4.600-5 0-12z" fill="#ffd772"/>`;
  const drape = m => `<g${m ? ' transform="translate(240 0) scale(-1 1)"' : ''}><path d="M38 66H92C90 104 72 128 50 138C52 166 50 190 54 208H36z" fill="#c40b12"/><path d="M50 66C50 98 46 122 41 137M64 66C62 100 54 124 45 137M79 66C75 102 61 126 48 138" stroke="#8d060c" stroke-width="1.600" fill="none"/><path d="M41 144q2 32 0 62M47 144q2 32 1 62" stroke="#8d060c" stroke-width="1.300" fill="none"/><path d="M35 136q8 6 18 1l-1 8q-9 3-17-1z" fill="#f2a20c"/></g>`;
  const post = x => `<rect x="${x}" y="62" width="9" height="148" fill="#ecd3a4"/><rect x="${x + 6}" y="62" width="3" height="148" fill="#cfae74"/><rect x="${x - 2}" y="204" width="13" height="7" fill="#cfae74"/><rect x="${x - 2}" y="60" width="13" height="6" fill="#cfae74"/>`;
  return `<svg class="sc" viewBox="0 0 240 240" aria-hidden="true"><rect x="38" y="62" width="164" height="148" fill="#083f40"/>${[78, 92, 106, 120, 134, 148, 162].map((x, i) => str(x, 76, [5, 7, 8, 9, 8, 7, 5][i])).join('')}
  <path d="M92 210v-26q0-6 6-6h44q6 0 6 6v26z" fill="#a8741f"/><path d="M98 196h44v14H98z" fill="#c40b12"/><path d="M102 178q0-22 18-26q18 4 18 26z" fill="#c98a2b"/><path d="M108 178q0-14 12-17q12 3 12 17z" fill="#8d060c"/>
  ${drape()}${drape(1)}${post(30)}${post(201)}<path d="M24 62Q32 30 120 22Q208 30 216 62z" fill="#c40b12"/><path d="M66 31Q58 44 56 62M94 25Q90 42 89 62M146 25Q150 42 151 62M174 31Q182 44 184 62" stroke="#8d060c" stroke-width="1.600" fill="none"/><path d="M24 62H216V68${Array.from({ length: 12 }, (_, i) => `a8 8 0 0 1-16 0`).join('')}z" fill="#f2a20c"/>
  <path d="M116 22l4-12l4 12z" fill="#c98a2b"/><circle cx="120" cy="9" r="4" fill="#f2c76a"/>${Array.from({ length: 13 }, (_, i) => marigold(24 + i * 16, 62, .7)).join('')}
  <rect x="16" y="210" width="208" height="10" fill="#ecd3a4"/><rect x="4" y="220" width="232" height="10" fill="#dcbf87"/><rect x="-10" y="230" width="260" height="12" fill="#cfae74"/>${lamp(66)}${lamp(174)}</svg>`;
}
