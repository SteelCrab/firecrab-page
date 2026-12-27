import { logo, bar, L3 } from '../draw.mjs';
export default function draw(w) {
  const dot = '<b class="dot on"></b>';
  // test is the one that is switched on. It has the same class in all three faces.
  const list = put => [['ubuntu', 'dev'], ['fedora', 'test'], ['alpine', 'web']].map(([l, n], i) => put(l, n, i === 1 ? ' now' : '')).join('');
  return `<p class="tag" style="left:0;top:0">${w.faces[0]}</p>
    <div class="win face" style="left:0;top:28px;width:316px">${bar(L3, '<span>Firecrab</span>')}${list((l, n, now) => `<div class="l1"><span class="slot${now}">${logo(l, 17)}${n}${dot}</span></div>`)}</div>
    <p class="tag" style="left:348px;top:100px">${w.faces[1]}</p>
    <div class="win face" style="left:348px;right:0;top:128px"><div class="term" style="padding:22px 16px 14px;font-size:14px;line-height:1.75">
      <div class="tuib"><i class="abs here" style="left:14px;right:14px;top:calc(1.75em + 14px);height:calc(1.75em + 2px);background:#3b392f;border-radius:3px"></i><b>Firecrab</b>${list((l, n, now) => `<p class="${now}">${n}<span>${dot}<i>${w.on}</i><i class="way">${w.off}</i></span></p>`)}</div>
      <p class="tm" style="padding:10px 4px 0;font-size:12.5px"><i class="keys">↑ ↓<b class="way">↓</b></i> &nbsp;Enter &nbsp;t &nbsp;?</p></div></div>
    <p class="tag" style="left:0;top:226px">${w.faces[2]}</p>
    <div class="win face" style="left:0;top:254px;width:316px">${bar(L3, '<span style="flex:1;margin-right:54px;height:26px;background:var(--pane);border-radius:7px;font:500 12px/26px var(--mono);text-align:center">localhost:7070</span>')}<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:14px">${list((l, n, now) => `<div class="tl${now}" style="height:78px;display:grid;place-content:center;justify-items:center;gap:7px;font-size:14px"><span style="display:flex;gap:7px;align-items:center">${logo(l, 20)}${dot}</span>${n}</div>`)}</div></div>`;
}
