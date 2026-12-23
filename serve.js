// Serves the page to this machine, with the viewer and the samples beside
// it, as the site has them.
//
//   bun run serve

import { serve } from "./pmd-web/serve.js";

console.log(
  `The page is at http://localhost:${serve(undefined, import.meta.dir).port}/`,
);
