# Hold'em coach change log

Newest first.

## 0.7 · 26 Dec 2026: 9,978 quick spots after the flop
You sent the PokerBench file, a research set of solved spots.
- New in Practice: "Quick spots". You get one choice on the flop, turn or river in a cash game with 100 big blinds, and see the solver's main play. You can pick the street, and whether you can check, face a bet or face a raise.
- After you answer, it shows how strong your hand is on that board, and how often a call has to win.
- If the solver bets or raises and you picked the other size, it counts as right and says so.
- Mistakes go in "My mistakes", and your weakest spots now include these.
- Checked: I replayed the betting in all 10,000 spots. 22 are left out: 6 where the pot doesn't add up, and the rest where the answer looks doubtful, like folding a full house.
- Good to know: the spots use 22 different flops, with the suits mixed up each time. The set only has the main play for each one, so unlike Full hands it can't show what a mistake costs.

## 0.6 · 26 Dec 2026: solved ranges for when someone raises
You asked for a database of solved spots. I compared what's free online and used the one whose licence allows it and whose source is clear.
- The preflop ranges from Leakproof are in: 78 solved decisions for six players with 100 big blinds, free to use with credit (CC BY 4.0).
- New in Practice: "Facing a raise", from every seat. It includes defending the big blind, and what to do when you raise and they raise again. When the best strategy mixes, more than one answer is right.
- Hands: "Someone raised" now shows these ranges in place of the two small charts I made by hand. The opening charts from LJ to the small blind come from them too.
- Review: it now checks big blind hands, and your answer when someone re-raises you.
- PokerBench, a research set with 510,000 solved spots after the flop, is the best one I found for later. Its preflop half isn't usable here, because its paper says it was taken from GTO Wizard.

## 0.5 · 26 Dec 2026: full hands, short stacks and a check on the hands you've played
You asked for it to work like GTO Wizard, GTO Strategy, DTO Poker Trainer and Poker Trainer.
- New in Practice: "Full hands". You play the flop, turn and river against an opponent who uses the best strategy. After each choice it shows what the solver does with your hand, how often, and what your choice cost. You can pick the situation and your seat.
- There are 1,400 solved hands on 18 flops: button against big blind and hijack against big blind in a cash game, and button against big blind with 30 big blinds in a tournament. They come from a solver written for this project, which is in `solver/`.
- New in Practice: "Shove or fold" for short stacks, from every seat and in the big blind.
- New in Practice: "My mistakes" keeps what you got wrong until you get it right.
- New in Practice: a goal of 20 answers a day, days in a row, levels, and a list of your weakest spots.
- New in Hands: "Short stack" charts from 2 to 20 big blinds, with or without an ante, and "On the flop", which shows how the solver plays every hand.
- New tab, Review: load hand histories from PokerStars or GGPoker after a game. It compares your first choice before the flop with the charts, lists what to work on, and shows your result by seat and your biggest losses. The hands stay on your device.
- "Sessions" is now called "Log", to make room. What you've saved is still there.
- Updates now load only when every file of the new version has arrived, so old and new parts can't mix.
- Checked: the shove chart for two players at 10 big blinds shoves 58% and calls 37%, the same as the published solution. In every solved flop, the best possible opponent could gain no more than about 1% of the pot.
- Not yet: Review doesn't check choices after the flop, and full hands have only two players, a few bet sizes and typical ranges set by hand.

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
