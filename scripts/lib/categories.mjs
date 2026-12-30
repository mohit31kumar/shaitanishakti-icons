import { parseBrandMetadata, resolveDimensions } from './metadata/brand.mjs';
import { parseBrandSvg, BRAND_LIMITS } from './svg/brand.mjs';

/** Category-specific validators; existing avatar parser is injected unchanged. */
export function createCategories(parseAvatarSvg, parseAvatarMetadata) {
  return [
    {
      name: 'avatar', directory: 'avatars', required: true,
      exportNames: component => [component],
      validate({ svg, metadata, file, jsonFile }) {
        return { ...parseAvatarSvg(svg, file), metadata: parseAvatarMetadata(metadata, jsonFile) };
      }
    },
    {
      name: 'brand', directory: 'brands', required: false, strictText: true,
      svgBytes: BRAND_LIMITS.bytes, metadataBytes: 32 * 1024,
      exportNames: component => [component, component + 'Props'],
      validate({ svg, metadata, slug, file, jsonFile }) {
        const validated = parseBrandMetadata(metadata, jsonFile, slug);
        const artwork = parseBrandSvg(svg, file, validated);
        return {
          ...artwork, metadata: validated,
          defaultDimensions: resolveDimensions(validated.dimensions, artwork.intrinsicViewBox, jsonFile)
        };
      }
    }
  ];
}
