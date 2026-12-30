import { SaxesParser } from 'saxes';
import { SVGPathData } from 'svg-pathdata';
import { fail, hexPattern, normalizeHex, validSlot } from '../metadata/brand.mjs';

const NS = 'http://www.w3.org/2000/svg';
export const BRAND_LIMITS = Object.freeze({
  bytes: 512 * 1024, elements: 1024, depth: 12, pathCommands: 60000,
  coordinate: 1e6, viewBoxMax: 8192, viewBoxMin: 0.01, transforms: 8
});
const numberSource = '[+-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:[eE][+-]?[0-9]+)?';
const scalarPattern = new RegExp('^' + numberSource + '$');
const listPattern = new RegExp('^' + numberSource + '(?:(?:\\s*,\\s*|\\s+)' + numberSource + ')*$');
const pathPattern = /^[Mm][MmZzLlHhVvCcSsQqTtAaEe0-9+.,\-\t\r\n ]*$/;
const paints = new Set(['fill', 'stroke']);
const unitOpacity = new Set(['opacity', 'fill-opacity', 'stroke-opacity']);
const common = new Set([
  ...paints, ...unitOpacity, 'fill-rule', 'stroke-width', 'stroke-linecap',
  'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset'
]);
const inner = new Set([...common, 'transform', 'data-fill-slot', 'data-stroke-slot']);
const allowed = {
  svg: new Set([...common, 'xmlns', 'viewBox', 'role', 'aria-label']),
  g: inner,
  path: new Set([...inner, 'd', 'vector-effect'])
};
const identity = [1, 0, 0, 1, 0, 0];

function number(value, file, attribute, min, max) {
  if (!scalarPattern.test(value)) fail(file, 'Invalid numeric ' + attribute);
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) fail(file, 'Out-of-range ' + attribute);
  return n;
}
function numbers(value, file, attribute) {
  if (!listPattern.test(value.trim())) fail(file, 'Invalid number list in ' + attribute);
  return value.trim().split(/\s*,\s*|\s+/).map(v =>
    number(v, file, attribute, -BRAND_LIMITS.coordinate, BRAND_LIMITS.coordinate));
}

function parseViewBox(value, file) {
  const v = numbers(value, file, 'viewBox');
  if (v.length !== 4 || v.slice(2).some(n => n < BRAND_LIMITS.viewBoxMin || n > BRAND_LIMITS.viewBoxMax)) {
    fail(file, 'viewBox must have a finite origin and positive dimensions from 0.01 to 8192');
  }
  return v;
}
function multiply(a, b) {
  return [
    a[0]*b[0] + a[2]*b[1], a[1]*b[0] + a[3]*b[1],
    a[0]*b[2] + a[2]*b[3], a[1]*b[2] + a[3]*b[3],
    a[0]*b[4] + a[2]*b[5] + a[4], a[1]*b[4] + a[3]*b[5] + a[5]
  ];
}
function boundedMatrix(matrix, file) {
  if (matrix.some((n, index) => !Number.isFinite(n) || Math.abs(n) > (index < 4 ? 1000 : BRAND_LIMITS.coordinate))) {
    fail(file, 'Cumulative transform exceeds numeric limits');
  }
  return matrix;
}
function parseTransform(value, file, parentMatrix) {
  let remaining = value.trim(), result = parentMatrix, count = 0;
  if (!remaining) fail(file, 'Empty transform');
  while (remaining) {
    if (++count > BRAND_LIMITS.transforms) fail(file, 'Too many transforms per element');
    const match = /^(translate|scale|rotate|matrix)\s*\(([^()]*)\)/.exec(remaining);
    if (!match) fail(file, 'Unsupported or malformed transform (allowed: translate, scale, rotate, matrix)');
    const args = numbers(match[2], file, 'transform');
    let matrix;
    switch (match[1]) {
      case 'translate':
        if (args.length === 1 || args.length === 2) matrix = [1, 0, 0, 1, args[0], args[1] ?? 0];
        break;
      case 'scale':
        if (args.length === 1 || args.length === 2) matrix = [args[0], 0, 0, args[1] ?? args[0], 0, 0];
        break;
      case 'rotate':
        if (args.length === 1 || args.length === 3) {
          const angle = args[0] * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
          const x = args[1] ?? 0, y = args[2] ?? 0;
          matrix = [c, s, -s, c, x - c*x + s*y, y - s*x - c*y];
        }
        break;
      case 'matrix':
        if (args.length === 6) matrix = args;
        break;
    }
    if (!matrix) fail(file, 'Invalid transform argument count');
    boundedMatrix(matrix, file);
    result = boundedMatrix(multiply(result, matrix), file);
    remaining = remaining.slice(match[0].length);
    if (remaining.trim()) {
      if (!/^(?:\s*,\s*|\s+)/.test(remaining)) fail(file, 'Separate transforms with whitespace or commas');
      remaining = remaining.replace(/^(?:\s*,\s*|\s+)/, '');
      if (!remaining) fail(file, 'Trailing transform separator');
    } else remaining = '';
  }
  return result;
}

function validatePath(data, file, matrix) {
  if (!pathPattern.test(data)) fail(file, 'Invalid path data characters or initial moveto');
  // The parser is used for grammar validation; preserve the original d string.
  // Reject a stray number after closepath, where no implicit command exists.
  if (/[Zz]\s*[,0-9.+-]/.test(data)) fail(file, 'Malformed SVG path data after closepath');
  let parsed;
  try { parsed = new SVGPathData(data); }
  catch { fail(file, 'Malformed SVG path data'); }
  if (!parsed.commands.length || parsed.commands[0].type !== SVGPathData.MOVE_TO) fail(file, 'Path must start with moveto');
  if (parsed.commands.length > BRAND_LIMITS.pathCommands) fail(file, 'SVG path command limit exceeded');
  const checkNumbers = command => {
    for (const [key, value] of Object.entries(command)) {
      if (key !== 'type' && typeof value === 'number' &&
          (!Number.isFinite(value) || Math.abs(value) > BRAND_LIMITS.coordinate)) {
        fail(file, 'Path coordinate exceeds numeric limit');
      }
    }
    if (command.type === SVGPathData.ARC &&
        (command.rX < 0 || command.rY < 0 || ![0, 1].includes(command.lArcFlag) || ![0, 1].includes(command.sweepFlag))) {
      fail(file, 'Invalid arc radii or flags');
    }
  };
  for (const command of parsed.commands) checkNumbers(command);
  const count = parsed.commands.length;
  let commands;
  try { commands = parsed.toAbs().normalizeHVZ(true, true, true, false).normalizeST().commands; }
  catch { fail(file, 'Malformed SVG path geometry'); }
  for (const command of commands) {
    checkNumbers(command);
    // Bound transformed endpoints/control points as well as raw coordinates.
    for (const suffix of ['', '1', '2']) {
      const x = command['x' + suffix], y = command['y' + suffix];
      if (x !== undefined && y !== undefined &&
          [matrix[0]*x + matrix[2]*y + matrix[4], matrix[1]*x + matrix[3]*y + matrix[5]]
            .some(n => !Number.isFinite(n) || Math.abs(n) > BRAND_LIMITS.coordinate)) {
        fail(file, 'Transformed path coordinate exceeds numeric limit');
      }
    }
  }
  return count;
}
function oneOf(value, options, file, key) {
  if (!options.includes(value)) fail(file, 'Unsupported ' + key + ' value');
}
function validateAttribute(key, value, file) {
  if (paints.has(key)) {
    if (value !== 'none' && !hexPattern.test(value)) fail(file, 'Only literal hex colors or none are allowed for ' + key);
  } else if (unitOpacity.has(key)) number(value, file, key, 0, 1);
  else if (key === 'stroke-width') number(value, file, key, 0, 4096);
  else if (key === 'stroke-miterlimit') number(value, file, key, 1, 100);
  else if (key === 'stroke-dashoffset') number(value, file, key, -4096, 4096);
  else if (key === 'stroke-dasharray' && value !== 'none') {
    const values = numbers(value, file, key);
    if (values.length > 32 || values.some(n => n < 0 || n > 4096)) fail(file, 'Invalid stroke-dasharray');
  } else if (key === 'fill-rule') oneOf(value, ['nonzero', 'evenodd'], file, key);
  else if (key === 'stroke-linecap') oneOf(value, ['butt', 'round', 'square'], file, key);
  else if (key === 'stroke-linejoin') oneOf(value, ['miter', 'round', 'bevel'], file, key);
  else if (key === 'vector-effect') oneOf(value, ['none', 'non-scaling-stroke'], file, key);
  else if (key === 'role') oneOf(value, ['img'], file, key);
  else if (key === 'aria-label' && (!value.trim() || value.trim() !== value || value.length > 100 || /[<>\p{Cc}\p{Cf}]/u.test(value))) fail(file, 'Invalid aria-label');
}

/** Returns only validated XML element names, attributes and slot references.
 * Never use unvalidated input or raw markup to generate a component.
 */
export function parseBrandSvg(svg, file, metadata) {
  if (typeof svg !== 'string' || Buffer.byteLength(svg) > BRAND_LIMITS.bytes) fail(file, 'Brand SVG exceeds 512 KiB or is not text');
  if (svg.includes('&') || svg.includes('\uFFFD')) fail(file, 'XML entities and invalid Unicode are not supported');
  const parser = new SaxesParser({ xmlns: true });
  let root, viewBox, elementCount = 0, pathCount = 0, pathCommands = 0;
  const stack = [], used = new Set(), seen = new Set();
  parser.on('error', () => fail(file, 'Malformed XML'));
  for (const event of ['doctype', 'processinginstruction', 'xmldecl', 'cdata', 'comment']) {
    parser.on(event, () => fail(file, 'XML ' + event + ' is not allowed'));
  }
  parser.on('text', text => { if (text.trim()) fail(file, 'Text content is not allowed'); });
  parser.on('opentag', tag => {
    const name = tag.local, parent = stack.at(-1);
    if (tag.prefix || tag.uri !== NS || !Object.hasOwn(allowed, name)) fail(file, 'Unsupported SVG element or namespace: ' + tag.name);
    if ((!parent && (name !== 'svg' || root)) || (parent && (name === 'svg' || parent.node.type === 'path'))) fail(file, 'Invalid SVG element hierarchy');
    if (++elementCount > BRAND_LIMITS.elements || stack.length + 1 > BRAND_LIMITS.depth) fail(file, 'SVG element count or nesting limit exceeded');

    const attrs = {}, slots = {};
    for (const attr of Object.values(tag.attributes)) {
      if (attr.prefix || (attr.uri && !(name === 'svg' && attr.name === 'xmlns')) ||
          !allowed[name].has(attr.name)) fail(file, 'Unsupported SVG attribute: ' + attr.name);
      if (attr.name === 'xmlns' && attr.value !== NS) fail(file, 'Invalid SVG namespace');
      validateAttribute(attr.name, attr.value, file);
      attrs[attr.name] = attr.value;
    }
    if (name === 'svg') {
      if (attrs.xmlns !== NS || !Object.hasOwn(attrs, 'viewBox')) fail(file, 'SVG root must declare xmlns and viewBox');
      viewBox = parseViewBox(attrs.viewBox, file);
      attrs.viewBox = viewBox.join(' ');
    }
    const effective = { ...parent?.effective };
    for (const paint of paints) {
      const attr = 'data-' + paint + '-slot';
      if (Object.hasOwn(attrs, paint)) delete effective[paint];
      if (!Object.hasOwn(attrs, attr)) continue;
      const slot = attrs[attr];
      if (!validSlot(slot) || !Object.hasOwn(metadata.colorSlots, slot)) fail(file, 'Unknown or reserved color slot: ' + slot);
      if (!hexPattern.test(attrs[paint] ?? '') ||
          normalizeHex(attrs[paint]) !== normalizeHex(metadata.colorSlots[slot].default)) {
        fail(file, 'Slot ' + slot + ' must declare an explicit ' + paint + ' matching its metadata default');
      }
      slots[paint] = slot;
      effective[paint] = slot;
      seen.add(slot);
      delete attrs[attr];
    }
    const parentMatrix = parent?.matrix ?? identity;
    const matrix = attrs.transform === undefined ? parentMatrix : parseTransform(attrs.transform, file, parentMatrix);
    if (name === 'path') {
      if (!attrs.d) fail(file, 'Path requires d');
      pathCommands += validatePath(attrs.d, file, matrix);
      if (pathCommands > BRAND_LIMITS.pathCommands) fail(file, 'SVG path command limit exceeded');
      pathCount++;
      for (const slot of Object.values(effective)) used.add(slot);
    }
    const node = { type: name, attributes: attrs, slots, children: [] };
    if (parent) parent.node.children.push(node);
    else root = node;
    stack.push({ node, effective, matrix });
  });
  parser.on('closetag', () => { stack.pop(); });
  parser.write(svg).close();
  if (!root || !pathCount) fail(file, 'At least one SVG path is required');
  for (const slot of Object.keys(metadata.colorSlots)) {
    if (!seen.has(slot) || !used.has(slot)) fail(file, 'Declared color slot is unused: ' + slot);
  }
  return { viewBox: viewBox.join(' '), intrinsicViewBox: viewBox, tree: root, pathCount, pathCommands };
}
