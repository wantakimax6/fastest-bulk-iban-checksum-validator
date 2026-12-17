// Fastest Bulk IBAN Checksum Validator in Node
// Bounty: https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9
//
// One pass over the input bytes. For each line, spaces are skipped and
// a-z is folded to A-Z as bytes arrive. The first four characters
// (country code + check digits) are accumulated separately from the
// rest of the line, because the ISO 13616 rearrangement moves those
// four characters to the end: the rearranged number is
// body followed by head, and head always expands to six decimal
// digits (two letters, then two digits), so with 10^6 mod 97 = 27
// the checksum is ((body mod 97) * 27 + head) mod 97.
//
// body is only reduced mod 97 when the next step could leave the
// exact-integer range of a double: a digit step is safe while
// body <= 900719925474098 and a letter step (multiply by 100) while
// body <= 90071992547409, since 2^53 - 1 = 9007199254740991.
// A line that is already known to be invalid (bad character, digit
// in the country code, letter in the check digits, or a 35th
// character) is skipped to its newline with Buffer.indexOf, which
// scans in native code. Answers are written as bytes into one
// preallocated buffer and flushed with a single write.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const name = readdirSync(inDir)[0];
let buf = readFileSync(inDir + '/' + name);

// Graded input ends every line with LF, the last one included. If a
// local file does not, append one LF so the loops below can rely on
// every line being terminated (empty input stays empty: no lines).
if (buf.length > 0 && buf[buf.length - 1] !== 10) {
  buf = Buffer.concat([buf, Buffer.from([10])]);
}

let out = Buffer.allocUnsafe(buf.length + 11);
let o = 0;
const n = buf.length;
let i = 0;

while (i < n) {
  let pos = 0; // non-space characters seen on this line
  let c0 = 88; // 'X'
  let c1 = 88; // 'X'
  let head = 0; // first four characters as a decimal number
  let body = 0; // remaining characters as a decimal number
  let bad = 0;

  line: {
    // Country code and check digits: letters, letters, digits, digits.
    while (pos < 4) {
      const b = buf[i++];
      if (b === 32) continue;
      if (b === 10) break line;
      const d = b - 48;
      let v;
      if ((d >>> 0) < 10) {
        v = d;
      } else {
        const l = (b | 32) - 97;
        if ((l >>> 0) < 26) v = l + 10;
        else {
          bad = 1;
          i = buf.indexOf(10, i) + 1;
          break line;
        }
      }
      if (pos < 2) {
        if (v < 10) {
          bad = 1;
          i = buf.indexOf(10, i) + 1;
          break line;
        }
        if (pos === 0) c0 = v + 55;
        else c1 = v + 55;
        head = head * 100 + v;
      } else {
        if (v >= 10) {
          bad = 1;
          i = buf.indexOf(10, i) + 1;
          break line;
        }
        head = head * 10 + v;
      }
      pos++;
    }

    // Account part: letters and digits, at most 30 more characters
    // (34 in total). A 35th character settles the line as invalid.
    for (;;) {
      const b = buf[i++];
      if (b === 32) continue;
      if (b === 10) break;
      const d = b - 48;
      if ((d >>> 0) < 10) {
        if (body > 900719925474098) body %= 97;
        body = body * 10 + d;
      } else {
        const l = (b | 32) - 97;
        if ((l >>> 0) >= 26) {
          bad = 1;
          i = buf.indexOf(10, i) + 1;
          break;
        }
        if (body > 90071992547409) body %= 97;
        body = body * 100 + l + 10;
      }
      pos++;
      if (pos === 35) {
        bad = 1;
        i = buf.indexOf(10, i) + 1;
        break;
      }
    }
  }

  // !bad already implies the pattern matched and pos <= 34.
  const valid = !bad && pos >= 15 && ((body % 97) * 27 + head) % 97 === 1;
  if (pos < 2) {
    c0 = 88;
    c1 = 88;
  }
  if (o + 11 > out.length) {
    const grown = Buffer.allocUnsafe(out.length * 2 + 11);
    out.copy(grown);
    out = grown;
  }
  out[o++] = c0;
  out[o++] = c1;
  out[o++] = 32;
  if (valid) {
    out[o++] = 86; // V
    out[o++] = 65; // A
    out[o++] = 76; // L
    out[o++] = 73; // I
    out[o++] = 68; // D
    out[o++] = 10;
  } else {
    out[o++] = 73; // I
    out[o++] = 78; // N
    out[o++] = 86; // V
    out[o++] = 65; // A
    out[o++] = 76; // L
    out[o++] = 73; // I
    out[o++] = 68; // D
    out[o++] = 10;
  }
}

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
