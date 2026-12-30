import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectArtwork, collect, build, parseSvg, parseMetadata } from '../scripts/build.mjs';
import { parseBrandMetadata, resolveDimensions } from '../scripts/lib/metadata/brand.mjs';
import { parseBrandSvg, BRAND_LIMITS } from '../scripts/lib/svg/brand.mjs';

const source = readFileSync(new URL('./fixtures/brands/synthetic-mark.svg', import.meta.url), 'utf8');
const original = JSON.parse(readFileSync(new URL('./fixtures/brands/synthetic-mark.json', import.meta.url), 'utf8'));
const metadata = () => structuredClone(original);
const parse = (svg = source, meta = metadata()) => parseBrandSvg(svg, 'brand.svg', meta);
const checkMeta = (value = metadata()) => parseBrandMetadata(value, 'brand.json', 'synthetic-mark');
const wrap = body => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 24">' + body + '</svg>';
const simple = (body, attrs = '') => wrap('<path d="M1 1L2 2Z" ' + attrs + '/>' + body);
const noSlots = { ...metadata(), colorSlots: {}, colorGroups: {} };

test('brand schema, rectangular viewBox, groups, inherited slots, strokes and fixed detail', () => {
  const m = checkMeta(), result = parse(source, m);
  assert.equal(result.viewBox, '-2 0 80.5 24');
  assert.equal(result.pathCount, 6);
  assert.deepEqual(resolveDimensions(m.dimensions, result.intrinsicViewBox, 'brand.json'), { width: 161, height: 48 });
  assert.equal(result.tree.children[0].slots.fill, 'primary');
  assert.equal(result.tree.children[0].children[1].attributes.opacity, '0.49');
  assert.deepEqual(result.tree.children[0].children[1].slots, {});
  assert.equal(result.tree.children[1].children[0].slots.stroke, 'accent');
  assert.equal(result.tree.children[1].children[0].attributes.d, 'M1 1 A5 5 0 0 1 10 10');
  assert.equal(result.tree.children[1].children[3].attributes.fill, '#fff');
  assert.ok(!JSON.stringify(result.tree).includes('data-fill-slot'));
  assert.deepEqual(resolveDimensions({ height: 48 }, result.intrinsicViewBox, 'brand.json'), { width: 161, height: 48 });
  assert.throws(() => resolveDimensions({ width: 161, height: 51 }, result.intrinsicViewBox, 'brand.json'), /aspect ratio/);
});
test('fixed-color brand artwork is supported without configurable slots', () => {
  checkMeta(noSlots);
  assert.equal(parse(simple('', 'fill="#1234"'), noSlots).pathCount, 1);
});
test('schema rejects incomplete, unknown, unsafe or unauthorized metadata', () => {
  for (const change of [
    m => delete m.artworkLicense,
    m => m.ownership.distributionApproved = false,
    m => m.ownership.recoloringApproved = false,
    m => m.artworkLicense.url = 'javascript:alert(1)',
    m => m.artworkLicense.url = 'https://a:b@example.com',
    m => m.artworkLicense.url = 'https://example.com/<unsafe>',
    m => m.colorSlots.primary.default = 'url(https://example.com/a)',
    m => m.colorSlots.primary.default = '#abcdef\n',
    m => m.colorSlots.primary.label = '<script>',
    m => m.colorSlots.constructor = { label: 'Reserved', default: '#123' },
    m => m.colorSlots.stop = { label: 'Native prop collision', default: '#123' },
    m => m.colorGroups.primary = ['first', 'second'],
    m => m.colorGroups.other = ['first', 'primary'],
    m => m.colorGroups.text = ['first', 'missing'],
    m => m.colorGroups.text = ['first', 'first'],
    m => m.colorGroups.text = ['first'],
    m => m.slug = 'wrong-slug',
    m => m.schemaVersion = 2,
    m => m.category = 'avatar',
    m => m.dimensions.width = 0,
    m => m.dimensions.width = Infinity,
    m => m.keywords = ['Uppercase'],
    m => m.contributor.github = 'test-fixture\n',
    m => m.extra = true
  ]) {
    const m = metadata(); change(m);
    assert.throws(() => checkMeta(m), Error, JSON.stringify(m));
  }
});
test('slot binding rejects unknown, mismatched, omitted or shadowed slots', () => {
  for (const bad of [
    source.replace('data-fill-slot="primary"', 'data-fill-slot="unknown"'),
    source.replace('fill="#336699"', 'fill="#ffffff"'),
    source.replace('fill="#336699" ', ''),
    source.replace('data-fill-slot="primary"', ''),
    source.replace('d="M1 1 h20', 'fill="#fff" d="M1 1 h20'),
    source.replace('data-stroke-slot="accent"', 'data-fill-slot="accent"')
  ]) assert.throws(() => parse(bad), /slot|Slot/);
  const m = metadata();
  m.colorSlots.extra = { label: 'Extra', default: '#fff' };
  assert.throws(() => parse(source, m), /unused/);
  const alias = { ...noSlots, colorSlots: { main: { label: 'Main', default: '#ffffff' } } };
  assert.equal(parse(simple('', 'fill="#FFF" data-fill-slot="main"'), alias).tree.children[0].slots.fill, 'main');
});
test('rejects executable content, references, entities, namespaces and XML constructs', () => {
  const payloads = [
    '<script>alert(1)</script>', '<foreignObject/>', '<image href="data:image/png;base64,AAAA"/>',
    '<image href="https://example.com/x.png"/>', '<use href="#target"/>', '<a href="https://example.com"/>',
    '<defs><linearGradient id="x"/></defs>', '<style>path{fill:red}</style>',
    '<filter/>', '<animate attributeName="fill"/>', '<text>hello</text>',
    '<path d="M0 0" onload="alert(1)"/>', '<g onclick="alert(1)"/>',
    '<path d="M0 0" style="fill:var(--test)"/>', '<path d="M0 0" fill="url(#x)"/>',
    '<path d="M0 0" stroke="url(https://example.com/x)"/>',
    '<path d="M0 0" id="x"/>', '<path d="M0 0" class="x"/>',
    '<path d="M0 0" href="https://example.com"/>', '<g xmlns="http://www.w3.org/1999/xhtml"/>',
    '<svg/>', '<x:path xmlns:x="http://www.w3.org/2000/svg" d="M0 0"/>',
    '<path d="M0 0"><path d="M0 0"/></path>', '<!-- hidden -->', '<?xml-stylesheet href="x"?>',
    '<![CDATA[hello]]>', 'text', '<path d="M0 0" fill="&#35;fff"/>',
    '<path d="M0 0" fill="#fff" fill="#000"/>'
  ];
  for (const payload of payloads) assert.throws(() => parse(simple(payload), noSlots), Error, payload);
  for (const svg of [
    '<?xml version="1.0"?>' + simple(''),
    '<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>' + simple(''),
    simple('').replace('xmlns="http://www.w3.org/2000/svg"', 'xmlns="http://www.w3.org/1999/xhtml"'),
    simple('') + simple(''), '<svg/>', 'not XML'
  ]) assert.throws(() => parse(svg, noSlots), Error, svg);
});
test('rejects malformed geometry and oversized or deeply nested artwork', () => {
  const invalidAttributes = [
    'opacity="1.01"', 'opacity="-0.1"', 'stroke-width="1e999"', 'stroke-width="-2"',
    'stroke-dasharray="1 -2"', 'stroke-linecap="invalid"', 'transform="url(https://example.com)"',
    'transform="matrix(1 2)"', 'transform="scale(1001)"', 'transform="translate(1e999)"',
    'transform="scale(100) scale(100)"', 'transform="rotate(1 2)"', 'transform="skewX(10)"',
    'transform="rotate(1),"', 'transform="scale(1)scale(1)"'
  ];
  for (const attrs of invalidAttributes) assert.throws(() => parse(simple('', attrs), noSlots), Error, attrs);
  for (const d of ['L0 0','M0','M0 0 L1','M0 0 Q1 2','M0 0 A2 2 0 2 0 4 4','M0 0 A-2 2 0 1 0 4 4','M0 0 L1e999 0','M1e6 0 l1e6 0','M0 0Z1']) {
    assert.throws(() => parse(wrap('<path d="' + d + '"/>'), noSlots), Error, d);
  }
  for (const viewBox of ['0 0 0 10','0 0 -1 10','0 0 8193 1','0 0 1e999 1','0 0 10','0 0 0.001 1']) {
    assert.throws(() => parse(simple('').replace('0 0 80 24', viewBox), noSlots), /viewBox/);
  }
  const path = '<path d="M0 0Z"/>';
  assert.throws(() => parse(wrap('<g>'.repeat(BRAND_LIMITS.depth) + path + '</g>'.repeat(BRAND_LIMITS.depth)), noSlots), /nesting/);
  assert.throws(() => parse(wrap(path.repeat(BRAND_LIMITS.elements)), noSlots), /count/);
  assert.throws(() => parse(simple('') + ' '.repeat(BRAND_LIMITS.bytes), noSlots), /512 KiB/);
  assert.throws(() => parse(wrap('<path d="M0 0' + 'l1 0'.repeat(BRAND_LIMITS.pathCommands) + '"/>'), noSlots), /command limit/);
});
test('collector discovers and builds synthetic brand fixtures', () => {
  const root = mkdtempSync(join(tmpdir(), 'brand-test-'));
  try {
    cpSync('avatars', join(root, 'avatars'), { recursive: true });
    cpSync(new URL('./fixtures/brands/', import.meta.url), join(root, 'brands'), { recursive: true });
    const result = collectArtwork(root);
    assert.equal(result.filter(a => a.category === 'avatar').length, collect().length);
    const brand = result.find(a => a.category === 'brand');
    assert.equal(brand.component, 'SyntheticMark');
    assert.deepEqual(brand.defaultDimensions, { width: 161, height: 48 });
    assert.ok(build(root).some(item => item.component === 'SyntheticMark'));
    assert.match(readFileSync(join(root, 'dist/esm/index.js'), 'utf8'), /SyntheticMark/);
    writeFileSync(join(root, 'brands/orphan.svg'), source);
    assert.throws(() => collectArtwork(root), /Missing matching/);
    rmSync(join(root, 'brands/orphan.svg'));
    writeFileSync(join(root, 'brands/synthetic-mark.svg'), Buffer.from([0xc0, 0xaf]));
    assert.throws(() => collectArtwork(root), /valid UTF-8/);
    writeFileSync(join(root, 'brands/synthetic-mark.svg'), source);
    const avatar = collect()[0];
    writeFileSync(join(root, 'brands/' + avatar.slug + '.svg'), source);
    writeFileSync(join(root, 'brands/' + avatar.slug + '.json'), JSON.stringify({ ...metadata(), slug: avatar.slug }));
    assert.throws(() => collectArtwork(root), /Duplicate slug/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('collector rejects component/type collisions, unsupported files and symlinks', () => {
  const root = mkdtempSync(join(tmpdir(), 'brand-test-'));
  try {
    cpSync('avatars', join(root, 'avatars'), { recursive: true });
    cpSync(new URL('./fixtures/brands/', import.meta.url), join(root, 'brands'), { recursive: true });
    const avatar = collect()[0];
    // SyntheticMarkProps collides with the generated props type of SyntheticMark.
    writeFileSync(join(root, 'avatars/synthetic-mark-props.svg'), readFileSync('avatars/' + avatar.slug + '.svg'));
    writeFileSync(join(root, 'avatars/synthetic-mark-props.json'), JSON.stringify(avatar.metadata));
    assert.throws(() => collectArtwork(root), /Duplicate component name or generated type/);
    rmSync(join(root, 'avatars/synthetic-mark-props.svg'));
    rmSync(join(root, 'avatars/synthetic-mark-props.json'));
    writeFileSync(join(root, 'brands/readme.txt'), 'no');
    assert.throws(() => collectArtwork(root), /Only regular SVG and JSON/);
    rmSync(join(root, 'brands/readme.txt'));
    symlinkSync('synthetic-mark.svg', join(root, 'brands/linked.svg'));
    writeFileSync(join(root, 'brands/linked.json'), JSON.stringify({ ...metadata(), slug: 'linked' }));
    assert.throws(() => collectArtwork(root), /Only regular SVG and JSON/);
    rmSync(join(root, 'brands'), { recursive: true });
    mkdirSync(join(root, 'outside'));
    symlinkSync(join(root, 'outside'), join(root, 'brands'), 'dir');
    assert.throws(() => collectArtwork(root), /regular category directory/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('existing avatar validators still reject brand-only features and metadata', () => {
  assert.throws(() => parseSvg(source, 'avatar.svg'), /square/);
  assert.throws(() => parseSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><g><path d="M0 0"/></g></svg>', 'avatar.svg'), /Only self-closing/);
  assert.throws(() => parseMetadata(metadata(), 'avatar.json'), /exactly these fields/);
});
