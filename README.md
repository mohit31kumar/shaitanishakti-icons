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
color slots, groups, dimensions and license. LogDrishti has five slots for the eye,
terminal prompt, cursor and two wordmark colors. Use `textColor` to override
both `logColor` and `drishtiColor`.

```tsx
import { LogDrishti } from '@shaitanishakti/icons';

<LogDrishti width={240} eyeColor="#82abf9" promptColor="#e5ecf6"
  cursorColor="#38dbc4" textColor="#ffffff" />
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

DeployDrishti's Deployment Signal mark and outlined wordmark provide four independent color slots: `symbolColor`, `signalColor`, `deployColor` and `drishtiColor`. Override both text colors with `textColor`.

```tsx
import { DeployDrishti, DeployDrishtiMark } from '@shaitanishakti/icons';

<DeployDrishti width={240} symbolColor="#e2a0ae" signalColor="#78d5a6"
  deployColor="#f6eeee" drishtiColor="#e2a0ae" />
<DeployDrishtiMark size={32} symbolColor="#8f3f4f" signalColor="#2f8760" />
```

Use each logo only to identify its own project. See the [LogDrishti brand terms](brands/log-drishti.json), [DeployDrishti brand terms](brands/deploy-drishti.json), and [DeployDrishti mark terms](brands/deploy-drishti-mark.json). The artwork becomes available on npm with the first published release containing it.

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
