import { IO } from './curves.mjs';
// A ring goes out from the green point.
const beat = (m, at) => m.add('.beat', { opacity: [0, .7, 0], scale: [1, 2, 3] }, { at, dur: 550 });
const light = (m, at) => {
  m.add('.lit:not(.hour)', [{ fill: 'var(--edge)' }, {}], { at, dur: 200, ease: 'ease' });
  beat(m, at);
};

export default [
  // The night passes. When the hand is at the chosen hour, the sandbox starts.
  m => {
    m.all('.hand').forEach((hand, hour) => m.add(hand, [{ rotate: hour ? '-30deg' : '-360deg' }, {}], { at: 150, dur: 1350, ease: IO }));
    m.add('.shade', [{ translate: '-16.5px 12px' }, {}], { at: 550, dur: 700, ease: IO });
    m.add('.rays', [{ scale: .5, rotate: '-45deg' }, {}], { at: 950, dur: 500 });
    m.add('.hour', [{}, { scale: 1.6 }, {}], { at: 1450, dur: 350 });
    light(m, 1850);
  },
  // Two are joined. The line to the third one stops at the wall, until a door opens for one point.
  m => {
    const [joined, out] = m.all('.join');
    m.draw(joined, { at: 200, dur: 350 });
    m.draw(out, { at: 750 });
    m.add('.wall,.door', [{}, { translate: '2.5px', offset: .3 }, {}], { at: 1050, dur: 300 });
    m.add('.door', [{ rotate: '104.8deg' }, {}], { at: 1550 });
    m.show('.lit', 1700, 120);
    beat(m, m.add('.lit', [{ translate: '-73px' }, {}], { at: 1700, dur: 750, ease: IO }) - 150);
  },
  // The box falls from the disk. The disk stays, and a new box sits down on it.
  m => {
    m.add('.box', Array.from({ length: 9 }, (_, i) => ({ translate: `${.9 * i ** 2}px ${i ** 4 / 110}px`, rotate: i ** 3 / 5 + 'deg' })), { at: 300, dur: 650, ease: 'linear' });
    m.hide('.box', 770, 170);
    beat(m, 1200);
    m.add('.box', [{ translate: '0 -28px', rotate: '0deg' }, {}], { at: 1800, dur: 500 });
    m.show('.box', 1800, 160);
  },
  // Three layers fall one on the other. Then they are one disk.
  m => {
    m.show('.layer', -1, 1);
    m.all('.layer+.layer').forEach((layer, i) => {
      const at = 250 + i * 500;
      m.add(layer, [{ translate: `0 ${-10 - i * 10}px` }, {}], { at, ease: IO });
      m.add('svg', [{}, { translate: '0 1.6px' }, {}], { at: at + 280, dur: 240 });
    });
    m.hide('.layer', m.show('.disk', 1400, 300), 1);
    light(m, 1750);
  },
  // Play is pressed: the sign goes down to the bar, the film runs and shows how a command is written.
  m => {
    const [press] = m.pointer([{ to: [52, 30], at: 100, dur: 550, tap: '.play path' }], { leave: 950 });
    m.add('.play', [{ translate: '44px -40px', scale: 2.4 }, {}], { at: press + 150, dur: 450, ease: IO });
    const run = { at: press + 450, dur: 1800, ease: 'linear' };
    m.draw('.run', run);
    m.add('.lit', [{ translate: '-79px' }, {}], run);
    m.show('.prompt,.caret', press + 500, 100);
    m.all('.word').forEach((word, i) => {
      const time = { at: press + 800 + (i + (i > 2)) * 230, dur: 210, ease: IO }, { x, width } = word.getBBox();
      m.draw(word, time);
      if (i < 3) m.add('.caret', { translate: [x + 'px', x + width + 4 + 'px'] }, time);
    });
    m.hide('.caret', press + 1700, 100);
  },
  // One greeting after the other. The last one is in the language of the page.
  m => {
    const words = m.all('b'), places = words.map(word => word.dataset.place * 7.4), own = places.at(-1);
    words.forEach((word, i) => {
      const at = i * 700;
      if (i) {
        m.come(word, { at, y: 9, dur: 180 });
        m.add('.lit', { translate: [places[i - 1], places[i]].map(x => x - own + 'px') }, { at: at - 80, dur: 260, ease: IO });
      } else m.show(word, -1, 1);
      if (words[i + 1]) m.add(word, { opacity: [1, 0], translate: ['0 0', '0 -9px'] }, { at: at + 610, dur: 130, ease: 'ease' });
    });
  }
].map((build, i) => ({ root: `.cards>:nth-child(${i + 1}) .pic`, apart: 180, hover: true, build }));
