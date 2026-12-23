# portablemarkdown.com

The page for [portablemarkdown.com](https://portablemarkdown.com). It says what [Portable Markdown](https://github.com/portable-markdown/spec) is, and shows it: the samples of the specification are open in the viewer, and a visitor can open a file of their own. The page is one HTML file, and its scripts run with [Bun](https://bun.sh).

## The viewer

The viewer is in the `pmd-web` directory, which is the [`pmd-web`](https://github.com/portable-markdown/pmd-web) repository as a submodule. Inside it is the implementation, and inside that the specification with its samples. The page needs all three, so clone with them:

```
git clone --recurse-submodules https://github.com/portable-markdown/site.git
```

In a clone without them, run `git submodule update --init --recursive`.

## See the page

```
rustup target add wasm32-unknown-unknown
bun run build
bun run serve
```

`bun run build` compiles the module of the viewer, which needs Rust. `bun run serve` serves the page with the viewer and the samples beside it, as the site has them, and prints its address.

`bun run browsers` goes through the page in Chrome, WebKit and Firefox, and fails if a check fails. It runs the checks of the viewer on this page, and then checks what the page adds: the document in other styles, and what each sample says to try. `bun run browsers webkit` runs one engine.

`bun run check`, or `bun check`, goes through the formatting of the scripts and nothing else: the tests of this repository are the ones in the browsers, and there is no type check, because the scripts are plain JavaScript. `bun run format` formats them.

## The site

`bun run site` builds the module and puts the page, the viewer, the module, the samples that the page shows and the licence of the fonts in them in `dist`, which is all that the site is. Cloudflare serves it from the files alone, and is connected to this repository: when `main` changes it runs `cloudflare.sh`, which fetches the submodules, installs Rust and runs `bun run site`, and then deploys the directory as `wrangler.jsonc` says. `_headers` says that a sample is text, so that Cloudflare sends it compressed.

A change to the viewer or to the implementation reaches the site when the `pmd-web` submodule is moved to it here.

## Licence

MIT. See [`LICENSE`](LICENSE).
