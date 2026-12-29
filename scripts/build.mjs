import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { collectCategories } from './lib/collect.mjs';
import { createCategories } from './lib/categories.mjs';
import { writeBrand, writeBrandRuntime, brandDeclaration } from './lib/generators/brand.mjs';
import { catalog as unifiedCatalog, artworkAttributions } from './lib/generators/catalog.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
const usernamePattern = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i;
const pathPattern = /^[Mm][MmZzLlHhVvCcSsQqTtAaEe0-9+.,\-\s]*$/;
const fail = (file, message) => { throw new Error(file + ': ' + message); };

export function parseSvg(svg, file) {
  if (Buffer.byteLength(svg) > 256 * 1024) fail(file, 'SVG exceeds 256 KiB');
  // Deliberately small, auditable SVG subset. No transforms, scripts, links, XML entities,
  // external resources, event handlers, styles or raster data can enter generated components.
  const root = svg.trim().match(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 ([1-9][0-9]{0,3}) \1" fill="currentColor">([\s\S]+)<\/svg>$/);
  if (!root || Number(root[1]) > 4096) fail(file, 'Expected a square 0 0 N N viewBox (N <= 4096) and currentColor. See CONTRIBUTING.md');
  const paths = [];
  let remaining = root[2].trim();
  while (remaining.length) {
    const match = remaining.match(/^<path\s+(?:fill-rule="(evenodd|nonzero)"\s+)?d="([^"]+)"\s*\/>/);
    if (!match || !pathPattern.test(match[2])) fail(file, 'Only self-closing path elements with d and optional fill-rule are supported');
    paths.push({ d: match[2], ...(match[1] ? { fillRule: match[1] } : {}) });
    remaining = remaining.slice(match[0].length).trim();
  }
  if (!paths.length) fail(file, 'At least one path is required');
  return { viewBox: '0 0 ' + root[1] + ' ' + root[1], paths };
}

export function parseMetadata(metadata, file) {
  if (metadata === null || typeof metadata !== 'object' || Array.isArray(metadata)) fail(file, 'Metadata must be a JSON object');
  const required = ['name', 'github', 'credit', 'license', 'tags', 'aiAssisted', 'source', 'consent'];
  if (Object.keys(metadata).length !== required.length || required.some(key => !Object.hasOwn(metadata, key))) fail(file, 'Expected exactly these fields: ' + required.join(', '));
  const safeText = (s, length) => typeof s === 'string' && s.trim() === s && s.length > 0 && s.length <= length && !/[\x00-\x1f<>\[\]\\`]/.test(s);
  for (const key of ['name', 'credit', 'source']) {
    if (!safeText(metadata[key], key === 'source' ? 500 : 100)) fail(file, key + ' must be a short plain-text value');
  }
  if (typeof metadata.github !== 'string' || !usernamePattern.test(metadata.github)) fail(file, 'github must be a GitHub username');
  if (metadata.license !== 'CC-BY-4.0') fail(file, 'Artwork must be licensed CC-BY-4.0');
  if (!Array.isArray(metadata.tags) || !metadata.tags.length || metadata.tags.length > 20 || metadata.tags.some(t => !safeText(t, 40) || t !== t.toLowerCase()) || new Set(metadata.tags).size !== metadata.tags.length) fail(file, 'Use 1–20 unique lowercase tags');
  if (typeof metadata.aiAssisted !== 'boolean') fail(file, 'aiAssisted must be boolean');
  if (metadata.consent !== true) fail(file, 'The depicted person must consent to publication and the contributor must have artwork rights');
  return metadata;
}

export function collectArtwork(root = ROOT) {
  return collectCategories(root, createCategories(parseSvg, parseMetadata));
}

// Compatibility API: the original avatar-only collector contract is unchanged.
export function collect(root = ROOT) {
  return collectArtwork(root).filter(item => item.category === 'avatar').map(({ category, directory, ...avatar }) => avatar);
}

function renderSource(avatar, esm) {
  const { component, paths, viewBox } = avatar;
  const data = JSON.stringify(paths);
  const reactImport = esm ? "import { createElement, forwardRef } from 'react';" : "const { createElement, forwardRef } = require('react');";
  const declaration = esm ? 'export const ' : 'exports.';
  return `// Generated from avatars/${avatar.slug}.svg. Do not edit.
${reactImport}
const paths = ${data};
${declaration}${component} = /* @__PURE__ */ forwardRef(function ${component}({ size = 64, color = 'currentColor', children: _children, ...props }, ref) {
  const named = props['aria-label'] || props['aria-labelledby'];
  return createElement('svg', {
    xmlns: 'http://www.w3.org/2000/svg', width: size, height: size, color,
    role: named ? 'img' : undefined, 'aria-hidden': named ? undefined : true,
    ...props, ref, viewBox: ${JSON.stringify(viewBox)}, fill: 'currentColor'
  }, ...paths.map((path, index) => createElement('path', { ...path, key: index })));
});
`;
}

export function build(root = ROOT) {
  const items = collectArtwork(root);
  const avatars = items.filter(item => item.category === 'avatar');
  const brands = items.filter(item => item.category === 'brand');
  const out = join(root, 'dist');
  rmSync(out, { recursive: true, force: true });
  for (const dir of ['esm', 'cjs', 'types']) mkdirSync(join(out, dir), { recursive: true });
  const esm = [], cjs = [], types = [];
  for (const dir of ['types/avatars', 'types/brands']) mkdirSync(join(out, dir), { recursive: true });
  for (const avatar of avatars) {
    const { slug, component } = avatar;
    writeFileSync(join(out, 'esm', slug + '.js'), renderSource(avatar, true));
    writeFileSync(join(out, 'cjs', slug + '.cjs'), renderSource(avatar, false));
    esm.push(`export { ${component} } from './${slug}.js';`);
    cjs.push(`exports.${component} = require('./${slug}.cjs').${component};`);
    types.push(`export declare const ${component}: AvatarComponent;`);
    writeFileSync(join(out, 'types/avatars', slug + '.d.ts'), `export { ${component}, type AvatarProps } from '../index.js';\n`);
    writeFileSync(join(out, 'types/avatars', slug + '.d.cts'), `export { ${component}, type AvatarProps } from '../index.cjs';\n`);
  }
  if (brands.length) writeBrandRuntime(out);
  for (const brand of brands) {
    const { slug, component } = brand;
    writeBrand(out, brand);
    esm.push(`export { ${component} } from './brands/${slug}.js';`);
    cjs.push(`exports.${component} = require('./brands/${slug}.cjs').${component};`);
    types.push(brandDeclaration(brand));
    writeFileSync(join(out, 'types/brands', slug + '.d.ts'), `export { ${component}, type ${component}Props } from '../index.js';\n`);
    writeFileSync(join(out, 'types/brands', slug + '.d.cts'), `export { ${component}, type ${component}Props } from '../index.cjs';\n`);
  }
  writeFileSync(join(out, 'esm/index.js'), esm.join('\n') + '\n');
  writeFileSync(join(out, 'cjs/index.cjs'), cjs.join('\n') + '\n');
  const declaration = "import type { ComponentPropsWithoutRef, ForwardRefExoticComponent, RefAttributes } from 'react';\n" +
    "export type AvatarProps = Omit<ComponentPropsWithoutRef<'svg'>, 'children'> & { size?: number | string };\n" +
    "export type MohitProps = AvatarProps;\n" +
    "export type AvatarComponent = ForwardRefExoticComponent<AvatarProps & RefAttributes<SVGSVGElement>>;\n" +
    "export type BrandProps = Omit<ComponentPropsWithoutRef<'svg'>, 'children' | 'dangerouslySetInnerHTML' | 'viewBox' | 'preserveAspectRatio'> & { size?: number | string };\n" +
    types.join('\n') + '\n';
  for (const ext of ['d.ts', 'd.cts']) writeFileSync(join(out, 'types/index.' + ext), declaration);
  const catalog = avatars.map(({ slug, component, metadata }) => ({ slug, component, ...metadata }));
  writeFileSync(join(out, 'metadata.json'), JSON.stringify(catalog, null, 2) + '\n');
  const credits = catalog.map(a => '- ' + a.name + ' (' + a.slug + ') — ' + a.credit + ' (https://github.com/' + a.github + '). License: ' + LICENSE_URL + '. ' + a.source);
  writeFileSync(join(out, 'ATTRIBUTIONS.md'), '# Avatar artwork credits\n\n' + credits.join('\n') + '\n');
  writeFileSync(join(out, 'catalog.json'), JSON.stringify(unifiedCatalog(items), null, 2) + '\n');
  writeFileSync(join(out, 'ARTWORK_ATTRIBUTIONS.md'), artworkAttributions(items));
  return items;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--validate')) {
    const items = collectArtwork();
    console.log('Validated ' + items.filter(item => item.category === 'avatar').length + ' avatar(s) and ' + items.filter(item => item.category === 'brand').length + ' brand(s).');
  } else {
    const items = build();
    console.log('Built ' + items.filter(item => item.category === 'avatar').length + ' avatar(s) and ' + items.filter(item => item.category === 'brand').length + ' brand(s).');
  }
}
