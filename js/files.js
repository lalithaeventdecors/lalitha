// PDF, Excel, WhatsApp and photos. All work on the phone, nothing is uploaded anywhere.
export const BIZ = { name: 'Lalitha Event Decors', address: '# 10-9-5, High School Road, Gajuwaka, Visakhapatnam - 530 026', mobile: '8686612186, 9949069490', email: 'lalithaeventdecors@gmail.com', gstin: '37CKVPB6020N1ZQ' };
const script = src => new Promise((ok, no) => { if ([...document.scripts].some(s => s.src.endsWith(src) && s.dataset.ok)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = () => { s.dataset.ok = 1; ok(); }; s.onerror = () => no(new Error('Could not load ' + src)); document.head.append(s); });
export const saveBlob = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };

// Lays blocks out on A4 pages, so a row is never cut in half, then turns each page into a picture.
// Pictures are used because they print every script correctly, including Telugu names and the ₹ sign.
export async function pdf(head, blocks, foot = '') {
  await script('lib/html2canvas.min.js'); await script('lib/jspdf.umd.min.js'); await document.fonts.ready;
  const host = document.createElement('div'); host.className = 'paper-host'; document.body.append(host);
  try {
    const pages = [], fresh = () => { const p = document.createElement('div'); p.className = 'paper'; p.innerHTML = (pages.length ? '' : head) + '<div class="pb"></div>'; host.append(p); pages.push(p); return p; };
    let p = fresh(); await Promise.all([...p.querySelectorAll('img')].map(i => i.decode().catch(() => 0)));
    for (const b of blocks) { const t = document.createElement('div'); t.innerHTML = b; let box = p.lastElementChild; box.append(t); if (box.offsetTop + box.offsetHeight > 1060 && box.childElementCount > 1) { t.remove(); p = fresh(); p.lastElementChild.append(t); } }
    pages.forEach((q, i) => q.insertAdjacentHTML('beforeend', `<div class="pf"><span>${foot}</span><span>Page ${i + 1} of ${pages.length}</span></div>`));
    const out = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    for (let i = 0; i < pages.length; i++) { const c = await html2canvas(pages[i], { scale: 2.4, backgroundColor: '#fff', logging: false }); if (i) out.addPage(); out.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, 297); c.width = 0; }
    return out.output('blob');
  } finally { host.remove(); }
}
export const phone = m => { const d = String(m || '').replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };
export const wa = (mobile, text) => window.open('https://wa.me/' + phone(mobile) + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
export async function share(blob, name, text) {
  const f = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text }); return true; } catch (e) { if (e.name === 'AbortError') return true; } }
  return false;
}

/* ---- Excel: a small .xlsx writer. sheets = [{name, cols:[[title,width]], rows:[[...]]}]; numbers stay numbers ---- */
const X = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
export function xlsx(sheets) {
  const col = i => i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + (i / 26 | 0), 65 + i % 26), ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const cell = (v, r, c, h) => v === null || v === undefined || v === '' ? '' : typeof v === 'number' ? `<c r="${col(c)}${r}" s="2"><v>${v}</v></c>` : `<c r="${col(c)}${r}" t="inlineStr"${h ? ' s="1"' : ''}><is><t xml:space="preserve">${X(v)}</t></is></c>`;
  const F = { '[Content_Types].xml': H + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': H + `<workbook ${ns} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${X(s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="${i + 1}" r:id="r${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="r${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rs" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': H + `<styleSheet ${ns}><numFmts count="1"><numFmt numFmtId="164" formatCode="[&gt;=10000000]##\\,##\\,##\\,##0.00;[&gt;=100000]##\\,##\\,##0.00;##,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F6B6B"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>` };
  sheets.forEach((s, i) => { F[`xl/worksheets/sheet${i + 1}.xml`] = H + `<worksheet ${ns}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.cols.map((c, j) => `<col min="${j + 1}" max="${j + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${s.cols.map((c, j) => cell(c[0], 1, j, 1)).join('')}</row>${s.rows.map((r, k) => `<row r="${k + 2}">${r.map((v, j) => cell(v, k + 2, j)).join('')}</row>`).join('')}</sheetData></worksheet>`; });
  const e = new TextEncoder(), out = [], dir = []; let at = 0; const le = (n, b) => Array.from({ length: b }, (_, i) => n >>> 8 * i & 255);
  for (const n in F) { const N = e.encode(n), d = e.encode(F[n]), h = [...le(20, 2), 0, 8, 0, 0, 0, 0, 33, 0, ...le(crc(d), 4), ...le(d.length, 4), ...le(d.length, 4), ...le(N.length, 2), 0, 0]; const loc = new Uint8Array([80, 75, 3, 4, ...h, ...N]); out.push(loc, d); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0, ...h, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le(at, 4), ...N])); at += loc.length + d.length; }
  const size = dir.reduce((a, d) => a + d.length, 0); return new Blob([...out, ...dir, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...le(dir.length, 2), ...le(dir.length, 2), ...le(size, 4), ...le(at, 4), 0, 0])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// Shrinks a photo until it fits in one database record.
export async function shrink(file, max = 640000) {
  const url = URL.createObjectURL(file); try {
    const im = new Image(); im.src = url; await im.decode();
    for (const [side, q] of [[1400, .8], [1200, .72], [1000, .66], [800, .6], [600, .5]]) { const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q); if (d.length < max) return d; }
    throw new Error('too big');
  } finally { URL.revokeObjectURL(url); }
}
