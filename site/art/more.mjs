import greetings from '../motion/greetings.json' with { type: 'json' };
// The green point, and the ring that goes out from it on the way.
const point = (x, y) => `<circle class="lit" cx="${x}" cy="${y}" r="3.6"/><circle class="way beat" cx="${x}" cy="${y}" r="3.6"/>`;
const sandbox = (x, y, width = 38) => `<rect x="${x}" y="${y}" width="${width}" height="26" rx="6"/><path d="M${x + 9} ${y + 8}l5 5-5 5m9 0h6"/>`;
const disk = (y, height) => `<path d="M1 ${y}v${height}c0 5.5 19.7 10 44 10s44-4.5 44-10v-${height}"/><ellipse cx="45" cy="${y}" rx="44" ry="10"/>`;

const languages = Object.keys(greetings);
/** The words in the bubble: some of the 18, and the language of the page as the last one. */
function hello(own) {
  const way = ['ko', 'en', 'ja', 'ar', 'es'].filter(lang => lang !== own);
  return [...way, own].map(lang => `<b lang="${lang}" data-place="${languages.indexOf(lang)}"${lang === own ? '' : ' class="way"'}>${greetings[lang]}</b>`).join('');
}

/** The six pictures above the headings of "그 밖에": each one <div class="pic" dir="ltr" aria-hidden="true">, 132 × 76. */
export default function draw(w, lang) {
  return [
    // A clock with the chosen hour, the sky, and the sandbox that starts.
    `<path class="rays" d="M108 2.500v3M108 34.500v3M90.5 20h3M122.5 20h3M95.6 7.600l2.1 2.100M118.3 30.300l2.1 2.100M95.6 32.400l2.1-2.100M118.3 9.700l2.1-2.1"/><circle cx="108" cy="20" r="9"/>
     <clipPath id="sky"><circle cx="108" cy="20" r="10.6"/></clipPath><g clip-path="url(#sky)"><circle class="shade" cx="130" cy="4" r="9"/></g>
     <circle cx="31" cy="44" r="30"/><path d="M31 19.500v2M31 66.500v2M6.5 44h2M53.5 44h2"/><path class="hand" d="M31 44V27"/><path class="hand" d="M31 44l-6 10.4"/><circle class="lit hour" cx="16" cy="70" r="3.6"/>
     ${sandbox(85, 48, 46)}${point(121, 61)}`,
    // Two joined sandboxes, a wall with a door, a third one.
    `<path class="join" d="M20 28v20"/><path class="join" d="M20 38h43"/><path class="wall" d="M68 2v28M68 46v28"/><path class="door" d="M68 30l15.5-4.1"/>
     ${sandbox(1, 2)}${sandbox(1, 48)}${sandbox(93, 25)}${point(93, 38)}`,
    // A sandbox on its disk.
    `${disk(49, 15)}<g class="box">${sandbox(26, 25)}</g>${point(17, 64)}`,
    // Three layers, and over them the disk that they are together.
    `${[53, 42, 31].map(y => `<g class="way layer">${disk(y, 11)}</g>`).join('')}<g class="disk">${disk(31, 33)}<path class="pale" d="M1.9 44c2 4.8 20.8 8.8 43.1 8.8s41.1-4 43.1-8.8M1.9 55c2 4.8 20.8 8.8 43.1 8.8s41.1-4 43.1-8.8"/></g>${point(17, 66)}`,
    // A film: its screen, the play sign and the bar.
    `<rect x="1" y="2" width="98" height="54" rx="6"/><path class="prompt" d="M12 14l5 5-5 5"/><path class="word" d="M24 19h16"/><path class="word" d="M46 19h8"/><path class="word" d="M60 19h15"/><path class="word" d="M12 34h34"/><path class="word" d="M12 43h22"/><path class="way caret" d="M0 14v10"/>
     <path class="pale" d="M20 69h79"/><path class="run" pathLength="1" d="M20 69h79"/><circle class="lit" cx="99" cy="69" r="3.6"/><g class="play"><path d="M2 64.500l8 4.5-8 4.500z"/></g>`,
    // A bubble and a row of 18 points, one for each language.
    `<path d="M7 2h118a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H34L22 57V46H7a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6z"/><path class="all" d="M3 69h126"/><circle class="lit" cx="${3 + 7.4 * languages.indexOf(lang)}" cy="69" r="3.6"/>`
  ].map((lines, i) => `<div class="pic" dir="ltr" aria-hidden="true"><svg width="132" height="76">${lines}</svg>${i === 5 ? hello(lang) : ''}</div>`);
}
