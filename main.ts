// One-line BTC price call for the "Rapid BTC Call Sprint" bounty.
//
// A small Node program using only the standard library. It keeps the
// entry — a single original sentence calling where Bitcoin goes next
// after the drop below $46,000 — as a string constant, checks it against
// the sealed rules (UTF-8 text, 1 to 160 characters, one line, not only
// whitespace), writes it to entry.txt inside the directory named by
// MAKEFUN_OUTPUT_DIR (or /output when that variable is unset), and then
// reads the file back to make sure the bytes on disk are exactly the
// call, nothing added and nothing lost.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const callLine =
  "BTC holds $42,000 and reclaims $50,000 in two weeks: the $42k wick flushed leveraged longs, and panic at a two-year low is capitulation, not a new leg down.";

const MIN_CHARS = 1;
const MAX_CHARS = 160;

function abort(reason: string): never {
  console.error("entry rejected:", reason);
  process.exit(1);
}

function checkCall(line: string): { chars: number; bytes: number } {
  if (line.trim() === "") {
    abort("the call is blank or only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    abort("the call must fit on one line");
  }
  const chars = Array.from(line).length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    abort(`the call is ${chars} characters; the limit is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  const bytes = Buffer.byteLength(line, "utf8");
  // One clean sentence, as the judge's first criterion asks: a second
  // sentence or a stray sentence break would split the call, so refuse
  // anything that is not exactly one sentence ending in a full stop.
  const inner = line.slice(0, -1);
  if (!line.endsWith(".") || inner.includes(".")) {
    abort("the call must be exactly one sentence ending in a full stop");
  }
  // One committed sentence: direction + level + timeframe + the read
  // behind it, with no hedging in both directions at once.
  if (!/\$42,000/.test(line) || !/\$50,000/.test(line)) {
    abort("the call must name its levels ($42,000 hold, $50,000 reclaim)");
  }
  if (!/two weeks/.test(line)) {
    abort("the call must name its timeframe");
  }
  return { chars, bytes };
}

function main(): void {
  const { chars, bytes } = checkCall(callLine);

  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }
  const targetPath = join(targetDir, "entry.txt");

  // Write the call exactly as it stands — no trailing newline, no extra
  // whitespace, so the file content is the call and only the call.
  writeFileSync(targetPath, callLine, { encoding: "utf8" });

  // Read the file back and compare byte for byte against the call. Doing
  // the comparison on raw buffers catches encoding drift that a decoded
  // string comparison would silently smooth over.
  const onDisk = readFileSync(targetPath);
  const wanted = Buffer.from(callLine, "utf8");
  if (onDisk.length !== wanted.length || !onDisk.equals(wanted)) {
    abort("entry.txt on disk does not match the call byte-for-byte");
  }
  if (onDisk.includes(0x0a) || onDisk.includes(0x0d)) {
    abort("entry.txt contains a newline byte");
  }

  console.log(
    `entry.txt written to ${targetDir} (${chars} characters, ${bytes} bytes, verified byte-for-byte)`,
  );
}

main();
