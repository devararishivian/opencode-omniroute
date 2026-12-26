<div align="center">

# oc-omniroute-plugin

Use your [OmniRoute](https://github.com/cheaper-inference/OmniRoute) gateway in [OpenCode](https://opencode.ai) V2.\
A clean model picker, effort levels, and optional web search and fetch, with one API key.

[![npm version](https://img.shields.io/npm/v/@devvara/oc-omniroute-plugin.svg?color=cb3837)](https://www.npmjs.com/package/@devvara/oc-omniroute-plugin)
[![npm downloads](https://img.shields.io/npm/dm/@devvara/oc-omniroute-plugin.svg)](https://www.npmjs.com/package/@devvara/oc-omniroute-plugin)
[![CI](https://github.com/devararishivian/opencode-omniroute/actions/workflows/ci.yml/badge.svg)](https://github.com/devararishivian/opencode-omniroute/actions/workflows/ci.yml)
[![OpenCode V2](https://img.shields.io/badge/OpenCode-v2-black.svg)](https://opencode.ai)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Install](#install) · [Web tools](#web-search-and-fetch) · [Options](#options) · [Configuration guide](docs/configuration.md) · [Migration](docs/migration.md) · [Changelog](CHANGELOG.md)

</div>

![The OpenCode model picker with OmniRoute models, each title led by its provider](assets/model-picker.png)

A gateway can list hundreds of raw models, among them image generators, embeddings, and one row for each effort level.
This plugin reads that list, keeps the models you can chat with, and keeps it up to date while OpenCode runs.

This is an independent community project. It is not an official OmniRoute or OpenCode package.

## Features

- **Chat models only.** Image, embedding, audio, video, and rerank models stay out of the picker.
- **One row per model.** Rows such as `claude-opus-5-low` and `claude-opus-5-high` become one model with effort levels
  that you choose in OpenCode.
- **Searchable titles.** The provider comes first: `Nvidia - Deepseek v4.1 Flash`.
- **Honest `Free` labels.** A model without price data is not shown as free.
- **Usable models only.** Models of a provider connection that is disabled or unhealthy are hidden.
- **Combos.** Your OmniRoute combos appear with their display names. Combos that are switched off are left out.
- **Web search and fetch (optional).** They use the REST API of OmniRoute, without an MCP server.
- **One key.** The same API key covers models, metadata, search, and fetch.

<details>
<summary>More screenshots</summary>

Effort levels of a model:

![The OpenCode variant dialog with the levels max, xhigh, high, medium, and low](assets/effort-levels.png)

A session that fetches a web page through a free model:

![An OpenCode session with an OmniRoute model that fetched example.com](assets/active-session.png)

</details>

## Install

You need OpenCode V2 and a running OmniRoute gateway. See [Compatibility](#compatibility) for the versions.

1. Add the plugin to `~/.config/opencode/opencode.json` for all projects, or to the `opencode.json` of one project:

   ```json
   {
     "plugins": [
       {
         "package": "@devvara/oc-omniroute-plugin",
         "options": {
           "baseURL": "https://omniroute.example.com",
           "apiKey": "{env:OMNIROUTE_API_KEY}"
         }
       }
     ]
   }
   ```

2. Set `OMNIROUTE_API_KEY` in your environment and restart OpenCode.
3. Open `/models`. On the first start, OpenCode downloads the plugin from npm, so the models can take a moment to appear.

You do not need `npm install` or `bun add`. OpenCode keeps its own copy of the plugin. To download it before the first
start, run `opencode plugin add @devvara/oc-omniroute-plugin`.

You can also store the key in OpenCode with "connect integration" in the model picker. A stored key wins over `apiKey`.

<details>
<summary>You added OmniRoute by hand before</summary>

Remove the `omniroute` entry from the `provider` block of your `opencode.json`, then follow the steps above. The plugin
finds the models, limits, and capabilities itself.

</details>

<details>
<summary>You use <code>@omniroute/opencode-plugin-v2</code></summary>

1. In `opencode.json`, change the package name to `@devvara/oc-omniroute-plugin` and remove `managementReadToken`.
2. Delete the old catalog snapshot, then restart OpenCode:

   ```sh
   rm -f ~/.local/share/opencode/plugins/omniroute-omniroute.json
   ```

The [migration guide](docs/migration.md) lists every difference.

</details>

### Update

```sh
opencode plugin update @devvara/oc-omniroute-plugin
```

Then restart OpenCode. `opencode plugin list` shows the version in use. If an older guide made you install the package
with `bun add` or `npm install`, that copy is not used and you can remove it.

If the picker still shows old models, delete `~/.local/share/opencode/plugins/omniroute-omniroute.json` and restart
OpenCode. The plugin builds the file again.

## Web search and fetch

Both tools are off by default. Turn on one or both in the plugin options:

```json
{
  "web": {
    "search": { "enabled": true },
    "fetch": { "enabled": true }
  }
}
```

- **Search** adds OmniRoute as a web search provider in OpenCode and selects it.
- **Fetch** replaces the `webfetch` tool of OpenCode. It asks for the same permission before each request. If the gateway
  fails, it falls back to the original tool.

If your API key belongs to an OmniRoute key group with model rules, the group must allow the model names `search` and
`web-fetch`.

You do not need the OmniRoute MCP server for this. If you use that server for other tools, you can keep it.

## Options

Only `baseURL` is required. These are the options that most people change:

| Option               | Default        | Meaning                                                        |
|----------------------|----------------|----------------------------------------------------------------|
| `baseURL`            | (required)     | URL of your OmniRoute gateway                                  |
| `apiKey`             | —              | Gateway key. Without it, `OMNIROUTE_API_KEY` is used           |
| `usableOnly`         | `true`         | Hide models of disabled or unhealthy provider connections      |
| `visibleModels`      | all            | Show only these models. Accepts IDs and `prefix/*`             |
| `hiddenModels`       | none           | Hide these models. Accepts IDs and `prefix/*`                  |
| `combos`             | `true`         | Set to `false` to hide all combos                              |
| `freeOnly`           | `false`        | Show free models only                                          |
| `web.search.enabled` | `false`        | Search the web through OmniRoute                               |
| `web.fetch.enabled`  | `false`        | Fetch web pages through OmniRoute                              |

The [configuration guide](docs/configuration.md) has all options, the key order, and what happens when the gateway
refuses a request.

## Compatibility

| Component         | Supported       | Checked with                                       |
|-------------------|-----------------|----------------------------------------------------|
| OpenCode V2       | `>=2.1.0 <3`    | `2.6.7`                                            |
| OmniRoute gateway | `>=3.8.52`      | `3.8.56`                                           |
| Node.js           | `>=22.22.3`     | CI runs the LTS lines 22, 24, and 26               |

## Help and contributing

Report a bug or ask for a feature in [GitHub Issues](https://github.com/devararishivian/opencode-omniroute/issues). Give
your OpenCode, OmniRoute, and plugin versions. Remove API keys, tokens, and private gateway addresses from logs first.

To contribute, open a pull request to the `develop` branch. Run these commands before you do:

```sh
bun install
bun run typecheck
bun run build
bun run test
```

If the plugin is useful to you, a star or a [sponsorship](https://github.com/sponsors/devararishivian) helps to keep it
maintained.

## Acknowledgements

- [OmniRoute](https://github.com/cheaper-inference/OmniRoute) by [Diego Souza](https://github.com/diegosouzapw) and
  contributors. This plugin started as a fork of its `@omniroute/opencode-plugin-v2`, and much of the code still comes
  from there.
- Authors of later OmniRoute changes that this plugin adapted: [@maxmad64bis](https://github.com/maxmad64bis) (background
  refresh, `combos: false`, prefix filters, free signals), [@fabioKoruja00](https://github.com/fabioKoruja00) (refresh in
  each location), [@Prajeeth-12](https://github.com/Prajeeth-12) (reload on changed limits),
  [@jeethgame](https://github.com/jeethgame) (effort levels on combos), and [@sau7777](https://github.com/sau7777) (combo
  display names).
- [pi-omniroute-sync](https://github.com/JasonLandbridge/pi-omniroute-sync) by
  [JasonLandbridge](https://github.com/JasonLandbridge) and contributors. It inspired the chat-only filter, the search
  for effort levels in two places, and the provider-first titles.
- [OpenCode](https://github.com/anomalyco/opencode) by its team and contributors gives the plugin API.
- [Zod](https://github.com/colinhacks/zod) by Colin McDonnell checks the options. The package includes a copy of it.

[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) links each adapted pull request and has the license texts.

The makers of OmniRoute and OpenCode do not make, support, or endorse this plugin. Product names identify the programs
that it works with and belong to their owners.

## License

[MIT](LICENSE). See [NOTICE](NOTICE) for the origin of the code and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for
the code from other projects.
