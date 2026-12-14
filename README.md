# word-frequency-top10

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/atu098/word-frequency-top10/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/atu098/word-frequency-top10/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
Entry for the make.fun bounty "Fastest Top-10 Word Frequency Sprint in Node".

`main.ts` reads the only file in `$MAKEFUN_INPUT_DIR` (or `/input`),
counts the lowercase words in it, and writes the ten most frequent
words with their counts to the matching `.out` file in
`$MAKEFUN_OUTPUT_DIR` (or `/output`), highest count first and ties
in ascending lexicographic order.

It scans the raw bytes once with a custom open-addressing hash
table (hash, offset, count, length per slot), allocating no string
per word occurrence; hash hits are verified byte for byte, so long
words and crafted hash collisions are counted exactly.

Run it with:

    node main.ts
