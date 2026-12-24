// JSONL object filter: keep exactly the lines that are one JSON object,
// byte for byte, each followed by a single LF.
//
// A line ends at LF and nowhere else, so the file is handled as bytes:
// split on 0x0A only (a CR stays part of its line), a final line without
// an LF still counts, and a trailing LF starts no extra line. A line can
// only be an object if its first non-whitespace byte (JSON whitespace is
// space, tab and CR within a line) is "{"; those lines are checked with
// JSON.parse, which follows the RFC 8259 grammar exactly, and kept when
// the value is an object rather than an array or null. Kept lines are
// written from the original bytes, never re-serialised, so spacing,
// escapes, number forms, duplicate keys and CRs survive unchanged. The
// output file is always written, empty when nothing passes.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
const data = readFileSync(inputDir + "/" + inputName);

const kept = [];
let keptBytes = 0;
let start = 0;
while (start < data.length) {
  let end = data.indexOf(10, start); // LF
  if (end === -1) end = data.length;

  // First byte that is not JSON whitespace within the line.
  let i = start;
  while (i < end && (data[i] === 32 || data[i] === 9 || data[i] === 13)) i++;

  if (i < end && data[i] === 123) {
    // "{": the only lines that can be objects.
    let value;
    try {
      value = JSON.parse(data.toString("utf8", start, end));
    } catch {
      value = undefined;
    }
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      kept.push(data.subarray(start, end));
      keptBytes += end - start + 1; // line plus its LF
    }
  }
  start = end + 1;
}

const LF = Buffer.from([10]);
const parts = [];
for (const line of kept) {
  parts.push(line, LF);
}
writeFileSync(outputDir + "/" + inputName.slice(0, -3) + ".out", Buffer.concat(parts, keptBytes));
