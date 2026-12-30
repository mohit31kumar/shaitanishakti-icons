# Contributing

Anyone can propose an avatar of themselves or help improve library code and tooling.
Maintainers review and merge contributions. Start with an issue if you need design
feedback, then submit a focused pull request.

## Eligibility

- The avatar must represent you, or someone who has explicitly consented to being
  depicted and publicly distributed. Do not submit an unrelated person's portrait.
- You must have sufficient rights to license the artwork under CC BY 4.0, including
  any source material used. AI-assisted artwork is permitted with disclosure.
- Keep designs respectful, recognizable, monochrome and free of logos, unauthorized
  material, hate imagery or misleading impersonation.
- Never commit original private photographs, personal contact details, tokens or
  login credentials. If a maintainer needs to verify permission, discuss a safe way
  to provide it without posting sensitive information publicly.

## Add two source files

Use a unique lowercase kebab-case slug (prefer your GitHub username if available)
and add `avatars/your-slug.svg` plus `avatars/your-slug.json`. The slug maps to a
PascalCase React component (e.g. `alex-dev` becomes `AlexDev`). Avoid existing
slugs and duplicate component names.

## Validation requirements

CI uses a deliberately strict SVG and metadata parser. Read
[VALIDATION.md](VALIDATION.md) before preparing the files; it documents the exact
accepted markup, attribute order, path-data characters, filenames, JSON fields,
length limits and common validation errors.

In summary, the SVG must have a square `0 0 N N` viewBox with integer
`N` from 1 through 4096, `fill="currentColor"` and only self-closing
`<path/>` elements. The optional `fill-rule` must appear before `d`.
The file may be at most 256 KiB. Flatten shapes, strokes and transforms to paths,
remove editor metadata, and do not include groups, styles, hard-coded colors,
scripts, links, embedded images or external resources.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
  <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z"/>
</svg>
```

The circle is only a format example. Submit your own avatar artwork.

```json
{
  "name": "Your display name",
  "github": "your-github-username",
  "credit": "Attribution name",
  "license": "CC-BY-4.0",
  "tags": ["portrait", "smile"],
  "aiAssisted": false,
  "source": "Describe the original artwork and any permitted source.",
  "consent": true
}
```

The JSON object must contain exactly the eight fields shown above. Field types,
plain-text limits, lowercase unique-tag rules, GitHub username syntax and prohibited
characters are specified in [VALIDATION.md](VALIDATION.md). Do not add extra fields.

By submitting the artwork, confirm that it may be included under CC BY 4.0 and
that the depicted person consents to publication. Code contributions are submitted
under MIT. No new personal information is required beyond the public display name
and GitHub username used for credit.

## Submit a pull request

1. Fork this repo and create a branch from `main`.
2. Add the two source files. Do not edit generated files in `dist/`.
3. Run `npm ci`, `npm run validate` and `npm test`.
4. Render the SVG at 24, 64 and 128 pixels and in light/dark contexts. Include
   previews in the PR, plus any origin and licensing information.
5. Open a PR and respond to reviews. Maintainers control merges and publishing.

CI checks file structure, safe SVG markup, metadata, duplicate export names,
React exports and TypeScript compatibility. Human review is still necessary
for likeness, consent, rights and visual quality.

## Brand contributions

Propose the brand and obtain explicit owner authorization **before adding any
actual artwork to a public pull request**. Submit an approved
`brands/your-slug.svg` + `brands/your-slug.json` pair only after maintainer review
of the rights, public distribution and recoloring conditions. Do not claim
permission if it is pending; keep confidential evidence private. Standalone
SVG geometry, component props and catalog entries are generated automatically.

- [Brand artwork policy](docs/BRAND_ARTWORK_POLICY.md)
- [Brand validation requirements](docs/BRAND_VALIDATION.md)
- [Multicolor SVG creation guide](docs/MULTICOLOR_SVG.md)

Existing avatar contribution, consent and licensing requirements are unchanged.
Run `npm run validate`, `npm test`, `npm run verify:package` and
`npm run test:gallery` before requesting review.
