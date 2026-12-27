import { logo, MAC, bar, L3, wc, cls, icon, wall } from '../draw.mjs';
export default function draw(w) {
  const WIN = wall('w2', '#cfe5fb', '#7fb4ec', '<path d="M800 1000C420 900 380 520 640 330c-40 260 60 420 200 480z" fill="#2f74d0"/><path d="M800 1000C700 700 720 380 960 180c60 260 20 520-60 700z" fill="#4b90e6"/><path d="M800 1000c60-320 240-560 520-600-60 280-220 500-440 580z" fill="#1f57ae"/>');
  const LIN = wall('w3', '#4a2350', '#1f1029', '<path d="M0 640 420 330l300 260 360-340 520 420v230H0z" fill="#7a2f5a"/><path d="M0 780l380-250 340 210 420-300 460 330v130H0z" fill="#c4503f" opacity=".75"/>');
  // What each system has at the edge of its screen. The dark tile is the terminal.
  const edge = html => `<svg viewBox="0 0 480 270" aria-hidden="true">${html}</svg>`;
  const tile = (x, y, s, fill, name = '') => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s / 4}" fill="${fill}"${name}/>`;
  const terminal = ' class="tile"';
  const DOCK = edge('<rect x="169" y="236" width="90" height="27" rx="8.500" fill="#fff" opacity=".45"/>' + tile(176, 242, 15, '#2f7de0') + tile(196, 242, 15, '#24231e', terminal) + tile(216, 242, 15, '#fff') + tile(236, 242, 15, '#f9dcc3'));
  const TASKS = edge('<path d="M0 246h480v24H0z" fill="#fff" opacity=".72"/><path d="M181 252h5.500v5.500H181zm6.500 0h5.500v5.500h-5.500zM181 258.500h5.500v5.500H181zm6.500 0h5.500v5.500h-5.500z" fill="#1f6fd0"/>' + tile(200, 252, 12, '#24231e', terminal) + tile(219, 252, 12, '#8fb8e4') + tile(238, 252, 12, '#8fb8e4'));
  const TOP = edge('<path d="M0 0h480v17H0z" fill="#14091b" opacity=".7"/><rect x="119" y="6" width="19" height="5" rx="2.500" fill="#fff" class="tile"/><circle cx="145" cy="8.500" r="2.500" fill="#fff" opacity=".45"/><circle cx="153" cy="8.500" r="2.500" fill="#fff" opacity=".45"/>');
  const desk = (bg, b, n, s) => `<div>
    <div class="desk">${bg}<div class="win">${b}<div class="term">${logo('ubuntu', 30)}<div><p>dev:~$ <span class="same">uname -s</span><i class="car way"></i></p><p>Linux</p><p>dev:~$ <i class="car"></i></p></div></div></div></div>
    <p class="dn">${n}<small>${s}</small></p></div>`;
  return `<div class="desks">${desk(MAC('w1') + DOCK, bar(L3, '<span style="margin:auto;padding-right:39px">dev</span>'), 'macOS', '&nbsp;')}${desk(WIN + TASKS, bar(`<span style="margin:0">dev</span><span class="wc">${wc(10)}</span>`), 'Windows', w.preview)}${desk(LIN + TOP, bar(`<span style="margin:0">dev</span><span class="wc">${icon(cls, 10, 'currentColor', 2.2)}</span>`), 'Linux', w.preview)}</div>`;
}
