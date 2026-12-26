# Hold'em coach

A Texas Hold'em study app for home games and online players. It runs in the browser, can be installed on a phone, and works offline after the first visit.

Open it: https://dielzsteven.github.io/holdem-coach/

It shows your chance of winning with any cards and board, and whether a call pays. There are starting-hand charts for each seat, practice drills that keep score, a log of what you win and lose, and a guide with the odds worth memorising.

Use it to study or to go over hands afterwards. Online poker rooms ban this kind of help while you're playing.

| File | What it does |
|---|---|
| `index.html` | The page and its styles |
| `engine.js` | Ranks hands, deals out the rest of the hand to work out your odds, and finds the cards that help you |
| `app.js` | The screens, the drills, the starting-hand charts and saving |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing and offline use |
| `test/engine.test.js` | Checks the odds against known poker figures |
| `CHANGELOG.md` | What changed in each version |

Your sessions and scores stay in your own browser and are never sent anywhere. Copy the backup in Sessions to move them to another device.

Found a problem or have an idea? Use the buttons at the bottom of the app, or write to wordwise.fb@gmail.com.

To try it on a computer, run `python3 -m http.server` in this folder and open http://localhost:8000. To run the checks, use `node test/engine.test.js`.

The starting hands are a guide for cash games with about 100 big blinds. Short stacks and tournaments need different ones.
