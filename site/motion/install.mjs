import { IO } from './curves.mjs';

/**
 * A flap of the box, turned by some degrees around its slanted edge. In its own frame (see the markup) the edge stays
 * and only the side moves: 20 at that angle is the edge times a shear plus the side times a scale. So the browser never
 * has to mix a mirrored and a not mirrored matrix, which it cannot: at 55.6 degrees the flap is a line, and the scale goes through 0.
 */
function flap(degrees) {
  const angle = degrees * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  return { offset: degrees / 156, transform: `scale(1,${.5713 * sin - .835 * cos}) skewX(${Math.atan(.7647 * cos + 1.5821 * sin)}rad)` };
}
// The crab moves with translate, rotate and scale. A "transform" held to the end would make the browser draw it a little
// differently, and the last frame would not be the still picture any more (a transparency of its own too: it lets go after the climb).
const place = (x, y, scale) => ({ translate: `${x}px ${y}px`, scale });

/** The lid of the box opens, the crab climbs out of the logo, jumps along the dotted way into the box, and waves. */
function build(m) {
  const up = 650, go = 1350, flight = 680, land = go + flight;
  m.show('.seam', -1, 1);
  m.hide('.seam', 350, 1);
  m.add('.inside', [{ fill: 'var(--pane)' }, {}], { at: 350, dur: 180 });
  m.show('.flap', 349, 1);
  m.add('.flap', [...Array.from({ length: 12 }, (_, i) => flap(i * 13)), {}], { at: 350, dur: 560, ease: IO });
  // On the logo the crab is two thirds of its size, its centre 17 above the top of the logo. In the box it is at 147,35.
  const x = -113, y = m.one('.logo svg').y.baseVal.value - 52;
  m.add('.hop', [{ ...place(x, y + 24, .5), opacity: 0 }, { opacity: 1, offset: .35 }, place(x, y, .66)], { at: up, dur: 420 });
  m.add('.hop', [place(x, y, .66), place(x, y + 4, '.71 .57')], { at: go - 200, dur: 200, ease: 'ease-out' });
  m.add('.logo', [{}, { scale: '1.04 .94', offset: .45 }, { scale: '.98 1.03', offset: .7 }, {}], { at: go - 200, dur: 560 });
  m.add('.hop', Array.from({ length: 17 }, (_, i) => {
    const t = i / 16, way = 1 - t;
    return { ...place(x * way, y * way + 9 * t - 98 * t * way, .66 + .34 * t), rotate: -16 * way * Math.min(1, t * 6) + 'deg' };
  }), { at: go, dur: flight, ease: 'linear' });
  // The box of the line is without its round ends: 2 more on each side, else half a point would be cut off.
  m.add('.trail', [{ opacity: 0, clipPath: 'inset(-20px 100% -20px -2px)' }, { clipPath: 'inset(-20px -2px)' }], { at: go + 60, dur: flight, ease: 'linear' });
  // The box gives way and swings back, the crab settles in it.
  m.add('.box', [{}, { scale: '1.04 .9', offset: .35 }, { scale: '.99 1.02', offset: .7 }, {}], { at: land - 30, dur: 460 });
  m.add('.hop', [{ translate: '0 9px' }, {}], { at: land, dur: 460 });
  m.add('.claw', [{}, { rotate: '12deg' }, {}], { at: land + 560, dur: 280, times: 2, ease: 'ease-in-out' });
}

export default [
  ...['#mac', '#linux', '#windows'].map(system => ({ root: system + ' .pic', apart: 450, build })),
  // A caret writes the command.
  {
    root: '.code',
    build(m) {
      m.show('.car', -1, 1);
      const written = m.type('code span', { at: 300, dur: 900, caret: '.car' });
      m.hide('.car', written + 400);
    }
  }
];
