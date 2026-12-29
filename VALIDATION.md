# Artwork validation requirements

## Existing avatar contract

Every avatar contribution must add one SVG file and one JSON metadata file with
the same slug in `avatars/`. CI enforces the rules below through
`npm run validate`. The validator in `scripts/build.mjs` is the source of
truth; this document explains its current contract for contributors.

## File and slug rules

- `avatars/` may contain only regular `.svg` and `.json` files. Do not add
  directories, previews, photographs, editor files or other formats there.
- Every `avatars/<slug>.svg` must have a matching
  `avatars/<slug>.json`, and vice versa.
- A slug must be lowercase kebab-case, start with a letter and contain only
  lowercase letters, digits and single hyphens between segments.
- Slugs may be at most 80 characters. `index` is reserved.
- The slug becomes a PascalCase React component: `alex-dev` becomes
  `AlexDev`. It must not duplicate an existing or reserved generated name.

Valid: `alex`, `alex-dev`, `developer2`.

Invalid: `Alex`, `alex_dev`, `2alex`, `alex--dev`, `alex-`.

## SVG requirements

The SVG must be UTF-8 text and at most 256 KiB (262,144 bytes). It must use
this exact root structure, attribute order and double-quoted values:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
  <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z"/>
</svg>
```

The viewBox rules are:

- It must start at `0 0`.
- Width and height must be the same positive integer.
- The integer must be between 1 and 4096.
- Decimals, negative origins and non-square viewBoxes are rejected.

Only self-closing `<path/>` elements are allowed inside the root. Each path
must have:

1. an optional `fill-rule="evenodd"` or `fill-rule="nonzero"`; then
2. the required `d="..."` attribute.

When present, `fill-rule` must appear before `d`. No other path attributes
are accepted.

```svg
<path fill-rule="evenodd" d="M4 4h16v16H4Z"/>
```

Path data may contain standard path letters used by the validator
(`M Z L H V C S Q T A`, in either case), numeric values, signs, decimal
points, commas, whitespace and scientific-notation `e/E`.

The safe SVG subset rejects all other markup and attributes, including:

- `<g>`, `<defs>`, `<use>`, `<image>`, `<text>`, `<circle>`,
  `<rect>` and comments;
- transforms, strokes, clipping, masks, filters and inline styles;
- hard-coded fills, classes, IDs, event handlers and data attributes;
- scripts, links, XML entities, external resources, fonts and raster images.

Before submission, convert all shapes, strokes and transforms into paths,
combine or simplify paths where safe, remove editor metadata and use
`currentColor` on the root. Optimization must not materially damage the
likeness or recognizable details.

## JSON requirements

The metadata file must contain one JSON object with exactly these eight fields
and no additional fields:

```json
{
  "name": "Your display name",
  "github": "your-github-username",
  "credit": "Attribution name",
  "license": "CC-BY-4.0",
  "tags": ["portrait", "smile"],
  "aiAssisted": false,
  "source": "Describe the original artwork and permitted source material.",
  "consent": true
}
```

### Field rules

| Field | Required value |
| --- | --- |
| `name` | Non-empty plain text, 100 characters maximum. |
| `github` | A valid GitHub username, 1–39 characters; alphanumeric with single internal hyphens, no leading or trailing hyphen. |
| `credit` | Non-empty attribution text, 100 characters maximum. |
| `license` | Exactly `CC-BY-4.0`. |
| `tags` | An array of 1–20 unique lowercase strings; each tag is 1–40 characters. |
| `aiAssisted` | JSON boolean `true` or `false`, not a string. |
| `source` | Non-empty plain text describing origin and permitted source material, 500 characters maximum. |
| `consent` | Must be the JSON boolean `true`. |

Plain-text values must not have leading or trailing whitespace. Control
characters, `<`, `>`, `[`, `]`, backslashes and backticks are rejected
in `name`, `credit`, `source` and tag values.

Set `aiAssisted` to `true` when AI was used to generate, trace, clean,
simplify or materially edit the artwork. The `source` description should
state that clearly.

By setting `consent` to `true`, the contributor confirms that the depicted
person consents to publication and that the contributor has sufficient rights
to license the artwork under CC BY 4.0.

## Local validation

Use Node.js 22 or newer and run:

```sh
npm ci
npm run validate
npm test
npm pack --dry-run
```

Also render the avatar at 24, 64 and 128 pixels in light and dark contexts.
Automated validation checks structure and safety; maintainers still review
likeness, visual quality, consent, licensing, attribution and suitability.

## Common failures

| Error | Typical cause |
| --- | --- |
| `Missing matching SVG or JSON file` | The pair has different slugs or only one file was added. |
| `Only regular SVG and JSON files belong in avatars/` | An image, directory or editor file was added to `avatars/`. |
| `Expected a square 0 0 N N viewBox...` | Root attributes, order, quoting, viewBox or `currentColor` do not exactly match the supported form. |
| `Only self-closing path elements...` | Unsupported elements/attributes, a non-self-closing path or invalid path data is present. |
| `Expected exactly these fields...` | A JSON field is missing, misspelled or extra. |
| `Use 1–20 unique lowercase tags` | Tags are empty, duplicated, uppercase, too long or not plain text. |
| `Duplicate component name` | Different slugs map to the same generated PascalCase export. |

## Brand validation

The category-specific [brand validation guide](docs/BRAND_VALIDATION.md) and
[JSON Schema](schemas/brand.schema.json) define the new multicolor subset.
These rules do not relax the avatar validator. Generation is automatic for
approved brands. Do not submit real artwork without the explicit owner and
maintainer permissions described in the brand artwork policy; use synthetic
fixtures when changing the generic tooling.
