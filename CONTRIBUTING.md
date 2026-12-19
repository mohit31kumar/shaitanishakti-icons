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

The SVG must use the following simple, safe subset: a square viewBox starting at
0 0 (integer size 1 through 4096), currentColor fill, and self-closing path elements
with `d` and optional `fill-rule` (placed before `d`). Keep it below 256 KiB.
Flatten strokes and transforms to paths, remove unnecessary metadata and avoid
embedded images, external references, scripts, styles and hard-coded colors.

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
