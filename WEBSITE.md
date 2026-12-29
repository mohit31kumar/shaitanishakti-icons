# Official avatar gallery

The website is built from validated repository SVGs and metadata. It has searchable
avatars, tag filters, a size and color playground, JSX and SVG copy, SVG downloads
with attribution, light/dark themes, documentation and contribution links.

## Preview locally

```sh
npm ci --ignore-scripts
node scripts/build-site.mjs
python3 -m http.server 8000 --directory site-dist
```

Open http://localhost:8000. The build uses the shared source validator and its development-only XML, path
and JSON Schema parser dependencies. The static website has no new runtime
dependencies. Brand artwork is not displayed in Phase 02; the build rejects
brand entries until the generator is ready.
The output includes only validated artwork and its public metadata. It is separate
from the npm package, so website assets do not inflate npm installations.

## GitHub Pages

In repository Settings → Pages, select GitHub Actions as the source. Then open
Actions → Avatar gallery → Run workflow on main. The project URL will be
https://mohit31kumar.github.io/shaitanishakti-icons/ (unless a custom domain is selected).

The workflow builds on relevant pull requests and main branch changes, and deploys
from main after Pages is enabled. The gallery follows main, so newly accepted
avatars may be shown before the next npm release.
