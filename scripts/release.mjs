import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const repository = 'https://github.com/SteelCrab/firecrab/releases';
const kinds = {
  mac: /(?:arm64|aarch64|universal).*\.dmg$/i,
  deb64: /(?:amd64|x86_64).*\.deb$/i,
  debArm: /(?:arm64|aarch64).*\.deb$/i,
  rpm64: /(?:amd64|x86_64).*\.rpm$/i,
  rpmArm: /(?:arm64|aarch64).*\.rpm$/i,
  windows: /(?:amd64|x86_64|x64).*\.msi$/i,
  install: /^install\.sh$/
};

export function validate(release) {
  const {
    version,
    files,
    assets
  } = release;
  if (!version || !/^[\w.+-]+$/.test(version)) throw Error('A release tag is required.');
  for (const [kind, pattern] of Object.entries(kinds)) {
    const file = files[kind];
    if (!file || !pattern.test(file) || !assets.includes(file)) {
      throw Error(`Release ${version} is missing ${kind} (${file ?? pattern}).`);
    }
  }
  return release;
}

// Input is an exported GitHub release. The build never needs a token or remote access.

export function fromRelease({
  tag_name,
  assets,
  draft
}) {
  if (draft) throw Error('Cannot publish a draft release.');
  const names = assets.filter(a => a.state === 'uploaded' && a.size > 0).map(a => a.name);
  const files = {};
  for (const [kind, pattern] of Object.entries(kinds)) {
    const matches = names.filter(name => pattern.test(name));
    if (matches.length > 1) throw Error(`Ambiguous ${kind} assets for ${tag_name}.`);
    files[kind] = matches[0];
  }
  return validate({
    version: tag_name,
    assets: names,
    files
  });
}

export function downloads(release, preview) {
  if (preview && release.version === null) {
    return {
      mac: repository + '/latest',
      linux: repository + '/latest',
      windows: repository + '/latest'
    };
  }
  validate(release);
  return Object.fromEntries(Object.entries(release.files).map(([id, name]) => [id, `${repository}/download/${release.version}/${encodeURIComponent(name)}`]));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const release = fromRelease(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  writeFileSync('site/release.json', JSON.stringify(release, null, 2) + '\n');
}
