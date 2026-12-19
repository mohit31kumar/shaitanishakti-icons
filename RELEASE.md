# Release checklist

Only maintainers publish `@shaitanishakti/icons`. Version `0.1.0` has been published to the public npm registry. No automated publish job is enabled yet.

1. Verify npm scope ownership (`npm whoami` or authorized organization ownership).
2. Confirm all accepted artwork and attribution records have been reviewed.
3. Run `npm ci`, `npm run validate`, `npm test`, and `npm pack --dry-run`.
4. Confirm the packed archive includes the licenses and artwork credits.
5. For manual releases, sign in to npm using a supported authentication method
   and publish from a trusted checkout with `npm publish --access public`.
6. For subsequent releases, configure npm trusted publishing with GitHub Actions
   after the maintainer has approved and configured the workflow. Use a
   protected release environment and avoid long-lived tokens.

See https://docs.npmjs.com/trusted-publishers/ for current requirements.
