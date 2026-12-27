import { IO } from './curves.mjs';
export default {
  root: '#c3 .art',
  build(m) {
    // Each system opens its window in its own way, out of its own edge.
    const [mac, windows, linux] = m.all('.desk .win'), [dock, task, top] = m.all('.tile'), press = { at: 140, dur: 340, stagger: 340, ease: 'ease-in-out' };
    m.add([dock, task], [{}, { translate: '0 -7px', offset: .45 }, {}], press);
    m.add(top, [{}, { opacity: .3, offset: .45 }, {}], { ...press, at: 800 });
    m.from(mac, dock, { at: 300, dur: 560 });
    m.come(windows, { at: 640, y: 34, scale: .92, dur: 460 });
    m.come(linux, { at: 960, y: 0, scale: .9, dur: 420 });

    // From here on there is one time for all three: the same Linux.
    m.add('.term>svg', [{ rotate: '-120deg' }, {}], { at: 1360, dur: 600, ease: IO });
    const typed = m.type('.same', { at: 2100, per: 110, caret: '.car.way' });
    m.hide('.car.way', typed + 200, 1);
    [1900, typed + 200, typed + 340].forEach((at, i) => m.show(`.desk p:nth-child(${i + 1})`, at, 1));
    m.hide('.desk p+p .car', typed + 1020, 1);
    m.show('.desk p+p .car', typed + 1399, 1);
  }
};
