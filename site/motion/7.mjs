import { OUT } from './curves.mjs';
// A way runs from the right to the left: its clip opens from the side of the sandbox.
// A clip cannot blend into no clip, so the frame before the last one shows it all.
const none = { clipPath: 'inset(-1px -1px -1px 100%)' }, all = { clipPath: 'inset(-1px)', offset: .999 };

export default {
  root: '#c7 .art',
  build(m) {
    // The sandbox reaches for each file in turn. Each way is faster than the one before: the reader has understood it.
    // A way keeps its speed up to the wall, the wall gives way by 5 px and comes back. The files do not move.
    let at = 400, hit;
    m.all('.reach').forEach((reach, i) => {
      const dur = [820, 560, 400][i];
      m.add(reach, [none, all, {}], { at, dur, ease: 'cubic-bezier(.3,.15,.75,.75)' });
      hit = at + dur;
      m.add('.fence', [{ translate: '0 0', easing: OUT }, { translate: '-5px 0', offset: .3, easing: 'cubic-bezier(.45,0,.25,1)' }, {}], { at: hit, dur: 380, ease: 'linear' });
      at = hit + [380, 260][i];
    });
    // At the last one the key shakes its head.
    m.add('.fi:last-child .gi', [{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '4deg' }, {}], { at: hit + 140, dur: 210, times: 2, ease: 'ease-in-out' });
  }
};
