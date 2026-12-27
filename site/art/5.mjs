import { logo, bar, L3, tab, icon } from '../draw.mjs';
// From the row of web to the browser: flat, and for the phone round the window. The second pair is the request that runs along it.
const LINES = ['M346 179H414', 'M570 160h20a14 14 0 0 1 14 14v341a14 14 0 0 1-14 14h-60'].map(d => `<path pathLength="1" d="${d}"/>`).join('');
export default function draw(w) {
  return `<div class="win abs services">${bar(L3, tab())}<div style="padding:16px 18px;font-weight:600">${w.ct}</div>${[['nginx', 'web', 'nginx 1.27', ':8080'], ['postgresql', 'db', 'postgres 17', ':5432'], ['redis', 'cache', 'redis 7', '']].map(([l, n, v, port]) => `<div class="row">
    <span class="lg">${logo(l, 30, 'var(--edge)')}${port && `<span class="lit">${logo(l, 30)}</span>`}</span><span><b>${n}</b><small>${v}</small></span>
    <span class="port">${port}</span>
    <span class="sw ${port && 'on'}"><i></i></span></div>`).join('')}</div>
 <div class="win abs store">${bar(L3, `<span class="nw" style="font:500 12.5px var(--mono)">localhost:8080</span>`)}<div class="shop">${icon('package', 52, 'currentColor', 1.5)}<p>${w.shop}</p><span class="btn" style="min-height:36px;font-size:14px">${w.open}</span></div></div>
 <svg class="abs cable"><g>${LINES}</g><g class="way">${LINES}</g></svg>`;
}
