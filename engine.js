// Cards are 0..51: rank = c>>2 (0 is a two, 12 is an ace), suit = c&3 (s h d c)
const RANKS='23456789TJQKA',CATS=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
const rc=new Uint8Array(13),sc=new Uint8Array(4),sm=new Uint16Array(4);
const hi=m=>31-Math.clz32(m);
function bits(m,n){let r=0;for(let i=0;i<n;i++){const h=m?hi(m):0;r=r<<4|h;m&=~(1<<h)}return r}
function straight(m){for(let h=12;h>=4;h--){const w=31<<(h-4);if((m&w)===w)return h}return(m&0x100F)===0x100F?3:-1}
// Best five-card hand out of 5 to 7 cards. Bigger number wins; v>>20 is the index into CATS.
function ev(cs){
  rc.fill(0);sc.fill(0);sm.fill(0);let all=0;
  for(const c of cs){const r=c>>2,s=c&3;rc[r]++;sc[s]++;sm[s]|=1<<r;all|=1<<r}
  let fl=0;for(let s=0;s<4;s++)if(sc[s]>=5)fl=sm[s];
  if(fl){const h=straight(fl);if(h>=0)return 8<<20|h}
  let q=-1,t=-1,p=-1,p2=-1;
  for(let r=12;r>=0;r--){const n=rc[r];if(n===4){if(q<0)q=r}else if(n===3){if(t<0)t=r;else if(p<0)p=r}else if(n===2){if(p<0)p=r;else if(p2<0)p2=r}}
  if(q>=0)return 7<<20|q<<4|bits(all&~(1<<q),1);
  if(t>=0&&p>=0){return 6<<20|t<<4|p}
  if(fl)return 5<<20|bits(fl,5);
  const h=straight(all);if(h>=0)return 4<<20|h;
  if(t>=0)return 3<<20|t<<8|bits(all&~(1<<t),2);
  if(p>=0&&p2>=0)return 2<<20|p<<8|p2<<4|bits(all&~(1<<p)&~(1<<p2),1);
  if(p>=0)return 1<<20|p<<12|bits(all&~(1<<p),3);
  return bits(all,5);
}
// "AKs", "77", "T9o" for two cards
function label(a,b){let x=a>>2,y=b>>2;if(x<y)[x,y]=[y,x];return RANKS[x]+RANKS[y]+(x===y?'':(a&3)===(b&3)?'s':'o')}
const COMBOS=[];for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)COMBOS.push([a,b,label(a,b)]);
// Does a hand have a piece of the board: a pair or better of its own, a flush draw, or a two-way straight draw?
function connected(h,b){
  if(b.length<3)return true;
  const v=ev([...h,...b])>>20,bc=b.length===5?ev(b)>>20:boardCat(b);
  if(v>bc)return true;
  if(b.length===5)return false;
  for(let s=0;s<4;s++){const own=h.filter(c=>(c&3)===s).length;if(own&&own+b.filter(c=>(c&3)===s).length===4)return true}
  let bm=0,m=0;for(const c of b)bm|=1<<(c>>2);m=bm;for(const c of h)m|=1<<(c>>2);
  let n=0;for(let r=0;r<13;r++)if(!(m>>r&1)&&straight(m|1<<r)>=0&&straight(bm|1<<r)<0)n++;
  return n>=2;
}
function boardCat(b){const n={};for(const c of b)n[c>>2]=(n[c>>2]||0)+1;const v=Object.values(n).sort((x,y)=>y-x);return v[0]===4?7:v[0]===3?3:v[0]===2?(v[1]===2?2:1):0}
// Opponents' possible holdings: a Set of labels (null means any two), optionally only hands that connect
function pool(range,dead,board,hit){
  const d=new Set(dead);
  const base=COMBOS.filter(c=>!d.has(c[0])&&!d.has(c[1])&&(!range||range.has(c[2])));
  if(!hit||board.length<3)return base;
  const f=base.filter(c=>connected([c[0],c[1]],board));return f.length?f:base;
}
// Deals the rest of the hand out n times and counts how you do
function simulate(hero,board,opps,range,hit,n){
  const dead=[...hero,...board],P=pool(range,dead,board,hit),used=new Uint8Array(52),cats=new Array(9).fill(0);
  let win=0,tie=0,share=0,done=0;const need=5-board.length,H=[...hero,...board,0,0,0,0,0].slice(0,7),V=H.slice();
  for(let i=0;i<n;i++){
    used.fill(0);for(const c of dead)used[c]=1;
    const vs=[];let ok=true;
    for(let o=0;o<opps&&ok;o++){let t=0,c;do{c=P[Math.random()*P.length|0]}while((used[c[0]]||used[c[1]])&&++t<200);if(t>=200){ok=false;break}used[c[0]]=used[c[1]]=1;vs.push(c)}
    if(!ok)continue;
    for(let k=0;k<need;k++){let c;do{c=Math.random()*52|0}while(used[c]);used[c]=1;H[2+board.length+k]=V[2+board.length+k]=c}
    const me=ev(H);cats[me>>20]++;let best=0,same=0;
    for(const c of vs){V[0]=c[0];V[1]=c[1];const v=ev(V);if(v>best)best=v;if(v===me)same++}
    done++;if(me>best){win++;share++}else if(me===best){tie++;share+=1/(same+1)}
  }
  return{n:done,win:win/done,tie:tie/done,eq:share/done,cats:cats.map(x=>x/done)};
}
// Cards still to come that lift you to a better kind of hand than the board alone gives everyone
function outs(hero,board){
  if(board.length<3||board.length>4)return[];
  const now=ev([...hero,...board])>>20,d=new Set([...hero,...board]),g={};
  for(let c=0;c<52;c++)if(!d.has(c)){const nb=[...board,c],v=ev([...hero,...nb])>>20,bc=nb.length===5?ev(nb)>>20:boardCat(nb);if(v>now&&v>bc)(g[v]=g[v]||[]).push(c)}
  return Object.entries(g).map(([k,v])=>({cat:+k,cards:v})).sort((a,b)=>b.cat-a.cat);
}
// "77+,ATs+,A5s-A2s,KQo" to a Set of labels
function parse(str){
  const S=new Set(),R=RANKS;
  for(const t of str.split(',').filter(Boolean)){
    const [a,b]=t.split('-'),x=R.indexOf(a[0]),y=R.indexOf(a[1]),k=a[2]&&a[2]!=='+'?a[2]:'';
    if(x===y){const lo=b?Math.min(y,R.indexOf(b[0])):y,h=a.endsWith('+')?12:b?Math.max(y,R.indexOf(b[0])):y;for(let r=lo;r<=h;r++)S.add(R[r]+R[r])}
    else{const e=a.endsWith('+')?x-1:b?R.indexOf(b[1]):y;for(let r=Math.min(y,e);r<=Math.max(y,e);r++)S.add(R[x]+R[r]+k)}
  }
  return S;
}
const count=l=>l.length===2?6:l[2]==='s'?4:12;
const share=S=>[...S].reduce((n,l)=>n+count(l),0)/1326;

// The 169 starting hands, best first, from simulated deals against one and three random hands
const ORDER='AA KK QQ JJ TT 99 AKs AQs 88 AJs AKo KQs ATs AQo KJs 77 KTs AJo KQo A9s ATo QJs A8s KJo QTs A7s 66 K9s JTs KTo A5s A9o A6s QJo Q9s A4s QTo K8s A3s A8o J9s 55 K7s K9o JTo A2s A7o T9s K6s Q8s A5o K5s A6o Q9o J8s A4o T8s K8o Q7s 44 J9o A3o K4s 98s K7o K3s Q6s J7s T9o A2o K2s K6o Q8o Q5s T7s Q4s 97s J8o K5o T8o 87s 33 Q3s J6s K4o T6s J5s Q7o Q2s K3o Q6o 98o 86s J4s 96s J7o J3s 76s K2o T7o Q5o J2s 22 T5s T4s 97o Q4o 95s J6o 85s 75s 65s 87o T3s Q3o J5o Q2o T6o T2s 54s 94s J4o 86o 64s 76o 96o 93s 84s 74s J3o 92s T5o J2o 53s 95o T4o 63s 83s 73s 75o 85o 65o T3o 82s 43s 52s T2o 62s 94o 54o 72s 64o 42s 84o 74o 93o 32s 92o 53o 83o 43o 63o 73o 82o 52o 62o 72o 42o 32o'.split(' ');
if(typeof module!=='undefined')module.exports={RANKS,CATS,ORDER,COMBOS,ev,label,simulate,outs,parse,share};
