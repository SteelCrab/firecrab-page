import { IO } from './curves.mjs';

/** A flap of the box, turned by some degrees around its slanted edge 7,-10. In the markup it lies at 155 degrees. */
function flap(degrees) {
  const angle = degrees * Math.PI / 180;
  // How far its free side is from there. The edge itself stays, because 7 * .0378 is 10 * .02646.
  const x = 22 * Math.cos(angle) + 19.94, y = 9.3 - 22 * Math.sin(angle);
  return { transform: `matrix(${1 - .0378 * x},${-.0378 * y},${-.02646 * x},${1 - .02646 * y},0,0)` };
}

export default [
  // The crab jumps from the disk image into the folder.
  {
    root: '#mac .pic', apart: 600,
    build(m) {
      const start = 450, flight = 650, land = start + flight;
      m.add('.hop', [{}, { scale: '1.06 .9' }, {}], { at: start - 250, dur: 250 });
      m.add('.hop', Array.from({ length: 13 }, (_, i) => {
        const way = 1 - i / 12;
        return { translate: `${-116 * way}px ${10 * way + 5 - 112 * way * (1 - way)}px`, rotate: -12 * way + 'deg' };
      }), { at: start, dur: flight, ease: 'linear' });
      m.add('.folder', [{}, { scale: '1.03 .93', offset: .35 }, {}], { at: land - 30, dur: 380 });
      m.add('.hop', [{ translate: '0 5px' }, {}], { at: land, dur: 420 });
      m.add('.claw', [{}, { rotate: '12deg' }, {}], { at: land + 500, dur: 280, times: 2, ease: 'ease-in-out' });
    }
  },
  // A box opens, a bar fills, a check comes out.
  {
    root: '#linux .pic', apart: 600,
    build(m) {
      m.show('.seam', -1, 1);
      m.hide('.seam', 250, 1);
      m.add('.inside', [{ fill: 'var(--pane)' }, {}], { at: 250, dur: 200 });
      m.show('.flap', 250, 1);
      m.add('.flap', [...[0, 30, 60, 90, 120].map(flap), {}], { at: 250, dur: 550, ease: IO });
      const run = { at: 1000, dur: 800, ease: IO };
      m.draw('.bar', run);
      m.add('.lit', [{ translate: '-36px' }, {}], run);
      m.add('.check', [{ translate: '0 12px' }, {}], { at: 1950, dur: 450 });
      m.draw('.check', { at: 1950, dur: 350 });
    }
  },
  // A ring fills. It closes to the point of a window, and the pale frame around it takes ink.
  {
    root: '#windows .pic', apart: 600,
    build(m) {
      m.show('.rings,.frame', -1, 1);
      const full = m.draw('.ring', { at: 250, dur: 1000 }) + 150;
      m.add('.rings', { scale: [1, .14], translate: ['0 0', '-34px -23.5px'] }, { at: full, dur: 450, ease: IO });
      m.show('.lit', full + 250, 120);
      m.hide('.rings', full + 370, 80);
      m.hide('.frame', m.show('.window', full + 200, 250), 1);
      m.draw('.prompt', { at: full + 650, dur: 300 });
    }
  },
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
