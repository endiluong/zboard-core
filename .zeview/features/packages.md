# The packages as npm gives them

A developer installs the packages from npm in their own project, reads the README and copies its code.

## Sub-features

- `install` works in an empty project, with types.
- `readme-code` compiles as it is written.
- `contents` has only the build, the README, the license and `package.json`.
- `release-plan` takes every released package whose version isn't on npm yet.

## How to get to it (user POV)

- `npm install zboard-core zboard-core-dom zboard-core-react`

## Driving it with npm

Preconditions: the npm registry can be reached.

- **Install and compile.** Run `npm run test:pack`. It packs the packages, installs them in an empty project and prints `FAILS=0`.
- **Release plan.** Run `npm run release -- --dry-run`. It lists what would go to npm, or says that there is nothing to release.

## Gotchas

- Never run `npm run release` without `-- --dry-run`: only the owner publishes.
- Pictures in a package README need full addresses, or npm doesn't show them.

## Checks

- `npm run test:pack` covers `install`, `readme-code` and `contents`.
- `npm test -- build.test` covers `release-plan`.
