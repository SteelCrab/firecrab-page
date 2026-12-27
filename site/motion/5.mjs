import { IO } from './curves.mjs';
// A press on a switch turns a container on. The line runs from web to the browser, which wakes up and shows the shop.
export default {
  root: '#c5 .art',
  build(m) {
    const off = [{ backgroundColor: 'var(--edge)' }, {}], switches = m.all('.sw.on');
    const presses = m.pointer(switches.map((to, i) => ({ to, x: .7, y: .8, at: 200 + 3250 * i, dur: 600 - 200 * i, tap: true })));
    presses.forEach((press, i) => {
      const at = press + 90, time = { at, dur: 220, ease: 'ease' };
      m.add(switches[i], off, time);
      m.add(switches[i].firstChild, [{ translate: '-16px 0', backgroundColor: '#fff' }, {}], time);
      m.show(m.all('.lit')[i], at);
      m.show(m.all('.port')[i], at + 120);
    });

    const at = m.draw('.cable g:first-child path', { at: presses[0] + 450, dur: 420 });
    m.add('.store .bar i', off, { at });
    m.add('.store .nw,.shop svg', [{ opacity: .3 }, {}], { at });
    // The box waits in the middle of the page (its place is 88 % of its height above that) and makes room for the words.
    m.add('.shop svg', [{ scale: .9, translate: '0 88%' }, {}], { at });
    m.come('.shop p,.shop .btn', { at: at + 140, y: 8, dur: 420, stagger: 90 });

    // A request runs to the browser and back. At the very end of a line a point is not drawn.
    m.show('.cable .way', 2480);
    const back = m.add('.cable .way path', { strokeDashoffset: [0, -.99, 0], easing: IO }, { at: 2560, dur: 840, ease: 'linear' });
    m.hide('.cable .way', back - 80);
  }
};
