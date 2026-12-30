# Shaitanishakti Icons

[![npm version](https://img.shields.io/npm/v/%40shaitanishakti%2Ficons)](https://www.npmjs.com/package/@shaitanishakti/icons)
[![Package checks](https://github.com/mohit31kumar/shaitanishakti-icons/actions/workflows/check.yml/badge.svg)](https://github.com/mohit31kumar/shaitanishakti-icons/actions/workflows/check.yml)

A community-driven collection of personal avatar icons and independently
customizable SVG brand artwork for React apps, portfolios and developer
profiles. Code and avatar artwork have distinct licenses; brand artwork has
individual permission and usage terms.

![Mohit Kumar avatar](avatars/mohit.svg)

## Install

```sh
npm install @shaitanishakti/icons
```

## Avatars (unchanged)

```tsx
import { Mohit, Mohit2, Pradeep, type AvatarProps } from '@shaitanishakti/icons';

<Mohit size={64} color="#244caa" aria-label="Mohit Kumar" />
<Mohit2 size="2rem" />
<Pradeep size={128} />
```

React 18+ and TypeScript; ESM and CommonJS. `size` sets both dimensions
(default 64) and `color` defaults to `currentColor`. Supply an `aria-label`
or `aria-labelledby` when meaningful. Ref forwarding is supported.

## Multicolor brand artwork

The generator derives a typed React component from each approved
`brands/<slug>.svg` and matching JSON file. Each brand has its own named
color slots, groups, dimensions and license. For a fictional example, if
an approved brand has slots `primary`, `accent`, `first` and `second`,
and a group `text`:

```tsx
// Illustrative API only: SyntheticMark is a test fixture, not a published icon.
import { SyntheticMark, type SyntheticMarkProps } from '@shaitanishakti/icons';

const options: SyntheticMarkProps = {
  width: 240,
  primaryColor: '#059669',
  colors: { accent: '#ed2030' },
  firstColor: '#111111',
  secondColor: '#e61924',
  textColor: '#ffffff', // overrides both wordmark slots
};
<SyntheticMark {...options} />
```

Defaults < `colors` < named slot props < named group props. Brand slot props
accept 3-, 4-, 6- or 8-digit hex colors (including alpha). An invalid color
throws; arbitrary CSS/URLs are not accepted as paint props. Fixed paths and
shading do not change. By default, brand components have an accessible name
and retain their original aspect ratio. Numeric width/height derives the
other side; `size` sets the longest side. Native CSS lengths such as
`width="100%"` or `height="2rem"` use an auto counterpart. Explicit width
and height define a viewport using `xMidYMid meet`, never stretch geometry.
Brand `color` is a native SVG property, not a blanket palette override.

Brand support is prepared; **no actual commercial brand artwork has been
included in this release candidate**. A brand becomes publicly importable
only after its source pair is approved, merged, and the package is released.

## Imports and assets

| Purpose | Path |
| --- | --- |
| Root named React exports | `@shaitanishakti/icons` |
| Direct avatar component | `@shaitanishakti/icons/avatars/mohit` |
| Legacy SVG | `@shaitanishakti/icons/mohit.svg` |
| Categorized avatar SVG | `@shaitanishakti/icons/avatars/mohit.svg` |
| Approved brand component | `@shaitanishakti/icons/brands/<slug>` |
| Approved brand SVG | `@shaitanishakti/icons/brands/<slug>.svg` |
| Legacy avatar catalog | `@shaitanishakti/icons/metadata.json` |
| Legacy avatar credits | `@shaitanishakti/icons/attributions.md` |
| Versioned combined catalog | `@shaitanishakti/icons/catalog.json` |
| Combined artwork credits | `@shaitanishakti/icons/artwork-attributions.md` |

ESM root imports are tree-shakable; CommonJS users can use direct category
subpaths to avoid eagerly loading unrelated artwork. The combined catalog
has `schemaVersion: 1` and an `items` array (no path geometry).

Inline a generated brand SVG to customize its namespaced CSS variables:
`--shaitanishakti-<slug>-<slot-in-kebab-case>-color`. Group variables take
precedence; original literal paint values are retained as fallbacks. CSS
variables on an HTML parent do not propagate into an external SVG loaded via
`img`; use inline SVG, React props or a customized gallery download.
See the [multicolor creation guide](docs/MULTICOLOR_SVG.md).

## Gallery and contribution

[Browse the gallery](https://mohit31kumar.github.io/shaitanishakti-icons/).
Filter categories, customize colors and viewport dimensions, copy React JSX
and export resolved SVG downloads. The gallery follows main; newly accepted
artwork may not yet be available in npm.

- [Contribution guide](CONTRIBUTING.md)
- [Avatar validation](VALIDATION.md)
- [Brand validation](docs/BRAND_VALIDATION.md)
- [Brand artwork policy](docs/BRAND_ARTWORK_POLICY.md)
- [Website development](WEBSITE.md)

## Development

Node.js 22 or newer:

```sh
npm ci --ignore-scripts
npm run validate
npm test
npm run verify:package
npm run build:site
npx playwright install chromium
npm run test:gallery
```

For a local system Chromium use `CHROMIUM_PATH=/path/to/chromium npm run test:gallery`.
No new production dependencies; React is a peer dependency. The build-only
schema/XML/path parsers and test tools are not shipped as runtime dependencies.

## Licenses

Code: [MIT](LICENSE). Avatar artwork: [CC BY 4.0](ARTWORK_LICENSE.md).
Brand artwork: individual declared terms in the combined credits and
catalog. The npm manifest refers to the artwork license document rather than
automatically assigning CC BY 4.0 to brands. Respect attribution, permitted
usage and trademark restrictions. We are independent of Lucide.
