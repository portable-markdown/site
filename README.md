# portablemarkdown.com

The page for [portablemarkdown.com](https://portablemarkdown.com). It says what [Portable Markdown](https://github.com/portable-markdown/spec) is, and shows it: the samples of the specification are open in the viewer, and a visitor can open a file of their own. The page is one HTML file, and its scripts run with [Bun](https://bun.sh).

## The viewer

The viewer is in the `pmd-web` directory, which is the [`pmd-web`](https://github.com/portable-markdown/pmd-web) repository as a submodule. Inside it is the implementation, and inside that the specification with its samples. The page needs all three, so clone with them:

```
git clone --recurse-submodules git@github.com:portable-markdown/site.git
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

## Licence

MIT. See [`LICENSE`](LICENSE).
