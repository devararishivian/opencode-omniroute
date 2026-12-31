# Configuration

`@devvara/oc-omniroute-plugin` connects OpenCode to an OmniRoute gateway. It publishes the gateway's model catalog,
fixes custom-provider identity, and can optionally route OpenCode's native web tools through OmniRoute REST.

```json
{
  "plugins": [
    {
      "package": "@devvara/oc-omniroute-plugin",
      "options": {
        "baseURL": "http://localhost:20128",
        "apiKey": "…"
      }
    }
  ]
}
```

## Requirements

| Component         | Supported                          | Checked with                                    |
|-------------------|------------------------------------|-------------------------------------------------|
| OpenCode V2       | `>=2.1.0 <3` (`peerDependencies`)  | `2.6.7`                                         |
| OmniRoute gateway | `>=3.8.52`                         | `3.8.56`                                        |
| Node.js           | `>=22.22.3`                        | CI runs the LTS lines 22, 24 and 26             |

## One key

The plugin uses exactly one credential: the key that connects OpenCode to OmniRoute. The same value authenticates
`/v1/models`, `/v1/search`, `/v1/web/fetch`, and every `/api/*` metadata request.

The plugin takes the first key it finds, in this order:

1. the credential stored in OpenCode for this provider ("connect integration" in the model picker);
2. the `apiKey` option;
3. the `OMNIROUTE_API_KEY` environment variable.

A stored credential therefore wins over `apiKey`. If a new key in `opencode.json` seems to have no effect, look for an
older stored one.

There is no management-token option. If that key has no management scope, the gateway refuses `/api/*` and the plugin
publishes the served catalog without enrichment: no display names, no provider markers beyond what `/v1/models` gives
you, no pricing overlay, and `usableOnly` falls back to keeping every model. Models keep working; only metadata
degrades. The plugin logs one line naming the endpoint and what is lost.

Credentials are never logged. Do not put a key in an `opencode.json` that you commit. Store it in OpenCode, or read it
from the environment with `"apiKey": "{env:OMNIROUTE_API_KEY}"`.

## Options

Unknown keys are rejected with a message naming the key, because a silently ignored option is worse than a load failure.

| Option               | Default             | Meaning                                                                |
|----------------------|---------------------|------------------------------------------------------------------------|
| `baseURL`            | — (required)        | Gateway URL, with or without a trailing `/v1`                          |
| `apiKey`             | `OMNIROUTE_API_KEY` | The one key, used for every endpoint                                   |
| `providerId`         | `omniroute`         | OpenCode provider id and model-ID prefix                               |
| `displayName`        | `OmniRoute`         | Provider name, also used as the websearch provider name                |
| `usableOnly`         | `true`              | Keep only models the gateway can actually route                        |
| `enrichment`         | `true`              | Fetch names, prices and free-tier data from `/api/*`                   |
| `providerTag`        | `true`              | Append the served prefix to every model title                          |
| `visibleModels`      | all                 | Allowlist by full id, bare suffix, or branch wildcard (`prefix/*`); `"*"` disables |
| `hiddenModels`       | none                | Denylist by full id, bare suffix, or branch wildcard (`prefix/*`)      |
| `providersAllow`     | none                | Keep only these upstream providers (supports branch wildcards `prefix/*`) |
| `combos`             | `true`              | Publish combos; set to `false` to hide every combo and skip `/api/combos` |
| `combosSource`       | `"api"`             | `"api"` folds `/api/combos`; `"models"` skips it                       |
| `freeOnly`           | `false`             | Publish free-tier models only                                          |
| `freeSignals`        | `["declared"]`      | Signals for `freeOnly`: `"declared"`, `"priced"`, `"named"`, `"provider-named"` |
| `freeProviders`      | none                | Provider prefixes admitted as free under the `provider-named` signal   |
| `toolsOnly`          | `false`             | Publish tool-calling models only                                       |
| `visionOnly`         | `false`             | Publish vision models only                                             |
| `modelCacheTtlMs`    | `300000`            | Catalog cache lifetime and background refresh interval (minimum 60000 ms) |
| `timeoutMs`          | `10000`             | Default per-request timeout                                            |
| `timeouts`           | —                   | Per-endpoint overrides: `models`, `combos`, `autoCombos`, `enrichment` |
| `usageMemory`        | `true`              | Restore recently used models the default view dropped                  |
| `logLevel`           | `"warn"`            | `error`, `warn`, `info`, `debug`                                       |
| `startupDebug`       | `false`             | Force debug logging at startup                                         |
| `apiFormat`          | —                   | `allowAnthropic`, `anthropicModels`, `anthropicPrefixes`               |
| `geminiSanitization` | `true`              | Remove tool-schema keywords that Gemini rejects, before each request   |
| `telemetry`          | `false`             | Deprecated, no effect. Still accepted; `true` logs a warning           |
| `web`                | both off            | See below                                                              |

### Web tools

Search and fetch are independent, and both are off by default.

```json
{
  "web": {
    "timeoutMs": 30000,
    "search": {
      "enabled": false,
      "maxResults": 5,
      // Only one of combo or provider at a time: `provider` wins when both are set.
      // First configure a combo or a search provider, then add one of these to your config.
      // "combo": "search",
      // "provider": "brave-search"
    },
    "fetch": {
      "enabled": false,
      "fallbackToNative": true,
      "includeMetadata": true
    }
  }
}
```

`web.search.enabled` registers OmniRoute as an OpenCode web-search provider and selects it. It only calls
`POST /v1/search`; it never changes your other tools.

`web.search.combo` (optional) is a **combo name** (e.g. `"search"`): it is sent as the request's `model`
field, which routes `/v1/search` through the combo engine instead of the gateway's auto-select. Use the
combo's **bare name**: the `/v1/search` handler looks the combo up by exact name, so the `combo/<name>` prefix
that chat endpoints accept returns a 404 here.

`web.search.provider` (optional) sends a single search provider id (e.g. `"brave-search"`) as the request's
`provider` field. `combo` and `provider` are mutually exclusive on `/v1/search`, so when both are set the
plugin sends only `provider` — it overrides the combo. With neither set, the gateway auto-selects a provider.

`web.fetch.enabled` replaces OpenCode's built-in `webfetch` with a gateway-backed one for every caller. Because that is
a bigger change than adding a provider, it is a separate switch. The replacement:

- asks for the same `webfetch` permission, with the URL as the resource, before any request — a denial is never turned
  into a gateway request;
- keeps the native input and output shape, including the 1..120 second timeout;
- maps the native `text` format to the gateway's `markdown` (the gateway serves `markdown`, `html`, `links` and
  `screenshot`, and has no plain-text format);
- falls back to the captured built-in tool when the gateway fails, unless `fallbackToNative` is `false`;
- does not fall back when the turn itself was cancelled.

Both tools omit the `provider` field on purpose. OmniRoute then selects among the search/fetch providers its operator
configured and handles failover. The plugin adds no routing heuristics of its own.

If your API key belongs to an OmniRoute key group with model rules, those rules also cover the web tools: the group must
allow the model name `search` for `/v1/search` and `web-fetch` for `/v1/web/fetch`.

MCP is not involved: the plugin never registers, replaces, or requires an OmniRoute MCP server.

## Display names

Titles lead with the provider name followed by the model name:

```text
CustomProvider - Deepseek v4.1 Flash
[Free] CustomProvider - Deepseek v4.1 Flash · 25M tokens/day
```

The provider prefix makes upstream connections findable because OpenCode's picker fuzzy-matches titles.
`providerTag: false` removes the provider prefix.

The provider is never a generated connection ID like `openai-compatible-chat-<uuid>`. For nested IDs behind a known
wrapper namespace like `no-think/custom-provider/...`, the provider is the target upstream connection
(`CustomProvider`), and
the wrapper is preserved in the title as a namespace prefix (`No-think - CustomProvider - ...`).

## Combos

- A combo that is switched off in OmniRoute is not published, because the gateway refuses requests to it.
- A display name set in OmniRoute is shown exactly as written.
- The effort levels of a combo are the ones that all its members declare. If one member declares none, or a member
  cannot be resolved, the combo offers no effort levels.

## Management endpoints and degradation

`/api/providers` drives `usableOnly`, `/api/pricing/models` plus `/api/pricing` drive names and prices, `/api/combos`
drives combos, `/api/free-tier/summary` drives free budgets. Each is optional:

- a refusal or failure keeps the last known value (memory or the on-disk snapshot) and warns once per endpoint;
- with no last known value, the catalog publishes from `/v1/models` alone;
- an empty `/api/providers` answer keeps the full catalog and warns, because "no connections described" is not proof
  that a served prefix is unroutable.

`usableOnly` drops only what it can prove unroutable: a connection that is explicitly disabled, or whose health check
reported something other than `active`. Models whose prefix the gateway never described stay published, because absence
of metadata is not evidence of a broken connection.
