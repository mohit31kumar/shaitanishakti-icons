import { brandAttributionText } from './brand.mjs';
const LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
export function catalogItem(item) {
  const { slug, component, category, viewBox, metadata } = item;
  const base = { slug, component, category, viewBox, name: metadata.name, svgPath: item.directory + '/' + slug + '.svg' };
  if (category === 'avatar') return {
    ...base, intrinsicViewBox: viewBox.split(' ').map(Number), defaultDimensions: { width: 64, height: 64 },
    contributor: { github: metadata.github, name: metadata.credit },
    keywords: metadata.tags, colorSlots: {}, colorGroups: {},
    attribution: { credit: metadata.credit, source: metadata.source, aiAssisted: metadata.aiAssisted },
    artworkLicense: { kind: 'license', identifier: metadata.license, url: LICENSE_URL, terms: 'Attribute the artwork and indicate changes.' }
  };
  return {
    ...base, intrinsicViewBox: item.intrinsicViewBox, defaultDimensions: item.defaultDimensions,
    contributor: metadata.contributor, keywords: metadata.keywords, colorSlots: metadata.colorSlots,
    colorGroups: metadata.colorGroups, attribution: metadata.attribution, artworkLicense: metadata.artworkLicense,
    ownership: metadata.ownership
  };
}
export function catalog(items, geometry = false) {
  return { schemaVersion: 1, items: items.map(item => ({
    ...catalogItem(item), ...(geometry ? item.category === 'avatar' ? { paths: item.paths } : { tree: item.tree } : {})
  })) };
}
const md = text => text.replace(/[\\*`_~#!|()[\]<>]/g, '\\$&');
export function artworkAttributions(items) {
  const lines = items.map(item => {
    const entry = catalogItem(item);
    const details = item.category === 'avatar'
      ? 'Artwork: ' + entry.attribution.credit + '. Source: ' + entry.attribution.source + '. License: ' + entry.artworkLicense.identifier + ' (' + LICENSE_URL + ').'
      : brandAttributionText(item.metadata);
    return '## ' + md(entry.name) + ' (' + entry.category + ')\n\n' + md(details) + '\n\nContributor: https://github.com/' + entry.contributor.github;
  });
  return '# Artwork attributions\n\n' + lines.join('\n\n') + '\n';
}
