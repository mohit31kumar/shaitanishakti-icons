# Release checklist

Only maintainers publish `@shaitanishakti/icons`. The package is currently being
prepared for its first public release; no publish job is enabled.

1. Verify npm scope ownership (`npm whoami` or authorized organization ownership).
2. Confirm all accepted artwork and attribution records have been reviewed.
3. Run `npm ci`, `npm run validate`, `npm test`, and `npm pack --dry-run`.
4. Confirm the packed archive includes the licenses and artwork credits.
5. For the first release, sign in to npm using a supported authentication method
   and publish from a trusted checkout with `npm publish --access public`.
6. For subsequent releases, configure npm trusted publishing with GitHub Actions
   once the package exists and the maintainer has approved the workflow. Use a
   protected release environment and avoid long-lived tokens.

See https://docs.npmjs.com/trusted-publishers/ for current requirements.
