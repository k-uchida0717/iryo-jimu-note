// 履歴書と職務経歴書をPDFにする。作業はすべて端末の中で行い、書類の中身は外に送らない
{
const $ = i => document.getElementById(i), PK = 'tenshoku-photo';
const script = src => new Promise((ok, ng) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ng; document.head.append(s); });
const b64 = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = await r.blob(); return new Promise((ok, ng) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = ng; f.readAsDataURL(b); }); };
let fonts;
const ready = () => fonts ||= (async () => {
  if (!window.pdfMake) await script('vendor/pdfmake.min.js');
  const [m, g] = await Promise.all(['vendor/mincho.ttf', 'vendor/gothic-bold.ttf'].map(b64));
  pdfMake.vfs = { 'm.ttf': m, 'g.ttf': g };
  pdfMake.fonts = { J: { normal: 'm.ttf', bold: 'g.ttf', italics: 'm.ttf', bolditalics: 'g.ttf' } };
})().catch(e => { fonts = null; throw e; });

const photo = () => { try { return localStorage.getItem(PK); } catch { return null; } };
const T = (text, o = {}) => ({ text, preserveLeadingSpaces: true, ...o });
const line = c => ({ hLineWidth: () => .6, vLineWidth: () => .6, hLineColor: () => '#333', vLineColor: () => '#333', paddingTop: () => c, paddingBottom: () => c, paddingLeft: () => 6, paddingRight: () => 6 });

function resume(get, motive) {
  const rows = t => t.split('\n').filter(x => x.trim()).map(x => { const m = x.match(/^(\d{4})年(\d{1,2})月\s+(.*)$/); return m ? [T(m[1], { alignment: 'center' }), T(m[2], { alignment: 'center' }), T(m[3])] : ['', '', T(x)]; });
  const mid = t => ['', '', T(t, { alignment: 'center' })], head = t => [T('年', { alignment: 'center' }), T('月', { alignment: 'center' }), T(t, { alignment: 'center' })];
  const B = t => T(t, { bold: true, fontSize: 9.5 }), p = photo();
  const pic = p ? { image: p, width: 85, height: 113.4, alignment: 'center' } : { stack: [T('写真を貼る', { alignment: 'center', margin: [0, 42, 0, 2] }), T('縦40mm × 横30mm', { alignment: 'center', fontSize: 8 })] };
  return [
    { columns: [T('履　歴　書', { bold: true, fontSize: 18 }), T(get('date'), { alignment: 'right', margin: [0, 8, 0, 0] })], margin: [0, 0, 0, 6] },
    { columns: [
      { width: '*', table: { widths: [82, '*'], heights: [14, 30, 18, 34], body: [[B('ふりがな'), T(get('kana'))], [B('氏名'), T(get('name'), { fontSize: 16 })], [B('生年月日・性別'), T(get('birth'))], [B('現住所'), T(get('addr'))]] }, layout: line(4) },
      { width: 98, stack: [pic], margin: [8, 0, 0, 0] }], margin: [0, 0, 0, 6] },
    { table: { widths: [82, '*'], body: [[B('電話・メール'), T(get('contact'))]] }, layout: line(4), margin: [0, 0, 0, 10] },
    { table: { widths: [38, 24, '*'], headerRows: 1, dontBreakRows: true, body: [head('学歴・職歴'), mid('学　歴'), ...rows(get('edu')), mid('職　歴'), ...rows(get('work')), ['', '', T('以上', { alignment: 'right' })]] }, layout: line(3.6), margin: [0, 0, 0, 10] },
    { table: { widths: [38, 24, '*'], headerRows: 1, dontBreakRows: true, body: [head('免許・資格'), ...rows(get('lic'))] }, layout: line(3.6), margin: [0, 0, 0, 10] },
    { table: { widths: ['*'], dontBreakRows: true, body: [[{ stack: [{ ...B('志望の動機・アピールポイント'), margin: [0, 0, 0, 4] }, T(get(motive), { lineHeight: 1.35 })] }]] }, layout: line(6), margin: [0, 0, 0, 10] },
    { table: { widths: ['*'], dontBreakRows: true, body: [[T(get('family'), { lineHeight: 1.3 })], [{ stack: [{ ...B('本人希望記入欄'), margin: [0, 0, 0, 4] }, T(get('wish'), { lineHeight: 1.35 })] }]] }, layout: line(6) }];
}
function career(get, parts) {
  const out = [T('職務経歴書', { bold: true, fontSize: 18, alignment: 'center', margin: [0, 0, 0, 6] }), T(`${get('date')}　　氏名　${get('name')}`, { alignment: 'right', margin: [0, 0, 0, 10] })];
  for (const s of parts) {
    if (['date', 'name'].includes(s.id)) continue;
    if (s.id === 'headline') { out.push(T(s.text, { bold: true, fontSize: 13, margin: [0, 0, 0, 4] })); continue; }
    out.push({ stack: [T(s.label, { bold: true, fontSize: 12 }), { canvas: [{ type: 'line', x1: 0, y1: 3, x2: 487, y2: 3, lineWidth: .8, lineColor: '#333' }] }], margin: [0, 9, 0, 5], headlineLevel: 1 });
    for (const x of s.text.split('\n')) {
      const co = s.id === 'history' && /\d{4}年.*[～〜~]/.test(x), hd = co || (s.id === 'history' && /^(担当業務|取り組み)$/.test(x)) || (s.id === 'pr' && x && !/。$/.test(x));
      out.push(/^・/.test(x) ? { columns: [{ width: 11, text: '・' }, T(x.slice(1), { width: '*' })], margin: [0, 0, 0, 2.5] } : T(x || ' ', { bold: hd, fontSize: hd && !co ? 10 : 10.5, margin: [0, co ? 8 : hd ? 4 : 0, 0, 2.5], ...(hd ? { headlineLevel: 1 } : {}) }));
    }
  }
  return [...out, T('以上', { alignment: 'right', margin: [0, 6, 0, 0] })];
}
window.makePDF = async ({ kind, parts, motive }) => {
  await ready(); const get = i => parts.find(s => s.id === i)?.text || '';
  const def = { pageSize: 'A4', pageMargins: [54, 46, 54, 46], defaultStyle: { font: 'J', fontSize: 10.5, lineHeight: 1.2 }, info: { title: kind === 'career' ? '職務経歴書' : '履歴書' },
    pageBreakBefore: (n, after) => n.headlineLevel === 1 && !after.length,
    footer: kind === 'career' ? (p, n) => T(`${p} / ${n}`, { alignment: 'center', fontSize: 8.5, margin: [0, 14, 0, 0] }) : undefined,
    content: kind === 'career' ? career(get, parts) : resume(get, motive) };
  return new Promise((ok, ng) => { try { pdfMake.createPdf(def).getBlob(ok); } catch (e) { ng(e); } });
};

// 作ったPDFを、応募先ごとに端末の中へ残す（IndexedDB）。外には送らない
const KIND = { resume: '履歴書', career: '職務経歴書' }, esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let list = [], idb;
const base = () => idb ||= new Promise((ok, ng) => { const r = indexedDB.open('tenshoku-pdf', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { idb = null; ng(r.error); }; });
const run = async (mode, f) => { const d = await base(); return new Promise((ok, ng) => { const t = d.transaction('files', mode), q = f(t.objectStore('files')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ng(t.error); }); };
const jobs = () => window.jobList?.() || [], jobName = r => jobs().find(j => j.id === r.job)?.name || r.jobName || '';
const day = t => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日`; }, when = t => { const d = new Date(t); return `${day(t)} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const label = r => KIND[r.kind] + (r.kind === 'resume' ? (r.motive === 'motive_h' ? '（病院用）' : '（クリニック用）') : '');
async function reload() { try { list = (await run('readonly', s => s.getAll())).sort((a, b) => b.at - a.at); } catch (e) { console.error(e); list = []; } drawFiles(); window.pdfChanged?.(); }
const put = async r => { await run('readwrite', s => s.put(r)); await reload(); };
function drawFiles() {
  $('pf-n').textContent = list.length ? `（${list.length}件）` : '';
  const g = new Map(); for (const r of list) { const k = r.job || ''; g.has(k) ? g.get(k).push(r) : g.set(k, [r]); }
  const keys = [...g.keys()].sort((a, b) => !a - !b);
  $('pf-list').innerHTML = keys.length ? keys.map(k => `<div class="pf"><h3>${k ? esc(jobName(g.get(k)[0])) : '応募先を選んでいないもの'}</h3>${g.get(k).map(r => `<button data-pdf="${esc(r.id)}"><span>${label(r)}</span><span>${when(r.at)}</span></button>`).join('')}</div>`).join('') : '<p class="meta">まだありません。「PDFで保存」を押すと、応募先ごとにここへ残ります。</p>';
}
const toB64 = buf => new Promise((ok, ng) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = ng; f.readAsDataURL(new Blob([buf])); });
window.pdfs = {
  of: id => list.filter(r => r.job === id).map(r => ({ id: r.id, text: `${KIND[r.kind]} ${day(r.at)}` })),
  dump: async () => Promise.all((await run('readonly', s => s.getAll())).map(async ({ buf, ...r }) => ({ ...r, b64: await toB64(buf) }))),
  load: async a => { for (const { b64: t, ...r } of a) { if (typeof r.id !== 'string' || !KIND[r.kind] || !Number.isFinite(r.at) || typeof t !== 'string') continue; const buf = Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer; if (new TextDecoder('latin1').decode(buf.slice(0, 5)) !== '%PDF-') continue; await run('readwrite', s => s.put({ id: r.id, kind: r.kind, motive: String(r.motive || ''), job: String(r.job || ''), jobName: String(r.jobName || ''), at: r.at, hash: String(r.hash || ''), buf })); } await reload(); }
};
const hash = async x => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)))].map(v => v.toString(16).padStart(2, '0')).join('');

let url, now;
// PDFの画面を開く。r＝残してあるPDF
function show(r, title, left, kept) {
  now = kept ? r : null; const blob = new Blob([r.buf], { type: 'application/pdf' }), name = KIND[r.kind] + '.pdf';
  URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
  $('pdf-open').href = $('pdf-save').href = url;
  $('pdf-h').textContent = title; $('pdf-left').hidden = !left; $('pdf-left').textContent = left || '';
  const file = new File([blob], name, { type: 'application/pdf' }), can = !!navigator.canShare?.({ files: [file] });
  $('pdf-share').hidden = !can; $('pdf-share').onclick = () => navigator.share({ files: [file], title: name }).catch(() => {});
  $('pdf-job').innerHTML = '<option value="">選ばない</option>' + jobs().map(j => `<option value="${esc(j.id)}">${esc(j.name)}</option>`).join('') + (r.job && !jobs().some(j => j.id === r.job) ? `<option value="${esc(r.job)}">${esc(r.jobName)}</option>` : '');
  $('pdf-job').value = r.job; $('pdf-jobw').hidden = $('pdf-del').hidden = !kept; $('pdf-del').textContent = 'アプリから消す'; $('pdf-del').dataset.sure = '';
  note(r, kept); if (!$('pdf').open) $('pdf').showModal();
}
function note(r, kept) {
  const j = jobs().find(x => x.id === r.job), bad = j && r.kind === 'resume' && /^病院/.test(j.kind) !== (r.motive === 'motive_h');
  $('pdf-save').download = `${KIND[r.kind]}${r.job ? '_' + jobName(r).replace(/[\\/:*?"<>|\s]+/g, '') : ''}.pdf`;
  $('pdf-kept').textContent = !kept ? 'アプリの中には残せませんでした。「この端末に保存」を押して残してください。' : (r.job ? `「${jobName(r)}」のPDFとして、アプリの中に残しました。` : 'アプリの中に残しました。応募先を選ぶと、その医療機関のPDFとして整理します。') + (bad ? `志望動機は${r.motive === 'motive_h' ? '病院用' : 'クリニック用'}です。応募先に合っているか確かめてください。` : '');
}
const showPhoto = () => { const p = photo(); $('ph-img').hidden = $('ph-del').hidden = !p; if (p) $('ph-img').src = p; };
document.addEventListener('DOMContentLoaded', () => {
  showPhoto(); reload();
  document.addEventListener('click', e => { const b = e.target.closest('[data-pdf]'), r = b && list.find(v => v.id === b.dataset.pdf); if (r) show(r, `${label(r)} ${when(r.at)}`, '', true); });
  $('pdf-job').addEventListener('change', async e => {
    if (!now) return; const j = jobs().find(v => v.id === e.target.value), r = { ...now, job: j?.id || '', jobName: j?.name || '' };
    try { await put(r); now = r; note(r, true); } catch (x) { console.error(x); e.target.value = now.job; $('pdf-kept').textContent = '応募先を変えられませんでした。もう一度選んでください。'; }
  });
  $('pdf-del').addEventListener('click', async e => {
    if (!now) return; if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'もう一度押すと消えます'; return; }
    try { await run('readwrite', s => s.delete(now.id)); await reload(); $('pdf').close(); } catch (x) { console.error(x); $('pdf-kept').textContent = '消せませんでした。もう一度押してください。'; }
  });
  $('d-pdf').addEventListener('click', async () => {
    const b = $('d-pdf'), x = window.paperNow(); if (!x.parts.length) return;
    const left = x.parts.filter(s => !/^motive_/.test(s.id) || x.kind === 'career' || s.id === x.motive).filter(s => /【[^】]*】/.test(s.text)).map(s => s.label);
    b.disabled = true; b.textContent = '作っています…';
    try {
      const buf = await (await window.makePDF(x)).arrayBuffer(), motive = x.kind === 'career' ? '' : x.motive, j = jobs().find(v => v.id === x.job);
      const src = x.parts.filter(s => !/^motive_/.test(s.id) || s.id === motive).map(s => [s.id, s.text]);
      let r = { id: 'p' + Date.now() + Math.random().toString(36).slice(2, 6), kind: x.kind, motive, job: j?.id || '', jobName: j?.name || '', at: Date.now(), buf }, kept = true;
      try {
        r.hash = await hash(JSON.stringify([src, x.kind === 'resume' ? photo() : '']));
        const same = list.find(v => v.kind === r.kind && v.job === r.job && v.motive === r.motive && v.hash === r.hash);   // 中身が同じなら増やさない
        if (same) r = { ...r, id: same.id }; await put(r); navigator.storage?.persist?.().catch(() => {});
      } catch (e) { console.error(e); kept = false; }
      show(r, 'PDFができました' + (x.kind === 'career' ? '' : motive === 'motive_h' ? '（志望動機：病院用）' : '（志望動機：クリニック用）'), left.length ? `【　】の空欄が残っています：${[...new Set(left)].join('、')}。提出する前に直して、もう一度PDFにしてください。` : '', kept);
    } catch (e) { console.error(e); $('io-msg').textContent = 'PDFを作れませんでした。通信を確かめて、もう一度押してください。'; $('io-msg').scrollIntoView({ block: 'center' }); }
    b.disabled = false; b.textContent = 'PDFで保存';
  });
  $('pdf-close').addEventListener('click', () => $('pdf').close());
  $('ph-in').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {   // 縦4：横3に切り抜いて小さくする
      const im = await createImageBitmap(f), W = 600, H = 800, k = Math.max(W / im.width, H / im.height), c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
      localStorage.setItem(PK, c.toDataURL('image/jpeg', .9)); showPhoto();
    } catch { $('io-msg').textContent = '写真を読み込めませんでした。別の写真で試してください。'; }
    e.target.value = '';
  });
  $('ph-del').addEventListener('click', () => { localStorage.removeItem(PK); showPhoto(); });
});
}
