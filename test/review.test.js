// Run with: node test/review.test.js. The hands are made up, in the sites' text layout
const assert=require('assert'),{readHand,review}=require('../review.js');
const seats=Array.from({length:6},(_,i)=>`Seat ${i+1}: ${i===2?'Hero':'p'+(i+1)} ($2 in chips)`).join('\n');
const a=`PokerStars Hand #101:  Hold'em No Limit ($0.01/$0.02 USD) - 2026/12/20 20:00:00 ET
Table 'Test' 6-max Seat #3 is the button
${seats}
p4: posts small blind $0.01
p5: posts big blind $0.02
*** HOLE CARDS ***
Dealt to Hero [Ah Kd]
p6: folds
p1: folds
p2: folds
Hero: raises $0.03 to $0.05
p4: folds
p5: calls $0.03
*** FLOP *** [2s 7h Kc]
p5: checks
Hero: bets $0.08
p5: folds
Uncalled bet ($0.08) returned to Hero
Hero collected $0.11 from pot
*** SUMMARY ***
Total pot $0.11 | Rake $0
Seat 3: Hero (button) collected ($0.11)`;
const h=readHand(a);assert.strictEqual(h.p,6);assert(Math.abs(h.net-3)<1e-9,h.net);assert.strictEqual(h.board.length,3);
const b=`Poker Hand #RC102: Hold'em No Limit ($0.01/$0.02) - 2026/12/20 20:02:00
Table 'Test' 6-max Seat #1 is the button
${seats}
p2: posts small blind $0.01
Hero: posts big blind $0.02
*** HOLE CARDS ***
Dealt to p1
Dealt to Hero [7c 2d]
p4: folds
p5: calls $0.02
p6: raises $0.06 to $0.08
p1: folds
p2: folds
Hero: folds
p5: calls $0.06
*** FLOP *** [2s 7h Kc]
*** SUMMARY ***`;
const g=readHand(b);assert.strictEqual(g.p,8);assert(Math.abs(g.net+1)<1e-9);assert.strictEqual(g.pos.p1,6);assert.strictEqual(g.pos.p4,3);
const c=a.replace('#101','#103').replace('Ah Kd','7h 2c'),d=a.replace('#101','#104').replace('Hero: raises $0.03 to $0.05','Hero: folds').replace(/p5: calls[\s\S]*from pot/,'');
const t=`PokerStars Hand #105: Tournament #9, $1+$0.10 USD Hold'em No Limit - Level V (100/200) - 2026/12/20
Table '9 1' 9-max Seat #1 is the button
Seat 1: Hero (1600 in chips)
Seat 2: x: y (3000 in chips)
Seat 3: big (2,400 in chips)
Hero: posts the ante 25
x: y: posts the ante 25
big: posts the ante 25
x: y: posts small blind 100
big: posts big blind 200
*** HOLE CARDS ***
Dealt to Hero [As 5c]
Hero: raises 1375 to 1575 and is all-in
x: y: folds
big: calls 1375
*** FLOP *** [2s 7h Kc]
*** TURN *** [2s 7h Kc] [Kd]
*** RIVER *** [2s 7h Kc Kd] [9d]
*** SHOW DOWN ***
big collected 3325 from pot
*** SUMMARY ***`;
const T=readHand(t);assert.strictEqual(T.p,6);assert.strictEqual(T.board.length,5);assert.strictEqual(T.net,-8);assert.strictEqual(T.stack,8);
const R=review([a,b,c,d,t,a].join('\n\n\n'));
assert.strictEqual(R.n,5);assert.strictEqual(R.bad,0);assert.strictEqual(R.checked,4);assert.strictEqual(R.right,2);
assert.deepStrictEqual(R.leaks.map(x=>x.did+x.want).sort(),['FoldRaise','RaiseFold']);assert.strictEqual(R.pfr,3);
const {firstChoice,secondChoice}=require('../review.js');
// Big blind against a button raise: K9 suited calls or raises, 72 offsuit folds
const e=a.replace('#101','#106').replace('[Ah Kd]','[Kh 9h]').replace(/Seat #3/,'Seat #1').replace('p4: posts small blind $0.01\np5: posts big blind $0.02','p2: posts small blind $0.01\nHero: posts big blind $0.02').replace(/p6: folds[\s\S]*from pot/,'p4: folds\np5: folds\np6: folds\np1: raises $0.03 to $0.05\np2: folds\nHero: folds\nUncalled bet ($0.03) returned to p1\np1 collected $0.05 from pot');
let x=firstChoice(readHand(e));assert.strictEqual(x.kind,'face');assert.strictEqual(x.did,'Fold');assert.strictEqual(x.want,'Call');
x=firstChoice(readHand(e.replace('[Kh 9h]','[7h 2c]')));assert.strictEqual(x.want,'Fold');
assert.strictEqual(firstChoice(readHand(e.replace('to $0.05','to $0.12'))),null);
// Raising AA on the button, then folding to a re-raise
const y=a.replace('#101','#107').replace('[Ah Kd]','[Ah Ad]').replace(/p5: calls[\s\S]*from pot/,'p5: raises $0.23 to $0.28\nHero: folds\nUncalled bet ($0.23) returned to p5\np5 collected $0.11 from pot');
x=secondChoice(readHand(y));assert.strictEqual(x.kind,'again');assert.notStrictEqual(x.want,'Fold');assert.strictEqual(secondChoice(readHand(a)),null);
console.log('All hand-history checks passed');
