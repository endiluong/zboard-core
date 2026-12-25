# Releasing

Each folder in `packages/` is its own npm package with its own version:

| Folder | On npm | Released |
| --- | --- | --- |
| `core` | `zboard-core` | yes |
| `dom` | `zboard-core-dom` | yes |
| `react` | `zboard-core-react` | yes |
| `vue` | `zboard-core-vue` | not yet: `"private": true` in its `package.json` |

`zboard-core-react` needs the first two, so they are released with it. npm installs them by itself.

A release takes every package whose version isn't on npm yet, and skips the rest. It publishes what others need first, and makes a git tag for each, like `zboard-core-react@0.1.0`.

## The first release, once, from your own machine

npm can only trust this repo for a package that exists, so the first version of each goes by hand. You need an npm account with two-factor authentication.

```bash
git switch main && git pull && npm ci
npm login
npm run release -- --dry-run      # shows what would go to npm
npm run release
```

npm asks you to confirm in the browser. Choose to skip that for 5 minutes, or it asks again for each package.

Then remove the "Not on npm yet" note from `README.md`, and let the Release workflow do it from now on (npm 11.15 or newer: `npm install -g npm@latest`):

```bash
for p in zboard-core zboard-core-dom zboard-core-react; do
  npm trust github $p --repo endiluong/zboard-core --file release.yml --allow-publish --yes; sleep 2
done
```

npm drops this trust if no release uses it within 2 days. Run the loop again then, shortly before the next release.

## Every release after that

1. With a change that users should get, run `npm run changeset`: it asks which packages changed and how much, and writes a file that you commit with the change.
2. To release, run `npm run changeset -- version && npm install`. It raises the versions, also of packages that need a new version of another, and writes the changelogs. Merge that into `main`.
3. On GitHub: Actions, Release, Run workflow. It only shows the plan until you turn off "Only show what would be released".

## A new package

Make a folder in `packages/` with a `package.json` like the others, a `README.md`, a `tsconfig.json`, `src/` and `test/`, and a line in `MAY_IMPORT` in `packages/check-imports.mjs`. The build, the tests and GitHub's checks find it by themselves. Its first release goes by hand, as above.
