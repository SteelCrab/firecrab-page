import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
const shell = homedir() + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell';

/** Headless Chromium for the tests and the contact sheets. */
export const launch = () => chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || (existsSync(shell) ? shell : undefined)
});
