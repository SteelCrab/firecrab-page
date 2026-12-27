import { crab, logo } from '../draw.mjs';
export default function draw(w) {
  const vm = (l, n, x = '', line = '') => `<div class="vm">${x}<h3>${logo(l, 18, l === 'alpine' ? '#4aa3d1' : 0)}${n}<b class="dot on"></b>${line ? '' : '<i class="way"></i>'}</h3>
    <ul>${line}<li>${w.app}</li><li>${w.sys}</li><li>${w.kernel}</li></ul></div>`;
  return `<div class="pc"><b>${w.mine}</b>
    <div class="boxes">
    ${vm('ubuntu', 'dev')}
    ${crab('c2')}
    ${vm('fedora', 'test', `<p class="ok2">${w.again}</p><p class="bad way">${w.broken}</p>`, `<li class="cmd way"><span>rm -rf /*</span><i class="car"></i></li>`)}
    ${vm('alpine', 'web')}</div></div>`;
}
