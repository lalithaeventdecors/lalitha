// Reads the Lalitha Event Decors Google Calendar. It can only read: nothing in Google Calendar is changed.
// Google's pass lasts about one hour and is kept in memory only. The events are saved in the app's own
// database, so every phone shows them without its own connection.
import { GOOGLE_CLIENT_ID } from './config.js';
const API = 'https://www.googleapis.com/calendar/v3/', SCOPE = 'https://www.googleapis.com/auth/calendar.events.readonly https://www.googleapis.com/auth/calendar.calendarlist.readonly';
let pass = null, load;
// Loaded early, so the Google window opens straight from the tap (iPhone blocks it otherwise).
export const ready = () => load ??= window.google?.accounts?.oauth2 ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => ok(); s.onerror = () => { load = null; no(new Error('load')); }; document.head.append(s); });
export const live = () => !!pass && pass.until > Date.now();
export const connect = email => new Promise((ok, no) => {
  if (!window.google?.accounts?.oauth2) return ready().then(() => no({ say: 'Google is ready now. Please press the button again.' }), () => no({ say: 'Google could not be reached. Check your internet.' }));
  google.accounts.oauth2.initTokenClient({ client_id: GOOGLE_CLIENT_ID, scope: SCOPE, login_hint: email, prompt: '',
    callback: r => { if (r.error) return no({ say: 'Google Calendar was not connected.' }); if (!google.accounts.oauth2.hasGrantedAllScopes(r, ...SCOPE.split(' '))) return no({ say: 'Please tick both calendar boxes in the Google window, then try again.' }); pass = { key: r.access_token, until: Date.now() + (r.expires_in - 60) * 1000 }; ok(); },
    error_callback: e => no(e.type === 'popup_closed' ? { quiet: 1 } : { say: 'Your browser blocked the Google window. Allow pop-ups for this site and try again.' }) }).requestAccessToken();
});
async function get(path, q) {
  const r = await fetch(API + path + '?' + new URLSearchParams(q), { headers: { Authorization: 'Bearer ' + pass.key } }); if (r.ok) return r.json();
  const b = await r.json().catch(() => ({})), why = JSON.stringify(b); if (r.status === 401) pass = null;
  throw { say: r.status === 401 ? 'Please connect Google Calendar again.' : /accessNotConfigured|SERVICE_DISABLED/.test(why) ? 'Turn on the Google Calendar API first. See SETUP.md, step 9.' : r.status === 404 ? 'That calendar was not found. Choose another one in Settings.' : 'Google Calendar did not answer. Please try again.' };
}
export const calendars = async () => ((await get('users/me/calendarList', { maxResults: 250, fields: 'items(id,summary,summaryOverride,primary,accessRole)' })).items || []).filter(c => !/#holiday@|#contacts@/.test(c.id) && c.accessRole !== 'freeBusyReader').map(c => ({ id: c.id, name: c.summaryOverride || c.summary, main: !!c.primary }));
// The calendar named after the business if there is one, otherwise the account's main calendar.
export const best = L => L.find(c => /lalitha\s+event/i.test(c.name)) || L.find(c => c.main) || L[0];
const next = (d, n = 1) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
// Keeps only what the calendar needs. Notes and guests are not copied.
export function tidy(x) {
  if (!x.start || x.status === 'cancelled') return null; const all = !!x.start.date, d = (x.start.date || x.start.dateTime).slice(0, 10), end = (x.end?.date || x.end?.dateTime || d), time = all ? '' : x.start.dateTime.slice(11, 16);
  let to = all ? next(end.slice(0, 10), -1) : end.slice(0, 10); if (!all && to > d && end.slice(11, 16) <= '06:00') to = next(to, -1); // a function that ends after midnight belongs to its own day
  return { id: x.id, t: x.summary || 'No title', d, to: to < d ? d : to, tm: time, loc: x.location || '' };
}
export async function events(cal) {
  const out = [], now = Date.now(); let page = '';
  do { const r = await get(`calendars/${encodeURIComponent(cal)}/events`, { singleEvents: true, orderBy: 'startTime', maxResults: 500, timeZone: 'Asia/Kolkata', eventTypes: 'default', timeMin: new Date(now - 60 * 864e5).toISOString(), timeMax: new Date(now + 400 * 864e5).toISOString(), fields: 'nextPageToken,items(id,status,summary,location,start,end)', ...(page ? { pageToken: page } : {}) }); out.push(...(r.items || []).map(tidy).filter(Boolean)); page = r.nextPageToken; } while (page && out.length < 2000);
  return out;
}
export const days = g => { const L = []; for (let d = g.d; d <= g.to && L.length < 31; d = next(d)) L.push(d); return L; };
const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
// True when a Google entry is the same booking as one already in this app: same day, and the customer's name or mobile is in it.
export const sameAs = (g, e, c) => { if (e.gid && e.gid === g.id) return true; const on = days(g), n = norm(c.name), m = String(c.mobile || '').replace(/\D/g, '').slice(-10), t = norm(g.t); return [e.date, ...(e.functions || []).map(f => f.date)].some(d => on.includes(d)) && ((n.length > 2 && (' ' + t + ' ').includes(' ' + n + ' ')) || (m.length === 10 && g.t.replace(/\D/g, '').includes(m))); };
export const addLink = (e, c, email) => { const z = s => s.replace(/[-:]/g, ''), d = e.date, h = e.time; let dates = `${z(d)}/${z(next(d))}`; if (h) { const H = +h.slice(0, 2) + 3; dates = `${z(d)}T${z(h)}00/${z(H > 23 ? next(d) : d)}T${String(H % 24).padStart(2, '0')}${h.slice(3)}00`; } return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${e.occasion || 'Event'} - ${c.name || ''}`, dates, ctz: 'Asia/Kolkata', location: e.venue || '', details: [c.mobile && 'Mobile: ' + c.mobile, 'From Lalitha Events'].filter(Boolean).join('\n'), authuser: email }); };
export const forget = () => { try { if (pass) google.accounts.oauth2.revoke(pass.key); } catch {} pass = null; };
