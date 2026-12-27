import * as greeting from './motion/greeting.mjs';
import * as empty from './motion/empty.mjs';
import * as missing from './motion/missing.mjs';
globalThis.found = [greeting.default, empty.default, missing.default];
