# Shaitanishakti Icons

[![npm version](https://img.shields.io/npm/v/%40shaitanishakti%2Ficons)](https://www.npmjs.com/package/@shaitanishakti/icons)
[![Package checks](https://github.com/mohit31kumar/shaitanishakti-icons/actions/workflows/check.yml/badge.svg)](https://github.com/mohit31kumar/shaitanishakti-icons/actions/workflows/check.yml)

A community-driven collection of personal avatar icons, beginning with Mohit Kumar.
Contributors can turn their own likeness into reusable, monochrome SVG artwork for
React apps, portfolios and developer profiles.

![Mohit Kumar avatar](avatars/mohit.svg)

## Usage

Install from the [npm registry](https://www.npmjs.com/package/@shaitanishakti/icons):

```sh
npm install @shaitanishakti/icons
```

```tsx
import { Mohit } from '@shaitanishakti/icons';

<Mohit size={64} color="#244caa" aria-label="Mohit Kumar" />
```

- React 18+ and TypeScript declarations; ESM and CommonJS entry points.
- `size` sets width and height (default 64); `color` defaults to `currentColor`.
- Icons are decorative by default. Supply `aria-label` or `aria-labelledby` if meaningful.
- Standalone SVG: `@shaitanishakti/icons/mohit.svg`.
- Catalog: `@shaitanishakti/icons/metadata.json`.
- Credits: `@shaitanishakti/icons/attributions.md`.

## Avatar gallery

[Browse and customize avatars in the gallery website](https://mohit31kumar.github.io/shaitanishakti-icons/). See [WEBSITE.md](WEBSITE.md) for the local preview and GitHub Pages deployment steps.

## Add your avatar

We welcome contributions of your own likeness. Submit an original or authorized
monochrome SVG and a matching JSON metadata file in `avatars/`. The build generates
React exports, type declarations and the catalog automatically.

Read [CONTRIBUTING.md](CONTRIBUTING.md) for eligibility and the pull request
process. Before submitting files, follow the exact
[SVG and JSON validation requirements](VALIDATION.md) enforced by CI.

## Development

Node.js 22 or newer is recommended.

```sh
npm ci
npm run validate
npm test
npm pack --dry-run
```

## Development roadmap

Category-specific brand SVG and metadata validation is being developed;
existing avatar components and package exports are unchanged. Brand React
components, gallery display and distribution are not enabled yet. See
[brand validation](docs/BRAND_VALIDATION.md).

## Licenses

Code: [MIT](LICENSE). Avatar artwork: [CC BY 4.0](ARTWORK_LICENSE.md).
Credit the artwork contributors and respect any applicable personality rights.
We are independent of Lucide and do not imply affiliation with it.
