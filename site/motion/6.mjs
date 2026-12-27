import { IO } from './curves.mjs';
// The person asks. The agent works, asks for one permission, and then uses the browser by itself.
// Two hands: the white arrow of the person stays in the chat, the coral one of the agent stays in its coral ring.
export default {
  root: '#c6 .art',
  build(m) {
    // The message stands in the box below, just inside its edge, the arrow on the button beside it. The press sends it up.
    // It takes its own colour before it leaves: in the colour of the window it would cover the edge of the box on its way.
    const [x, y] = m.centre('.say', 0, 0), [left, top] = m.centre('.qu', 0, 0), send = { to: '.send', x: .75, y: .75, dur: 0 };
    const [, sent, answered] = m.pointer([
      { ...send, at: -200 }, { ...send, at: 250, tap: true },
      { to: '.qu span', x: .8, y: .85, at: 1980, dur: 420, tap: true }
    ], { leave: 2640 });
    m.hide('.send', sent + 90, 140);
    m.add('.say', [{ backgroundColor: 'var(--pane)' }, {}], { at: sent + 60, dur: 120, ease: 'ease' });
    m.add('.say', [{ translate: `${left - x + 2}px ${top - y + 2}px` }, {}], { at: sent + 90, dur: 440, ease: IO });

    // Three steps: first a turning ring, then the sign.
    const steps = { at: 700, stagger: 260 };
    m.come('.st', { ...steps, y: 6 });
    m.add('.st i', { opacity: [1, 1, 0], rotate: ['0turn', '1turn'] }, { ...steps, dur: 340, ease: 'linear' });
    m.add('.st svg', [{ opacity: 0 }, {}], { ...steps, at: 890 });

    // The question in the same box, amber until it is answered.
    m.show('.qu>i', 1640);
    m.come('.qu>p,.qu>div', { at: 1680, y: 8, stagger: 70 });
    m.hide('.qu>i', answered + 90);
    m.show('.qu span b', answered + 90);
    m.add('.qu span+span', [{ opacity: 1 }, {}], { at: answered + 90 });

    // The agent: two fields and the button.
    m.show('.ring,.held', 2800);
    const [, ...presses] = m.pointer([
      { to: '.ring', x: .95, y: .95, at: 2960, dur: 0 },
      ...m.all('.fd').map((to, i) => ({ to, x: .9, at: 3000 + i * 470, dur: 320, tap: true }))
    ], { colour: 'agent', leave: 4400 });
    m.all('.fd span').forEach((words, i) => m.type(words, { at: presses[i] + 80, dur: 200 }));
    const at = presses[2] + 90;
    m.hide('.form', at, 140);
    m.come('.done>*', { at: at + 40, y: 0, scale: .9, dur: 440, stagger: 120 });
    m.draw('.done path', { at: at + 130 });
  }
};
