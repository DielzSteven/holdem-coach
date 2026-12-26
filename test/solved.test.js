// Run with: node test/solved.test.js. Checks the solved hands: cards, frequencies, and that the solver never picks a clearly worse option
const assert=require('assert'),fs=require('fs'),path=require('path');global.window={};let total=0;
for(const n of[0,1,2]){
  eval(fs.readFileSync(path.join(__dirname,`../solved-${n}.js`),'utf8'));const D=window.SOLVED[n],B=Buffer.from(D.hands,'base64');assert.strictEqual(B.length,D.count*D.size);
  let bad=0,all=0;
  for(let i=0;i<D.count;i++){let o=i*D.size;const u=()=>B[o++],p=u(),c=[u(),u(),u(),u(),u(),u(),u(),u(),u()];assert(p<2&&new Set(c).size===9&&c.every(x=>x<52));
    for(const k of D.order){const t=D.tree[k],a=t[5].length,f=t[5].map(u);const s=f.reduce((x,y)=>x+y,0);assert(Math.abs(s-100)<=2,`${n} ${i} ${k} ${f}`);
      if(t[1]===p){const e=t[5].map(()=>{const w=u()|u()<<8;return(w>32767?w-65536:w)/100}),off=u(),pot=D.P0+t[3]+t[4],m=Math.max(...e);
        if(t[5][0][0]===2&&!off)assert(Math.abs(e[0])<.02,`folding is worth 0: ${n} ${i} ${k} ${e}`);
        if(!off){all++;if(f.some((x,j)=>x>=30&&m-e[j]>.04*pot))bad++}}}
  }
  total+=D.count;assert(bad===0,`${bad} of ${all}`);console.log(n,D.flops.map(f=>f.f).join(' '),D.count,'hands,',bad,'of',all,'choices recommend something clearly worse');
}
console.log(total,'solved hands passed');
