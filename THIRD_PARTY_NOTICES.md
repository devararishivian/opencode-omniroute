# Third-party notices

This package contains code from the projects below. Each one is under the MIT License, which requires that its copyright
notice and permission notice stay with the copies. This file ships in the npm package for that reason.

## OmniRoute OpenCode plugin

- Project: `@omniroute/opencode-plugin-v2`, part of [OmniRoute](https://github.com/cheaper-inference/OmniRoute) by Diego
  Souza and contributors. The repository was at `diegosouzapw/OmniRoute` when this project started.
- License: MIT. The text is in [LICENSE](LICENSE), with the copyright line of the upstream package.
- Use: this package started as a fork of that plugin. Substantial portions of `src/` and `tests/` come from it, with
  changes.

Later upstream work that this package adapted, with its authors:

| Change here                                              | Upstream pull request                                                  | Author           |
|----------------------------------------------------------|------------------------------------------------------------------------|------------------|
| Background catalog refresh                               | [#18235](https://github.com/cheaper-inference/OmniRoute/pull/18235)    | @maxmad64bis     |
| `prefix/*` filters and `combos: false`                   | [#18135](https://github.com/cheaper-inference/OmniRoute/pull/18135)    | @maxmad64bis     |
| `freeSignals` and `freeProviders`                        | [#16800](https://github.com/cheaper-inference/OmniRoute/pull/16800)    | @maxmad64bis     |
| One refresh loop per OpenCode location                   | [#22754](https://github.com/cheaper-inference/OmniRoute/pull/22754)    | @fabioKoruja00   |
| Reload when limits or capabilities change                | [#22879](https://github.com/cheaper-inference/OmniRoute/pull/22879)    | @Prajeeth-12     |
| Effort tiers on combos                                   | [#22520](https://github.com/cheaper-inference/OmniRoute/pull/22520)    | @jeethgame       |
| Display names on combos                                  | [#22512](https://github.com/cheaper-inference/OmniRoute/pull/22512)    | @sau7777         |

## Zod

- Project: [Zod](https://github.com/colinhacks/zod) by Colin McDonnell
- License: MIT
- Use: the build bundles Zod into `dist/index.js`. It validates the plugin options.

```text
MIT License

Copyright (c) 2025 Colin McDonnell

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
