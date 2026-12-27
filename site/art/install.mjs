import { crab, icon } from '../draw.mjs';
const point = (x, y) => `<circle class="lit" cx="${x}" cy="${y}" r="3.6"/>`;
const flap = '<path class="flap" d="M70 48l7-10-19.9-9.3-7 10z"/>';

/** The pictures above the three systems (class "pic"), the icon in the copy button and the caret behind the command. */
export default function draw(w) {
  return {
    systems: [
      // A disk image, an arrow and a folder. The crab stands between the back and the front of the folder.
      `<path d="M8 66v11c0 4.4 13.4 8 30 8s30-3.6 30-8V66"/><ellipse cx="38" cy="66" rx="30" ry="8"/><path d="M80 60h16m-6-6 6 6-6 6"/>
       <g class="folder"><path d="M112 78V30a6 6 0 0 1 6-6h16l8 8h44a6 6 0 0 1 6 6v40"/>
       <g class="hop">${crab('mac').replace('<svg', '<svg x="122" y="7" width="64" height="64"')}</g>
       <rect x="112" y="54" width="80" height="31" rx="6"/></g>`,
      // An open box with a bar on its front, and the check that came out of it.
      `<path class="inside" d="M77 38h46l7 10H70z"/><path class="way seam" d="M100 38v10"/>${flap}<g transform="matrix(-1 0 0 1 200 0)">${flap}</g>
       <path class="run check" d="M88 20l9 9 16-18"/><path d="M70 48h60v30a6 6 0 0 1-6 6H76a6 6 0 0 1-6-6z"/><path class="pale" d="M82 69h36"/><path class="run bar" pathLength="1" d="M82 69h36"/>${point(118, 69)}`,
      // A window with a dashed edge: it is a preview.
      `<rect class="way pale frame" x="54" y="16" width="92" height="64" rx="6" pathLength="36" stroke-dasharray=".56 .44" stroke-dashoffset=".28"/><g class="window"><rect x="54" y="16" width="92" height="64" rx="6" pathLength="36" stroke-dasharray=".56 .44" stroke-dashoffset=".28"/><path d="M54 33h92M111 24.500h5M123 22h5v5h-5zM135 22l5 5m0-5l-5 5"/></g><path class="prompt" d="M67 46l6 6-6 6m11 0h8"/>
       <g class="way rings"><circle class="pale" cx="100" cy="48" r="26"/><path class="run ring" d="M100 22a26 26 0 1 1 0 52 26 26 0 1 1 0-52"/></g>${point(66, 24.5)}`
    ].map(lines => `<div class="pic" dir="ltr" aria-hidden="true"><svg viewBox="0 0 200 96" height="96">${lines}</svg></div>`),
    copy: icon('<g class="two"><rect width="13" height="13" x="8.5" y="8.5" rx="2.5"/><path d="M4.5 15.500a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/></g><path class="ok" pathLength="1" d="M4 12l5 5L20 6"/>', 15, 'currentColor', 2.2),
    caret: '<i class="car way"></i>'
  };
}
