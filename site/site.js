const root = document.documentElement;
const one = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scheme = matchMedia('(prefers-color-scheme: dark)');

function storage(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {/* Private browsing can disable storage. */}
}

function chooseLocale() {
  const available = [...all('link[hreflang]')].map(link => link.hreflang).filter(l => l !== 'x-default');
  const saved = storage('firecrab-language');
  if (available.includes(saved)) return saved;
  for (const tag of navigator.languages) {
    const code = tag.toLowerCase().split('-')[0];
    const language = code === 'zh' ? /-(tw|hk|mo|hant)\b/i.test(tag) ? 'zh-Hant' : 'zh-Hans' : code === 'pt' ? 'pt-BR' : code === 'in' ? 'id' : code;
    if (available.includes(language)) return language;
  }
  return 'en';
}

// Run before the stylesheet to keep the initial paint in the selected theme.

function setTheme() {
  const choice = storage('theme');
  root.dataset.theme = ['light', 'dark'].includes(choice) ? choice : scheme.matches ? 'dark' : 'light';
}
setTheme();
scheme.addEventListener('change', setTheme);
// What only a script can do is there from the first painted frame too. Later it would move what stands beside it.
root.classList.add('ready');
// A search engine reads '/' as the Korean page, as the hreflang links say.
if (location.pathname === '/' && !/bot|crawl|spider|slurp/i.test(navigator.userAgent)) {
  const lang = chooseLocale();
  if (lang !== 'ko') location.replace('/' + lang + '/' + location.search + location.hash);
}

function header() {
  document.addEventListener('click', event => {
    if (event.target.closest('#theme')) {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      storage('theme', root.dataset.theme);
    }
    const language = event.target.closest('[data-language]');
    if (language) storage('firecrab-language', language.dataset.language);
    for (const menu of all('header details[open]')) {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') for (const menu of all('header details[open]')) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
}
header();

/** The system for which there is a file, or null: a phone, or a browser that does not say it. */
function system() {
  const ua = navigator.userAgent;
  const os = navigator.userAgentData?.platform || ua;
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/i.test(ua) || /Mac/.test(os) && navigator.maxTouchPoints > 1;
  return mobile ? null : /Win/i.test(os) ? 'windows' : /Mac/i.test(os) ? 'mac' : /Linux/i.test(os) ? 'linux' : null;
}
const key = system();

// The first button says it as soon as it is read, and not at the end of the page: another width moves the lines below it.
const reading = new MutationObserver(offer);
reading.observe(root, {
  childList: true,
  subtree: true
});
function offer() {
  if (!one('.under')) return;
  reading.disconnect();
  const get = one('#get');
  get.hidden = !key;
  if (key) one('#get span').textContent = get.dataset[key];
}

function installer() {
  offer();
  const get = one('#get');
  if (key === 'linux' && one('#packages')) {
    get.href = '#packages';
    get.onclick = () => {
      one('#packages').open = true;
    };
  } else if (key) get.href = one('#' + key + ' a').href;
  const copy = one('.code button'),
    text = copy.querySelector('span'),
    label = text.textContent;
  copy.onclick = async () => {
    const code = one('.code code');
    try {
      await navigator.clipboard.writeText(code.textContent);
      copy.dataset.state = 'copied';
      text.textContent = copy.dataset.copied;
    } catch {
      getSelection().selectAllChildren(code);
      text.textContent = copy.dataset.error;
    }
    setTimeout(() => {
      delete copy.dataset.state;
      text.textContent = label;
    }, 2400);
  };
}

function picker() {
  const win = one('#w'),
    tiles = one('#picker'),
    result = one('#result'),
    back = one('#bk'),
    demo = one('#try'),
    large = one('#result .id svg');
  let last,
    flight,
    timers = [];
  function later(ms, fn) {
    if (reduced.matches) fn();else timers.push(setTimeout(fn, ms));
  }
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    demo.classList.remove('up');
  }

  // A copy of the large logo flies between the tile and the terminal, both places are empty in the meantime.
  function launch(tile) {
    const small = tile.querySelector('svg'),
      logo = large.cloneNode(true),
      box = win.getBoundingClientRect(),
      from = small.getBoundingClientRect(),
      to = large.getBoundingClientRect();
    logo.classList.add('fly');
    logo.style.left = to.left - box.left + 'px';
    logo.style.top = to.top - box.top + 'px';
    logo.style.width = logo.style.height = to.width + 'px';
    const move = logo.animate({
      transform: [`translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})`, 'none'],
      fill: [getComputedStyle(small).fill, getComputedStyle(large).fill]
    }, {
      duration: 420,
      easing: 'cubic-bezier(.77,0,.175,1)',
      fill: 'both'
    });
    small.style.visibility = large.style.visibility = 'hidden';
    win.append(logo);
    return {
      tile,
      move,
      land() {
        logo.remove();
        small.style.visibility = '';
      }
    };
  }
  function fly(tile, there) {
    if (reduced.matches) return;
    if (flight?.tile !== tile) {
      // The logo of another tile does not land any more. It fades where it is.
      const old = flight;
      if (old) old.move.effect.target.animate({
        opacity: 0
      }, {
        duration: 160,
        fill: 'forwards'
      }).onfinish = old.land;
      flight = launch(tile);
      if (!there) flight.move.finish();
    }
    const {
      move,
      land
    } = flight;
    // Pressed again on its way, it turns round where it is.
    move.playbackRate = there ? 1 : -1;
    move.play();
    move.onfinish = () => {
      land();
      if (flight.move !== move) return;
      large.style.visibility = '';
      flight = null;
    };
  }
  function turn(on) {
    tiles.hidden = on;
    result.hidden = !on;
    fly(last, on);
    (on ? back : last).focus({
      preventScroll: true
    });
  }
  back.onclick = () => {
    stop();
    turn(false);
  };
  for (const tile of all('button.pickb')) {
    tile.disabled = false;
    tile.onclick = () => {
      stop();
      one('#ty').textContent = one('#an').textContent = one('#status').textContent = '';
      one('#result .dot').classList.remove('on');
      last = tile;
      const {
        d,
        title,
        color
      } = tile.dataset;
      for (const svg of result.querySelectorAll('svg')) {
        svg.querySelector('use').setAttribute('href', tile.querySelector('use').getAttribute('href'));
        svg.style.fill = svg.closest('.term') && d === 'almalinux' ? '#f1efe8' : svg.closest('.term') && d === 'alpine' ? '#4aa3d1' : color;
      }
      one('#os-name').textContent = title;
      result.style.setProperty('--accent', {
        debian: '#f0668f',
        fedora: '#74a5e4',
        alpine: '#63b6e1',
        almalinux: '#f1efe8',
        ubuntu: '#ff8058'
      }[d] || color);
      // Lines that can still be seen from the last time stay where they are.
      if (!reduced.matches && getComputedStyle(result).visibility === 'hidden') all('#result .id>div>*').forEach((line, i) => line.animate([{
        opacity: 0,
        translate: '0 8px'
      }, {}], {
        delay: 260 + i * 70,
        duration: 360,
        easing: 'cubic-bezier(.23,1,.32,1)',
        fill: 'backwards'
      }));
      turn(true);
      later(620, () => {
        one('#result .dot').classList.add('on');
        demo.classList.add('up');
      });
      const command = 'uname -s';
      Array.from(command, (_, i) => later(1100 + i * 62, () => {
        one('#ty').textContent = command.slice(0, i + 1);
      }));
      later(1100 + command.length * 62 + 260, () => {
        one('#an').textContent = 'Linux';
        one('#status').textContent = title + ' · dev · Linux';
      });
    };
  }
}

// The crab looks at the mouse: 2.5 pixels at most, in the units of its drawing.
function eyes() {
  const hero = one('.hero'),
    crab = one('#try .crab'),
    look = one('#try .eyes').style;
  hero.onpointermove = event => {
    if (event.pointerType !== 'mouse') return;
    const box = crab.getBoundingClientRect(),
      x = event.clientX - box.left - box.width * .5,
      y = event.clientY - box.top - box.height * .46,
      part = 2.5 * 1208 / box.width / (Math.hypot(x, y) + 60);
    look.translate = `${x * part}px ${y * part}px`;
  };
  hero.onpointerleave = () => {
    look.translate = '';
  };
}

function film() {
  const video = one('video'),
    button = one('.hold'),
    ring = one('.progress circle').style;
  let visible = false,
    paused = false;
  function sign() {
    button.classList.toggle('playing', !video.paused);
    button.setAttribute('aria-label', video.paused ? button.dataset.play : button.dataset.pause);
  }
  function update() {
    if (!visible || paused || document.hidden || reduced.matches) return video.pause();
    if (!video.src) {
      const ext = video.canPlayType('video/webm') ? '.webm' : '.mp4';
      video.src = video.dataset.media + ext;
    }
    video.play().catch(sign);
  }
  video.onplay = video.onpause = sign;
  video.ontimeupdate = () => {
    const rest = 1 - video.currentTime / video.duration;
    // Smooth forwards. At the end the film starts again at once, so does the ring.
    ring.transition = rest < (ring.strokeDashoffset || 1) ? 'stroke-dashoffset .3s linear' : 'none';
    ring.strokeDashoffset = rest;
  };
  button.onclick = () => {
    paused = !video.paused;
    update();
  };
  new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    update();
  }, {
    rootMargin: '-60px 0px 0px'
  }).observe(video);
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      video.removeAttribute('src');
      video.load();
    }
    update();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  installer();
  picker();
  eyes();
  if ('IntersectionObserver' in window) film();
});
