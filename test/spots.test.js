// Run with: node test/spots.test.js. Unpacks every quick spot the way the app does
const assert=require('assert'),fs=require('fs'),path=require('path');global.window={};eval(fs.readFileSync(path.join(__dirname,'../spots.js'),'utf8'));
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
eval(cut('// Quick spots: one','// end of unpacking').replace(/^(const|let) /gm,'var '));
const D=window.BENCH.data;benchIndex();assert.strictEqual(BI.at.length,D.n);const T={};
for(let i=0;i<D.n;i++){const q=benchSpot(i);assert.strictEqual(new Set([...q.h,...q.b]).size,2+q.b.length);assert.strictEqual(q.b.length,3+q.street);assert(q.best<q.moves.length);
  const facing=q.moves[0][0]===5;assert.strictEqual(facing,q.toCall>0,`${i}`);assert(q.acts.filter(a=>a[0]===4).length===q.street);assert(q.moves.every(m=>m[0]<2||m[0]===5||m[1]>0));assert(q.left>=-1.6,`${i} ${q.left}`);
  const k=[0,1,2,3,0,5,6][q.moves[q.best][0]];T[k]=(T[k]||0)+1}
console.log(D.n,'quick spots passed; best plays: check',T[0],'call',T[1],'bet',T[2],'raise',T[3],'fold',T[5],'all in',T[6]);
