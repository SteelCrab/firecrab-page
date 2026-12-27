import { icon, logo, MAC, bar, L3, tab, min, max, cls, crab } from '../draw.mjs';
// The way of the brush in the drawing of 132 x 132: up and down the big claw, three times over the body with its legs, the small claw.
// As a broad line it covers the whole crab, so the last picture misses nothing. The straight lines at the end are the dabs of the two eyes.
const WAY = 'M24 26C6 34 8 54 22 57C36 58 40 42 36 29C36 46 22 58 34 60C50 47 74 46 85 61C90 78 60 78 16 77C2 84 14 95 28 94C50 94 70 99 86 101C102 103 94 85 108 83L118 82 86 77 74 65 84 75 65 71 55 61 67 73';
const TOOL = '<path d="m11 10 3 3M6.500 21A3.500 3.500 0 1 0 3 17.500a2.600 2.600 0 0 1-.700 1.800A1 1 0 0 0 3 21zM10 17 21.400 5.600a1 1 0 0 0-3-3L7 14"/>';
const buttons = (back, ink) => `<span class="ctl">${[min, max, cls].map(p => `<i style="background:${back}">${icon(p, 10, ink, 2.4)}</i>`).join('')}</span>`;
export default function draw(w) {
  const APPS = [['file-text', '#e95420'], ['gimp', '#5c5543'], ['calc', '#3d7bd9'], ['libreoffice', '#18a303']],
    calc = '<path d="M4 7h6M7 4v6M14 7h6M4.900 14.900l4.200 4.200M9.100 14.900l-4.200 4.200M14 15.500h6M14 18.500h6"/>';
  return `<div class="wall">${MAC('w4')}<div class="win" style="left:12px;top:42px;width:288px">${bar(L3, tab())}<div style="padding:14px 14px 0;font-weight:600;font-size:15px">${w.apps}</div>
    <div class="agrid">${APPS.map(([n, c], i) => `<div class="tl ag"><span class="ai" style="background:${c}">${n === 'calc' ? icon(calc, 22, '#fff', 2) : n === 'file-text' ? icon(n, 22, '#fff') : logo(n, 24, '#fff')}</span>${w.appn[i]}</div>`).join('')}</div></div>
 <div class="win editor" style="right:12px;top:24px;width:292px">
    <div class="bar" style="justify-content:center;background:var(--pane);color:var(--ink)">hello.txt${buttons('var(--soft)', 'var(--ink)')}</div>
    <div dir="auto" style="height:150px;padding:16px 18px;font:400 15px var(--mono)"><span class="text">${w.hello}</span><i class="car way"></i></div></div>
 <div class="win gimp" style="right:24px;bottom:22px;width:300px;background:#55534d">
    <div class="bar" style="justify-content:center;background:#3a3935;color:#eee">crab.xcf – GIMP${buttons('#55534d', '#eee')}</div>
    <div style="display:flex;height:166px">
    <div class="tools">${[TOOL, 'mouse-pointer-2', 'image', 'maximize-2'].map(k => `<b>${icon(k, 20)}</b>`).join('')}</div>
    <div style="flex:1;display:grid;place-items:center">
    <div class="cv" style="background:#fff;width:200px;height:132px;display:grid;place-items:center"><svg viewBox="0 0 132 132"><mask id="gb"><path d="${WAY}" pathLength="1" stroke-dasharray="1 2" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/></mask><g mask="url(#gb)">${crab('g')}</g></svg></div></div></div></div>
 <svg class="way pointer brush" width="72" height="72"><g transform="translate(36 36)rotate(45)"><path d="M0 0C3-5 9-5.500 13-3.500v7C9 5.500 3 5 0 0z"/><path d="M13-3.500h4l22 1.700a1.800 1.800 0 0 1 0 3.600L17 3.500h-4z"/></g></svg></div>`;
}
