// Turns PokerBench's after-the-flop CSV into ../spots.js. Usage: node solver/pokerbench.js file.csv
// Every spot is replayed first. It's left out if the betting or the pot doesn't add up, or if the answer looks doubtful
// on the river: folding a hand that beats 93% of all others, or calling with one that beats under 35%.
const fs=require('fs'),path=require('path');Object.assign(globalThis,require('../engine.js'));
const CD=s=>[...s.matchAll(/../g)].map(m=>RANKS.indexOf(m[0][0])*4+'shdc'.indexOf(m[0][1]));
const L=fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1),PRE=[],out=[],cut={};let kept=0;
for(const l of L){
  const f=[];l.replace(/("([^"]*)"|[^,]*)(,|$)/g,(m,a,q)=>{if(f.length<13)f.push(q??a)});
  const[,pre,b1,b2,b3,,act,when,moves,potS,hero,hole,ans]=f,street={Flop:0,Turn:1,River:2}[when],pot=+potS,no=w=>{cut[w]=(cut[w]||0)+1};
  const p=pre.split('/'),last=+p.filter(x=>x.endsWith('bb')).pop().slice(0,-2),seats=[...new Set(p.filter(x=>/^[A-Z]/.test(x)))],S=100-last;
  const c={OOP:0,IP:0},st={OOP:0,IP:0},A=[];let turn='OOP',cards=0,ok=true;
  for(const t of act.split('/')){
    if(t==='dealcards'){c.OOP+=st.OOP;c.IP+=st.IP;st.OOP=st.IP=0;turn='OOP';cards++;A.push(4);continue}if(!t.includes('_'))continue;
    const[w,a,n]=t.split('_'),o=w==='OOP'?'IP':'OOP';if(w!==turn)ok=false;turn=o;
    if(a==='CALL'){st[w]=st[o];A.push(1)}else if(a==='CHECK')A.push(0);else{st[w]=+n;A.push(a==='BET'?2:3,+n)}}
  if(!ok||turn!==hero||cards!==street){no('betting');continue}
  if(Math.abs(last*2+1.5-(seats.includes('SB')?.5:0)-(seats.includes('BB')?1:0)+c.OOP+c.IP+st.OOP+st.IP-pot)>6.6){no('pot');continue}
  const M=[...moves.matchAll(/'([^']+)'/g)].map(m=>m[1]),h=CD(hole),b=CD(b1+(street>0?b2:'')+(street>1?b3:'')),k=M.indexOf(ans);
  if(k<0||new Set([...h,...b]).size!==5+street){no('cards');continue}
  if(street===2){const m=ev([...h,...b]);let w=0,n=0;for(const x of COMBOS){if([...h,...b].some(q=>q===x[0]||q===x[1]))continue;const v=ev([x[0],x[1],...b]);n++;w+=m>v?1:m===v?.5:0}if(ans==='Fold'&&w/n>.93||ans==='Call'&&w/n<.35){no('doubtful');continue}}
  if(!PRE.includes(pre))PRE.push(pre);
  const B=[PRE.indexOf(pre),street|(hero==='IP')<<2|M.length<<3|k<<6,pot&255,pot>>8,...h,...b,A.length,...A];
  // "Raise" with no bet to raise means going all in in this data
  for(const m of M){const[w,n]=m.split(' ');if(w==='Fold')B.push(5);else if(w==='Check')B.push(0);else if(w==='Call')B.push(1);else B.push(+n>=S-c[hero]-1.5?6:w==='Bet'?2:3,+n)}
  if(M.length>7||B.some(x=>!(x>=0&&x<256)))throw Error(l);out.push(...B);kept++;
}
fs.writeFileSync(path.join(__dirname,'../spots.js'),`// Solved spots after the flop, from PokerBench (Zhuang et al., AAAI 2025, https://huggingface.co/datasets/RZ412/PokerBench),
// Apache License 2.0, see licenses/. Changed: ${kept} of the ${L.length} postflop test spots, checked and stored in a smaller format by solver/pokerbench.js.
(window.BENCH=window.BENCH||{}).data=${JSON.stringify({n:kept,pre:PRE,s:Buffer.from(out).toString('base64')})};
`);console.log('kept',kept,'left out',cut,'size',fs.statSync(path.join(__dirname,'../spots.js')).size);
