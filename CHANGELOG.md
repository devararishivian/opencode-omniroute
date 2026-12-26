# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- Corrected the install and update steps in the README. OpenCode installs the plugin itself, and
  `opencode plugin update` updates it. `bun update` and `npm update` do not change the copy that OpenCode runs.

## [0.1.6] - 2026-12-27

### Added

- Effort levels on combos: a combo offers the levels that all its members declare. *(Credit: adapted from upstream PR
  [#22520](https://github.com/cheaper-inference/OmniRoute/pull/22520) by @jeethgame, MIT License).*
- Combo display names set in OmniRoute are shown as written. *(Credit: adapted from upstream PR
  [#22512](https://github.com/cheaper-inference/OmniRoute/pull/22512) by @sau7777, MIT License).*
- `THIRD_PARTY_NOTICES.md`, shipped in the package. It has the license of Zod, which `dist/index.js` contains and which
  earlier releases did not include, and it links the upstream pull requests adapted here.

### Changed

- Checked with OpenCode `2.6.7` and OmniRoute `3.8.56`. The supported minimums stay at `>=2.1.0` and `>=3.8.52`.
- CI runs the Node.js LTS lines 22, 24, and 26. Development types follow Node.js 26.
- Restructured the README, replaced the screenshots, and updated links to the new home of the OmniRoute repository.

### Deprecated

- `telemetry` has no effect, because OpenCode runs these models without the AI SDK. The option is still accepted, and
  `true` logs a warning.

### Fixed

- `geminiSanitization` had no effect on current OpenCode versions. Tool schemas are now cleaned in the session hooks,
  before each request to a Gemini model.
- Opening a second project stopped the catalog refresh of the first one. Each OpenCode location now has its own refresh.
  *(Credit: adapted from upstream PR [#22754](https://github.com/cheaper-inference/OmniRoute/pull/22754) by @fabioKoruja00, MIT License).*
- Changed limits, capabilities, effort levels, and combo details now reach a running session. *(Credit: adapted from
  upstream PR [#22879](https://github.com/cheaper-inference/OmniRoute/pull/22879) by @Prajeeth-12, MIT License).*
- Combos that are switched off in OmniRoute are no longer published. The gateway refuses requests to them.
- Corrected the documented API key order: the credential stored in OpenCode, then `apiKey`, then `OMNIROUTE_API_KEY`.

## [0.1.5] - 2026-12-06

### Changed

- Updated the `@opencode/plugin` devDependency to `2.4.5`; typecheck, build, and all 538 tests pass with no source
  changes. The peer range stays `>=2.1.0 <3`.
- Aligned dev type packages: `@types/bun` and `bun-types` to `1.4.5`, and `@types/node` to `22.20.7` (staying on the
  Node 22 LTS line rather than jumping to 26.x).
- Refreshed the documented compatibility matrix to OpenCode V2 `2.4.5` and OmniRoute `3.8.54`, while keeping the
  supported minimums at `>=2.1.0` and `>=3.8.52`. No runtime changes were needed: the OpenCode plugin API surfaces used
  by this plugin are unchanged and the OmniRoute `/v1/*` REST contract remains additive.

## [0.1.4] - 2026-11-09

### Added

- Background catalog refresh loop aligning the served catalog with the gateway automatically over `modelCacheTtlMs`
  (minimum 60s period) without requiring an OpenCode service restart. *(Credit: Backported with attribution from
  upstream PR #18235 by @maxmad64bis, MIT License).*
- Branch wildcard filtering (`prefix/*`) in `visibleModels`, `hiddenModels`, and `providersAllow`, allowing entire
  provider branches (e.g. `anthropic/*`, `opencode-go/*`) to be included or excluded in a single entry.
- Option `combos` (boolean, default: `true`). Setting `combos: false` suppresses all combo publishing and skips
  `/api/combos` requests for users who only want standalone models. *(Credit: Backported with attribution from upstream
  PR #18135 by @maxmad64bis, MIT License).*
- Inferred free signals via `freeSignals` option (`"declared"`, `"priced"`, `"named"`, `"provider-named"`) and
  `freeProviders`, allowing `freeOnly` to detect free models based on zero pricing ($0) or `-free` naming suffixes,
  labelled `(free, inferred)`. *(Credit: Backported with attribution from upstream PR #16800 by @maxmad64bis, MIT
  License).*
- Non-overlapping background execution with safe timer unref and host cleanup disposal on plugin unload.
- Immediate cache eviction for previous credential keys upon connection credential changes.
- Documented explicit minimum and tested versions for OpenCode V2 (`>=2.1.0`, tested on `2.2.6`) and OmniRoute
  (`>=3.8.52`, tested on `3.8.53`).

### Changed

- Updated `@opencode/plugin` to `2.2.6` and verified full compatibility across OpenCode 2.2.2 through 2.2.6 releases.
- Clarified `modelCacheTtlMs` documentation to describe both cache TTL and background refresh period.

## [0.1.3] - 2026-10-29

### Changed

- Updated `@opencode/plugin` to `2.2.1` and verified full compatibility with OpenCode 2.2.0 and 2.2.1 releases.
- Confirmed stability across the OpenCode 2.2.x changes (Promise API shift in `@opencode/ai`, provider removals/renames,
  OpenTUI 0.7 requirements for TUI plugins, and new optional model fields).

No plugin source changes were required; catalog publishing, model mapping, tool transforms, and web search/fetch
behavior remain unchanged.

## [0.1.2] - 2026-10-23

### Changed

- Updated `@opencode/plugin` to `2.1.3` and its internal OpenCode packages to the matching release. The plugin API is
  unchanged; the host-side update includes the provider `baseURL` override fix and more tolerant agent color handling.
- Updated `@types/bun` and `bun-types` to `1.4.4` for the Bun 1.4.4 type definitions.
- Updated `@types/node` to `22.20.5`, staying on the Node 22 line declared by `engines.node` and used by CI.
- Pinned `packageManager` to `bun@1.4.4`.

No plugin source changes were required; catalog, web search, and web fetch behavior is unchanged.

## [0.1.1] - 2026-10-21

### Added

- Official repository, homepage, and issue tracker metadata in `package.json`.
- Exported subpath `./server` in `package.json` for OpenCode runtime loaders.
- Expanded discoverability keywords in `package.json` (`ai-agent`, `coding-agent`, `ai-gateway`, `model-router`,
  `web-search`, `web-fetch`).
- Automated GitHub Actions CI workflow for test, typecheck, and build steps.
- GitHub Issue Forms with security reminders for bug reports and feature requests.
- Dependabot configuration for weekly dependency and GitHub Actions updates.

### Fixed

- Replaced residual private provider names in comments and fixtures with generic examples, preventing leaks in compiled
  declaration files (`dist/*.d.ts`).
- Included `supportsThinking` in model capability reasoning mapping in `src/shared/models-map.ts`.
- Propagated per-request timeout in `OmniRouteWebClient.fetch`, bounding requests to caller-defined timeouts and
  forwarding `timeout` in request bodies.
- Validated search queries in `OmniRouteWebClient.search` to reject empty or whitespace queries before network
  roundtrips.
- Supported string content and camelCase `publishedAt` timestamp fields in search result processing.
- Handled empty content responses (e.g. 404 pages) in web fetch without throwing.

## [0.1.0] - 2026-10-21

### Added

- Initial release of `@devvara/oc-omniroute-plugin`.
- Dynamic OmniRoute model catalog discovery with OpenCode V2 plugin architecture.
- Automatic filtering of non-chat models (image generators, embeddings, video, audio, rerank).
- Dual-level reasoning effort tier discovery with native OpenCode variants (`low`, `medium`, `high`, `xhigh`, `max`).
- Provider-first model naming (`Provider - Model Name`) with clean repository prefix stripping.
- Suppression of false `Free` badges on unpriced models (`cost: []`), preserving `[Free]` only for genuine free models.
- Usable-only upstream provider filtering (`usableOnly: true`).
- Optional REST-based web search (`/v1/search`) and web fetch (`/v1/web/fetch`) tools with native permission assertions
  and automatic fallback.
- Single API key configuration for inference, web tools, and metadata.
- In-memory TTL cache with on-disk warm startup snapshot.
