// The moving pictures. This file comes after the page: without it every picture is still and complete.
// A line here may name a file that is not there yet: the generator leaves it out.
import { start } from './motion/engine.mjs';
import * as c1 from './motion/1.mjs';
import * as c2 from './motion/2.mjs';
import * as c3 from './motion/3.mjs';
import * as c4 from './motion/4.mjs';
import * as c5 from './motion/5.mjs';
import * as c6 from './motion/6.mjs';
import * as c7 from './motion/7.mjs';
import * as c8 from './motion/8.mjs';
import * as c9 from './motion/9.mjs';
import * as more from './motion/more.mjs';
import * as install from './motion/install.mjs';
import * as docs from './motion/docs.mjs';
import * as footer from './motion/footer.mjs';

const scenes = [c1.default, c2.default, c3.default, c4.default, c5.default, c6.default, c7.default, c8.default, c9.default,
  more.default, install.default, docs.default, footer.default];
const go = () => start(scenes.flat().filter(Boolean));
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
else go();
