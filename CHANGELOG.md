# Hold'em coach change log

Newest first.

## 0.4 · 26 Dec 2026: report a problem
- "Report a problem" and "Suggest an improvement" are at the bottom of every tab. Each opens an email to wordwise.fb@gmail.com, with "Hold'em coach" in the subject so it's easy to tell from WordWise and Board Solver mail.
- A problem report fills in the version, the tab, and the hand or practice question on screen, so it can be tried again. Your logged sessions, wins and losses are never put in.
- "Copy address" is there for phones without an email app set up.

## 0.3 · 26 Dec 2026: on GitHub
- The app has its own GitHub project and web address.
- It can be installed on a phone or computer, and it works offline after the first visit.
- When there's a newer version, a button appears to load it.
- The code is split into files: the poker maths in `engine.js` and the screens in `app.js`.
- The checks on the odds are kept in `test/engine.test.js`, so they can be run after every change.

## 0.2 · 26 Dec 2026: home games
You play mostly at home with friends and sometimes online. The first version didn't cover pots where people just call before the flop.
- New in Hands: "Someone just called", with what to raise, call or fold from an early or late seat, and how big to raise.
- New in Practice: a "Friends just call" drill with its own score.
- New in Guide: tips for home games and for playing online.

## 0.1 · 26 Dec 2026: first version
- Odds: your chance of winning against 1 to 8 opponents, how often a call has to win, and the cards that improve your hand. You can set how loosely the opponents play.
- Hands: which hands to raise from each of 8 seats, and what to do when someone has already raised.
- Practice: "Raise or fold" and "Call or fold" drills, with the reason after each answer.
- Sessions: a log of buy-ins, cash-outs and hours, with a running total, your hourly result and a backup you can copy.
- Guide: hand ranks, the chance of hitting a draw, how often a call has to win, and common matchups.
- Checked: all 2,598,960 five-card hands are ranked correctly, and the odds match known figures (aces beat kings 82% of the time).
