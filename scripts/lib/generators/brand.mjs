import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from 'esbuild';
import { brandSpec, colorProp, nodeAttributes, resolveBrandDimensions, resolveColors } from '../brand-runtime.mjs';

const runtimeSource = readFileSync(new URL('../brand-runtime.mjs', import.meta.url), 'utf8');
export function writeBrandRuntime(out) {
  writeFileSync(join(out, 'esm/_brand-runtime.js'), runtimeSource);
  writeFileSync(join(out, 'cjs/_brand-runtime.cjs'), transformSync(runtimeSource, { format: 'cjs', target: 'es2022' }).code);
}
export function componentSource(item, esm = true) {
  const { component, slug, tree, viewBox, metadata } = item;
  const spec = brandSpec(item);
  const imports = esm
    ? "import { createElement, forwardRef } from 'react';\nimport { resolveColors, resolveBrandDimensions, nodeAttributes, colorProp } from '../_brand-runtime.js';"
    : "const { createElement, forwardRef } = require('react');\nconst { resolveColors, resolveBrandDimensions, nodeAttributes, colorProp } = require('../_brand-runtime.cjs');";
  return `// Generated from brands/${slug}.svg. Do not edit.
${imports}
const tree = ${JSON.stringify(tree)};
const spec = ${JSON.stringify(spec)};
function renderNode(node, colors, key) {
  return createElement(node.type, { ...nodeAttributes(node, colors, true), key }, ...node.children.map((child, index) => renderNode(child, colors, index)));
}
${esm ? 'export const ' : 'exports.'}${component} = /* @__PURE__ */ forwardRef(function ${component}(props, ref) {
  const colors = resolveColors(spec, props);
  const dimensions = resolveBrandDimensions(spec, props);
  const { size, width, height, colors: _colors, children, dangerouslySetInnerHTML, viewBox, preserveAspectRatio, ...rest } = props;
  for (const name of [...Object.keys(spec.colorSlots), ...Object.keys(spec.colorGroups)]) delete rest[colorProp(name)];
  const root = nodeAttributes(tree, colors, true);
  const decorative = rest['aria-hidden'] === true || rest['aria-hidden'] === 'true';
  return createElement('svg', {
    ...root, ...rest, ...dimensions, ref,
    xmlns: 'http://www.w3.org/2000/svg', viewBox: ${JSON.stringify(viewBox)}, preserveAspectRatio: 'xMidYMid meet',
    role: decorative ? rest.role : rest.role ?? 'img',
    'aria-label': decorative || rest['aria-labelledby'] ? rest['aria-label'] : rest['aria-label'] ?? ${JSON.stringify(metadata.name)}
  }, ...tree.children.map((node, index) => renderNode(node, colors, index)));
});
`;
}
function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function serializeAttributes(attrs) {
  return Object.entries(attrs).map(([key, value]) => ' ' + key + '="' + escapeXml(value) + '"').join('');
}
export function cssColorName(slug, name) {
  return '--shaitanishakti-' + slug + '-' + name.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + '-color';
}
export function brandAttributionText(metadata) {
  const { attribution, artworkLicense, ownership } = metadata;
  return 'Artwork: ' + attribution.credit + '. Source: ' + attribution.source +
    '. License/permission: ' + artworkLicense.identifier + (artworkLicense.url ? ' (' + artworkLicense.url + ')' : '') +
    '. Terms: ' + artworkLicense.terms + '. Brand owner: ' + ownership.brandOwner +
    '. Commercial use: ' + ownership.commercialUse + '. Usage restrictions: ' + ownership.usageRestrictions +
    '. Trademark policy: ' + ownership.trademarkPolicy + '.';
}
/** Only serialize validated data. Styles contain generated literal CSS variables, not source CSS. */
export function brandSvg(item, props = {}, { cssVariables = true, attribution = true } = {}) {
  const spec = brandSpec(item), colors = resolveColors(spec, props);
  const dimensions = resolveBrandDimensions(spec, props);
  const memberGroups = Object.fromEntries(Object.entries(spec.colorGroups).flatMap(([group, members]) => members.map(slot => [slot, group])));
  function render(node, root = false) {
    const attrs = nodeAttributes(node, colors);
    const styles = [];
    for (const [paint, slot] of Object.entries(node.slots)) {
      if (!cssVariables) continue;
      const fallback = 'var(' + cssColorName(item.slug, slot) + ', ' + colors[slot] + ')';
      const group = memberGroups[slot];
      styles.push(paint + ':' + (group ? 'var(' + cssColorName(item.slug, group) + ', ' + fallback + ')' : fallback));
    }
    if (styles.length) attrs.style = styles.join(';');
    if (root) {
      Object.assign(attrs, dimensions, { preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': item.metadata.name });
      const credits = attribution ? '<title>' + escapeXml(item.metadata.name) + '</title><desc>' + escapeXml(brandAttributionText(item.metadata)) + '</desc>' : '';
      return '<svg' + serializeAttributes(attrs) + '>' + credits + node.children.map(child => render(child)).join('') + '</svg>';
    }
    return '<' + node.type + serializeAttributes(attrs) + (node.children.length ? '>' + node.children.map(child => render(child)).join('') + '</' + node.type + '>' : '/>');
  }
  return render(item.tree, true) + '\n';
}
export function brandDeclaration(item) {
  const slots = Object.keys(item.metadata.colorSlots), groups = Object.keys(item.metadata.colorGroups);
  const colorObject = slots.length ? '{ ' + slots.map(name => name + '?: string;').join(' ') + ' }' : 'Record<string, never>';
  return 'export type ' + item.component + 'Props = BrandProps & { colors?: ' + colorObject + '; ' +
    [...slots, ...groups].map(name => colorProp(name) + '?: string;').join(' ') + ' };\n' +
    'export declare const ' + item.component + ': ForwardRefExoticComponent<' + item.component + 'Props & RefAttributes<SVGSVGElement>>;';
}
export function writeBrand(out, item) {
  for (const directory of ['esm/brands', 'cjs/brands', 'svg/brands']) mkdirSync(join(out, directory), { recursive: true });
  writeFileSync(join(out, 'esm/brands', item.slug + '.js'), componentSource(item));
  writeFileSync(join(out, 'cjs/brands', item.slug + '.cjs'), componentSource(item, false));
  writeFileSync(join(out, 'svg/brands', item.slug + '.svg'), brandSvg(item));
}
