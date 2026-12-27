// The pictures of the page move with the Web Animations API. The markup alone is the last picture:
// a scene in this folder describes the way there, the engine decides when the way is gone.
import { IO, OUT } from './curves.mjs';
const ARROW = '<svg width="20" height="22"><path d="M3 2.5v14l3.7-3.3 2.4 5.5 2.7-1.2-2.4-5.3H15z"/></svg>';
const TIMING = ['offset', 'easing', 'composite'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const px = ([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
// The frame in which a part is seen. In the markup it is, so the frame says nothing; only a part of the way is not.
const seen = element => +getComputedStyle(element).opacity ? {} : { opacity: 1 };

/** The box of each letter that is seen. */
function letters(element) {
  const range = document.createRange(), boxes = [];
  const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    let i = 0;
    for (const letter of texts.currentNode.data) {
      range.setStart(texts.currentNode, i);
      range.setEnd(texts.currentNode, i += letter.length);
      const box = range.getBoundingClientRect();
      if (box.width) boxes.push(box);
    }
  }
  return boxes;
}

/** Writing a text: before each letter, what is seen of it and how far the caret is from its own place at the end. */
function writing(element, zoom) {
  const all = element.getBoundingClientRect(), boxes = letters(element);
  const back = boxes.at(-1).left < boxes[0].left; // Arabic
  const { top, bottom, left, right } = boxes[0];
  let line = back ? { top, bottom, left: right, right } : { top, bottom, left, right: left };
  const lines = [line, ...boxes.map(b => {
    if (b.top > (line.top + line.bottom) / 2) return line = b;
    return line = {
      top: Math.min(line.top, b.top),
      bottom: Math.max(line.bottom, b.bottom),
      left: Math.min(line.left, b.left),
      right: Math.max(line.right, b.right)
    };
  })];
  const last = lines.pop(), edge = back ? 'left' : 'right';
  return lines.map(line => {
    // The lines above are seen whole. Letters may stick out of their box a little: 9 pixels more where nothing else is.
    const wide = all.width / zoom + 9;
    const x1 = back ? (line.left - all.left) / zoom : -9, x2 = back ? wide : (line.right - all.left) / zoom;
    const y1 = (line.top - all.top) / zoom - 3, y2 = (line.bottom - all.top) / zoom + 3;
    return {
      shape: `polygon(${[[-9, -9], [wide, -9], [wide, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1], [-9, y1]].map(px)})`,
      place: px([(line[edge] - last[edge]) / zoom, (line.top - last.top) / zoom])
    };
  });
}

/** What a scene can say. It is only noted here; `animate` makes the animations. All times in ms from the start. */
function describe(scene, root) {
  const tracks = [], guests = [], draws = [];
  const stage = root.getBoundingClientRect(), zoom = stage.width / root.offsetWidth || 1;
  const rtl = getComputedStyle(root).direction === 'rtl';

  function all(target) {
    const list = target instanceof Element ? [target] : typeof target === 'string' ? [...root.querySelectorAll(target)] : [...target];
    if (!list.length) throw Error(`Scene ${scene.root}: nothing is ${target}`);
    return list;
  }
  const one = target => all(target)[0];
  const each = (target, note) => Math.max(...all(target).map(note));

  function centre(target, x = .5, y = .5) {
    const box = one(target).getBoundingClientRect();
    return [(box.left - stage.left + box.width * x) / zoom, (box.top - stage.top + box.height * y) / zoom];
  }

  // Everything that moves goes through here and gives back the time at which it ends.
  const add = (target, frames, { at = 0, dur = 400, ease = OUT, stagger = 0, times = 1, pseudo } = {}) => each(target, (element, i) => {
    const delay = at + i * stagger, end = delay + dur * times;
    tracks.push({ element, frames, end, options: { delay, duration: dur, easing: ease, iterations: times, pseudoElement: pseudo } });
    return end;
  });
  const press = (target, at, down) => add(target, [{ scale: 1, easing: OUT }, { scale: down, offset: .36, easing: OUT }, {}], { at, dur: 250, ease: 'linear' });

  const m = {
    one, all, centre, add, rtl,
    come: (target, { at = 0, x = 0, y = 14, scale = 1, dur = 520, stagger = 60 } = {}) => each(target, (element, i) => add(element, [
      { opacity: 0, translate: px([rtl ? -x : x, y]), ...scale !== 1 && { scale } },
      seen(element)
    ], { at: at + i * stagger, dur })),
    show: (target, at, dur = 220) => each(target, element => add(element, [{ opacity: 0 }, seen(element)], { at, dur, ease: 'ease' })),
    hide: (target, at, dur = 220) => each(target, element => add(element, [seen(element), { opacity: 0 }], { at, dur, ease: 'ease' })),
    tap: (target, at) => press(target, at, .96),

    type: (target, { at = 0, per = 58, dur, caret } = {}) => each(target, (element, i) => {
      const steps = writing(element, zoom), time = { at, dur: dur ?? per * steps.length, ease: 'linear' };
      if (caret) add(all(caret)[i], [...steps.map(({ place }) => ({ translate: place, easing: 'step-end' })), {}], time);
      return add(element, [...steps.map(({ shape }) => ({ clipPath: shape, easing: 'step-end' })), {}], time);
    }),

    draw: (target, { at = 0, dur = 400, ease = IO } = {}) => each(target, element => {
      const time = { at, dur, ease };
      if (element.getTotalLength) {
        element.setAttribute('pathLength', 1);
        // A little more than the whole line: a round end would leave a point.
        return add(element, { strokeDasharray: ['1 2', '1 2'], strokeDashoffset: [1.01, 0] }, time);
      }
      const { width, height } = element.getBoundingClientRect();
      const none = width < height ? '-1px -1px 100%' : rtl ? '-1px -1px -1px 100%' : '-1px 100% -1px -1px';
      return add(element, { clipPath: [`inset(${none})`, 'inset(-1px)'] }, time);
    }),

    from(target, other, { at = 0, dur = 480, ease = OUT } = {}) {
      const element = one(target), own = element.getBoundingClientRect(), box = one(other).getBoundingClientRect();
      const [x, y] = getComputedStyle(element).transformOrigin.split(' ').map(parseFloat);
      const sx = box.width / own.width, sy = box.height / own.height;
      m.show(element, at, dur * .4);
      return add(element, [{
        translate: px([(box.left - own.left) / zoom - x * (1 - sx), (box.top - own.top) / zoom - y * (1 - sy)]),
        scale: `${sx} ${sy}`
      }, {}], { at, dur, ease });
    },

    along(target, places, { at = 0, dur = 700, ease = IO } = {}) {
      const own = centre(target);
      let way = 0;
      const stops = places.map(place => Array.isArray(place) ? place : centre(place)).map(([x, y], i, all) => {
        if (i) way += Math.hypot(x - all[i - 1][0], y - all[i - 1][1]);
        return { translate: px([x - own[0], y - own[1]]), way };
      });
      return add(one(target), stops.map(stop => ({ translate: stop.translate, offset: stop.way / (way || 1) })), { at, dur, ease });
    },

    pointer(steps, { colour = '', leave } = {}) {
      const arrow = document.createElement('span');
      arrow.className = 'way pointer ' + colour;
      arrow.setAttribute('aria-hidden', true);
      arrow.innerHTML = ARROW;
      guests.push(arrow);
      let place = [root.offsetWidth - 14, root.offsetHeight - 8];
      const presses = steps.map(({ to, at, dur = 600, x, y = .6, tap }) => {
        const next = Array.isArray(to) ? to : centre(to, x, y);
        add(arrow, { translate: [px(place), px(next)] }, { at, dur, ease: IO });
        place = next;
        if (tap) {
          m.tap(tap === true ? to : tap, at + dur);
          press(arrow.firstChild, at + dur, .86);
        }
        return at + dur;
      });
      root.append(arrow);
      m.show(arrow, steps[0].at, 160);
      m.hide(arrow, leave ?? presses.at(-1) + 450, 200);
      return presses;
    },

    // For a picture that is drawn by time: draw(ms) in every frame.
    run(draw, { at = 0, dur }) {
      draws.push({ draw, at, dur });
      return at + dur;
    }
  };
  return { m, tracks, guests, draws };
}

/**
 * One animation for each property. The first one of a property also holds its start. A later one must not: it would cover the first.
 * The end is held only when the last frame names a value. A part that comes to its place in the markup lets go there,
 * and not all at once at the end of the scene: in a zoomed picture that would be a jump of one pixel.
 * Where an earlier move still holds the part, it cannot let go: the value of the markup becomes the end by name.
 */
function animate(tracks) {
  const held = new Map();
  return tracks.sort((a, b) => a.options.delay - b.options.delay).flatMap(({ element, frames, options }) => {
    const names = new Set([frames].flat().flatMap(frame => Object.keys(frame)).filter(name => !TIMING.includes(name)));
    const own = held.get(element) ?? {}, markup = getComputedStyle(element, options.pseudoElement);
    held.set(element, own);
    return [...names].map(name => {
      const only = frame => Object.fromEntries(Object.entries(frame).filter(([key]) => key === name || TIMING.includes(key)));
      const way = Array.isArray(frames) ? frames.map(only) : only(frames), key = name + options.pseudoElement, first = !(key in own);
      if (own[key] && Array.isArray(way)) way[way.length - 1] = { [name]: markup[name], ...way.at(-1) };
      const hold = own[key] ||= !Array.isArray(way) || name in way.at(-1);
      return [element, way, { ...options, fill: first ? hold ? 'both' : 'backwards' : hold ? 'forwards' : 'none' }];
    });
  }).map(([element, way, options]) => element.animate(way, options));
}

/** One picture: still (the markup), ready (its first picture waits), running or paused. */
function stage(scene, root) {
  const { share = .45, apart = 0, pausable, once, hover } = scene;
  const button = root.parentElement.querySelector(':scope > .replay'), label = button?.getAttribute('aria-label');
  let state = 'still', way, fade, length;
  let due = false; // it was out of view since it played
  let over = false; // it does not come by itself any more
  let waits = Boolean(scene.load), loaded; // for what it has to load
  let near = false, visible = false, enough = false, asleep = false, byHand = false;

  function set(next) {
    state = next;
    if (!button || !pausable) return;
    button.dataset.state = next;
    button.setAttribute('aria-label', { running: button.dataset.pause, paused: button.dataset.play }[next] ?? label);
  }
  function still() {
    way?.animations?.forEach(animation => animation.cancel());
    way?.guests.forEach(guest => guest.remove());
    way?.draws.forEach(({ draw, dur }) => draw(dur));
    way = null;
    set('still');
  }
  function make() {
    still();
    if (reduced.matches || waits) return;
    try {
      way = describe(scene, root);
      scene.build(way.m);
      length = Math.max(0, ...way.tracks.map(track => track.end), ...way.draws.map(({ at, dur }) => at + dur));
      const clock = way.clock = root.animate([], length);
      way.animations = [...animate(way.tracks), clock];
      clock.onfinish = () => way?.clock === clock && still();
    } catch (error) {
      over = true;
      still();
      reportError(error);
    }
  }
  const draw = ms => way.draws.forEach(({ draw, at, dur }) => draw(Math.min(dur, Math.max(0, ms - at))));
  function hold(ms, next = 'paused') {
    for (const animation of way.animations) {
      animation.pause();
      animation.currentTime = ms;
    }
    draw(ms);
    set(next);
  }
  function go(ms = way.clock.currentTime) {
    for (const animation of way.animations) animation.startTime = document.timeline.currentTime - ms;
    set('running');
    cancelAnimationFrame(way.frame);
    if (way.draws.length) tick();
  }
  function tick() {
    if (state !== 'running') return;
    draw(way.clock.currentTime);
    way.frame = requestAnimationFrame(tick);
  }
  const pause = () => hold(way.clock.currentTime);
  function arm() {
    make();
    if (way) hold(0, 'ready');
  }
  function run(wait = 0) {
    due = false;
    make();
    if (way) go(-wait);
    over ||= once;
  }
  /** Prepares or starts what is due. True when it starts. */
  function react(wait) {
    if (byHand || over || waits || !due) return false;
    if (visible && enough) run(wait);
    else if (!visible && near) arm();
    return visible && enough;
  }
  // When it comes near for the first time. If that fails, the picture stays still until the next time.
  const load = () => loaded ??= scene.load().then(() => { waits = false; }, () => { loaded = null; });

  // Back to the first picture behind a short fade, not with a jump.
  function again() {
    if (fade?.playState === 'running' || reduced.matches) return;
    fade = root.animate({ opacity: 0 }, { duration: 140, easing: 'ease', fill: 'forwards' });
    fade.onfinish = () => {
      run();
      fade.cancel();
      root.animate({ opacity: [0, 1] }, { duration: 160, easing: 'ease' });
    };
  }

  if (button) {
    button.hidden = false;
    button.onclick = () => {
      if (pausable && state === 'running') pause();
      else if (pausable && state === 'paused') go();
      else again();
    };
  }
  if (hover) root.parentElement.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && state === 'still') again();
  });
  // For the tests and the contact sheets. After seek and finish the scene waits for play, whatever the window shows.
  root.__scene = {
    load: scene.load && load,
    get state() { return state; },
    get length() {
      if (length === undefined) make(), still();
      return length;
    },
    seek(ms) {
      byHand = true;
      if (!way) make();
      if (way) hold(ms);
    },
    play() {
      byHand = false;
      if (way?.clock.currentTime < length) go();
      else run();
    },
    finish() {
      byHand = true;
      still();
    }
  };

  return {
    apart, still,
    come(is) {
      near = is;
      if (is) scene.load ? load().then(() => react()) : react();
      else if (!byHand) still();
    },
    seen({ isIntersecting, intersectionRatio, intersectionRect, rootBounds }, first, wait) {
      visible = isIntersecting;
      enough = intersectionRatio > share - .001 || intersectionRect.height > rootBounds.height * share;
      if (!visible) due = true;
      // What the person already looks at does not go away again. Only a whole picture may start, when nobody scrolled.
      else if (first) {
        over ||= once;
        due = !scrollY && intersectionRatio === 1;
      }
      return react(apart && wait);
    },
    resize() {
      if (state === 'ready') arm();
      else still();
    },
    /** Letters of another font have other places. The scene stays at its time. */
    measure() {
      if (!way) return;
      const ms = way.clock.currentTime, was = state;
      make();
      if (way) was === 'running' ? go(ms) : hold(ms, was);
    },
    calm() {
      if (reduced.matches) still();
      else react();
    },
    sleep() {
      if (document.hidden && state === 'running') pause(), asleep = true;
      else if (!document.hidden && asleep) {
        asleep = false;
        if (state === 'paused') go();
      }
    }
  };
}

/** The words of the sections below the first screen come once, without a scene of their own. */
const words = () => [...document.querySelectorAll('.film h2,.sec h2,.ch .wrap>:first-child,.cards>div,.os')].map(root => ({
  root, share: .25, once: true,
  build: m => m.come(root.matches('h2') ? root : ':scope>:not(.pic)', { y: 12, dur: 480 })
}));

export function start(scenes) {
  const stages = new Map();
  for (const scene of [...words(), ...scenes.flat()]) {
    const root = typeof scene.root === 'string' ? document.querySelector(scene.root) : scene.root;
    if (root) stages.set(root, stage(scene, root));
  }
  const all = call => stages.forEach(call), fresh = new Set(stages.keys());
  const view = new IntersectionObserver(entries => {
    let wait = 0;
    for (const entry of entries) {
      const stage = stages.get(entry.target);
      if (stage.seen(entry, fresh.delete(entry.target), wait)) wait += stage.apart;
    }
  }, { threshold: [...Array(21)].map((_, i) => i / 20) });
  // Prepared parts are layers of their own. So only the scenes up to one window away are prepared, not all of the page.
  const around = new IntersectionObserver(entries => {
    for (const entry of entries) stages.get(entry.target).come(entry.isIntersecting);
  }, { rootMargin: '100% 0px' });
  for (const root of stages.keys()) {
    view.observe(root);
    around.observe(root);
  }
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== width) all(stage => stage.resize());
    width = innerWidth;
  });
  document.fonts.addEventListener('loadingdone', () => all(stage => stage.measure()));
  addEventListener('beforeprint', () => all(stage => stage.still()));
  document.addEventListener('visibilitychange', () => all(stage => stage.sleep()));
  reduced.addEventListener('change', () => all(stage => stage.calm()));
}
