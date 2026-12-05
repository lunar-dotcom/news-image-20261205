// Delivering the finished broadsheet image is the whole job here: the
// artwork sits beside this script; we copy it where the grader collects it.
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const scriptFolder = path.dirname(fileURLToPath(import.meta.url));
const artworkPath = path.join(scriptFolder, "entry.png");

function chosenDeliveryFolder(): string {
  const override = process.env.MAKEFUN_OUTPUT_DIR?.trim();
  if (override) {
    return path.resolve(override);
  }
  return "/output";
}

function insistArtworkExists(candidate: string): void {
  if (!fs.existsSync(candidate)) {
    throw new Error(
      `Cannot deliver the broadsheet: no artwork found at ${candidate}. ` +
        "Build entry.png next to main.ts first, then run this again.",
    );
  }
  const details = fs.statSync(candidate);
  if (!details.isFile() || details.size === 0) {
    throw new Error(`Artwork at ${candidate} is not a usable file.`);
  }
}

function confirmPngSignature(candidate: string): void {
  // Every genuine PNG opens with the same eight signature bytes;
  // checking them catches a renamed or half-written file early.
  const expectedOpening = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const handle = fs.openSync(candidate, "r");
  try {
    const opening = Buffer.alloc(expectedOpening.length);
    const readCount = fs.readSync(handle, opening, 0, opening.length, 0);
    const matches =
      readCount === expectedOpening.length &&
      expectedOpening.every((byte, index) => opening[index] === byte);
    if (!matches) {
      throw new Error(
        `Artwork at ${candidate} does not start with a PNG signature; ` +
          "refusing to deliver a file the grader cannot open.",
      );
    }
  } finally {
    fs.closeSync(handle);
  }
}

function deliverBroadsheet(): void {
  insistArtworkExists(artworkPath);
  confirmPngSignature(artworkPath);
  const deliveryFolder = chosenDeliveryFolder();
  fs.mkdirSync(deliveryFolder, { recursive: true });
  const deliveredPath = path.join(deliveryFolder, "entry.png");
  fs.copyFileSync(artworkPath, deliveredPath);
  const sentBytes = fs.statSync(artworkPath).size;
  const landedBytes = fs.statSync(deliveredPath).size;
  if (sentBytes !== landedBytes) {
    throw new Error(
      `Copy looks truncated: ${sentBytes} bytes sent, ${landedBytes} landed.`,
    );
  }
  console.log(`Broadsheet delivered to ${deliveredPath} (${landedBytes} bytes).`);
}
deliverBroadsheet();
