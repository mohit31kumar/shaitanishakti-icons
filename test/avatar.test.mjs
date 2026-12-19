import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Mohit } from '@shaitanishakti/icons';
import { build, collect, parseSvg, parseMetadata } from '../scripts/build.mjs';

const require = createRequire(import.meta.url);
const render = (Component, props) => renderToStaticMarkup(createElement(Component, props));
const avatar = collect().find(a => a.slug === 'mohit');

test('decorative by default, accessible when labeled', () => {
  assert.match(render(Mohit), /aria-hidden="true"/);
  const html = render(Mohit, { size: 80, color: 'blue', 'aria-label': 'Mohit' });
  for (const value of ['width="80"', 'height="80"', 'color="blue"', 'role="img"', 'aria-label="Mohit"']) assert.ok(html.includes(value), value);
  assert.doesNotMatch(html, /aria-hidden="true"/);
  assert.ok(html.includes('d="' + avatar.paths[0].d + '"'));
});

test('CJS exports, SVG asset and metadata resolve', () => {
  const cjs = require('@shaitanishakti/icons');
  assert.equal(render(cjs.Mohit), render(Mohit));
  assert.equal(readFileSync(require.resolve('@shaitanishakti/icons/mohit.svg'), 'utf8'), readFileSync('avatars/mohit.svg', 'utf8'));
  const catalog = require('@shaitanishakti/icons/metadata.json');
  assert.ok(catalog.some(a => a.slug === 'mohit' && a.license === 'CC-BY-4.0'));
  assert.match(readFileSync(require.resolve('@shaitanishakti/icons/attributions.md'), 'utf8'), /Mohit Kumar/);
});

test('new avatars automatically generate exports, modules and metadata', () => {
  const root = mkdtempSync(join(tmpdir(), 'avatar-test-'));
  try {
    cpSync('avatars', join(root, 'avatars'), { recursive: true });
    writeFileSync(join(root, 'avatars/sample-dev.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M1 1L23 23Z"/></svg>');
    writeFileSync(join(root, 'avatars/sample-dev.json'), JSON.stringify({...avatar.metadata, name: 'Test developer', github: 'sample-dev', credit: 'Test fixture', aiAssisted: false, source: 'Unit test only'}));
    const result = build(root);
    assert.ok(result.some(a => a.component === 'SampleDev'));
    assert.match(readFileSync(join(root, 'dist/esm/index.js'), 'utf8'), /SampleDev/);
    assert.match(readFileSync(join(root, 'dist/cjs/index.cjs'), 'utf8'), /SampleDev/);
    assert.match(readFileSync(join(root, 'dist/types/index.d.ts'), 'utf8'), /SampleDev/);
    writeFileSync(join(root, 'avatars/orphan.svg'), '<svg/>');
    assert.throws(() => collect(root), /Missing matching SVG or JSON/);
  } finally { rmSync(root, {recursive:true, force:true}); }
});

test('rejects scripts, external images, event handlers and missing consent', () => {
  const wrap = html => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">' + html + '</svg>';
  for (const invalid of [
    '<script>alert(1)</script>', '<image href="https://example.com/a.png"/>',
    '<path d="M1 1" onload="alert(1)"/>', '<path d="M1 1" fill="#000"/>'
  ]) assert.throws(() => parseSvg(wrap(invalid), 'test.svg'));
  assert.throws(() => parseMetadata({...avatar.metadata, consent:false}, 'test.json'), /consent/);
  assert.throws(() => parseMetadata({...avatar.metadata, license:'MIT'}, 'test.json'), /CC-BY-4.0/);
});
