# Creating multicolor SVG contributions

This guide applies to brand artwork. Avatars retain the original strict
monochrome format. Only submit real brands when the owner explicitly permits
distribution, modification/recoloring and the intended usage.

1. Start with original or authorized vector artwork. Convert text/shapes to paths.
2. Preserve the viewBox, original geometry, groups, transforms, opacity and fixed
   highlights. Remove arbitrary styles, links, images, filters/gradients and editor markup.
3. Add a literal fill or stroke on each configurable group/path and declare its
   `data-fill-slot` or `data-stroke-slot`. The literal is the default.
4. Define the same slots and optional groups in JSON. One slot can bind many paths;
   a group cannot overlap another group. Fixed paint should not have a slot.
5. Set default dimensions (a width or height is sufficient); use a matching slug.
6. Provide real owner authorization, attribution, license/permission, commercial usage
   and trademark terms. Do not include confidential evidence in the public repository.

Example source (fictional geometric artwork):

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 24">
  <g fill="#336699" data-fill-slot="primary">
    <path d="M1 1H20V20H1Z"/>
    <path fill="#001932" opacity=".49" d="M4 4H16V16H4Z"/>
  </g>
  <path fill="#334455" data-fill-slot="first" d="M30 1H40V20H30Z"/>
  <path fill="#228844" data-fill-slot="second" d="M45 1H55V20H45Z"/>
</svg>
```

Matching palette metadata excerpt (not a full contribution):

```json
{
  "colorSlots": {
    "primary": { "label": "Primary", "default": "#336699" },
    "first": { "label": "First word", "default": "#334455" },
    "second": { "label": "Second word", "default": "#228844" }
  },
  "colorGroups": { "text": ["first", "second"] }
}
```

See the [complete synthetic test fixture](../test/fixtures/brands/synthetic-mark.json)
and [strict schema](../schemas/brand.schema.json). Never copy fixture permissions
to actual artwork.

The generated named React props are `primaryColor`, `firstColor`,
`secondColor`, and `textColor`. Consumers can also pass
`colors={{ primary: '#059669' }}`. The text group overrides both member slots.
Use hex colors, with alpha optional. The generated SVG keeps literal default
paint plus generated inline CSS variable declarations. For a slug `example-mark`:

```css
.example-mark {
  --shaitanishakti-example-mark-primary-color: #059669;
  --shaitanishakti-example-mark-text-color: #ffffff;
}
```

These custom properties work for inline SVG. The React component resolves
colors as literal SVG paint attributes; use component props for React rather
than relying on generated standalone CSS. Customized gallery downloads use
literal resolved paint (no dependency on CSS variables).

Run `npm run validate`, `npm test`, and `npm run build:site`, then inspect
your work at small and large sizes and on light/dark backgrounds. Maintain
visual quality; recoloring the base does not automatically recolor fixed
shading. Review the original artwork's usage terms before making changes.
