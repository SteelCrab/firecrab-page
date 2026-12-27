import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const run = (...args) => execFileSync('npm', args, {
  cwd: 'docs-site',
  stdio: 'inherit',
  env: {
    ...process.env,
    NO_UPDATE_NOTIFIER: '1'
  }
});
if (!existsSync('docs-site/node_modules/.bin/docusaurus')) run('ci', '--no-audit', '--no-fund');
run('run', 'build');
