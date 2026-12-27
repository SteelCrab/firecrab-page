import { COL, icon, logo } from '../draw.mjs';
export default function draw(w) {
  const DB = [['postgresql', 'PostgreSQL', '17'], ['mysql', 'MySQL', '9'], ['mariadb', 'MariaDB', '11'], ['redis', 'Redis', '7'], ['mongodb', 'MongoDB', '8']];
  // What the list shows before a word is typed.
  const LINUX = [['ubuntu', 'Ubuntu', '26.04'], ['debian', 'Debian', '13'], ['fedora', 'Fedora', '44'], ['alpine', 'Alpine', '3.24'], ['rocky', 'Rocky Linux', '9']];
  // Two logos are only thin blue lines. With some ink in them they are seen in both themes.
  const colour = l => l === 'alpine' ? 'var(--alpine)' : /sql/.test(l) && `color-mix(in srgb,${COL[l]} 70%,var(--ink))`;
  const rows = (list, first = '') => list.map(([l, n, v], i) => `<div class="res ${i ? '' : first}">${logo(l, 24, colour(l))}${n}<small>${v}</small></div>`).join('');
  return `<div class="win abs" style="inset:16px 40px auto 0;padding:16px">
    <div class="find">${icon('search', 19)}<span class="typed">${w.q}</span><i class="car way"></i></div>
    <div class="before way">${rows(LINUX)}</div>
    <p class="found">${w.found}</p>
 ${rows(DB, 'sel')}</div>
 <div class="win abs nw plan"><div class="set">${w.defaults.split(' · ').map((value, i) => `<span>${i ? ' · ' : ''}${value}</span>`).join('')}</div>
    <div class="run"><div class="btn way"><span>${w.make}</span></div><div class="live"><b class="dot on"></b><span>${w.on}</span></div></div><i class="line way"></i></div>`;
}
