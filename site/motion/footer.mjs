export default {
  root: '.walk', share: .9,
  // The crab walks to the far end in small steps, stops and lifts its claw.
  build(m) {
    // On a wide page it walks only the last part of the line: more would be a glide and not a walk.
    const crab = m.one('i'), way = Math.min(420, crab.parentElement.offsetWidth - crab.offsetWidth), at = 150;
    m.add(crab, [{ translate: (m.rtl ? way : -way) + 'px' }, {}], { at, dur: 2550, ease: 'cubic-bezier(.3,.1,.7,.9)' });
    m.add('.crab', { rotate: ['0deg', '-3deg', '0deg', '3deg', '0deg'], translate: ['0 0', '0 -2px', '0 0', '0 -2px', '0 0'] }, { at, dur: 255, times: 10, ease: 'linear' });
    m.add('.claw', [{}, { rotate: '12deg' }, {}], { at: 2900, dur: 500, ease: 'ease-in-out' });
  }
};
