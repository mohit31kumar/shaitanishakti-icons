import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectArtwork } from './build.mjs';
import { catalog } from './lib/generators/catalog.mjs';
import { brandSvg } from './lib/generators/brand.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
export function buildSite(root = ROOT) {
  const out = join(root, 'site-dist'), items = collectArtwork(root);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(join(root, 'site'), out, { recursive: true });
  cpSync(new URL('./lib/brand-runtime.mjs', import.meta.url), join(out, 'brand-runtime.mjs'));
  for (const item of items) {
    const dir = join(out, item.directory);
    mkdirSync(dir, { recursive: true });
    const target = join(dir, item.slug + '.svg');
    if (item.category === 'avatar') cpSync(join(root, 'avatars', item.slug + '.svg'), target);
    else writeFileSync(target, brandSvg(item));
  }
  writeFileSync(join(out, 'catalog.json'), JSON.stringify(catalog(items, true), null, 2) + '\n');
  writeFileSync(join(out, '.nojekyll'), '');
  return items;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const items = buildSite();
  console.log('Built gallery with ' + items.length + ' artwork item(s).');
}
