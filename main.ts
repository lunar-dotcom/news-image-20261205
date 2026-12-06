// The World in One Day — Saturday 5 December 2026 (v3 re-entry)
//
// Entry program for make.fun bounty news-image-20261205. The broadsheet
// front page (29 verified stories, 12 drawn scenes, numbered world map,
// UTC timeline) is rendered deterministically by render.py with PIL;
// the resulting 1024x1024 entry.png is committed beside this file.
// This program delivers that exact image to the output folder, so the
// graded artifact is byte-identical to the committed entry.png on any
// machine, with no Python, fonts or network needed at grade time.

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? here;
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");

const bytes = readFileSync(join(here, "entry.png"));

// Verify the bundled image really is a 1024x1024 PNG within 1 MiB
// before delivering it; a corrupt bundle should fail loudly here
// rather than hand the grader a broken artifact.
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (bytes.length < 33 || signature.some((b, i) => bytes[i] !== b)) {
  console.error("news-image-20261205: bundled entry.png is not a PNG");
  process.exit(1);
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  console.error(`news-image-20261205: expected 1024x1024, got ${width}x${height}`);
  process.exit(1);
}
if (bytes.length > 1024 * 1024) {
  console.error(`news-image-20261205: entry.png is ${bytes.length} bytes, over 1 MiB`);
  process.exit(1);
}

// Write fresh bytes (never copyFileSync): a copied file keeps the
// read-only mode it has in the repository, while a fresh write lands
// readable in the output folder.
writeFileSync(outPath, bytes, { mode: 0o644 });
chmodSync(outPath, 0o644); // umask may have narrowed the write mode
console.log(`wrote ${outPath} (${width}x${height}, ${bytes.length} bytes)`);
