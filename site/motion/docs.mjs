import { IO } from './curves.mjs';

export default {
  root: '.docs',
  // A pen goes over the pale lines from the start side, one after the other. The words follow it, and the ink dries.
  build(m) {
    const [right, left] = m.rtl ? [0, 100] : [100, 0];
    m.add('li', { clipPath: [`inset(-1px ${right}% -1px ${left}%)`, 'inset(-1px 0)'] }, { dur: 700, stagger: 70, ease: IO, pseudo: '::before' });
    m.add('li', [{ opacity: 1 }, {}], { at: 650, dur: 450, stagger: 70, ease: 'ease', pseudo: '::before' });
    m.come('a', { at: 200, x: -14, y: 0, stagger: 70 });
    m.come('span', { at: 300, x: -14, y: 0, stagger: 70 });
  }
};
