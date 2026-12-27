export default {
  root: '#c1 .art',
  build(m) {
    const caret = '.car';
    m.hide(caret, 200, 1);
    m.show(caret, 400, 1);
    const typed = m.type('.typed', { at: 420, dur: 700, caret });

    // The list changes to what fits.
    m.hide('.before', typed + 40, 120);
    m.come('.found,.found~.res', { at: typed + 100, y: 12, dur: 420 });
    m.add('.found~.res svg', [{ scale: .8 }, { scale: 1.12, offset: .5 }, {}], { at: typed + 160, stagger: 60, ease: 'ease' });

    const [pick, start] = m.pointer([
      { to: '.sel', x: .46, at: 1680, tap: true },
      { to: '.btn', x: .87, y: .76, at: 2960, dur: 540, tap: true }
    ]);
    m.hide(caret, pick);
    m.add('.sel', [{ backgroundColor: 'transparent' }, {}], { at: pick - 140, dur: 160, ease: 'ease' });

    // The bar comes, and the values fill themselves in.
    m.come('.plan', { at: pick + 150, y: 44 });
    m.all('.set span').forEach((value, i) => m.show(value, pick + 330 + i * 110));

    // It starts. Then the button shrinks to the green point, at once and fast: else an empty bar would stand there.
    const on = m.draw('.line', { at: start + 130, dur: 560 });
    m.hide('.line', on);
    m.hide('.btn span', on, 100);
    const x = m.centre('.dot')[0] - m.centre('.btn', 0)[0], y = 'calc(50% - 4.5px)';
    const small = m.add('.btn', {
      clipPath: ['inset(0 round 12px)', `inset(${y} calc(100% - ${x + 4.5}px) ${y} ${x - 4.5}px round 5px)`],
      backgroundColor: ['var(--ink)', 'var(--on)']
    }, { at: on });
    m.hide('.btn', small, 1);
    m.show('.dot', small, 1);
    m.come('.live span', { at: on + 130, x: -8, y: 0, dur: 300 });
  }
};
