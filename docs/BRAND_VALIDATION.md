# Brand validation (Phase 02)

Brand validation infrastructure is available for development. Actual brand
contributions, React generation, public gallery display and npm distribution
are **not enabled yet**. Do not add real artwork to the public repository
before explicit owner permission and maintainer approval. The only example
is an original fictional geometric fixture in `test/fixtures/brands/`, which
is not packaged.

## Source pairs

When brand contributions are enabled, use `brands/<slug>.svg` and
`brands/<slug>.json`. The same lowercase kebab-case slug and pairing rules as
avatars apply. Slugs and generated PascalCase exports must be globally unique
across categories, including generated brand `<Component>Props` types.
`index` and shared generated type names are reserved. Category directories
must be real directories; source files must be regular files, not symlinks.

Run `npm ci --ignore-scripts` followed by `npm run validate`. The collector
validates both categories, but the package and site builds intentionally fail
when a real brand pair exists until Phase 03 adds component/SVG generation.
The separate avatar SVG and JSON parsers retain their original requirements.

## Accepted SVG subset

The source must be valid UTF-8 XML (maximum 512 KiB), with a single SVG
root and exactly the default SVG namespace declaration
`xmlns="http://www.w3.org/2000/svg"`. A normalized rectangular or square
`viewBox` is required: four finite numbers, width/height from 0.01 to 8192,
absolute origin coordinates no greater than 1,000,000. Negative origins
and fractional dimensions are supported. The root may optionally have
`role="img"` and a short, plain-text `aria-label`.

Only these elements and attributes are accepted:

| Element | Attributes |
| --- | --- |
| `svg` | `xmlns`, `viewBox`, `role`, `aria-label`, common presentation attributes |
| `g` | Common presentation attributes, `transform`, slot attributes |
| `path` | Required `d`, common presentation attributes, `transform`, slot attributes, `vector-effect` |

Common presentation attributes:

- `fill`, `stroke`: literal 3-, 4-, 6- or 8-digit hex colors, or `none`.
  Hex values are compared by normalized color, e.g. `#fff` and `#ffffff`.
- `opacity`, `fill-opacity`, `stroke-opacity`: numbers from 0 to 1.
- `fill-rule`: `nonzero` or `evenodd`.
- `stroke-width`: 0 to 4096; `stroke-miterlimit`: 1 to 100.
- `stroke-linecap`: `butt`, `round`, `square`; `stroke-linejoin`: `miter`, `round`, `bevel`.
- `stroke-dasharray`: `none` or at most 32 numeric lengths between 0 and 4096;
  `stroke-dashoffset`: -4096 to 4096.
- Path `vector-effect`: `none` or `non-scaling-stroke`.

Groups can contain other groups and paths; paths cannot contain children.
Use ordinary path commands beginning with moveto; the path parser checks
number counts, arc flags, radii and finite coordinates and preserves the
original path geometry. Every SVG needs at least one path.
Groups and paths may use `translate(x [y])`, `scale(x [y])`,
`rotate(angle [cx cy])`, or `matrix(a b c d e f)`. Separate transforms
and arguments with spaces or commas. At most eight transforms per element.
Cumulative matrix coefficients are bounded (linear 1000, translation 1,000,000).
Path coordinate values and transformed endpoints/control points are bounded
to magnitude 1,000,000. The document is capped at 1024 elements, 12 levels of
nesting (including root) and 60,000 path commands. These are structural limits,
not a proof that all rendering workloads are equally cheap.

### Color slots

A paint can be fixed or linked to a declared slot. Declare a slot using
`data-fill-slot` or `data-stroke-slot` on a group/path alongside the matching
literal fill/stroke. The literal must match the slot's metadata default.
Repeated bindings are supported; group bindings inherit through descendants
unless a child overrides that paint.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 24">
  <g transform="translate(2 1)" fill="#336699" data-fill-slot="primary">
    <path d="M1 1H20V20H1Z"/>
    <path d="M4 4L16 4L16 16Z" fill="#001932" opacity="0.49"/>
  </g>
  <path d="M30 1H78V20H30Z"
    fill="none" stroke="#ff7722" stroke-width="2" data-stroke-slot="accent"/>
</svg>
```

A fixed fill or stroke is not recolored automatically. All slots must be bound
and reach at least one path. This is a structural check, not a guarantee of
visible pixels. Source defaults remain visible in a normal SVG viewer.
Source CSS is not allowed. Namespaced CSS variables and React color props
will be generated from validated slot bindings in Phase 03.

### Rejected content

Everything not explicitly allowlisted fails. This includes styles/classes/IDs,
arbitrary data attributes, event handlers, links, scripts, images (including
embedded raster), `foreignObject`, nested SVG roots, `use`, text, masks, filters,
gradients, clipping, animations, external resources, prefixed namespaces,
XML declarations/comments/processing instructions, DTDs, entities (including
numeric and predefined entity references), CDATA and non-whitespace text.
Use paths for other shapes; gradients are deferred. No CSS paint URLs or
arbitrary CSS expressions are accepted. URL-looking artwork metadata is
not fetched by validation.

## Brand metadata v1

The strict [JSON Schema](../schemas/brand.schema.json) is validated by Ajv.
An optional `"$schema": "../schemas/brand.schema.json"` editor hint is allowed.
Unknown fields at every level are rejected, and JSON must be valid UTF-8
and at most 32 KiB. See the complete [synthetic fixture](../test/fixtures/brands/synthetic-mark.json).

Required fields:

| Field | Meaning |
| --- | --- |
| `schemaVersion` | Exactly 1 |
| `name`, `slug`, `category` | Display name, matching file slug, exactly `brand` |
| `contributor` | Public GitHub username and name |
| `dimensions` | Default width and/or height in pixels (0.01–8192); derives the missing side from the SVG viewBox. Both sides must match the aspect ratio within 0.01 px. |
| `colorSlots` | Object mapping up to 16 names to label and literal hex default; empty for fixed-color logos |
| `colorGroups` | Object mapping up to 8 group names to 2–16 unique slot names; empty if none |
| `keywords` | 1–20 unique lowercase plain-text strings, max 40 chars each |
| `attribution` | Credit, source description and boolean AI-assistance disclosure |
| `artworkLicense` | Explicit license or permission kind, identifier, public terms summary, optional HTTPS URL (no credentials) |
| `ownership` | Brand owner, submission authority, distribution and recoloring approvals, commercial usage classification, usage restrictions, trademark policy |

Group/slot names must be lower camelCase (ASCII starts with a lowercase
letter, then letters or digits), max 40 characters. Group names must not
collide with slots. All group members must exist and a slot may belong to
only one group. Prototype keys and names whose generated color props collide
with native SVG color props (`flood`, `lighting`, `stop`) are reserved.
Metadata text must be non-empty, trimmed plain text, without control/format
characters or markup. Short fields are capped at 100 characters, descriptions
at 500. Slugs, usernames and color defaults use separate strict formats.
Defaults match source paint, and resolved dimensions are checked after SVG
parsing. `distributionApproved` and `recoloringApproved` must both be true;
this records a contributor declaration, not verification of rights.

In Phase 03 generation the override order will be: defaults, generic
`colors` object, named individual props, then grouped overrides.
Raw markup is never used as generated JavaScript; the normalized tree contains
only validated node types, literal attributes and explicit slot bindings.
