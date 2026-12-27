import symbols from './symbols.json' with { type: 'json' };
const {
  icons: FI,
  crab: FC
} = symbols;
export const COL = {
  ubuntu: '#e95420',
  debian: '#d70a53',
  fedora: '#3c6eb4',
  rocky: '#10b981',
  alpine: '#0d597f',
  almalinux: 'var(--ink)',
  opensuse: '#73ba25',
  nginx: '#009639',
  postgresql: '#4169e1',
  redis: '#ff4438',
  mysql: '#4479a1',
  mariadb: '#8a6a4f',
  mongodb: '#47a248'
};
export const logo = (n, s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c || COL[n] || 'currentColor'}" aria-hidden="true"><use href="@sprite#${n}"/></svg>`;
export const icon = (n, s = 18, c = 'currentColor', k = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${k}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FI[n] || n}</svg>`;
const flip = 'transform="matrix(1 0 0 -1 0 1254)"',
  pa = (f, d) => `<path fill="${f}" d="${d}"/>`;
// The parts of the crab, for the sprite: a page shows it several times.
export const crabParts = Object.entries({
  crab: pa('#ec2323', FC.base),
  claw: pa('#f33f2f', FC.top[0]) + pa('#fb8070', FC.shine[0]),
  face: pa('#f33f2f', FC.top[1]) + pa('#fb8070', FC.shine[1]) + pa('#fb8070', FC.shine[2]),
  eyes: FC.eyes.map(d => pa('#171615', d)).join('')
}).map(([id, paths]) => `<g id="${id}" ${flip}>${paths}</g>`).join('');
/** The red crab. .claw and .eyes can move: a claw lifts with rotate up to 12deg around 40% 55%. The body reaches a little under the arm, else a gap opens there. */
export const crab = id => `<svg class="crab" viewBox="30 38 1208 1208" aria-hidden="true"><defs><clipPath id="${id}a"><path d="M-50-50H430V418L284 566 340 650 260 690 215 650-50 650z"/></clipPath><clipPath id="${id}r"><path d="M430-50V418L284 566 270 545 232 545 196 640-50 640V1350H1350V-50z"/></clipPath></defs><use clip-path="url(#${id}r)" href="@sprite#crab"/><g class="claw"><use clip-path="url(#${id}a)" href="@sprite#crab"/><use href="@sprite#claw"/></g><use href="@sprite#face"/><use class="eyes" href="@sprite#eyes"/></svg>`;
export const bar = (html = '<i></i><i></i><i></i>', x = '') => `<div class="bar">${html}${x}</div>`,
  L3 = '<i></i><i></i><i></i>';
export const tab = (l = 'ubuntu', n = 'dev', on = 1) => `<span class="tab">${logo(l, 14)}${n}<b class="dot ${on ? 'on' : ''}"></b></span>`;
export const wall = (id, a, b, s) => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="1600" height="900" fill="url(#${id})"/>${s}</svg>`;
export const MAC = id => wall(id, '#f6d3b3', '#f0a27c', '<circle cx="1180" cy="300" r="120" fill="#fbe6cf"/><path d="M0 560C300 440 560 520 840 600s520 60 760-60v360H0z" fill="#d97a5c"/><path d="M0 700c360-120 700-40 980 20s420 20 620-60v240H0z" fill="#a94f45"/>');
export const min = '<path d="M5 12h14"/>',
  max = '<path d="M5 5h14v14H5z"/>',
  cls = '<path d="M6 6l12 12M18 6L6 18"/>',
  wc = (z = 11) => [min, max, cls].map(p => icon(p, z, 'currentColor', 2.2)).join('');
export const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>';
