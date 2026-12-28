import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

// The order of the documents is fixed here, not taken from the folder.
const sidebars: SidebarsConfig = {
  docsSidebar: [
    'intro',
    'start',
    'commands',
    'sandbox',
    'ssh-keys',
    'linux-apps',
    'containers',
    'ai',
    'screens',
    'known-limits',
    'three-tier-architecture',
  ],
};

export default sidebars;
