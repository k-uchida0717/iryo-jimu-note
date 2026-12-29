// 画面の絵。どれも簡単な図形だけで描く（色は index.html の変数に合わせる）
{
const B = 'var(--main)', C = 'var(--hot)', W = 'var(--paper)', H = '#1c2136', S = '#f6bfa0', D = 'var(--shade)';
// 人物。x,y は首の付け根
const man = (x, y, k, cloth, hair, inner = W) => `<g transform="translate(${x} ${y}) scale(${k})">
${hair === 'bob' ? `<path d="M-21-34C-23-68 23-68 21-34L22-8C12-2-12-2-22-8Z" fill="${H}"/>` : `<path d="M-17-34C-20-64 20-64 17-34L15-24H-15Z" fill="${H}"/>`}
<path d="M-46 84C-46 20-34 4-10 0H10C34 4 46 20 46 84Z" fill="${cloth}"/><path d="M-11 0L0 24L11 0Z" fill="${inner}"/><path d="M-7-16H7V2C4 8-4 8-7 2Z" fill="#eaa987"/>
<path d="M-14-36C-14-52 14-52 14-36V-26C14-14 6-9 0-9S-14-14-14-26Z" fill="${S}"/>
<path d="${hair === 'bob' ? 'M-16-28C-17-56 17-56 16-28C12-34 8-38 2-42C-4-36-10-33-16-28Z' : 'M-15-33C-17-56 17-56 15-33C10-40 0-42-7-41C-10-39-13-37-15-33Z'}" fill="${H}"/></g>`;
const cross = (x, y, r, f) => `<path d="M${x - r / 3} ${y - r}h${r * 2 / 3}v${r * 2 / 3}h${r * 2 / 3}v${r * 2 / 3}h${-r * 2 / 3}v${r * 2 / 3}h${-r * 2 / 3}v${-r * 2 / 3}h${-r * 2 / 3}v${-r * 2 / 3}h${r * 2 / 3}z" fill="${f}"/>`;
const line = (x, y, w, f = D, h = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
const plant = (x, y) => `<path d="M${x} ${y}C${x - 4} ${y - 30} ${x - 26} ${y - 34} ${x - 28} ${y - 54}C${x - 8} ${y - 52} ${x + 2} ${y - 34} ${x} ${y}ZM${x} ${y}C${x - 2} ${y - 36} ${x + 8} ${y - 62} ${x + 24} ${y - 72}C${x + 30} ${y - 44} ${x + 18} ${y - 22} ${x} ${y}Z" fill="${B}"/><path d="M${x - 16} ${y - 4}h32l-5 34h-22z" fill="${W}"/>`;
const ART = {
  // 受付
  list: `<circle cx="78" cy="42" r="21" fill="${W}"/><path d="M78 30V42L87 47" fill="none" stroke="${H}" stroke-width="3" stroke-linecap="round"/>
${man(196, 76, 1, B, 'bob')}<path d="M88 134H1400V200H88Z" fill="${W}"/><path d="M76 126H1400V137H76Z" fill="${H}"/>${cross(222, 169, 17, C)}
<path d="M262 74h70a5 5 0 0 1 5 5v36a5 5 0 0 1-5 5h-70a5 5 0 0 1-5-5v-36a5 5 0 0 1 5-5z" fill="${H}"/><path d="M291 118h12v8h-12z" fill="${H}"/>
<path d="M112 121h44v5h-44zM116 116h40v5h-40z" fill="${C}"/><path d="M116 116h40v5h-40z" fill="${W}"/>${plant(42, 170)}`,
  // 医院の大きさくらべ
  compare: `<circle cx="70" cy="58" r="24" fill="${C}"/><path d="M34 128h78v72h-78z" fill="${W}"/><path d="M28 120h90v10h-90z" fill="${H}"/><path d="M62 160h22v40h-22z" fill="${B}"/>${cross(73, 144, 8, C)}
<path d="M132 84h92v116h-92z" fill="${B}"/><path d="M146 100h18v16h-18zM192 100h18v16h-18zM146 130h18v16h-18zM192 130h18v16h-18z" fill="${W}"/><path d="M166 160h24v40h-24z" fill="${H}"/>${cross(178, 108, 9, W)}
<path d="M244 36h96v164h-96z" fill="${W}"/><path d="M314 36h26v164h-26z" fill="${D}"/><path d="M258 82h16v14h-16zM286 82h16v14h-16zM258 110h16v14h-16zM286 110h16v14h-16zM258 138h16v14h-16zM286 138h16v14h-16z" fill="${B}"/><path d="M268 168h24v32h-24z" fill="${H}"/>${cross(280, 58, 12, C)}`,
  // 履歴書とペン
  resume: `<g transform="rotate(-5 180 120)"><path d="M112 26h150v190h-150z" fill="${D}"/><path d="M102 18h150v190h-150z" fill="${W}"/><clipPath id="ph1"><path d="M196 34h42v54h-42z"/></clipPath><path d="M196 34h42v54h-42z" fill="var(--field)"/><g clip-path="url(#ph1)">${man(217, 74, .56, B, 'bob')}</g>
${line(118, 36, 54, H, 8)}${line(118, 56, 64)}${line(118, 70, 48)}${line(118, 84, 60)}<path d="M118 106h120M118 126h120M118 146h120M118 166h120M118 186h120M150 106v90" stroke="${D}" stroke-width="2" fill="none"/>${line(158, 113, 54)}${line(158, 133, 68)}${line(158, 153, 44)}</g>
<g transform="rotate(32 286 116)"><path d="M277 28h20v112h-20z" fill="${B}"/><path d="M277 28h20v18h-20z" fill="${H}"/><path d="M277 140h20l-10 28z" fill="${S}"/><path d="M283 157h8l-4 11z" fill="${H}"/></g>`,
  // 職務経歴書のバインダー
  career: `<path d="M74 52h70l12 16h120v140h-202z" fill="${B}"/><path d="M118 22h146v190h-146z" fill="${D}"/><path d="M108 16h146v190h-146z" fill="${W}"/><path d="M156 8h50v18h-50z" fill="${H}"/>
<path d="M134 62v124" stroke="${D}" stroke-width="3"/><circle cx="134" cy="62" r="8" fill="${C}"/><circle cx="134" cy="108" r="8" fill="${B}"/><circle cx="134" cy="154" r="8" fill="${B}"/>${line(154, 54, 56, H, 7)}${line(154, 68, 82)}${line(154, 100, 66, H, 7)}${line(154, 114, 76)}${line(154, 146, 48, H, 7)}${line(154, 160, 82)}
<circle cx="284" cy="146" r="34" fill="${C}"/><path d="M269 147l11 11l20-23" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  // 面接
  interview: `<path d="M66 12h66a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12h-30l-14 13v-13h-22a12 12 0 0 1-12-12v-18a12 12 0 0 1 12-12z" fill="${W}"/>${line(70, 24, 56)}${line(70, 37, 36)}
<path d="M196 24h50a11 11 0 0 1 11 11v14a11 11 0 0 1-11 11h-6v12l-13-12h-31a11 11 0 0 1-11-11v-14a11 11 0 0 1 11-11z" fill="${C}"/><circle cx="206" cy="42" r="4" fill="#fff"/><circle cx="221" cy="42" r="4" fill="#fff"/><circle cx="236" cy="42" r="4" fill="#fff"/>
${man(82, 124, .95, W, 'short', B)}${man(286, 120, .98, B, 'bob')}<path d="M20 164H346V175H20Z" fill="${H}"/><path d="M36 175h12v25h-12zM318 175h12v25h-12z" fill="${H}"/><path d="M146 158h52l6 6h-64z" fill="${W}"/><path d="M222 148h16v12a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="${W}"/>`
};
window.art = k => `<svg viewBox="0 0 360 200" aria-hidden="true">${ART[k]}</svg>`;
document.querySelectorAll('[data-art]').forEach(e => e.innerHTML = art(e.dataset.art));
}
