import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;
const PNG_SIGNATURE: readonly number[] = [
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
];

function fail(message: string): never {
  throw new Error(message);
}

// Build the standard CRC-32 table (polynomial 0xEDB88320) once at startup.
const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Buffer, start: number, end: number): number {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface PngInfo {
  width: number;
  height: number;
}

function validatePng(bytes: Buffer): PngInfo {
  if (bytes.length < PNG_SIGNATURE.length) {
    fail(`entry.png is too short (${bytes.length} bytes) to be a PNG`);
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      fail("entry.png does not start with the PNG signature");
    }
  }

  let offset = PNG_SIGNATURE.length;
  let width = 0;
  let height = 0;
  let seenIhdr = false;
  let seenIend = false;
  let chunkIndex = 0;

  while (offset < bytes.length) {
    // Every chunk is: 4-byte length, 4-byte type, data, 4-byte CRC.
    if (bytes.length - offset < 12) {
      fail(`truncated PNG chunk header at byte ${offset}`);
    }
    const dataLength = bytes.readUInt32BE(offset);
    const typeStart = offset + 4;
    const dataStart = offset + 8;
    const dataEnd = dataStart + dataLength;
    const crcEnd = dataEnd + 4;
    if (dataEnd < dataStart || crcEnd > bytes.length) {
      fail(`PNG chunk at byte ${offset} extends past the end of the file`);
    }

    let type = "";
    for (let i = typeStart; i < dataStart; i += 1) {
      const code = bytes[i];
      const isLetter =
        (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a);
      if (!isLetter) {
        fail(`PNG chunk at byte ${offset} has a non-letter type byte`);
      }
      type += String.fromCharCode(code);
    }

    const storedCrc = bytes.readUInt32BE(dataEnd);
    const computedCrc = crc32(bytes, typeStart, dataEnd);
    if (storedCrc !== computedCrc) {
      fail(`CRC-32 mismatch in PNG chunk ${type} at byte ${offset}`);
    }

    if (chunkIndex === 0 && type !== "IHDR") {
      fail(`first PNG chunk must be IHDR, found ${type}`);
    }

    if (type === "IHDR") {
      if (seenIhdr) {
        fail("entry.png contains more than one IHDR chunk");
      }
      if (dataLength !== 13) {
        fail(`IHDR chunk must be 13 bytes, found ${dataLength}`);
      }
      seenIhdr = true;
      width = bytes.readUInt32BE(dataStart);
      height = bytes.readUInt32BE(dataStart + 4);
      if (width < 1 || width > MAX_DIMENSION) {
        fail(`PNG width ${width} is outside 1..${MAX_DIMENSION}`);
      }
      if (height < 1 || height > MAX_DIMENSION) {
        fail(`PNG height ${height} is outside 1..${MAX_DIMENSION}`);
      }
    } else if (type === "IEND") {
      if (dataLength !== 0) {
        fail(`IEND chunk must be empty, found ${dataLength} bytes`);
      }
      if (crcEnd !== bytes.length) {
        fail("IEND chunk is not at the exact end of entry.png");
      }
      seenIend = true;
    }

    offset = crcEnd;
    chunkIndex += 1;
  }

  if (!seenIhdr) {
    fail("entry.png has no IHDR chunk");
  }
  if (!seenIend) {
    fail("entry.png has no IEND chunk at the end of the file");
  }
  return { width, height };
}

function main(): void {
  const sourcePath = fileURLToPath(new URL("./entry.png", import.meta.url));

  let bytes: Buffer;
  try {
    bytes = readFileSync(sourcePath);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    fail(`cannot read entry.png beside main.ts (${sourcePath}): ${reason}`);
  }

  if (bytes.length < 1 || bytes.length > MAX_BYTES) {
    fail(`entry.png size ${bytes.length} bytes is outside 1..${MAX_BYTES}`);
  }

  const { width, height } = validatePng(bytes);

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outputDir, { recursive: true });
  const outputPath = join(outputDir, "entry.png");
  writeFileSync(outputPath, bytes);

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  console.log(`wrote ${outputPath}`);
  console.log(`dimensions ${width}x${height}`);
  console.log(`bytes ${bytes.length}`);
  console.log(`sha256 ${sha256}`);
}

main();
