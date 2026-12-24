<!-- nx configuration start -->

# Nx workspace guidance

- Use `pnpm nx` for project discovery and all build, lint, test, and packaging targets.
- Use `pnpm nx show project <name> --json` for resolved target configuration.
- Use Nx generators with `--dry-run` and `--no-interactive` before creating Angular projects.

<!-- nx configuration end -->

# TagCheck

TagCheck validates Google Tag Manager setups. It replays Chrome Recorder flows
in Puppeteer, captures `dataLayer` pushes and GA4 requests, and checks them
against specs built from a GTM container export. The project list is in
[README.md](README.md#workspace-topology).

## Glossary

The UI, the API and the entities use different words for the same things.

| UI               | Code                                                            | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project          | `ProjectEntity`, `projectSlug`                                  | One website under test, with its settings: website URL, pre-loading values, GTM preview URL, authentication, browser.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Test             | test event: `TestEventEntity`, `eventId`                        | One GA4 event to check. Owns a Chrome Recorder **recording** (the journey to replay), a **spec** (`SpecEntity`, the expected `dataLayer` push) and an optional item definition (`ItemDefEntity`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Run              | inspection: `inspectSingleEvent`, `singleEventInspectionRecipe` | One replay of a test in Puppeteer. Makes two checks: the **dataLayer check** (`passed`) and the **request check** (`requestPassed`: a GA4 `/g/collect` request for the event, sent to the measurement ID). `requestChecked` is false when Request Check was off; such a run is judged by its dataLayer check alone and shows the request check as Not checked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Result           | `TestEventDetailEntity`                                         | One row per run with both check results, the raw request, the captured `dataLayer`, the message and the run's screenshot (`testImage`; null for older runs). `TestEventEntity.latestTestEventDetailId` points at the latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Media            | `TestImageEntity`, `RunRecordingsService`                       | The run's screenshot (one row per run) and its screen recording, in the run's own folder `inspection_results/<eventId>/runs/<recordingKey>/recording.webm` (accompanied-mode runs also record the Tag Assistant tab to `recording-tag-assistant.webm`, served with `?view=tag-assistant`). The latest 10 runs of a test keep their recordings. `?run=<runId>` picks a run on `/videos`, `/projects/images` and `/reports/:projectSlug/:eventId`; the latest run by default. `mediaTimeline` places each recorded step on the site recording.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Report           | `IReportDetails`; `reports`, `file-reports` controllers         | A test's page (`views/detail-view` with `components/run-detail`; `?run=<runId>` opens an earlier run), the Reports page (one row per run; deleting rows deletes runs and their screenshots, not tests) and the spreadsheet export. `GET /reports/:projectSlug` flattens each test's latest result into `passed`, `requestPassed`, `requestChecked`, `hasRecording` and `lastRunAt`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Status           | `getRunStatus` (`report-detail.contracts.ts`)                   | Not run / Passed / Partial / Failed. A test has run when `lastRunAt` is set (null once every run is deleted).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Accompanied mode | `gtm-operator`                                                  | Runs a test through GTM Preview (Tag Assistant) instead of opening the site directly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| AI assist        | `AiAssistService`, `OllamaClientService`                        | Optional, app-wide (system configuration entries `aiAssist.*`): a model in Ollama on this computer suggests replacement selectors. Ollama is called only on a loopback address; TagCheck never installs it or downloads a model (it shows the `ollama pull` command). A suggestion never passes a test: the run's checks do. A step that cannot find its element throws `StepElementNotFoundError`; the run names the step in its message and keeps what the page showed (`step-failure.json` in the run's folder, `GET /ai-assist/step-failures/:projectSlug/:eventId`). `POST /ai-assist/suggestions/...` asks the model which recorded candidates the step meant (the model answers with candidate ids; the selectors come from the run); `POST /ai-assist/trials/...` runs the test headless with other selectors for that step (`RunStepOverrideService`) without changing the recording. Before a step fails, it is retried once without a model when exactly one recorded candidate carries its recorded test hook, id or name (`chooseFallbackCandidate`); the run's `step-fallbacks.json` lists those steps (`stepFallbacks` in the report), and the test page offers to save them. |

## How a run flows

```text
ng-frontend   Tests page: run-test-<event>
              TestRunningFacadeService.chooseAndRunTest
                accompanied mode  POST /datalayer/gtm-operator/:projectSlug/:eventId
                otherwise         POST /datalayer/:projectSlug/:eventId
nest-backend  controllers/gtm-operator      -> features/gtm-operator (opens GTM Preview first)
              controllers/data-layer        -> features/event-inspection (SingleEventInspectionService)
              features/web-agent/puppeteer-utils: browser, pre-loading values, screen recorder
              features/event-inspection-pipeline: singleEventInspectionRecipe
                features/inspector       replays the recording (features/web-agent), validates
                                         the dataLayer against the spec
                web-agent/action/request-interceptor  captures GA4 requests (CDP Fetch)
                features/request-processor            parses /g/collect payloads
              core/repository: TestEventDetail and TestImage rows; the run's recordings on disk
              core/events-gateway: progressUpdate over SSE (GET /events, opened during a run)
ng-frontend   the run's HTTP response updates the table row; the report page loads
              GET /reports/:projectSlug/:eventId, /videos/..., /projects/images/...
```

## Boundaries

Every `project.json` has a `scope:*` and a `type:*` tag.
`@nx/enforce-module-boundaries` in `.oxlintrc.json` enforces them:

- `scope:frontend` and `scope:backend` depend only on their own scope and
  `scope:shared` (`libs/utils`). The backend never imports Angular libraries.
- `type:app` and `type:feature` depend on feature, ui, data-access and util
  libraries; `type:ui` on ui and util; `type:data-access` on data-access and
  util; `type:util` on util only; `type:e2e` on util only.
- `libs/ui` is tagged `type:feature`: it holds routed views and injects
  `@data-access` services, not only presentational components.
- `tools/scripts` is the Nx project `tools-scripts`, so a change to a tool
  script selects the tool tests. The boundary rule is off for it: Node runs
  these scripts directly, where the `@...` path aliases do not resolve, so
  they import library files by relative path.

Inside `apps/nest-backend/src`, imports point down:
`controllers -> features -> infrastructure -> core -> shared`. A
`no-restricted-imports` override stops `infrastructure`, `core` and `shared`
from importing upward. Code that drives features, such as the Puppeteer
inspection run, belongs in `features/`.

`OsModule` (`infrastructure/os/os.module.ts`) is the single module features
import for data access: it brings the infrastructure services and re-exports
`RepositoryModule`, which gathers every repository module. A feature module
imports `OsModule` rather than `RepositoryModule` or individual repository or
infrastructure modules.

Every module lists only its own services in `providers` and imports the
module that provides any other: a second provider creates a second instance.
`ProjectAgentModule` gathers the project modules and provides nothing itself.

## Conventions

- GA4 event names, parameters and ecommerce rules follow Google's
  documentation, cited where they are used
  (`libs/utils/src/lib/functions/ga4-reference.ts`). Google does not document
  the `/g/collect` wire format; code that parses it says it was recorded from
  gtag.js.
- The example project's recordings
  (`apps/nest-backend/src/features/example-project/events`) click
  `data-testid` hooks on `ng-gtm-sample` and run against
  https://ng-gtm-sample.vercel.app. Keep those hooks stable or re-record.
- Lint with oxlint and format with oxfmt. The workspace has no ESLint.
- `any`, non-null assertions (`x!`) and unused variables are lint errors
  everywhere, specs and `tools/scripts` included. Narrow or guard values
  instead of asserting them.
- Dead code is gated by knip (`knip.json`) and a Rust `#[allow(dead_code)]`
  freeze (rustc already reports dead code; the attribute is how it gets
  hidden) as a ratchet. Keep production (`!`) and non-production project
  globs in `knip.json` disjoint, or knip silently drops the overlap from the
  production pass:
  `tools/quality/dead-code-baseline.json` lists the known findings, and
  `pnpm run dead-code:check` fails only on new ones. CI runs it with `--ci`,
  which also fails when a baseline entry is gone, so run
  `pnpm run dead-code:update` after deleting dead code. A `production` entry
  means only tests still use that code. When you replace a design, delete
  the old path instead of keeping it "for compatibility". When knip cannot
  see a real use (a CLI entry, DI by string), add an entry to `knip.json`;
  never add new dead code to the baseline. A Stop hook in
  `.claude/settings.json` runs the check before Claude Code ends a turn that
  changed code.
- `data-testid` hooks are kebab-case, area first, with the GA4 event name or
  project slug as the per-row suffix (`run-test-add_to_cart`,
  `project-open-<slug>`).
- Test frontend code that reads an API response with the JSON the endpoint
  returns (dates are strings), not a hand-built object cast to the type. A
  mapper once read a nested field the API never sent, and its specs still
  passed.
- Angular code keeps state in signals and forms in Signal Forms
  (`@angular/forms/signals`). Read route data with `toSignal` and await
  one-shot requests with `firstValueFrom`. After the await, return early
  when `DestroyRef.destroyed` is true, as `takeUntilDestroyed` did. RxJS
  stays where the code is a stream or needs its operators:
  - HttpClient API services and CDK `DataSource.connect()`;
  - SSE progress events, router events, and polling;
  - flows that order or cancel requests, such as the report table's
    effects facade.

  A `[formField]` element cannot take a `readonly` attribute (use
  `readonly()` in the schema). `(ngSubmit)` fires only with
  `FormsModule` or `ReactiveFormsModule`, so Signal Forms use `(submit)`.

## Pitfalls

- In Git Bash on Windows, unset `NX_WORKSPACE_ROOT_PATH` when its drive-letter
  case differs from the shell's working directory. The `@analogjs` Angular test
  setup fails otherwise.
- The SQLite schema comes from migrations
  (`apps/nest-backend/src/core/database/migrations`), not `synchronize`.
  Change an entity together with a new migration listed in
  `DATABASE_MIGRATIONS`; `database-migrations.spec.ts` fails while they
  disagree, and its `pendingSchemaChanges` gives the SQL to start from. A
  database created before migrations is synchronized once on its first start
  and every migration is recorded as applied, so a migration's data changes
  never run on it.
- TypeORM's SQLite driver gives the whole backend one query runner, so
  overlapping transactions would merge. `createMigratedDataSource` installs
  `core/database/sqlite-transaction-gate.ts`: transactions run one at a
  time and other queries wait for the open one. A transaction body must not
  wait for work started outside it that queries the database (it
  deadlocks). Code that calls `startTransaction` itself goes through
  `runExclusively`.
- The nest-backend bundle targets ES5 (rspack + swc without `jsc.target`).
  Functions passed to `page.evaluate` or `evaluateOnNewDocument` are compiled
  with swc helpers that do not exist in the page, so pass source strings.
  Raising the target breaks TypeORM entity initialization.
- NestJS 12 packages are ESM only. The backend bundle stays CommonJS and loads
  them with `require()`, which Node.js 24 supports.
- Two versions in `package.json` follow another package. `fastify` is the exact
  version `@nestjs/platform-fastify` pins: a second copy breaks the plugin
  types in `main.ts`. `puppeteer` stays on the major version of the
  `puppeteer-core` that `puppeteer-chromium-resolver` depends on: a run launches
  that copy, while the specs launch `puppeteer`. Puppeteer 26 also makes
  `click()` throw on a covered element, which changes how recordings replay.
- The Angular apps set `html { font-size: 62.5% }` (1rem = 10px,
  `libs/shared-styles/src/styles/_global.scss`). Tailwind's rem scale
  renders at 62.5% of its documented size, so `text-sm` is 8.75px. Size
  text with rem values on the 10px scale, such as `text-[1.4rem]` for 14px.
  `libs/shared-styles` rules are unlayered and beat Tailwind's
  `@layer utilities` (paragraph margins, for one); add the `!` suffix
  (`mx-auto!`) where a utility must win.
- ng-frontend and ng-product-doc load `prebuilt-theme-base.scss`, not a
  Material prebuilt theme: `index.scss` already emits every component
  theme, and the base adds only the app background, elevation classes and
  typography hierarchy. Define a palette with one `mat.m2-define-palette`
  call: wrapping a defined palette again drops its contrast colors.
- Angular 22 does not sanitize `img`, `source` or `video` `src`. Bind `blob:`
  URLs as plain strings; a `SafeUrl` from `bypassSecurityTrustUrl` is rendered
  as the text "SafeValue must use [property]=binding".
- Desktop releases: see [docs/desktop-release.md](docs/desktop-release.md).
  Every code merge to `main` runs the release workflow; bump `VERSION` before
  a release merge. CI never packages the desktop app, so run
  `pnpm run tauri:release:windows` locally after dependency or tooling
  upgrades.
- pnpm (11 and 12) passes a `--` separator through to scripts. Run
  `pnpm run tauri:release describe`, not `pnpm run tauri:release -- describe`.
- Vercel deploys only `main` (`vercel.json`). Pull request previews come from
  `.github/workflows/vercel-previews.yaml`, which deploys the sites whose Nx
  project is affected. Register a new Vercel site in
  `tools/scripts/vercel/preview-targets`.
- The Vercel sites' Content Security Policy is written into the built pages
  after the build (`tools/scripts/csp`; decisions in
  [docs/specs/web-content-security-policy.md](docs/specs/web-content-security-policy.md)).
  On the strict sites (`ng-product-doc`, `ng-tag-build`) the build refuses a
  page with an inline event handler, and a request to a new outside origin is
  blocked until the origin is in `SITE_POLICIES`. After such a change run
  `pnpm nx run <site>:csp-check`. The policy header in the root `vercel.json`
  holds `frame-ancestors` only: a fetch directive there would also restrict
  the sample site and Storybook.
- ng-tag-build's initial bundle is about 686 kB against its 750 kB warning
  budget, and `libs/shared-styles` counts against it. Its global styles
  (`tag-build-indigo-pink.scss`, `tag-build.scss`) theme only the Material
  components it renders: add a component's theme to
  `styles/_tag-build-components.scss` when the site starts rendering it.
  The bundler splits per file, so a Material, CDK or `@angular/forms` file
  the shell (toolbar, footer) uses carries everything the lazy pages use
  from it into the initial bundle. The toolbar's language picker is a
  native `<select>` for that reason: `mat-select` added about 200 kB. A
  dynamic import of a CommonJS package (such as exceljs) still adds the
  bundler's interop helpers to the initial bundle. Prefer `mat.*-overrides` mixins with only the tokens you change
  over `mat.*-color` / `mat.*-theme`.
- The pre-commit hook runs `nx affected -t test,test-node --base=HEAD --parallel=3`
  with task-level selection (`nest-backend:test` runs unit tests only, and
  `tools-scripts` covers Vitest and `node:test` tool specs). At six in
  parallel, vitest workers ran out of memory (`DataCloneError: ... out of memory`)
  and timing-sensitive specs timed out. If a project fails only there but passes
  alone, retry the commit.
- In CI (`.github/workflows/build.yml`), pull requests run full tests,
  coverage, dead-code gate, format check, and SonarCloud scan, while `lint`,
  `typecheck-spec`, and `typecheck-tools` run only on tasks affected against
  the pull request's base branch (`origin/<base_ref>`). Pushes to `develop`
  and `main` run all checks across every project.
- Git exports `GIT_DIR` and `GIT_INDEX_FILE` to hooks. The pre-commit hook
  unsets them before the tests, and a spec that runs git in a temp directory
  must pass an environment without `GIT_*` variables: otherwise `git init`
  re-initialises the repository being committed to, and from a linked worktree
  that sets `core.bare = true` on the main checkout (`git config core.bare false`
  repairs it).
- Headful GTM runs (accompanied mode) leave their Chromium window open on
  purpose, for inspection. Close it yourself.
