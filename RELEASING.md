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

## From your own machine

You need an npm account with two-factor authentication.

```bash
git switch main && git pull && npm ci
npm login
npm run release -- --dry-run      # shows what would go to npm
npm run release
```

npm asks you to confirm in the browser. Choose to skip that for 5 minutes, or it asks again for each package.

- npm needs a minute or two before a new version shows. A new package shows `0.0.0-stage` until then. Wait, and don't run the release again.
- In WSL npm can't open a browser and stops with "Set the BROWSER environment variable". Run `npm config set browser false` once: npm then only prints the link.
- A 403 means that two-factor authentication is still off on your npm account.

## From GitHub

The Release workflow can do it instead, once npm trusts this repo. That needs npm 11.15 or newer (`npm install -g npm@latest`) and a package that is on npm already:

```bash
for p in zboard-core zboard-core-dom zboard-core-react; do
  npm trust github $p --repo endiluong/zboard-core --file release.yml --allow-publish --yes; sleep 2
done
```

npm drops this trust if no release uses it within 2 days. Run the loop again then, shortly before the next release.

## Every release

1. With a change that users should get, run `npm run changeset`: it asks which packages changed and how much, and writes a file that you commit with the change.
2. To release, run `npm run changeset -- version && npm install`. It raises the versions, also of packages that need a new version of another, and writes the changelogs. Merge that into `main`.
3. Run `npm run release` on your machine as above, or on GitHub: Actions, Release, Run workflow. That one only shows the plan until you turn off "Only show what would be released".

## A new package

Make a folder in `packages/` with a `package.json` like the others, a `README.md`, a `tsconfig.json`, `src/` and `test/`, and a line in `MAY_IMPORT` in `packages/check-imports.mjs`. The build, the tests and GitHub's checks find it by themselves. Its first release goes from your own machine.
