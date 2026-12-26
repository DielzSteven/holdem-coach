# Hold'em coach

A Texas Hold'em study app for home games and online players. It runs in the browser, can be installed on a phone, and works offline after the first visit.

Open it: https://dielzsteven.github.io/holdem-coach/

It shows your chance of winning with any cards and board, and whether a call pays. You can play full hands against a solved strategy and see what each choice costs, drill short-stack shoves, answer quick spots after the flop, and load hand histories from online games to find your mistakes. There are also starting-hand charts for each seat, a log of what you win and lose, and a guide with the odds worth memorising.

Use it to study or to go over hands afterwards. Online poker rooms ban this kind of help while you're playing.

| File | What it does |
|---|---|
| `index.html` | The page and its styles |
| `engine.js` | Ranks hands, deals out the rest of the hand to work out your odds, and finds the cards that help you |
| `ranges.js` | What to do before the flop once someone raises, from Leakproof (see Credits) |
| `charts.js` | Starting-hand charts, and the solved shove-or-fold charts |
| `review.js` | Reads PokerStars and GGPoker hand histories and compares them with the charts |
| `solved-0.js` to `solved-2.js` | The solved full hands: button against big blind, hijack against big blind, and a 30 big blind tournament |
| `spots.js` | The quick spots after the flop, from PokerBench (see Credits) |
| `app.js` | The screens, the drills and saving |
| `solver/` | The C programs that made the solved hands and shove charts, and `pack.py`, which turns their output into the files above |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing and offline use |
| `test/` | Checks on the odds, the hand-history reader and the solved hands |
| `CHANGELOG.md` | What changed in each version |

Your sessions, scores and hand histories stay in your own browser and are never sent anywhere. Copy the backup in Sessions to move them to another device.

Found a problem or have an idea? Use the buttons at the bottom of the app, or write to wordwise.fb@gmail.com.

To try it on a computer, run `python3 -m http.server` in this folder and open http://localhost:8000. To run the checks, use `for t in test/*.js; do node $t; done`.

The solved hands cover two players, a few bet sizes and ranges set by hand, so they're good for learning and not exact for every game. The starting hands are a guide for cash games with about 100 big blinds. Short stacks and tournaments need different ones.

## Credits

Preflop ranges: [Leakproof](https://github.com/a-hanamoto/leakproof-preflop-ranges) 6max-100bb-norake 1.0.0, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: stored in a smaller format by `solver/ranges.py`. In the opening charts, a hand counts as a raise if it raises at least half the time.

Quick spots: [PokerBench](https://huggingface.co/datasets/RZ412/PokerBench) by Richard Zhuang and others ([paper](https://arxiv.org/abs/2501.08328)), [Apache License 2.0](licenses/Apache-2.0.txt). Changed: only the after-the-flop test set, checked and stored in a smaller format by `solver/pokerbench.js`.
