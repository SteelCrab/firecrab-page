import { IO, OUT } from './curves.mjs';
export default {
  root: '#c2 .art',
  build(m) {
    const backgroundColor = '#57534a'; // the point of a box that is off
    const all = m.all('.vm li:not(.cmd)'), [programs, system, kernel] = all.slice(3);

    // Each box gets a kernel, a system and programs of its own. Then it is on.
    all.forEach((layer, i) => m.come(layer, { at: 380 + (i / 3 | 0) * 70 - i % 3 * 140, y: 24, dur: 460 }));
    m.add('.dot', [{ backgroundColor }, {}], { at: 640, dur: 200, stagger: 70, ease: 'ease' });

    // The line lies on the programs. They are not needed below it: the press would show their edge.
    m.hide(programs, m.show('.cmd', 1060, 120), 1);
    const typed = m.type('.cmd span', { at: 1200, dur: 560, caret: '.car' });
    m.tap('.cmd', typed + 130);

    // Only this box falls apart, from the ground up. Its name and its point go dark until it stands again.
    const broke = typed + 260, again = broke + 1780;
    [kernel, system, '.cmd'].forEach((layer, i) => m.add(layer, [{ opacity: 1 }, { opacity: 1, offset: .45 }, {
      opacity: 0, translate: [5, -7, 4][i] + 'px 140%', rotate: [-4, 6, -7][i] + 'deg'
    }], { at: broke + i * 80, dur: 560, ease: IO }));
    [['.bad~h3', { opacity: .45 }], ['.bad~h3 .dot', { backgroundColor }]].forEach(([part, dark]) => m.add(part,
      [{}, { ...dark, offset: .1 }, { ...dark, offset: .9 }, {}], { at: broke, dur: 2440, ease: 'linear' }));
    m.show('.bad', broke + 700);

    // The others live.
    m.add('h3 i', [{ opacity: 0 }, { opacity: .8, offset: .02 }, { opacity: 0, scale: 4 }], { at: broke + 1000, dur: 700 });

    // The crab looks out and makes a new one, the kernel first.
    m.add('.crab', [
      { translate: '0 0', easing: OUT },
      { translate: '0 -86px', offset: .7, easing: 'ease-in-out' },
      { translate: '0 -80px' }
    ], { at: again - 520, dur: 520, ease: 'linear' });
    m.add('.claw', [{}, { rotate: '12deg' }, {}], { at: again - 120, dur: 300, times: 2, ease: 'ease-in-out' });
    m.hide('.bad', again - 160, 140);
    [kernel, system, programs].forEach((layer, i) => m.add(layer, [{
      opacity: 0, translate: `0 ${i * 118 - 260}%`, rotate: [3, -3, 0][i] + 'deg'
    }, { opacity: 1, offset: .35 }, {}], { at: again + i * 130, dur: 440, ease: IO }));
    m.add('.crab', [{}, { translate: '0 0' }], { at: again + 640, dur: 300, ease: IO });
    m.come('.ok2', { at: again + 800, y: 10, dur: 320 });
  }
};
