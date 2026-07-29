/**
 * Copies resvg's wasm out of node_modules and next to the render code, so it
 * can be loaded with a plain relative path at runtime.
 *
 * Vercel's file tracing does not reliably follow a `require.resolve` into
 * node_modules for a non-JS asset, and a relative path under `lib/` is covered
 * by the `includeFiles` glob in vercel.json. Copying rather than committing
 * keeps it in step with the installed package version.
 */
import { copyFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

const source = require.resolve('@resvg/resvg-wasm/index_bg.wasm');
const target = fileURLToPath(new URL('../lib/assets/resvg.wasm', import.meta.url));

await mkdir(fileURLToPath(new URL('../lib/assets/', import.meta.url)), { recursive: true });
await copyFile(source, target);

console.log(`copied resvg wasm -> lib/assets/resvg.wasm`);
