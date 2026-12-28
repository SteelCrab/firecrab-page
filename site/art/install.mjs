import { crab, icon } from '../draw.mjs';
// A flap: a square in its own frame, which is its slanted edge 6.5,-9.5 and its side -18,-8.7 from the corner 110,52.
const flap = '<g transform="matrix(6.5 -9.5 -18 -8.7 110 52)"><path class="flap" d="M0 0h1v1H0z"/></g>';

/** One system: its logo at the left (centre x 34, foot at 84), the way of the jump, and the open box at the right
 * with the crab in it, between the back and the front of the box, and the kind of file on its front. */
const system = ([name, logo, size, kind]) => `<div class="pic" dir="ltr" aria-hidden="true"><svg viewBox="0 0 200 96" height="96">
  <path class="trail" d="M61 34C70 14 92 6 108 16"/>
  <g class="logo"><svg x="${34 - size / 2}" y="${84 - size}" width="${size}" height="${size}" viewBox="0 0 24 24"><use href="@sprite#${logo}"/></svg></g>
  <g class="box"><path class="inside" d="M116.5 42.5h59l6.5 9.5H110z"/>${flap}<g transform="matrix(-1 0 0 1 292 0)">${flap}</g><path class="way seam" d="M146 42.5V52"/>
  <g class="hop">${crab(name).replace('<svg', '<svg x="113" y="1" width="68" height="68"')}</g>
  <path d="M110 52h72v26a6 6 0 0 1-6 6h-60a6 6 0 0 1-6-6z"/><text x="146" y="72">${kind}</text></g></svg></div>`;

/** The pictures above the three systems (class "pic"), the icon in the copy button and the caret behind the command. */
export default function draw(w) {
  return {
    systems: [['mac', 'apple', 50, '.dmg'], ['linux', 'linux', 50, '.deb .rpm'], ['windows', 'windows', 42, '.msi']].map(system),
    copy: icon('<g class="two"><rect width="13" height="13" x="8.5" y="8.5" rx="2.5"/><path d="M4.5 15.500a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/></g><path class="ok" pathLength="1" d="M4 12l5 5L20 6"/>', 15, 'currentColor', 2.2),
    caret: '<i class="car way"></i>'
  };
}
