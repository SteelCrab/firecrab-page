import { icon, bar, L3, tab } from '../draw.mjs';
const UP = '<path d="M12 19V5M6 11l6-6 6 6"/>',
  USER = '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  LOGIN = '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 16l4-4-4-4M13 12H3"/>';
export default function draw(w) {
  return `<div class="win abs" style="inset:10px 0 14px">${bar(L3, tab())}<div class="chat">
    <p class="say">${w.ask}</p>${w.did.map((d, i) => `<p class="st"><i class="way"></i>${icon(['file-text', 'pencil', 'list-checks'][i], 17)}${d}</p>`).join('')}
    <div class="qu"><i class="way"></i><p>${w.ques}</p><div><span>${w.yes}<b>${icon('check', 12, '#fff', 4)}</b></span><span>${w.no}</span></div><b class="send way">${icon(UP, 16, 'var(--bg)', 2.6)}</b></div></div>
 <div class="scr">
    <div style="position:relative">
    <div class="page">
    <p class="u">localhost:3000</p>
    <div class="form way">
    <p class="fd">${icon(USER, 15)}<span>me@example.com</span></p>
    <p class="fd">${icon('key-round', 15)}<span>••••••••</span></p>
    <p class="fd">${icon(LOGIN, 18, 'var(--bg)', 2.2)}</p></div>
    <div class="done abs" style="inset:28px 0 0;display:grid;place-content:center;justify-items:center;gap:14px;font-weight:600;font-size:15px;text-align:center;padding:0 14px"><span style="width:52px;height:52px;border-radius:26px;background:var(--on);display:grid;place-items:center">${icon('check', 28, '#fff', 2.6)}</span><p>${w.ok}</p></div></div>
    <div class="ring"></div></div>
    <p class="held" style="color:#f1efe8;font-size:14px;margin-top:20px;display:flex;gap:9px;align-items:center"><b class="dot" style="background:#ff5b48"></b>${w.agent}</p></div></div>`;
}
