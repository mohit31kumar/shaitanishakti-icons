import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fail } from './metadata/brand.mjs';

const slugPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const componentName = slug => slug.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join('');
const reserved = ['AvatarProps', 'AvatarComponent', 'MohitProps', 'BrandProps', 'BrandComponent', 'IconProps', 'IconComponent'];

function readText(path, file, strict, limit) {
  if (!strict) return readFileSync(path, 'utf8');
  if (lstatSync(path).size > limit) fail(file, 'File exceeds ' + limit + ' bytes');
  const buffer = readFileSync(path);
  if (buffer.length > limit) fail(file, 'File exceeds ' + limit + ' bytes');
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer); }
  catch { fail(file, 'File must be valid UTF-8'); }
}

/** Shared source discovery. Categories own their validators, not file traversal. */
export function collectCategories(root, categories) {
  const items = [], slugs = new Set(), exports = new Set(reserved);
  for (const category of categories) {
    const dir = join(root, category.directory);
    const stat = lstatSync(dir, { throwIfNoEntry: false });
    if (!stat && !category.required) continue;
    if (!stat?.isDirectory()) fail(category.directory, 'Expected a regular category directory (no symlinks)');
    const entries = readdirSync(dir, { withFileTypes: true });
    const files = new Set(entries.map(entry => entry.name));
    const start = items.length;
    for (const entry of entries) {
      const file = category.directory + '/' + entry.name;
      if (!entry.isFile() || !/\.(svg|json)$/.test(entry.name)) fail(file, 'Only regular SVG and JSON files belong in ' + category.directory + '/');
      const slug = entry.name.replace(/\.(svg|json)$/, '');
      if (!slugPattern.test(slug) || /\s/.test(slug) || slug.length > 80) fail(file, 'Use lowercase kebab-case names (up to 80 characters)');
      if (!files.has(slug + '.json') || !files.has(slug + '.svg')) fail(file, 'Missing matching SVG or JSON file');
      if (!entry.name.endsWith('.svg')) continue;
      if (slug === 'index') fail(file, 'index is reserved for generated entry points');
      if (slugs.has(slug)) fail(file, 'Duplicate slug across categories: ' + slug);
      slugs.add(slug);
      const component = componentName(slug);
      const names = category.exportNames(component);
      for (const name of names) {
        if (exports.has(name)) fail(file, 'Duplicate component name or generated type: ' + name);
        exports.add(name);
      }
      const jsonFile = category.directory + '/' + slug + '.json';
      const svg = readText(join(dir, entry.name), file, category.strictText, category.svgBytes);
      const text = readText(join(dir, slug + '.json'), jsonFile, category.strictText, category.metadataBytes);
      let metadata;
      try { metadata = JSON.parse(text); }
      catch { fail(jsonFile, 'Invalid JSON'); }
      const validated = category.validate({ svg, metadata, slug, file, jsonFile });
      items.push({ category: category.name, directory: category.directory, slug, component, ...validated });
    }
    if (category.required && start === items.length) throw new Error('At least one ' + category.name + ' is required');
  }
  return items.sort((a, b) => a.category.localeCompare(b.category, 'en') || a.slug.localeCompare(b.slug, 'en'));
}
