import { IO } from './curves.mjs';
export default {
  root: '#c8 .art',
  build(m) {
    const faces = m.all('.face'), tags = m.all('.tag'), row = m.one('.slot.now'), [x, y] = m.centre(faces[0]);
    // The other two come from the side of the window: the same list in another face.
    for (const i of [1, 2]) {
      const place = m.centre(faces[i]);
      m.come([tags[i], faces[i]], { at: i * 500 - 200, x: (x - place[0]) * .12, y: (y - place[1]) * .12, stagger: 0 });
    }
    const [press] = m.pointer([{ to: row, at: 1500, tap: true }]), soft = { backgroundColor: 'var(--soft)' };
    m.add(row, [{}, { ...soft, offset: .2 }, { ...soft, offset: .7 }, {}], { at: press - 160, dur: 900, ease: 'ease' });
    // Everything changes in the same instant.
    const on = press + 120, grey = 'var(--tmute)', fast = { at: on, dur: 160, ease: 'ease' };
    m.add('.now .dot', [{ backgroundColor: grey }, {}], fast);
    m.add('.now svg', [{ fill: grey }, {}], fast);
    m.hide('.now .way', on, 1);
    m.show('.now i:not(.way)', on, 1);
    const calm = m.add('.now .dot', [{ opacity: 0, scale: .3, easing: 'ease-out' }, { opacity: 1, offset: .02 }, { opacity: 1, offset: .3 }, { opacity: 0, scale: 1 }], { at: on, dur: 900, ease: 'linear', pseudo: '::after' });
    // Then one key in the terminal: it is pressed, and the mark goes down by one line.
    const key = calm + 200;
    m.show('.keys b', key, 60);
    m.tap('.keys b', key);
    m.add('.here', [{ translate: '0 -100%' }, {}], { at: key + 160, dur: 260, ease: IO });
    m.hide('.keys b', key + 360);
  }
};
