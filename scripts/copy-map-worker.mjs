// MapLibre GL 6 resolves its web worker relative to `import.meta.url`, which a bundler rewrites.
// Copy the self-contained worker into public/ so the map can load it from our own origin
// (keeping `worker-src 'self'` in the CSP). Runs before `dev` and `build`.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs");
const target = resolve(root, "public/vendor/maplibre-gl-worker.mjs");

mkdirSync(dirname(target), { recursive: true });
copyFileSync(source, target);
console.log("[trialsignpost] copied maplibre-gl-worker.mjs to public/vendor/");
