# ASAP

A static job application tracker. Objectives and Out of scope: [README.md](README.md). These
instructions are for every agent tool that works here. Instructions for one tool go in that tool's
own file, such as `CLAUDE.md`.

## Build and test

- `npm ci`: install the dependencies.
- `npm run verify`: type check, lint, unit tests and build. The `Verify` workflow runs it on every
  pull request.
- `npm test`: the unit tests only (Vitest). Test files sit next to their module: `sync.test.ts`.

## Run

- `npm run dev`: the dev server, with hot reload.
- `npm run serve`: the built site, after `npm run build`.

## Conventions

- Work reaches `main` only through a pull request from a feature branch. The developer reviews it
  and merges with a squash merge, so the pull request title and description become the commit.
- Commit messages end with the agent's `Co-Authored-By` trailer.
- Code layout:
  - `src/data/`: the model and the rules, as plain functions without Solid, each with its tests.
  - `src/data/store.tsx`: the one data path. Components change data only through `update` or
    `updateApplication`.
  - `src/data/sync.ts`: the sync decision. `syncController.ts` connects it to the app.
  - `src/components/`, `src/pages/`: the user interface.
- Solid 2: read signals and store fields in the tracking part of an effect, never in its apply part.
  A write is visible to reads only after the current update. The lint rules check most of this.
- The data format follows the rules at the top of `src/data/model.ts`. A change to them is a
  decision in [docs/decisions.md](docs/decisions.md).
- Add a dependency only after the developer agrees. Prefer the platform and Solid's own packages.
- Nothing personal or secret goes into the repository. The Google client ID in `src/site.ts` is
  public by design.
- Text in the app states facts. It never gives the user orders.
- Documents use short sentences, one fact per sentence, in active voice.
- Review size: about 400 changed lines of production code per task, plus its tests.

## Tasks

Work is split into task files in `tasks/`, with the current cycle and the build order in
`tasks/order.md`. Build roles start only on a task in the current cycle. A task is claimed with a
draft pull request before any work, and only the role that holds a task writes its branch. A task
file's Status, Test writer and Implementer fields say what it needs next and who takes it.
Role fields use these names: claude, developer. To write a task's acceptance tests, follow
`docs/roles/test-writer.md`. To implement a task, follow `docs/roles/implementer.md`.

## Documents

- [docs/decisions.md](docs/decisions.md): the decisions, by area.
- [docs/design/product.md](docs/design/product.md): users and principles.
- [docs/design/model.md](docs/design/model.md): fields, states, derived values and sync.
- [docs/design/flows.md](docs/design/flows.md): screens and flows.
