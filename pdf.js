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

let url;
const showPhoto = () => { const p = photo(); $('ph-img').hidden = $('ph-del').hidden = !p; if (p) $('ph-img').src = p; };
document.addEventListener('DOMContentLoaded', () => {
  showPhoto();
  $('d-pdf').addEventListener('click', async () => {
    const b = $('d-pdf'), x = window.paperNow(); if (!x.parts.length) return;
    const left = x.parts.filter(s => !/^motive_/.test(s.id) || x.kind === 'career' || s.id === x.motive).filter(s => /【[^】]*】/.test(s.text)).map(s => s.label);
    b.disabled = true; b.textContent = '作っています…';
    try {
      const blob = await window.makePDF(x), name = x.kind === 'career' ? '職務経歴書.pdf' : '履歴書.pdf';
      URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
      $('pdf-open').href = url; $('pdf-save').href = url; $('pdf-save').download = name;
      $('pdf-h').textContent = 'PDFができました' + (x.kind === 'career' ? '' : x.motive === 'motive_h' ? '（志望動機：病院用）' : '（志望動機：クリニック用）'); $('pdf-left').hidden = !left.length; $('pdf-left').textContent = left.length ? `【　】の空欄が残っています：${[...new Set(left)].join('、')}。提出する前に直して、もう一度PDFにしてください。` : '';
      const file = new File([blob], name, { type: 'application/pdf' }), can = !!navigator.canShare?.({ files: [file] });
      $('pdf-share').hidden = !can; $('pdf-share').onclick = () => navigator.share({ files: [file], title: name }).catch(() => {});
      $('pdf').showModal();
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
