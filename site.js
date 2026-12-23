// Puts the site in dist: the page, the viewer, the module, the samples that
// the page shows with the licence of their fonts, and the headers that
// Cloudflare sends with them.
//
//   bun run site

import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

const here = import.meta.dir;
const viewer = join(here, "pmd-web");
const dist = join(here, "dist");
const page = await Bun.file(join(here, "index.html")).text();

// The samples are the ones that the page names.
const named = [
  ...page.matchAll(/samples\/([\w-]+)\.pmd|data-sample="([\w-]+)"/g),
].map((found) => found[1] ?? found[2]);
const samples = [...new Set(named)].sort();
if (!samples.length) throw new Error("index.html names no sample");
if (!(await Bun.file(join(viewer, "pmd.wasm")).exists()))
  throw new Error("pmd-web/pmd.wasm is not built: bun run build");

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, "samples"), { recursive: true });
const copies = [
  [join(here, "index.html"), join(dist, "index.html")],
  ...["pmd.js", "pmd-view.js", "pmd.wasm"].map((file) => [
    join(viewer, file),
    join(dist, file),
  ]),
  ...samples.map((name) => [
    join(viewer, "pmd-rs", "spec", "samples", `${name}.pmd`),
    join(dist, "samples", `${name}.pmd`),
  ]),
  // The samples embed fonts, and the licence of the fonts goes with them.
  [
    join(viewer, "pmd-rs", "spec", "samples", "OFL.txt"),
    join(dist, "samples", "OFL.txt"),
  ],
];
let bytes = 0;
for (const [from, to] of copies) {
  await cp(from, to);
  bytes += Bun.file(to).size;
}
// Cloudflare reads this file and does not serve it.
await cp(join(here, "_headers"), join(dist, "_headers"));
console.log(
  `dist: ${copies.length} files, ${bytes} bytes, with the samples ${samples.join(", ")}`,
);
