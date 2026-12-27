import { icon, logo, crab } from '../draw.mjs';
const app = '<rect x="2.500" y="4" width="19" height="16" rx="2.500"/><path d="M2.500 9h19M6 6.500h.01M9 6.500h.01"/>';
export default function draw(w) {
  const things = ['image', 'file-text', 'key-round'].map((k, i) => `<p class="fi"><span class="gi">${icon(k, 24)}</span><span>${w.files[i]}</span></p>`).join('');
  const inside = ['terminal', 'container', app].map(k => `<span>${icon(k, 24)}</span>`).join('');
  // One way from the sandbox to each file. All three end at the wall. The sandbox lies over their start, the wall over their end.
  const reach = [0, 1, 2].map(i => `<i class="reach" style="top:${118 + 86 * i}px"></i>`).join('');
  return `<div class="pc" style="inset:20px 24px 24px"><b>${w.mine}</b>
    <div class="abs" style="left:24px;top:94px;display:grid;gap:34px">${things}</div>${reach}
    <div class="vm abs" style="right:24px;top:62px;width:240px;padding:20px 20px 22px;display:grid;gap:12px">
      <h3 style="height:24px;margin-bottom:6px">${logo('ubuntu', 20)}dev<small class="tm" style="margin-left:auto;font-weight:400;font-size:13px">${w.box}</small></h3>${inside}</div>
    <i class="abs fence"></i></div>
    <div class="abs" style="right:150px;top:22px;width:76px;height:76px">${crab('b')}</div>`;
}
