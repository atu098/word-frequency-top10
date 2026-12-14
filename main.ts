// Draft notes:
// - Input is guaranteed ASCII: lowercase a-z words separated by
//   spaces, tabs, LFs and CRs. So a byte above 'a'-1 is a letter
//   and anything else ends a word; no regex or split is needed,
//   and no string is allocated for the ~200k word occurrences.
// - Counting uses my own open-addressing hash table over the raw
//   bytes: each slot holds hash, start offset, count and length
//   in one Int32Array. A plain object would miscount the word
//   "constructor"; a Map would hash a fresh string per word.
// - The hash only picks a slot. On a hit the stored word is
//   compared byte for byte (backwards, so long words sharing a
//   long prefix differ sooner), so crafted hash collisions and
//   3,000-letter words are counted exactly, never merged.
// - Counts live in Int32 slots, far past the 131,074 maximum.
// - Table capacity follows the file size (load stays low for
//   the many-distinct-word tests) and doubles if ever needed.
// - Top 10: scan only the distinct words once, keep a small
//   sorted list ordered by count descending, then word bytes
//   ascending (a prefix word first, via the length fallback).
//   Most candidates are rejected by count against 10th place;
//   ties at 10th are settled lexicographically, never by the
//   order words first appeared in the text.
const fs = require('node:fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = fs.readdirSync(inDir);
let inName = names[0];
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith('.in')) { inName = names[i]; break; }
}
const buf = fs.readFileSync(inDir + '/' + inName);
const n = buf.length;
const bytes = new Uint8Array(buf.buffer, buf.byteOffset, n);

// Capacity: power of two, at least a quarter of the file size
// (distinct words are far fewer), capped, with room to grow.
let cap = 16384;
while (cap < (n >> 3) && cap < 131072) cap <<= 1;
let mask = cap - 1;
let table = new Int32Array(cap << 2); // hash, start, count, len
let slots = new Int32Array(cap);      // slot index per distinct word
let distinct = 0;

function grow() {
  const old = table;
  const oldSlots = slots;
  cap <<= 1;
  mask = cap - 1;
  table = new Int32Array(cap << 2);
  slots = new Int32Array(cap);
  for (let i = 0; i < distinct; i++) {
    const o = oldSlots[i] << 2;
    let slot = old[o] & mask;
    while (table[(slot << 2) + 2] !== 0) slot = (slot + 1) & mask;
    const t = slot << 2;
    table[t] = old[o];
    table[t + 1] = old[o + 1];
    table[t + 2] = old[o + 2];
    table[t + 3] = old[o + 3];
    slots[i] = slot;
  }
}

// Lexicographic byte order; negative when word A comes first.
function compareWords(aStart, aLen, bStart, bLen) {
  const m = aLen < bLen ? aLen : bLen;
  for (let i = 0; i < m; i++) {
    const d = bytes[aStart + i] - bytes[bStart + i];
    if (d !== 0) return d;
  }
  return aLen - bLen;
}

let start = -1;
let hash = 0;
for (let i = 0; i < n; i++) {
  const b = bytes[i];
  if (b > 96) { // a-z
    if (start < 0) { start = i; hash = 0; }
    hash = Math.imul(hash, 37) + b;
  } else if (start >= 0) {
    const len = i - start;
    let h = hash | 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    let slot = h & mask;
    for (;;) {
      const t = slot << 2;
      const count = table[t + 2];
      if (count === 0) {
        if (distinct > (cap >> 1) + (cap >> 2)) {
          grow();
          slot = h & mask;
          continue;
        }
        table[t] = h;
        table[t + 1] = start;
        table[t + 2] = 1;
        table[t + 3] = len;
        slots[distinct++] = slot;
        break;
      }
      if (table[t] === h && table[t + 3] === len) {
        const s = table[t + 1];
        let same = true;
        for (let j = len - 1; j >= 0; j--) {
          if (bytes[s + j] !== bytes[start + j]) { same = false; break; }
        }
        if (same) { table[t + 2] = count + 1; break; }
      }
      slot = (slot + 1) & mask;
    }
    start = -1;
  }
}
if (start >= 0) { // last word, no whitespace after it
  const len = n - start;
  let h = hash | 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  let slot = h & mask;
  for (;;) {
    const t = slot << 2;
    const count = table[t + 2];
    if (count === 0) {
      if (distinct > (cap >> 1) + (cap >> 2)) {
        grow();
        slot = h & mask;
        continue;
      }
      table[t] = h;
      table[t + 1] = start;
      table[t + 2] = 1;
      table[t + 3] = len;
      slots[distinct++] = slot;
      break;
    }
    if (table[t] === h && table[t + 3] === len) {
      const s = table[t + 1];
      let same = true;
      for (let j = len - 1; j >= 0; j--) {
        if (bytes[s + j] !== bytes[start + j]) { same = false; break; }
      }
      if (same) { table[t + 2] = count + 1; break; }
    }
    slot = (slot + 1) & mask;
  }
}

// Keep the best ten distinct words, best first.
const topSlot = new Int32Array(10);
let topSize = 0;
for (let i = 0; i < distinct; i++) {
  const slot = slots[i];
  const t = slot << 2;
  const count = table[t + 2];
  if (topSize === 10) {
    const lastT = topSlot[9] << 2;
    const lastCount = table[lastT + 2];
    if (count < lastCount) continue;
    if (count === lastCount &&
        compareWords(table[t + 1], table[t + 3],
                     table[lastT + 1], table[lastT + 3]) >= 0) continue;
  }
  let pos = topSize < 10 ? topSize : 9;
  while (pos > 0) {
    const prevT = topSlot[pos - 1] << 2;
    const prevCount = table[prevT + 2];
    if (count < prevCount) break;
    if (count === prevCount &&
        compareWords(table[t + 1], table[t + 3],
                     table[prevT + 1], table[prevT + 3]) >= 0) break;
    topSlot[pos] = topSlot[pos - 1];
    pos--;
  }
  topSlot[pos] = slot;
  if (topSize < 10) topSize++;
}

let out = '';
for (let i = 0; i < topSize; i++) {
  const t = topSlot[i] << 2;
  out += buf.toString('latin1', table[t + 1], table[t + 1] + table[t + 3]);
  out += ' ' + table[t + 2] + '\n';
}
const outName = inName.endsWith('.in')
  ? inName.slice(0, -3) + '.out'
  : inName + '.out';
fs.writeFileSync(outDir + '/' + outName, out);
