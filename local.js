// 入力した内容と書類は、この端末のブラウザーの中だけに保存する。外には送らない
{
const K = 'tenshoku-note', $ = i => document.getElementById(i);
let S = {}; try { S = JSON.parse(localStorage.getItem(K) || '{}'); } catch {}
const subs = [], put = () => { localStorage.setItem(K, JSON.stringify(S)); };
let remote = {};   // data/ にある、毎日の確認結果と新着
const load = Promise.all(['updates', 'auto'].map(f => fetch(`data/${f}.json?d=${Math.floor(Date.now() / 6e5)}`).then(r => r.ok ? r.json() : {}).catch(() => ({})))).then(([u, a]) => { for (const k in u) remote['updates/' + k] = u[k]; for (const k in a) remote['jobs/' + k] = a[k]; });
const all = () => ({ ...remote, ...S });
const D = p => ({ id: p.split('/')[1], exists: !!all()[p], data: () => all()[p] });
const under = c => Object.keys(all()).filter(k => k.startsWith(c + '/') && all()[k]).map(D);
const fire = p => subs.forEach(([q, f]) => { if (p === q) f(D(q)); else if (p.startsWith(q + '/')) f({ docs: under(q) }); });
const db = {
  doc: p => ({ set: async v => { const old = S[p]; S[p] = JSON.parse(JSON.stringify(v)); try { put(); } catch (e) { S[p] = old; throw e; } fire(p); },
    delete: async () => { if (remote[p]) S[p] = null; else delete S[p]; put(); fire(p); }, onSnapshot: f => { subs.push([p, f]); load.then(() => f(D(p))); } }),
  collection: c => ({ onSnapshot: f => { subs.push([c, f]); load.then(() => f({ docs: under(c) })); } })
};
const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };

// AIへのお願い：文章をコピーして自分のAIに貼り、返事を貼り戻す
const nl = t => { let q = false, r = ''; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '\\' && q) { r += c + (t[++i] ?? ''); continue; } if (c === '"') q = !q; r += q && c === '\n' ? '\\n' : q && c === '\r' ? '' : c; } return r; };   // 文章の中の改行を直す
const read = t => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) return null; const x = t.slice(a, b + 1); for (const y of [x, x.replace(/[“”]/g, '"')].flatMap(y => [y, nl(y)])) try { return JSON.parse(y); } catch {} return null; };
const sample = { json: prompt => new Promise(ok => {
  const d = $('ai'), out = $('ai-back'); out.value = ''; $('ai-raw').hidden = true; $('ai-err').textContent = ''; $('ai-text').value = prompt; d.showModal();
  const end = v => { d.onclose = d.oncancel = null; if (d.open) d.close(); ok(v); };
  const stop = () => end({ stopped: true, changes: [] });
  d.onclose = d.oncancel = stop; $('ai-no').onclick = stop;
  $('ai-copy').onclick = () => navigator.clipboard.writeText(prompt).then(() => { $('ai-copy').textContent = 'コピーしました'; setTimeout(() => $('ai-copy').textContent = 'お願いの文章をコピー', 2500); }, () => { $('ai-text').hidden = false; $('ai-text').select(); $('ai-err').textContent = '下の文章を長押しして、コピーしてください。'; });
  $('ai-ok').onclick = () => { const r = read(out.value); if (r && Array.isArray(r.changes)) { end(r); return; }
    const t = out.value.trim(), can = location.hash === '#resume' && t && !/[{}]/.test(t); $('ai-raw').hidden = !can;
    $('ai-err').textContent = !t ? 'AIの返事を貼り付けてください。' : can ? '貼り付けた文章が志望動機だけなら、下のボタンでそのまま入れられます。前置きがあれば、先に消してください。' : '返事を読み取れませんでした。AIの返事を、最初の { から最後の } まで全部貼り付けてください。'; };
  $('ai-raw').onclick = () => end({ reply: '貼り付けた文章を、志望動機に入れました。', changes: [{ id: $('d-kind').value, text: out.value.trim() }] });
}) };
window.claude = { use: async n => n === 'db' ? db : n === 'sample' ? sample : n === 'downloads' ? { save: async o => save(o.data, o.filename) } : null };

document.addEventListener('DOMContentLoaded', () => {
  const say = m => { $('io-msg').textContent = m; };
  $('io-in').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const x = JSON.parse(await f.text()), good = Object.entries(x).filter(([k, v]) => /^(marks|jobs|settings|docs)\/[\w-]+$/.test(k) && (v === null || typeof v === 'object'));
      const pd = Array.isArray(x.pdfs) ? x.pdfs : []; if (!good.length && !pd.length) throw 0;
      for (const [k, v] of good) if (k.startsWith('docs/') && !(Array.isArray(v?.sections) && v.sections.every(s => typeof s.id === 'string' && typeof s.text === 'string'))) throw 0;
      if (good.some(([k]) => S[k]) && !confirm('この端末に保存した同じ項目を、読み込むデータで置き換えます。よろしいですか？')) { e.target.value = ''; return; }
      if (pd.length) await window.pdfs.load(pd); for (const [k, v] of good) S[k] = v; put(); location.reload();
    } catch { say('読み込めませんでした。「書類データ.json」か、このアプリで保存した控えを選んでください。'); }
    e.target.value = '';
  });
  $('io-out').addEventListener('click', async () => { let pd; try { pd = await window.pdfs.dump(); } catch (e) { console.error(e); } save(new Blob([JSON.stringify(pd?.length ? { ...S, pdfs: pd } : S)], { type: 'application/json' }), `転職ノートの控え_${new Date().toLocaleDateString('sv')}.json`); say((pd ? '控えを保存しました。' : '控えを保存しました。ただし、作ったPDFは入れられませんでした。') + '個人情報が入っているので、人に渡さないでください。'); });
});
}
