# Release checklist

Only maintainers publish `@shaitanishakti/icons`. Version `0.3.0` was verified in the successful release workflow.

## One-time configuration

1. Open [npm package settings](https://www.npmjs.com/package/@shaitanishakti/icons/access) and choose GitHub Actions as a trusted publisher.
2. Enter GitHub user `mohit31kumar`, repository `shaitanishakti-icons`, workflow filename `publish.yml`, and environment `npm-release`. Allow the `npm publish` action. Dist-tag management is not needed.
3. Create the [GitHub environment](https://github.com/mohit31kumar/shaitanishakti-icons/settings/environments) named `npm-release`. Restrict deployments to the main branch. Configure any available approval protections that suit your maintainer team.
4. Do not add an npm write token to repository secrets. OIDC supplies temporary credentials to the publish job.

## Validate and release

1. Review the changes and artwork permissions. Brand artwork must not be included until the brand generator, licensing review and explicit owner approval are complete. Update `package.json` and `package-lock.json` together using e.g. `npm version patch --no-git-tag-version`; commit the version change to main. Use a new version greater than the current latest version.
2. Confirm that Package checks passes.
3. Open [Actions → npm release](https://github.com/mohit31kumar/shaitanishakti-icons/actions/workflows/publish.yml), click Run workflow, select main, and enter the expected package version. Leave publish unchecked to validate and create the tarball only.
4. Review the artifact and repeat the dispatch with publish checked when ready. The workflow verifies the package identity, checksums, and registry version before publishing.
5. Confirm the version via `npm view @shaitanishakti/icons version` and test a clean install.

The build job has read-only permissions. The separate publish job uses the npm-release environment and OIDC. Ordinary pushes run validation only; pull requests never publish. npm's first trusted publication also generates package provenance.

See [npm trusted publishing docs](https://docs.npmjs.com/trusted-publishers/) for current requirements.
