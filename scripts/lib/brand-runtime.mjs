// Shared browser/React runtime. No dependencies or artwork.
const hexColor = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
export function isBrandColor(value) {
  return typeof value === 'string' && value.trim() === value && hexColor.test(value);
}
export function colorProp(name) { return name + 'Color'; }
function assertColor(value, name) {
  if (!isBrandColor(value)) throw new TypeError(name + ' must be a 3, 4, 6 or 8 digit hex color');
  return value;
}

/** Defaults < generic colors < named slots < named groups. */
export function resolveColors(spec, props = {}) {
  const slots = spec.colorSlots, groups = spec.colorGroups;
  const result = Object.fromEntries(Object.entries(slots).map(([key, slot]) => [key, slot.default]));
  if (props.colors !== undefined) {
    if (!props.colors || typeof props.colors !== 'object' || Array.isArray(props.colors)) {
      throw new TypeError('colors must be an object of named color slots');
    }
    for (const [key, value] of Object.entries(props.colors)) {
      if (!Object.hasOwn(slots, key)) throw new TypeError('Unknown color slot: ' + key);
      if (value !== undefined) result[key] = assertColor(value, key);
    }
  }
  for (const key of Object.keys(slots)) {
    const prop = colorProp(key);
    if (Object.hasOwn(props, prop) && props[prop] !== undefined) result[key] = assertColor(props[prop], prop);
  }
  for (const [key, members] of Object.entries(groups)) {
    const prop = colorProp(key);
    if (Object.hasOwn(props, prop) && props[prop] !== undefined) {
      const color = assertColor(props[prop], prop);
      for (const member of members) result[member] = color;
    }
  }
  return result;
}

function numericDimension(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return Number(value);
  return null;
}
function checkedDimension(value, name) {
  if (value === undefined) return undefined;
  const numeric = numericDimension(value);
  if (numeric !== null) {
    if (!Number.isFinite(numeric) || numeric <= 0) throw new RangeError(name + ' must be positive and finite');
    return numeric;
  }
  // Responsive native SVG lengths. No negative lengths, expressions or URLs.
  if (typeof value === 'string' && /^(?:\d+(?:\.\d*)?|\.\d+)(?:px|em|rem|%|vw|vh|vmin|vmax|ch|ex|cm|mm|in|pt|pc)$/.test(value) && Number.parseFloat(value) > 0) return value;
  if (value === 'auto') return value;
  throw new TypeError(name + ' must be a positive number or CSS length');
}
function proportional(value, factor) {
  const n = numericDimension(value);
  if (n === null) return 'auto';
  const other = n * factor;
  if (!Number.isFinite(other) || other <= 0) throw new RangeError('Proportional dimensions are out of range');
  return other;
}

/** Preserve native SVG viewBox ratio. Explicit width/height override size. */
export function resolveBrandDimensions(spec, props = {}) {
  const [, , w, h] = spec.intrinsicViewBox;
  const ratio = w / h;
  const width = checkedDimension(props.width, 'width'), height = checkedDimension(props.height, 'height');
  if (width !== undefined && height !== undefined) return { width, height };
  if (width !== undefined) return { width, height: proportional(width, 1 / ratio) };
  if (height !== undefined) return { width: proportional(height, ratio), height };
  if (props.size !== undefined) {
    const size = checkedDimension(props.size, 'size');
    return ratio >= 1 ? { width: size, height: proportional(size, 1 / ratio) } : { width: proportional(size, ratio), height: size };
  }
  return { ...spec.defaultDimensions };
}

export function brandSpec(item) {
  const { colorSlots, colorGroups } = item.metadata;
  return { colorSlots, colorGroups, intrinsicViewBox: item.intrinsicViewBox, defaultDimensions: item.defaultDimensions };
}

const reactAttributes = {
  'fill-rule': 'fillRule', 'fill-opacity': 'fillOpacity', 'stroke-width': 'strokeWidth',
  'stroke-opacity': 'strokeOpacity', 'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin', 'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-dasharray': 'strokeDasharray', 'stroke-dashoffset': 'strokeDashoffset',
  'vector-effect': 'vectorEffect'
};
const safeAttributes = new Set([
  'xmlns', 'viewBox', 'role', 'aria-label', 'fill', 'stroke', 'opacity', 'fill-opacity',
  'stroke-opacity', 'fill-rule', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'transform', 'd', 'vector-effect'
]);
/** Accept only the normalized validator tree, never raw markup. */
export function nodeAttributes(node, colors, react = false) {
  if (!['svg', 'g', 'path'].includes(node.type)) throw new TypeError('Unexpected SVG node');
  const attrs = {};
  for (const [key, value] of Object.entries(node.attributes)) {
    if (!safeAttributes.has(key)) throw new TypeError('Unexpected SVG attribute: ' + key);
    if ((key === 'fill' || key === 'stroke') && value !== 'none' && !isBrandColor(value)) throw new TypeError('Unexpected paint value');
    attrs[react ? reactAttributes[key] ?? key : key] = value;
  }
  for (const [paint, slot] of Object.entries(node.slots)) {
    if (!['fill', 'stroke'].includes(paint) || !Object.hasOwn(colors, slot)) throw new TypeError('Unexpected slot binding');
    attrs[paint] = assertColor(colors[slot], slot);
  }
  return attrs;
}
