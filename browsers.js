// Goes through the page in real browser engines.
//
//   bun run browsers                 Chrome, WebKit (on a Mac) and Firefox
//   bun run browsers webkit firefox  only these
//
// The viewer is gone through on this page as it is in its own repository,
// and then what the page adds to it, which is in checks.js. A check that
// fails makes the command fail.

import { across, viewer } from "./pmd-web/browsers/run.js";
import { serve } from "./pmd-web/serve.js";
import { page } from "./checks.js";

const server = serve(0, import.meta.dir);
const failures = await across(
  `http://localhost:${server.port}/`,
  async (call, view) => [
    ...(await viewer(call, view)),
    ...JSON.parse(await call(page)),
  ],
);
server.stop(true);
process.exit(failures ? 1 : 0);
