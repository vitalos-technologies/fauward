/**
 * Writes the settings of one Worker for `wrangler deploy --secrets-file` (docs/deploy-cloudflare.md):
 *   node scripts/cloudflare-settings.mjs <file> <NAME> [<NAME>...]
 * Each name is read from the environment. One that isn't set is left out and named, so that it's seen, and
 * wrangler then keeps the value the Worker already has. Values are never printed.
 */
import { writeFileSync } from "node:fs";

const [file, ...names] = process.argv.slice(2);
if (!file || names.length === 0) throw new Error("usage: cloudflare-settings.mjs <file> <NAME>...");

const found = Object.fromEntries(names.map((name) => [name, process.env[name]?.trim()]).filter(([, value]) => value));
const missing = names.filter((name) => !(name in found));
writeFileSync(file, JSON.stringify(found), { mode: 0o600 });
console.log(`${Object.keys(found).length} settings passed on: ${Object.keys(found).join(", ") || "none"}`);
if (missing.length) console.log(`not set in GitHub, left as they are: ${missing.join(", ")}`);
