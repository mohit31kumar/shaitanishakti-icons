import { readFileSync } from 'node:fs';
import Ajv from 'ajv';

const schema = JSON.parse(readFileSync(new URL('../../../schemas/brand.schema.json', import.meta.url), 'utf8'));
const validate = new Ajv({ strict: true, allErrors: false, ownProperties: true }).compile(schema);
const reserved = new Set([
  ...Object.getOwnPropertyNames(Object.prototype),
  'prototype', 'flood', 'lighting', 'stop'
]);
export const slotPattern = /^[a-z][A-Za-z0-9]{0,39}$/;
export const hexPattern = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
export const fail = (file, message) => { throw new Error(file + ': ' + message); };

export function normalizeHex(value) {
  const hex = value.slice(1).toLowerCase();
  const expanded = hex.length <= 4 ? [...hex].map(c => c + c).join('') : hex;
  return '#' + (expanded.length === 8 && expanded.endsWith('ff') ? expanded.slice(0, 6) : expanded);
}
export function validSlot(value) {
  return typeof value === 'string' && slotPattern.test(value) && value.trim() === value && !reserved.has(value);
}

function safeText(value) {
  return typeof value === 'string' && value.trim() === value &&
    !/[\p{Cc}\p{Cf}<>\[\]\\`]/u.test(value);
}

export function parseBrandMetadata(metadata, file, slug) {
  if (!validate(metadata)) {
    const error = validate.errors[0];
    fail(file, 'Brand metadata ' + (error.instancePath || '/') + ' ' + error.message);
  }
  if (metadata.slug !== slug || slug === 'index') fail(file, 'Metadata slug must match the filename and not be reserved');
  const { contributor, dimensions, colorSlots, colorGroups, keywords, attribution, artworkLicense, ownership } = metadata;
  const fields = [
    metadata.name, contributor.name, contributor.github, attribution.credit, attribution.source,
    artworkLicense.identifier, artworkLicense.terms, ownership.brandOwner,
    ownership.authority, ownership.usageRestrictions, ownership.trademarkPolicy,
    ...keywords, ...Object.values(colorSlots).map(slot => slot.label)
  ];
  if (fields.some(value => !safeText(value))) fail(file, 'Use non-empty plain text without control characters, markup or surrounding whitespace');
  if (keywords.some(keyword => keyword.toLowerCase() !== keyword)) fail(file, 'Keywords must be lowercase');
  if (artworkLicense.url !== undefined) {
    let url;
    try { url = new URL(artworkLicense.url); }
    catch { fail(file, 'Artwork license URL must be a valid HTTPS URL'); }
    if (url.protocol !== 'https:' || url.username || url.password ||
        /[\s<>"'\\\p{Cc}\p{Cf}]/u.test(artworkLicense.url)) {
      fail(file, 'Artwork license URL must be a safe HTTPS URL without credentials');
    }
  }
  const occupied = new Set();
  for (const name of [...Object.keys(colorSlots), ...Object.keys(colorGroups)]) {
    if (!validSlot(name) || occupied.has(name)) fail(file, 'Invalid, reserved or duplicate color slot/group: ' + name);
    occupied.add(name);
  }
  const grouped = new Set();
  for (const [group, members] of Object.entries(colorGroups)) {
    for (const member of members) {
      if (!Object.hasOwn(colorSlots, member)) fail(file, 'Unknown slot ' + member + ' in group ' + group);
      if (grouped.has(member)) fail(file, 'Slot ' + member + ' belongs to multiple groups');
      grouped.add(member);
    }
  }
  for (const dimension of Object.values(dimensions)) {
    if (!Number.isFinite(dimension)) fail(file, 'Dimensions must be finite');
  }
  return metadata;
}

export function resolveDimensions(dimensions, viewBox, file) {
  const [, , intrinsicWidth, intrinsicHeight] = viewBox;
  const ratio = intrinsicWidth / intrinsicHeight;
  const width = dimensions.width ?? dimensions.height * ratio;
  const height = dimensions.height ?? dimensions.width / ratio;
  if (dimensions.width !== undefined && dimensions.height !== undefined &&
      Math.abs(height - width / ratio) > 0.01) {
    fail(file, 'Default dimensions must preserve the SVG aspect ratio (0.01 px tolerance)');
  }
  if (![width, height].every(n => Number.isFinite(n) && n >= 0.01 && n <= 8192)) {
    fail(file, 'Resolved default dimensions must be between 0.01 and 8192 px');
  }
  return { width, height };
}
