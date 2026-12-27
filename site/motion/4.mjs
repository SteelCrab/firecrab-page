import { IO } from './curves.mjs';
// Each press opens a window out of its tile. In the first one a line is written, in the second one the crab is painted.
export default {
  root: '#c4 .art',
  build(m) {
    const [editor, gimp] = m.all('.ag'), way = m.one('.cv mask path');
    // The way of the brush in the pixels of the stage. The drawing is 132 wide.
    const places = [...Array(99)].map((_, i) => {
      const { x, y } = way.getPointAtLength(way.getTotalLength() * i / 98);
      return m.centre('.cv svg', x / 132, y / 132);
    });
    const [first, second, paint] = m.pointer([
      { to: editor, y: .35, at: 150, dur: 550, tap: true },
      { to: gimp, y: .35, at: 2050, dur: 400, tap: true },
      { to: places[0], at: 2880, dur: 370 }
    ], { leave: 3150 });

    m.from('.editor', editor, { at: first + 60, dur: 520, ease: IO });
    m.show('.car', first + 440);
    m.hide('.car', m.type('.text', { at: first + 560, dur: 700, caret: '.car' }) + 120);

    m.from('.gimp', gimp, { at: second + 60, dur: 520, ease: IO });
    // The crab is seen where the broad line of the mask already is, and the end of that line is under the brush.
    const time = { at: paint, dur: 1400, ease: 'cubic-bezier(.35,.1,.65,.95)' };
    m.show('.brush', paint - 60, 100);
    m.draw(way, time);
    m.hide('.brush', m.along('.brush', places, time) - 20);
    // At .77 of its way the brush takes black, at .87 and .966 it dabs the eyes.
    m.add(m.one('.brush path'), [{}, { fill: '#171615' }], { at: paint + 960, dur: 90 });
    m.add('.cv .eyes', { clipPath: [100, 50, 0].map(cut => `inset(0 0 0 ${cut}%)`), offset: [0, .87, .966], easing: 'step-end' }, time);
  }
};
