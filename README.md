# Fastest Bulk IBAN Checksum Validator in Node

[![Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![Rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/wantakimax6/fastest-bulk-iban-checksum-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![Reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/wantakimax6/fastest-bulk-iban-checksum-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the [Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) bounty on make.fun.

## What it does

`main.ts` (plain JavaScript, run by Node.js 22 as `node main.ts`) reads the
single candidate file in `/input` (or `MAKEFUN_INPUT_DIR`), validates one
candidate IBAN per line, and writes `<CC> VALID`, `<CC> INVALID`, or
`XX INVALID` per line to the matching file in `/output`
(or `MAKEFUN_OUTPUT_DIR`).

A line is valid when, after removing spaces and upper-casing, it is
15–34 characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the ISO 13616
mod-97 checksum of the rearranged string is 1. No country list or
country-specific lengths are checked.

## How it is fast

- One pass over the raw input bytes; no per-line strings, no regular
  expressions, no `BigInt`.
- The first four characters are accumulated separately from the body,
  because the checksum rearrangement moves them to the end and they
  always expand to six decimal digits (`10^6 mod 97 = 27`).
- The running body value is reduced mod 97 only when the next step
  could leave the exact-integer range of a double, so reductions are
  rare while every step stays exact.
- A line already known to be invalid is skipped to its newline with
  `Buffer.indexOf`, which scans in native code.
- Answers are written as bytes into one preallocated buffer and
  flushed with a single write.
- `package.json` declares `"type": "module"` so Node does not spend
  startup time re-parsing `main.ts` as an ES module.

## License

MIT
