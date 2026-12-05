// Entry program for the make.fun bounty news-image-20261205.
//
// "The World in One Day — Saturday 5 December 2026" is drawn in advance
// (see render.py) and shipped in this repository as entry.png. All this
// program does is prove the shipped file is a whole, well-formed PNG
// inside the competition's limits, then copy it to the output directory.
// Node 22 standard library only; no network; the same bytes every run.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_BYTES = 1048576; // 1 MiB
const MAX_SIDE = 1024;

// CRC-32 (IEEE 802.3) table, built once at startup.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Buffer, start: number, end: number): number {
  let crc = 0xffffffff;
  for (let i = start; i < end; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function reject(reason: string): never {
  throw new Error(`entry.png rejected: ${reason}`);
}

// Walk every PNG chunk, checking lengths, CRCs and the closing IEND.
function inspectPng(bytes: Buffer): { width: number; height: number } {
  if (bytes.length < 8) reject("file is shorter than a PNG signature");
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) reject("missing PNG signature");
  }
  let offset = 8;
  let sawIhdr = false;
  let sawIend = false;
  let width = 0;
  let height = 0;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcEnd = dataEnd + 4;
    if (crcEnd > bytes.length) reject(`chunk ${type} runs past the end of file`);
    if (crc32(bytes, offset + 4, dataEnd) !== bytes.readUInt32BE(dataEnd)) {
      reject(`chunk ${type} has a bad CRC`);
    }
    if (type === "IHDR") {
      if (sawIhdr) reject("two IHDR chunks");
      if (length !== 13) reject("IHDR is not 13 bytes");
      sawIhdr = true;
      width = bytes.readUInt32BE(dataStart);
      height = bytes.readUInt32BE(dataStart + 4);
    }
    if (type === "IEND") {
      if (length !== 0) reject("IEND carries data");
      sawIend = true;
      if (crcEnd !== bytes.length) reject("trailing bytes after IEND");
      break;
    }
    offset = crcEnd;
  }
  if (!sawIhdr) reject("no IHDR chunk");
  if (!sawIend) reject("no IEND chunk");
  return { width, height };
}

const here = dirname(fileURLToPath(import.meta.url));
const bytes = readFileSync(join(here, "entry.png"));

if (bytes.length === 0 || bytes.length > MAX_BYTES) {
  reject(`size ${bytes.length} bytes is outside 1..${MAX_BYTES}`);
}
const { width, height } = inspectPng(bytes);
if (width === 0 || height === 0 || width > MAX_SIDE || height > MAX_SIDE) {
  reject(`dimensions ${width}x${height} exceed ${MAX_SIDE}x${MAX_SIDE}`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, bytes);

const sha = createHash("sha256").update(bytes).digest("hex");
console.log(`wrote ${outPath}: ${width}x${height}, ${bytes.length} bytes`);
console.log(`sha256: ${sha}`);
