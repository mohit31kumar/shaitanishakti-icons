# Official icon gallery

The static site uses validated avatar and brand SVG geometry and metadata.
It supports category, keyword and text search, avatar size/color, individual
brand fill/stroke slot controls, group overrides, proportional width/height,
independent light/dark/automatic preview backgrounds, reset, JSX copy and
customized SVG copy/download. Licensing and contributor/owner restrictions
appear alongside brand artwork. A generated combined catalog carries
schemaVersion 1; geometry is included only in the site catalog.

## Preview locally

```sh
npm ci --ignore-scripts
npm run build:site
python3 -m http.server 8000 --directory site-dist
```

Open http://localhost:8000. Build-only XML, path and JSON Schema validators
and the shared color resolver have no website production dependencies.
The website uses DOM-created SVG elements, not raw source markup injection.

Only validated artwork from approved public repository source directories
is built. No synthetic fixtures or private brand preview files are included
in the normal site build. Brand filtering shows an empty state until the
first authorized brand is accepted.

## Browser verification

```sh
npx playwright install chromium
npm run test:gallery
```

The test server uses an isolated synthetic brand fixture, so public content
is never modified. `CHROMIUM_PATH` can select a system Chromium.

## GitHub Pages

Select GitHub Actions as the source in repository Settings → Pages.
The workflow builds pull requests and main changes and deploys only from
main once Pages is enabled. URL:
https://mohit31kumar.github.io/shaitanishakti-icons/

The gallery follows main, so newly accepted artwork may be shown before
the next npm release. Verify artwork permission before merging.
