# Contributing to Beehive

Thank you for your interest in contributing to Beehive! This guide outlines how to set up your local development environment, project coding standards, and the pull request submission process.

## Prerequisites

- **Node.js**: 22.13 or later.
- **npm**: Bundled with Node.js.
- **Git**: For version control.

## Getting Started

1. Fork and clone the repository:

   ```sh
   git clone https://github.com/<your-username>/beehive.git
   cd beehive
   ```

2. Install dependencies:

   ```sh
   npm ci
   ```

3. Start the local development server:
   ```sh
   npm run dev
   ```

4. **Optional — live CUGA and Hive data**: The CUGA Studio (`/cuga`) and Hive Fleet
   (`/hive`) tabs work in a guided demo without any backend. To connect them to real
   services, copy the variable names from `.env.example`, export them, and start the
   `/api` server beside the dev server:
   ```sh
   npm run server  # http://127.0.0.1:8787 — keep this running in a second terminal
   ```
   See `.env.example` for the full list of variables and what each one controls.
   Service credentials belong in that server process, never in the React bundle.

## Project structure

The main directories you will work in:

| Path                | Purpose                                                                 |
| ------------------- | ----------------------------------------------------------------------- |
| `src/pages/`        | One component per route (Home, About, Contact, NotFound, CUGA, Hive)    |
| `src/components/`   | Shared layout components (`Layout`, `ErrorBoundary`)                    |
| `src/lib/`          | Client helpers for the `/api` server (`http.ts`, `useServiceStatus.ts`) |
| `src/data/`         | Shared static data (agent roster used by Home and About)                |
| `server/`           | Small Node server; the only place service credentials may live          |
| `docs/`             | Architecture notes                                                      |

For the full project structure see [`README.md`](README.md).

## Development Scripts

The following npm scripts are available:

| Command                 | Purpose                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`           | Starts Vite dev server with hot module replacement                                 |
| `npm run build`         | Runs TypeScript compiler checks (`tsc -b`) and builds production assets in `dist/` |
| `npm run preview`       | Locally serves the production build in `dist/`                                     |
| `npm run lint`          | Runs ESLint checks across TypeScript and React files                               |
| `npm run format`        | Automatically formats files using Prettier                                         |
| `npm run format:check`  | Verifies that all files conform to Prettier formatting                             |
| `npm test`              | Runs unit tests once via Vitest                                                    |
| `npm run test:coverage` | Runs unit tests with Istanbul/V8 coverage reporting (enforces 80% threshold)       |

## Quality Standards

Before submitting a pull request, ensure all four validation checks pass cleanly:

```sh
npm run lint
npm run format:check
npm test
npm run build
```

### Working Agreements

- **Surgical changes**: Make PR-sized changes focused on one concern. Avoid bundling drive-by refactorings or stylistic adjustments.
- **Minimal complete solutions**: Every modified line should trace directly to the issue or feature requirement.
- **IBM Carbon components**: Prefer Carbon Design System (`@carbon/react`) components and tokens over ad-hoc CSS or custom primitives.
- **Test coverage**: Every behavioral change or new feature must ship with corresponding Vitest tests (`*.test.tsx`). The project maintains an 80% coverage threshold.
- **TypeScript strict mode**: Ensure strict typing without suppressing type errors or using unnecessary `any` casts.

## Commit Guidelines and DCO

All commits must be signed off under the Developer Certificate of Origin (DCO). Use the `-s` flag when committing:

```sh
git commit -s -m "🌱 chore: concise description of change"
```

## Pull Request Process

1. Create a branch from a fresh copy of the default branch:

   ```sh
   git checkout -b <type>/<short-description>
   ```

2. Follow PR title conventions:
   - `✨ feat: ...` for new features
   - `🐛 fix: ...` for bug fixes
   - `📖 docs: ...` or `📖 proposal: ...` for documentation and proposals
   - `🌱 chore: ...` for maintenance, tests, or refactoring
   - `⚠️ breaking: ...` for breaking changes

3. In the pull request description, explain the rationale (why) rather than just what was changed. Reference relevant issues using `Closes #N` or `Refs #N`.
