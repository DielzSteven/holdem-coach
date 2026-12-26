// Run with: node test/engine.test.js
const assert=require('assert'),E=require('../engine.js');
const C=s=>[...s.matchAll(/../g)].map(m=>E.RANKS.indexOf(m[0][0])*4+'shdc'.indexOf(m[0][1]));
// Every five-card hand, against the published counts
const n=Array(9).fill(0);for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)for(let c=b+1;c<52;c++)for(let d=c+1;d<52;d++)for(let e=d+1;e<52;e++)n[E.ev([a,b,c,d,e])>>20]++;
assert.deepStrictEqual(n,[1302540,1098240,123552,54912,10200,5108,3744,624,40]);
// Known all-in matchups, in percent
for(const[h,o,want]of[['AsAh','KK',82],['QsQh','AKs',54],['2s2h','AKo',52.5],['AsKh','AQo',74]]){const got=E.simulate(C(h),[],1,new Set([o]),false,200000).eq*100;assert(Math.abs(got-want)<1,`${h} against ${o}: ${got}`)}
// Two pair with three pairs, the low straight, and kickers
const v=s=>E.ev(C(s));
assert(v('AsAhKsKhQsQd2c')>v('AsAhKsKhJsTd2c'));assert(v('As2h3d4c5s')<v('2h3d4c5s6s'));assert.strictEqual(v('AsKhQdJcTs2h3d'),v('AdKcQsJhTd4c5h'));
assert.deepStrictEqual(E.outs(C('AsKs'),C('Qs7s2h')).map(o=>o.cards.length),[9,6]);
assert.strictEqual(new Set(E.ORDER).size,169);assert.strictEqual(E.parse('77+,ATs+,A5s-A4s').size,8+4+2);
// The version in the app is the newest one in the change log
const fs=require('fs'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
assert.strictEqual(R('app.js').match(/VERSION='([\d.]+)'/)[1],R('CHANGELOG.md').match(/^## ([\d.]+)/m)[1]);
const V=R('app.js').match(/VERSION='([\d.]+)'/)[1],P=R('index.html');assert(P.includes(`data-v="${V}"`));for(const m of P.matchAll(/\.js\?v=([\d.]+)/g))assert.strictEqual(m[1],V);
console.log('All engine checks passed');
