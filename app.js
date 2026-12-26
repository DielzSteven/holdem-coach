// The screens: Odds, Hands, Practice, Sessions and Guide. The poker maths is in engine.js
{
const VERSION='0.7';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const SU=['♠','♥','♦','♣'],SN=['spades','hearts','diamonds','clubs'],RN=['two','three','four','five','six','seven','eight','nine','ten','jack','queen','king','ace'];
const pct=x=>Math.round(x*100)+'%',num=v=>{const n=parseFloat(String(v).replace(/,/g,''));return n>=0&&isFinite(n)?n:0},fmt=n=>(Math.round(n*100)/100).toLocaleString();
const card=(c,x='',t='span',cls='')=>`<${t} class="pc s${c&3} ${cls}" ${x}>${RANKS[c>>2]==='T'?'10':RANKS[c>>2]}<small>${SU[c&3]}</small></${t}>`;
const C=s=>[...s.matchAll(/../g)].map(m=>RANKS.indexOf(m[0][0])*4+'shdc'.indexOf(m[0][1]));
const topSet=p=>{if(p>=1)return null;const S=new Set();let n=0;for(const l of ORDER){if(n/1326>=p)break;S.add(l);n+=count(l)}return S};
const nice=l=>{const r=x=>x==='T'?'10':x;return l.length===2?`Pair of ${RN[RANKS.indexOf(l[0])]}${l[0]==='6'?'es':'s'}`:`${r(l[0])}${l.includes('T')?'-':''}${r(l[1])} ${l[2]==='s'?'suited':'offsuit'}`};

// Everything worth keeping lives in S and is saved in this browser
let S={cards:[...C('AsKsQs7s2h'),null,null],at:5,rank:null,opps:1,range:.4,hit:true,pot:'60',call:'20',sit:'open',pos:5,sel:'A9s',mode:'full',fspot:-1,fseat:-1,fstreet:-1,fkind:-1,stk:8,ante:true,def:false,flop:'0-0',six:11,fnode:0,xp:0,day:{d:'',n:0,run:0},stats:{},miss:[],score:{hands:[0,0,0],call:[0,0,0]},log:[],draft:{}};
const KEY='holdem-coach-1';
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
S.score={full:[0,0,0],spot:[0,0,0],raise:[0,0,0],shove:[0,0,0],hands:[0,0,0],call:[0,0,0],limp:[0,0,0],...S.score};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
let past=[];const mark=()=>{past.push(JSON.stringify([S.cards,S.at]));if(past.length>60)past.shift()};

/* Odds */
const need=(p,c)=>c/(p+c);
function bar(eq,nd){return`<i style="width:${eq*100}%"></i>${nd>0?`<b style="left:${nd*100}%"></b><span style="left:clamp(48px,${nd*100}%,calc(100% - 48px))">Need ${pct(nd)}</span>`:''}`}
function drawCards(){
  const slot=i=>S.cards[i]!=null?card(S.cards[i],`data-i="${i}" aria-label="${RN[S.cards[i]>>2]} of ${SN[S.cards[i]&3]}, tap to change"`,'button',S.at===i?'on':''):`<button class="pc slot ${S.at===i?'on':''}" data-i="${i}" aria-label="Empty ${i<2?'hole':'board'} card"></button>`;
  $('hole').innerHTML=slot(0)+slot(1);$('board').innerHTML=[2,3,4,5,6].map(slot).join('');
  $('seats').innerHTML=[1,2,3,4,5,6,7,8].map(n=>`<button data-n="${n}" class="${n<=S.opps?'in2':''}" aria-label="${n} opponent${n>1?'s':''}" aria-pressed="${n===S.opps}" style="background:none"><span>${n}</span></button>`).join('');
  $('oppn').textContent=`${S.opps} opponent${S.opps>1?'s':''} still in`;
  $('ranks').innerHTML=[...RANKS].reverse().map(r=>{const k=RANKS.indexOf(r);return`<button data-r="${k}" aria-pressed="${S.rank===k}" ${[0,1,2,3].every(s=>S.cards.includes(k*4+s))?'disabled':''} aria-label="${RN[k]}">${r==='T'?'10':r}</button>`}).join('');
  $('suits').innerHTML=[0,1,2,3].map(s=>`<button class="s${s}" data-s="${s}" aria-label="${SN[s]}" ${S.rank==null||S.cards.includes(S.rank*4+s)?'disabled':''}>${SU[s]}</button>`).join('');
  const full=S.cards.every(c=>c!=null);
  $('pickhint').textContent=S.rank!=null?`Now pick a suit for the ${RN[S.rank]}.`:full&&S.at==null?'Tap any card to change it.':'Pick a rank, then a suit. On a keyboard, type As for the ace of spades.';
  $('undo').disabled=!past.length;
}
function calc(){
  const hero=S.cards.slice(0,2).filter(c=>c!=null),board=S.cards.slice(2).filter(c=>c!=null),bad=hero.length<2?'Pick your two cards.':board.length===1||board.length===2?'Add the rest of the flop.':'';
  $('hit').disabled=board.length<3;
  if(bad){$('eq').textContent='–';$('eqs').textContent='';$('eqb').innerHTML='';$('verdict').textContent=bad;$('why').textContent='';$('outs').innerHTML=`<p>${bad}</p>`;$('dist').innerHTML='';return}
  const r=simulate(hero,board,S.opps,topSet(+S.range),S.hit,20000),pot=num(S.pot),call=num(S.call),nd=call?need(pot,call):0,fair=1/(S.opps+1);
  if(!r.n){$('verdict').textContent="That many opponents can't all hold such strong hands. Try a looser setting.";$('why').textContent='';$('eq').textContent='–';$('eqb').innerHTML='';return}
  $('eq').textContent=pct(r.eq);$('eqs').textContent=`your share of the pot. You win ${pct(r.win)} and tie ${pct(r.tie)}.`;$('eqb').innerHTML=bar(r.eq,nd);
  let v,w;
  if(call){
    const e=r.eq*(pot+call)-call,d=r.eq-nd;
    v=Math.abs(d)<.03?'Too close to matter':d<0?'Fold':r.eq>Math.max(.65,fair*1.3)?'Call, or raise':'Call';
    w=`You pay ${fmt(call)} to win ${fmt(pot)}, so you need ${pct(nd)}. `+(Math.abs(d)<.03?'Calling and folding come out about the same.':`Calling ${e>0?'makes':'loses'} about ${fmt(Math.abs(Math.round(e*10)/10))} on average${board.length<5?' if nobody bets again':''}.`);
  }else{v=r.eq>fair*1.2?'Bet':'Check';w=r.eq>fair*1.2?`An even share against ${S.opps} would be ${pct(fair)}. You have more, so get money in.`:`Checking costs nothing, and you're not far enough ahead of an even share (${pct(fair)}) to bet for value.`}
  $('verdict').textContent=v;$('why').textContent=w;
  const now=board.length?ev([...hero,...board])>>20:hero[0]>>2===hero[1]>>2?1:0;
  $('dist').innerHTML=r.cats.map((x,i)=>[x,i]).reverse().filter(([x,i])=>x>0).map(([x,i])=>`<div class="bar ${i===now?'now':''}"><span>${CATS[i]}</span><span><i style="width:${Math.max(x*100,.6)}%"></i></span><b>${x<.01?'<1%':pct(x)}</b></div>`).join('');
  const o=outs(hero,board),t=o.reduce((n,g)=>n+g.cards.length,0),left=52-2-board.length;
  $('outs').innerHTML=board.length===5?`<p>All the cards are out. You have ${CATS[now].toLowerCase()}.</p>`:!board.length?`<p>${nice(label(...hero))} is number ${ORDER.indexOf(label(...hero))+1} of the 169 starting hands. Add a flop to see which cards improve it.</p>`:
    t?`<p>You have ${CATS[now].toLowerCase()} now. ${t} card${t>1?'s':''} of the ${left} you can't see would improve it. That's ${pct(t/left)} on the next card${board.length===3?` and ${pct(1-(left-t)*(left-1-t)/left/(left-1))} by the river`:''}.</p>`+o.map(g=>`<div><b>${CATS[g.cat]}, ${g.cards.length}</b><div class="cards" style="--w:34px;flex-wrap:wrap;gap:4px;margin-top:6px">${g.cards.sort((a,b)=>b-a).map(c=>card(c,'style="box-shadow:0 0 0 1px #0003;border-radius:5px"')).join('')}</div></div>`).join('')+`<p class="soft">Improving doesn't always mean winning. A card that pairs you can still leave you behind.</p>`:`<p>You have ${CATS[now].toLowerCase()}, and no single card improves it.</p>`;
}
let tm;const redraw=()=>{drawCards();clearTimeout(tm);tm=setTimeout(calc,30);save()};
const next=()=>{const i=S.cards.indexOf(null);S.at=i<0?null:i};
function put(s){const c=S.rank*4+s;if(S.rank==null||S.cards.includes(c))return;if(S.at==null){next();if(S.at==null)return}mark();S.cards[S.at]=c;S.rank=null;next();redraw()}
$('seats').onclick=e=>{const b=e.target.closest('button');if(b){S.opps=+b.dataset.n;redraw()}};
$('hole').onclick=$('board').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;if(S.cards[i]!=null){mark();S.cards[i]=null}S.at=i;redraw()};
$('ranks').onclick=e=>{const b=e.target.closest('button');if(b){S.rank=S.rank===+b.dataset.r?null:+b.dataset.r;if(S.at==null&&S.rank!=null&&S.cards.every(c=>c!=null)){S.at=6}drawCards()}};
$('suits').onclick=e=>{const b=e.target.closest('button');if(b)put(+b.dataset.s)};
const rnd=(n,not=[])=>{const a=[];while(a.length<n){const c=Math.random()*52|0;if(!a.includes(c)&&!not.includes(c))a.push(c)}return a};
$('deal').onclick=()=>{mark();S.cards=[...rnd(5),null,null];S.rank=null;next();redraw()};
$('newh').onclick=()=>{mark();S.cards=Array(7).fill(null);S.rank=null;S.at=0;redraw()};
$('clrb').onclick=()=>{mark();S.cards=[S.cards[0],S.cards[1],null,null,null,null,null];S.rank=null;next();redraw()};
$('undo').onclick=()=>{if(past.length){[S.cards,S.at]=JSON.parse(past.pop());S.rank=null;redraw()}};
for(const k of['pot','call','range']){$(k).value=S[k];$(k).oninput=()=>{S[k]=$(k).value;redraw()}}
$('hit').checked=S.hit;$('hit').onchange=()=>{S.hit=$('hit').checked;redraw()};
addEventListener('keydown',e=>{
  if($('v-odds').hidden||/INPUT|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toUpperCase(),s='SHDC'.indexOf(k),r=RANKS.indexOf(k);
  if(S.rank!=null&&s>=0&&k.length===1)put(s);else if(r>=0&&k.length===1){S.rank=r;if(S.at==null)S.at=6;drawCards()}
  else if(e.key==='Backspace'){for(let i=6;i>=0;i--)if(S.cards[i]!=null){mark();S.cards[i]=null;S.at=i;redraw();break}}
});

/* Starting hands */
const limpDo=(l,p)=>LIMP[p].r.has(l)?'Raise':LIMP[p].c.has(l)?'Call':'Fold',WHY={Raise:'You\'re likely ahead, so make them pay to stay in.',Call:'Worth a cheap look at the flop, but too weak to raise.',Fold:'Too weak, even for a cheap flop.'};
const RIGHTS=[['Everyone folded to you','open'],['Someone just called','limp'],['Someone raised','face'],['Short stack','short'],['On the flop','flop']];
function drawHands(){
  const m=S.sit,open=m==='open',limp=m==='limp',short=m==='short',flop=m==='flop',face=m==='face',T=LIMP;if(limp&&S.pos>1)S.pos=0;
  $('sit').innerHTML=RIGHTS.map(([t,k])=>`<button data-k="${k}" aria-pressed="${m===k}">${t}</button>`).join('');
  $('shortbox').hidden=!short;$('flopbox').hidden=!flop;$('sixbox').hidden=!face;$('hnote').hidden=short||flop||face;$('pos').hidden=flop||face;
  if(flop)return drawFlop();if(face)return drawSix();
  $('pos').innerHTML=(open||short?SEATS.map(s=>s[0]):['You sit early','You sit late']).map((t,i)=>`<button data-p="${i}" aria-pressed="${S.pos===i}">${t}</button>`).join('');
  let r=new Set(),c=new Set();
  if(short){for(const l of ORDER)if(shove(l,S.pos,S.stk,S.ante,S.def))(S.def?c:r).add(l);$('stk').value=S.stk;$('stkn').textContent=`${STACKS[S.stk]} big blinds each`;$('ante').checked=S.ante;$('def').value=S.def?1:0}
  else{r=open?OPEN[S.pos]:T[S.pos].r;if(!open)c=T[S.pos].c}
  $('htitle').textContent=open?'Which hands to raise first':limp?'When friends just call':short?S.def?'Calling a shove in the big blind':'When to shove all in':'';
  $('hsum').textContent=short?S.def?`${SEATS[S.pos][0]} shoves and everyone else folds. Call with ${pct(share(c))} of hands.`:`You're ${seatName(S.pos)}${S.pos?' and everyone before you folded':''}. Shove ${pct(share(r))} of hands and fold the rest.`:open?`${SEATS[S.pos][0]} is ${SEATS[S.pos][1]}. Raise ${pct(share(r))} of hands here and fold the rest.`:limp?`Raise ${pct(share(r))} of hands, call with ${pct(share(c))}, fold the rest. Raise to about 4 big blinds, plus one for each person who called. Go bigger if they call that too. In the big blind checking is free, so don't fold there.`:'';
  $('key').innerHTML=(open?[['felt','Raise'],['tint','Fold']]:short?[S.def?['skybg','Call']:['felt','Shove'],['tint','Fold']]:[['felt','Raise'],['skybg','Call'],['tint','Fold']]).map(([v,t])=>`<span><i style="background:var(--${v})"></i>${t}</span>`).join('');
  grid(l=>r.has(l)?'r':c.has(l)?'c':'');
  $('hinfo').textContent=short?shoveWhy({h:[...pairOf(S.sel)],p:S.pos,ante:S.ante,def:S.def}):open?where(S.sel):limp?`${nice(S.sel)}: ${limpDo(S.sel,S.pos).toLowerCase()}. ${WHY[limpDo(S.sel,S.pos)]}`:'';
}
const pairOf=l=>{const x=RANKS.indexOf(l[0])*4,y=RANKS.indexOf(l[1])*4;return[x,l[2]==='s'?y:y+1]};
function grid(cls,sty){let h='';for(let i=12;i>=0;i--)for(let j=12;j>=0;j--){const l=i===j?RANKS[i]+RANKS[i]:i>j?RANKS[i]+RANKS[j]+'s':RANKS[j]+RANKS[i]+'o';h+=`<button data-l="${l}" class="${cls(l)} ${l===S.sel?'sel':''}" ${sty?sty(l):''}>${l}</button>`}$('grid').innerHTML=h}
// What to do once someone has raised, every seat, as a bar under each hand's name
function drawSix(){
  let k=SPOTS6[S.six]&&S.six>4?S.six:11;const d=SPOTS6[k],I=shown6(k),col=a=>a==='fold'?'line':a==='call'?'skybg':a==='allin'?'ink':'hot',mine=SPOTS6.map((x,i)=>[x,i]).filter(([x])=>x.raises&&x.seat===d.seat);
  $('htitle').textContent=d.raises>1?'When they raise again':'When someone raises';
  $('sixseat').innerHTML=['UTG','HJ','CO','BTN','SB','BB'].map(s=>`<option value="${s}">${cap(NAME6[s])}</option>`).join('');$('sixseat').value=d.seat;
  $('sixline').innerHTML=mine.map(([x,i])=>`<option value="${i}">${story(x)}</option>`).join('');$('sixline').value=k;
  $('hsum').textContent=`${story(d)}. Over all the hands you'd have here: ${I.map(i=>`${words6(d.acts[i]).toLowerCase()} ${pct(all6(k)[i])}`).join(', ')}.`;
  $('key').innerHTML=I.map(i=>`<span><i style="background:var(--${col(d.acts[i])})"></i>${words6(d.acts[i])}</span>`).join('');
  const O=[...I].reverse();
  grid(l=>mix6(k,l)?'mix':'none',l=>{const x=mix6(k,l);if(!x)return'';let p=0;return`style="background:linear-gradient(90deg,${O.map(i=>{const a=p;p+=x.f[i]*100;return`var(--${col(d.acts[i])}) ${a}% ${p}%`}).join(',')}) bottom/100% 42% no-repeat var(--tint)"`});
  const x=mix6(k,S.sel);$('hinfo').textContent=x?`${nice(S.sel)}: ${I.map(i=>[words6(d.acts[i]).toLowerCase(),x.f[i]]).filter(y=>y[1]).sort((a,b)=>b[1]-a[1]).map(y=>`${y[0]} ${pct(y[1])}`).join(', ')}.`:`${nice(S.sel)} wouldn't be here.`;
}
$('sixseat').onchange=()=>{S.six=SPOTS6.findIndex(d=>d.raises&&d.seat===$('sixseat').value);drawHands();save()};$('sixline').onchange=()=>{S.six=+$('sixline').value;drawHands();save()};
// How the solver plays every hand on a flop: shares of each option, drawn as a bar under its name
async function drawFlop(){
  $('htitle').textContent='How the best strategy plays a flop';$('hsum').textContent='Loading solved flops…';$('key').innerHTML=$('grid').innerHTML=$('hinfo').textContent='';
  try{await Promise.all([0,1,2].map(loadSpot))}catch{$('hsum').textContent="The solved flops didn't load. Check your connection and tap \"On the flop\" again.";return}
  if(S.sit!=='flop')return;
  const L=[];for(const n of[0,1,2])SOLVED[n].flops.forEach((f,i)=>L.push([`${n}-${i}`,n,f]));let cur=L.find(x=>x[0]===S.flop)||L[0];
  $('flop').innerHTML=[0,1,2].map(n=>`<optgroup label="${SPOTS[n][0]}">${L.filter(x=>x[1]===n).map(x=>`<option value="${x[0]}">${C(x[2].f).map(txt).join(' ')}</option>`).join('')}</optgroup>`).join('');$('flop').value=cur[0];
  const[,n,f]=cur,R=n===1?'hijack':'button',T=SOLVED[n].tree,k=[0,T[0][5][1][2],T[0][5][2][2]],v=f.r[S.fnode],t=T[k[S.fnode]],A=S.fnode?['Fold','Call','Raise']:['Check',`Bet ${bb(t[5][1][1])}`,`Bet ${bb(t[5][2][1])}`],col=['line','skybg','hot'];
  $('fnode').innerHTML=[`The ${R}, after a check`,'Big blind facing the small bet','Big blind facing the big bet'].map((x,i)=>`<option value="${i}">${x}</option>`).join('');$('fnode').value=S.fnode;
  $('fcards').innerHTML=C(f.f).map(c=>card(c,'style="box-shadow:0 0 0 1px #0003"')).join('');
  $('hsum').textContent=`Over all its hands: ${A.map((x,i)=>`${x.toLowerCase()} ${v.all[i]}%`).join(', ')}. Bets are in big blinds, into a pot of ${bb(SOLVED[n].P0)}.`;
  $('key').innerHTML=A.map((x,i)=>`<span><i style="background:var(--${col[i]})"></i>${x}</span>`).join('')+'<span class="soft">Faded hands aren\'t played this way</span>';
  const B=v.x=v.x||Uint8Array.from(atob(v.h),c=>c.charCodeAt(0)),q=l=>{const i=handId(l)*3;return B[i]===255?null:[B[i],B[i+1],B[i+2]]};
  grid(l=>q(l)?'mix':'none',l=>{const x=q(l);if(!x)return'';return`style="background:linear-gradient(90deg,var(--hot) ${x[2]}%,var(--skybg) ${x[2]}% ${x[2]+x[1]}%,var(--line) ${x[2]+x[1]}%) bottom/100% 42% no-repeat var(--tint)"`});
  const x=q(S.sel);$('hinfo').textContent=x?`${nice(S.sel)}: ${A.map((y,i)=>[y,x[i]]).filter(y=>y[1]).sort((a,b)=>b[1]-a[1]).map(y=>`${y[0].toLowerCase()} ${y[1]}%`).join(', ')}.`:`${nice(S.sel)} isn't in this range.`;
}
$('stk').oninput=()=>{S.stk=+$('stk').value;drawHands();save()};$('ante').onchange=()=>{S.ante=$('ante').checked;drawHands();save()};$('def').onchange=()=>{S.def=$('def').value==='1';drawHands();save()};
$('flop').onchange=()=>{S.flop=$('flop').value;drawHands();save()};$('fnode').onchange=()=>{S.fnode=+$('fnode').value;drawHands();save()};
function where(l){const ok=OPEN.map(s=>s.has(l)),f=ok.indexOf(true);return f<0?`${nice(l)}: fold from every seat.`:f===0?`${nice(l)}: raise from every seat.`:f===7?`${nice(l)}: raise only from the small blind.`:`${nice(l)}: raise from ${SEATS[f][0]}${ok.slice(f,7).every(Boolean)?f<6?' or later':'':''}${ok[7]?f===6?' and the small blind':'':', but not the small blind'}.`}
$('sit').onclick=e=>{const b=e.target.closest('button');if(b){S.sit=b.dataset.k;S.pos=S.sit==='open'?5:S.sit==='short'?6:0;drawHands();save()}};
$('pos').onclick=e=>{const b=e.target.closest('button');if(b){S.pos=+b.dataset.p;drawHands();save()}};
$('grid').onclick=e=>{const b=e.target.closest('button');if(b){S.sel=b.dataset.l;drawHands();$('grid').querySelector('.sel')?.focus({preventScroll:true});save()}};

/* Practice */
const any=a=>a[Math.random()*a.length|0],day=(o=0)=>{const n=new Date();n.setDate(n.getDate()+o);return[n.getFullYear(),n.getMonth()+1,n.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
const DRILL={full:'Full hands',spot:'Quick spots',hands:'Raise or fold',raise:'Facing a raise',limp:'Friends just call',shove:'Shove or fold',call:'Call or fold'},GOAL=20;
const SPOTS=[['Button against big blind','Cash game, 100 big blinds'],['Hijack against big blind','Cash game, 100 big blinds'],['Button against big blind, short','Tournament, 30 big blinds']];
let Q=null,redo=null,drillErr='';
const level=()=>{const x=S.xp||0,l=Math.floor(Math.sqrt(x/40))+1;return[l,(x-40*(l-1)**2)/(40*(l*l-(l-1)**2))]};
// One answer: score, today's goal, the streak of days, and how each kind of spot is going
function record(m,key,ok,loss=0){
  const s=S.score[m];s[1]++;if(ok){s[0]++;s[2]++;S.xp+=10}else{s[2]=0;S.xp+=3}
  if(S.day.d!==day())S.day={d:day(),n:0,run:S.day.d===day(-1)&&S.day.n>=GOAL?S.day.run:0};
  S.day.n++;if(S.day.n===GOAL)S.day.run++;
  const k=S.stats[key]=S.stats[key]||[m,0,0,0];k[1]++;if(ok)k[2]++;k[3]+=loss;save();
}
const today=()=>S.day.d===day()?S.day.n:0,run=()=>S.day.d===day()?S.day.run:S.day.d===day(-1)&&S.day.n>=GOAL?S.day.run:0;
function keep(ok){ // mistakes go in a pile to redo, and leave it once answered right
  if(redo!=null){if(ok)S.miss=S.miss.filter(x=>x.id!==redo);redo=null}
  else if(!ok){const c={id:Date.now()+Math.random(),m:Q.m,h:Q.h,p:Q.p};
    if(Q.m==='limp')c.n=Q.n;if(Q.m==='raise')Object.assign(c,{k:Q.k,right:Q.right});if(Q.m==='shove')Object.assign(c,{si:Q.si,ante:Q.ante,def:Q.def});if(Q.m==='call')Object.assign(c,{b:Q.b,pot:Q.pot,bet:Q.bet,nd:Q.nd,eq:Q.eq,right:Q.right});if(Q.m==='full')Object.assign(c,{h:null,sp:Q.sp,i:Q.i});if(Q.m==='spot')Object.assign(c,{h:null,i:Q.i});
    S.miss.push(c);if(S.miss.length>40)S.miss.shift()}
  save();
}
const rights={hands:q=>OPEN[q.p].has(label(...q.h))?'Raise':'Fold',limp:q=>limpDo(label(...q.h),q.p),shove:q=>shove(label(...q.h),q.p,q.si,q.ante,q.def)?q.def?'Call':'Shove':'Fold'};
function ask(){
  drillErr='';
  if(S.mode==='miss'){const x=S.miss[0];if(!x){S.mode='full';return ask()}redo=x.id;Q={...x};S.miss.push(S.miss.shift());if(x.m==='full')return startFull(x.sp,x.i);if(x.m==='spot')return startSpot(x.i);if(!Q.right)Q.right=rights[x.m](Q);return drawDrill()}
  redo=null;const m=S.mode;let h,i;
  if(m==='full')return startFull();if(m==='spot')return startSpot();
  if(m==='hands'){do{h=rnd(2);i=ORDER.indexOf(label(...h))}while((i>110&&Math.random()<.8)||(i<12&&Math.random()<.5));Q={m,h,p:Math.random()*8|0}}
  else if(m==='raise')Q=raiseHand();
  else if(m==='limp'){do{h=rnd(2);i=ORDER.indexOf(label(...h))}while(i>95&&Math.random()<.85);Q={m,h,p:Math.random()*2|0,n:1+(Math.random()*3|0)}}
  else if(m==='shove'){const p=any([0,2,3,4,5,6,6,7,7]),si=any([2,3,4,5,6,7,8,9,10,11,12,13]),def=Math.random()<.35,ante=Math.random()<.7;
    // mostly hands near the edge, where the answer changes with the seat or the stack
    for(let t=0;t<60;t++){h=rnd(2);const l=label(...h),a=shove(l,p,si,ante,def);if(a!==shove(l,p,Math.min(15,si+5),ante,def)||a!==shove(l,p,Math.max(0,si-3),ante,def)||a!==shove(l,Math.min(7,p+2),si,ante,def)||Math.random()<.04)break}
    Q={m,h,p,si,def,ante}}
  else{const R=topSet(.4),want=Math.random()<.5;let best;
    for(let t=0;t<40;t++){do{h=rnd(2)}while(ORDER.indexOf(label(...h))>75);const b=rnd(any([3,3,4]),h),pot=any([20,40,50,80,100,120,200]),bet=Math.round(pot*any([.33,.5,.75,1,1.5])/5)*5||5,nd=need(pot+bet,bet),eq=simulate(h,b,1,R,true,1500).eq;
      if(Math.abs(eq-nd)<.07||eq>.85)continue;best={m,h,b,pot,bet,nd,right:eq>nd?'Call':'Fold'};if((eq>nd)===want)break}
    if(!best)return ask();Q=best;Q.eq=simulate(Q.h,Q.b,1,R,true,20000).eq}
  if(!Q.right)Q.right=rights[m](Q);drawDrill();
}
// Facing a raise: what happened, in words, from the seat that has to act
const NAME6={UTG:'UTG',HJ:'the hijack',CO:'the cutoff',BTN:'the button',SB:'the small blind',BB:'the big blind'},cap=s=>s[0].toUpperCase()+s.slice(1);
function story(d){let k=0;return cap(d.line.split(', ').map(p=>{const[w,...a]=p.split(' '),n=w===d.seat?'you':NAME6[w],to=a[1]?a[1].replace('bb',''):'';k++;return a[0]==='allin'?`${n} ${w===d.seat?'go':'goes'} all in`:k===1?`${n} raise${w===d.seat?'':'s'} to ${to}`:`${n} make${w===d.seat?'':'s'} it ${to}`}).join(', then '))}
const words6=a=>a==='fold'?'Fold':a==='call'?'Call':a==='allin'?'All in':`Raise to ${a.replace(/raise |bb/g,'')}`;
const all6=k=>{const d=SPOTS6[k];if(!d.all){const t=d.acts.map(()=>0);let n=0;for(const l of ORDER){const x=mix6(k,l);if(x){const w=count(l)*x.reach;n+=w;x.f.forEach((f,i)=>t[i]+=f*w)}}d.all=t.map(x=>x/n)}return d.all};
const shown6=k=>SPOTS6[k].acts.map((a,i)=>i).filter(i=>all6(k)[i]>=.01); // leave out choices the solver practically never makes
function raiseHand(){
  const w=Math.random(),n=w<.65?1:w<.92?2:3,K=SPOTS6.map((d,i)=>i).filter(i=>n===3?SPOTS6[i].raises>=3:SPOTS6[i].raises===n),k=any(K);
  for(;;){const h=rnd(2),x=mix6(k,label(...h));if(!x||Math.random()>x.reach)continue;if(x.f[0]===1&&Math.random()<.8||Math.max(...x.f)===1&&Math.random()<.3)continue;return{m:'raise',h,k,right:words6(SPOTS6[k].acts[x.f.indexOf(Math.max(...x.f))])}}
}


// Quick spots: one choice on the flop, turn or river, with the solver's main play. Data in spots.js
let BI=null;
function benchIndex(){ // where each spot starts, its street, and whether you can check (0), face a bet (1) or face a raise (2)
  const D=window.BENCH.data,s=typeof atob==='function'?atob(D.s):'',B=Uint8Array.from(s,c=>c.charCodeAt(0)),at=[],tag=[];let o=0;
  while(o<B.length){at.push(o);const f=B[o+1],st=f&3,a=o+9+st,n=B[a];let l=-1;for(let i=a+1;i<=a+n;i++){l=B[i];if(l>1&&l<4)i++}
    tag.push(st*3+(l===2?1:l===3?2:0));o=a+1+n;for(let m=f>>3&7;m;m--)o+=[0,1,5].includes(B[o])?1:2}
  BI={B,at,tag};
}
function benchSpot(i){
  const{B,at}=BI,D=window.BENCH.data;let o=at[i];const pre=D.pre[B[o++]],f=B[o++],street=f&3,ip=f>>2&1,nm=f>>3&7,best=f>>6,pot=B[o++]|B[o++]<<8,h=[B[o++],B[o++]],b=[];for(let k=0;k<3+street;k++)b.push(B[o++]);
  const end=o+1+B[o++],acts=[],moves=[];while(o<end){const k=B[o++];acts.push(k>1&&k<4?[k,B[o++]]:[k])}for(let k=0;k<nm;k++){const c=B[o++];moves.push(c===2||c===3||c===6?[c,B[o++]]:[c])}
  const p=pre.split('/'),S=100-parseFloat(p.filter(x=>x.endsWith('bb')).pop()),put=[0,0],now=[0,0];let w=0; // 0 acts first after the flop
  for(const a of acts){if(a[0]===4){put[0]+=now[0];put[1]+=now[1];now[0]=now[1]=0;w=0;continue}if(a[0]===1)now[w]=now[1-w];else if(a[0]>1)now[w]=a[1];w=1-w}
  return{pre,street,ip,pot,h,b,acts,moves,best,toCall:now[1-ip]-now[ip],S,left:S-put[ip]-now[ip],theirs:S-put[1-ip]-now[1-ip]};
}
// end of unpacking
let benchLoad=null;
const loadBench=()=>BI?Promise.resolve():benchLoad||(benchLoad=new Promise((ok,no)=>{const s=document.createElement('script');s.src=`spots.js?v=${VERSION}`;s.onload=()=>{try{benchIndex();ok()}catch(e){no(e)}};s.onerror=()=>{benchLoad=null;s.remove();no()};document.body.append(s)}));
async function startSpot(i){
  if(!BI){Q={m:'spot',wait:true};drawDrill();const me=Q;try{await loadBench()}catch{if(Q===me){drillErr="The spots didn't load. Check your connection and try again, or pick another drill.";drawDrill()}return}if(Q!==me)return}
  if(i==null||i>=BI.at.length){const ok=t=>(S.fstreet<0||(t/3|0)===S.fstreet)&&(S.fkind<0||t%3===S.fkind);do i=Math.random()*BI.at.length|0;while(!ok(BI.tag[i]))}
  const x=benchSpot(i),f=mixSuits();Q={m:'spot',i,...x,h:x.h.map(f),b:x.b.map(f)};Q.kind=BI.tag[i]%3;drawDrill();
}
// The order the seats act in after the flop
const SEATN={UTG:'UTG',HJ:'the hijack',CO:'the cutoff',BTN:'the button',SB:'the small blind',BB:'the big blind'},AFTER=['SB','BB','UTG','HJ','CO','BTN'];
function spotSeats(q){const s=[...new Set(q.pre.split('/').filter(x=>/^[A-Z]/.test(x)))].sort((a,b)=>AFTER.indexOf(a)-AFTER.indexOf(b));return{me:s[q.ip],them:s[1-q.ip]}}
function spotStory(q){
  const{me}=spotSeats(q),P=q.pre.split('/'),who=s=>s===me?'you':SEATN[s],L=[];let k=0;
  const v=(w,one,many)=>`${who(w)} ${w===me?one:many}`,A=[];
  for(let i=0;i<P.length;i+=2){const s=P[i],a=P[i+1];A.push(a==='call'?v(s,'call','calls'):k++?v(s,`make it ${parseFloat(a)}`,`makes it ${parseFloat(a)}`):v(s,`raise to ${parseFloat(a)}`,`raises to ${parseFloat(a)}`))}
  L.push(['Before the flop',A]);let w=0,cur=[],n=0;const seat=i=>i===q.ip?me:spotSeats(q).them,now=[0,0],put=[0,0];
  for(const a of q.acts){if(a[0]===4){L.push([STREET[n],cur]);cur=[];n++;w=0;for(const i of[0,1]){put[i]+=now[i];now[i]=0}continue}
    const s=seat(w),all=a[0]>1&&a[1]>=q.S-put[w]-1.5;if(a[0]===1)now[w]=now[1-w];if(a[0]>1)now[w]=a[1];
    cur.push(a[0]===0?v(s,'check','checks'):a[0]===1?v(s,'call','calls'):all?v(s,`go all in for ${a[1]}`,`goes all in for ${a[1]}`):a[0]===2?v(s,`bet ${a[1]}`,`bets ${a[1]}`):v(s,`raise to ${a[1]}`,`raises to ${a[1]}`));w=1-w}
  L.push([STREET[n],cur]);return L.map(([t,x],i)=>`<div><b>${t}</b> ${i>1?txt(q.b[i+1])+' ':''}<span>${x.length?cap(x.join(', '))+'.':"You're first to act."}</span></div>`).join('');
}
const STREET=['Flop','Turn','River'],moveText=(m,q)=>m[0]===5?'Fold':m[0]===0?'Check':m[0]===1?`Call ${bb(Math.min(q.toCall,q.left))}`:m[0]===2?`Bet ${m[1]}`:m[0]===3?`Raise to ${m[1]}`:`All in, ${m[1]}`;
const sort2=m=>m[0]===3||m[0]===2||m[0]===6?'up':m[0]; // betting or raising, whatever the size
const beats=(h,b)=>{const used=[...h,...b],m=ev(used);let w=0,t=0,n=0;for(const x of COMBOS){if(used.includes(x[0])||used.includes(x[1]))continue;const v=ev([x[0],x[1],...b]);n++;if(m>v)w++;else if(m===v)t++}return`beats ${pct(w/n)}${t/n>.05?` and ties with ${pct(t/n)}`:''}`};
function drawSpot(){
  if(Q.wait){$('q').innerHTML=drillErr?`<p>${drillErr}</p>`:'<p>Loading spots…</p>';$('ans').innerHTML=drillErr?'<button class="go" data-next>Try again</button>':'';$('res').innerHTML='';return}
  const{me,them}=spotSeats(Q);
  $('q').innerHTML=`<p class="soft">Cash game, 100 big blinds. You're ${me==='UTG'?'the first seat, UTG':(me==='BTN'?'on ':'in ')+SEATN[me]}.</p><div class="oval" style="width:100%;max-width:520px;gap:10px"><div class="cards" style="--w:44px"><span class="pc back"></span><span class="pc back"></span></div><div class="soft">${cap(SEATN[them])}, ${bb(Math.max(0,Q.theirs))} behind</div>
   <div class="cards" style="--w:clamp(42px,11vw,54px)">${Q.b.map(x=>card(x)).join('')}${Array(5-Q.b.length).fill('<span class="pc slot"></span>').join('')}</div><b>Pot ${Q.pot}</b><div class="cards" style="--w:66px">${Q.h.map(x=>card(x)).join('')}</div><div class="soft">You, ${bb(Math.max(0,Q.left))} behind</div></div>
   <div class="tale">${spotStory(Q)}</div><p class="soft">You have ${holding(Q.h,Q.b)}.</p>`;
  if(Q.got==null){$('ans').innerHTML=Q.moves.map((m,i)=>`<button class="ans" data-s="${i}">${moveText(m,Q)}</button>`).join('');$('res').innerHTML='<p class="soft">Amounts are in big blinds.</p>';return}
  const t=moveText(Q.moves[Q.best],Q),same=Q.got===Q.best,ok=spotRight(Q),pay=Math.min(Q.toCall,Q.left);
  $('ans').innerHTML='<button class="go" data-next>Next spot</button>';
  $('res').innerHTML=`<h2>${ok?'Right':'Not this time'}: ${t.toLowerCase()}</h2><p style="margin-top:8px">${ok&&!same?`Putting more in is right. The solver's usual size is the other one. `:''}Your hand ${beats(Q.h,Q.b)} of the hands someone could hold on this board.${Q.toCall>0?` Calling costs ${bb(pay)} to win ${Q.pot}, so it has to win ${pct(pay/(Q.pot+pay))} of the time.`:''}</p><p class="soft" style="margin-top:8px;font-size:15px">This is what the solver does most with this hand. It may play it another way some of the time.</p>`;
}
const spotRight=q=>q.got===q.best||sort2(q.moves[q.got])==='up'&&sort2(q.moves[q.best])==='up';

/* Full hands: every choice in these was solved ahead of time (see solver/). Files load when first needed */
const SOLVED=typeof window.SOLVED==='object'?window.SOLVED:(window.SOLVED={}),loading={};
const loadSpot=n=>SOLVED[n]?Promise.resolve():loading[n]||(loading[n]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=`solved-${n}.js?v=${VERSION}`;s.onload=()=>SOLVED[n]?ok():no();s.onerror=()=>{delete loading[n];s.remove();no()};document.body.append(s)}));
const RAWS={};
// One solved hand: the cards, then for every choice how often the solver takes each option, and for yours what each is worth
function unpack(n,i){
  const D=SOLVED[n],B=RAWS[n]=RAWS[n]||Uint8Array.from(atob(D.hands),c=>c.charCodeAt(0));let o=i*D.size;
  const u=()=>B[o++],p=u(),h=[u(),u()],v=[u(),u()],b=[u(),u(),u(),u(),u()],N={};
  for(const k of D.order){const t=D.tree[k],q=N[k]={fr:[],ev:[],off:0},a=t[5].length;for(let x=0;x<a;x++)q.fr.push(u()/100);if(t[1]===p){for(let x=0;x<a;x++){const w=u()|u()<<8;q.ev.push((w>32767?w-65536:w)/100)}q.off=u()}}
  return{p,h,v,b,N};
}
const mixSuits=()=>{const a=[0,1,2,3];for(let i=3;i;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return c=>(c&~3)|a[c&3]};
async function startFull(sp,i){
  if(sp==null){const w=S.fspot>=0?+S.fspot:Math.random()*3|0;sp=w}
  if(!SOLVED[sp]){Q={m:'full',wait:true};drawDrill();const me=Q;
  try{await loadSpot(sp)}catch{if(Q===me){drillErr="The solved hands didn't load. Check your connection and try again, or pick another drill.";drawDrill()}return}
  if(Q!==me)return}
  const D=SOLVED[sp];if(i==null||i>=D.count)do i=Math.random()*D.count|0;while(S.fseat>=0&&unpackSeat(sp,i)!==+S.fseat);
  const x=unpack(sp,i),f=mixSuits();Q={m:'full',sp,i,...x,h:x.h.map(f),v:x.v.map(f),b:x.b.map(f),node:0,shown:3,log:[],loss:0,n:0,good:0,c:[0,0]};
  Q.log.push(sp===2?'Everyone folds to the button, who raises to 2.2. The big blind calls.':`Everyone folds to the ${sp?'hijack':'button'}, who raises to 2.5. The big blind calls.`,'Flop: the big blind checks.');step();
}
const unpackSeat=(n,i)=>{const B=RAWS[n]=RAWS[n]||Uint8Array.from(atob(SOLVED[n].hands),c=>c.charCodeAt(0));return B[i*SOLVED[n].size]};
const bb=x=>`${fmt(Math.round(x*10)/10)}`,who=(pl,q=Q)=>pl===q.p?'You':pl?q.sp===1?'The hijack':'The button':'The big blind';
function act(t,a){const[kind,amt]=t[5][a],all=kind&&kind!==2&&amt+(t[1]?t[4]:t[3])>=SOLVED[Q.sp].S-.02;
  return kind===0?['Check','checks']:kind===2?['Fold','folds']:kind===3?[`Call ${bb(amt)}`,`calls ${bb(amt)}`]:kind===1?[all?`All in, ${bb(amt)}`:`Bet ${bb(amt)}`,all?`goes all in for ${bb(amt)}`:`bets ${bb(amt)}`]:[all?`All in, ${bb(amt)}`:`Raise to ${bb(amt)}`,all?`raises all in to ${bb(amt)}`:`raises to ${bb(amt)}`]}
const ST=['Flop','Turn','River'];
function say(pl,verb){const w=who(pl);Q.log.push(w==='You'?`You ${verb.replace(/^goes /,'go ').replace(/^(\w+?)s\b/,'$1')}.`:`${w} ${verb}.`)}
function step(){ // play on until it's your turn or the hand is over
  const T=SOLVED[Q.sp].tree;
  for(;;){const t=T[Q.node];Q.c=[t[3],t[4]];
    if(t[0]===3){Q.shown++;Q.log.push(`${ST[Q.shown-3]}: ${txt(Q.b[Q.shown-1])}.`);Q.node=t[5][0];continue}
    if(t[0]===1){Q.end=t[1]===Q.p?'fold':'won';break}
    if(t[0]===2){const a=ev([...Q.h,...Q.b]),b=ev([...Q.v,...Q.b]);Q.end=a>b?'best':a<b?'lost':'tie';Q.made=[CATS[a>>20],CATS[b>>20]];break}
    if(t[1]===Q.p){if(Q.N[Q.node].off){Q.end='off';break}break}
    const fr=Q.N[Q.node].fr;let r=Math.random()*fr.reduce((x,y)=>x+y,0),a=0;while(a<fr.length-1&&(r-=fr[a])>0)a++;say(t[1],act(t,a)[1]);Q.node=t[5][a][2]}
  Q.got=null;if(Q.end){if(Q.n)keep(Q.good===Q.n);else Q.free=true}drawDrill();
}
const txt=c=>(RANKS[c>>2]==='T'?'10':RANKS[c>>2])+SU[c&3];
function choose(a){
  const T=SOLVED[Q.sp].tree,t=T[Q.node],q=Q.N[Q.node],best=Math.max(...q.ev),loss=Math.max(0,best-q.ev[a]),pot=SOLVED[Q.sp].P0+t[3]+t[4],top=q.fr.indexOf(Math.max(...q.fr)),r=loss/pot;
  // the solver mixes: options it really uses are worth the same to it, so both count as right
  const g=q.fr[a]>=.15&&r<.03||r<.006?a===top||q.fr[a]>=.3?0:1:r<.025?1:r<.08?2:3,cost=g<1?0:loss;
  Q.got={a,g,loss:cost,best:q.fr[a]>=.3&&g===0?a:q.ev.indexOf(best),t,q};Q.n++;Q.loss+=cost;if(g<2)Q.good++;
  const facing=t[5][0][0]===2;record('full',`Full hands: ${ST[t[2]].toLowerCase()}, ${facing?'facing a bet':'first to bet or checked to'}`,g<2,cost);
  say(Q.p,act(t,a)[1]);drawDrill();
}
const GRADE=['Best play','Good','Small mistake','Big mistake'];
function holding(h,b){ // what you have, in words
  const v=ev([...h,...b])>>20,base=b.length===5?ev(b)>>20:boardCat(b),o=outs(h,b),n=c=>(o.find(g=>g.cat===c)||{cards:[]}).cards.length,d=[];
  if(v<5&&n(5)>=8)d.push('a flush draw');if(v<4&&n(4)+n(8)>0)d.push(n(4)>=6?'an open-ended straight draw':'an inside straight draw');
  const over=h[0]>>2===h[1]>>2&&b.every(c=>c>>2<h[0]>>2),r=h.map(c=>c>>2).filter(x=>b.some(c=>c>>2===x)).sort((x,y)=>y-x)[0],hi=Math.max(...b.map(c=>c>>2));
  const m=v>base?v===1?over?'an overpair':r===hi?'top pair':r!=null?'a pair':'a pocket pair':['','','two pair','three of a kind','a straight','a flush','a full house','four of a kind','a straight flush'][v]:v>=1&&base>=1?`only what's on the board`:'nothing yet';
  return m==='nothing yet'&&d.length?d.join(' and '):b.length===5&&m==='nothing yet'?'just high cards':[m,...d].join(' and ');
}
function drawFull(){
  if(Q.wait){$('q').innerHTML=drillErr?`<p>${drillErr}</p>`:'<p>Loading solved hands…</p>';$('ans').innerHTML=drillErr?'<button class="go" data-next>Try again</button>':'';$('res').innerHTML='';return}
  const D=SOLVED[Q.sp],T=D.tree,t=Q.got?Q.got.t:T[Q.node],c=Q.end?Q.c:[t[3],t[4]],b=Q.b.slice(0,Q.got&&!Q.end?3+t[2]:Q.shown),over=Q.end&&!Q.got;
  const show=over&&Q.end!=='off',pot=D.P0+c[0]+c[1];
  $('q').innerHTML=`<p class="soft">${SPOTS[Q.sp][1]}. You're ${Q.p?Q.sp===1?'in the hijack':'on the button':'in the big blind'}.</p>
   <div class="oval" style="width:100%;max-width:520px;gap:10px"><div class="cards" style="--w:44px">${show?Q.v.map(x=>card(x)).join(''):'<span class="pc back"></span><span class="pc back"></span>'}</div><div class="soft">${who(1-Q.p)}, ${bb(D.S-c[1-Q.p])} behind</div>
   <div class="cards" style="--w:clamp(42px,11vw,54px)">${b.map(x=>card(x)).join('')}${Array(5-b.length).fill('<span class="pc slot"></span>').join('')}</div><b>Pot ${bb(pot)}</b>
   <div class="cards" style="--w:66px">${Q.h.map(x=>card(x)).join('')}</div><div class="soft">You, ${bb(D.S-c[Q.p])} behind</div></div>
   <p>${Q.log.slice(-3).join(' ')}</p>${over?'':`<p class="soft">You have ${holding(Q.h,b)}.</p>`}`;
  if(over){
    const w={fold:'You folded.',won:'They folded, so you win the pot.',best:`You win with ${low(Q.made?.[0])}. They had ${low(Q.made?.[1])}.`,lost:`They win with ${low(Q.made?.[1])}. You had ${low(Q.made?.[0])}.`,tie:'You split the pot.',off:"The solver never takes this line, so the hand stops here."}[Q.end];
    $('ans').innerHTML='<button class="go" data-next>Next hand</button>';
    $('res').innerHTML=Q.n?`<h2>${Q.good===Q.n?'Well played':`This hand cost you ${bb(Math.max(.1,Q.loss))} big blind${Math.round(Math.max(.1,Q.loss)*10)===10?'':'s'}`}</h2><p style="margin-top:8px">${Q.n===1?Q.good?'Your one choice was good.':'Your one choice was a mistake.':`${Q.good} of ${Q.n} choices were good.`} ${w} ${Q.end==='lost'&&Q.good===Q.n?'You played it well and still lost, which happens a lot in poker.':''}</p>`:`<p>${w} You had no choice to make in this one.</p>`;return}
  if(!Q.got){$('ans').innerHTML=t[5].map((x,a)=>`<button class="ans" data-c="${a}">${act(t,a)[0]}</button>`).join('');$('res').innerHTML='<p class="soft">Amounts are in big blinds.</p>';return}
  const g=Q.got,q=g.q;$('ans').innerHTML=`<button class="go" data-go>${T[Q.node][5][g.a]&&T[T[Q.node][5][g.a][2]][0]===1?'See the result':'Carry on'}</button>`;
  $('res').innerHTML=`<h2>${GRADE[g.g]}</h2><p style="margin:8px auto 14px">${g.g<2?g.loss>.05?`It costs only about ${bb(g.loss)}.`:q.fr.filter(f=>f>=.15).length>1?'The best strategy here mixes more than one of these.':'The solver plays it this way too.':`${act(t,g.best)[0]} is worth ${bb(g.loss)} more with this hand.`}</p>
   <div class="opts">${t[5].map((x,a)=>`<div class="bar ${a===g.a?'now':''}"><span>${act(t,a)[0]}${a===g.a?' (you)':''}</span><span><i style="width:${Math.max(q.fr[a]*100,.6)}%"></i></span><b>${pct(q.fr[a])}</b><em>${q.ev[a]<0?'−':''}${bb(Math.abs(q.ev[a]))}</em></div>`).join('')}</div>
   <p class="soft" style="margin-top:8px;font-size:15px">How often the solver does each with your hand, and what it's worth on average in big blinds, with folding as 0.</p>`;
}
const low=s=>(s||'').toLowerCase().replace(/^(pair|flush|straight|full house|straight flush)$/,'a $1');
const seatName=p=>['first to act (UTG)','second to act (UTG+1)','third to act (UTG+2)','in the lojack (LJ)','in the hijack (HJ)','in the cutoff (CO)','on the button','in the small blind'][p];
function shoveWhy(q){const l=label(...q.h),m=shoveMax(l,q.p,q.ante,q.def),v=q.def?`call a shove from ${SEATS[q.p][0]}`:`shove ${q.p===7?'from the small blind':q.p===6?'from the button':'from '+SEATS[q.p][0]}`;
  return!m?`${nice(l)}: never ${v}, even with 2 big blinds.`:m===20?`${nice(l)}: ${v} with 20 big blinds or fewer.`:`${nice(l)}: ${v} with ${m} big blinds or fewer.`}
// Hands the solver mixes have more than one right answer: anything it does at least a quarter of the time
const isRight=q=>q.m==='raise'?mix6(q.k,label(...q.h)).f[SPOTS6[q.k].acts.findIndex(a=>words6(a)===q.got)]>=.24:q.got===q.right;
function raiseWhy(q){const f=mix6(q.k,label(...q.h)).f,n=f.filter(x=>x>=.24).length;return n>1?`${nice(label(...q.h))} is a mix. The best strategy does more than one thing with it, so opponents can't read you.`:`${nice(label(...q.h))} ${f.some(x=>x>.99)?'always':'nearly always'} does this here.`}
function drawDrill(){
  const m=Q.m;
  $('modes').innerHTML=Object.entries(DRILL).map(([k,t])=>`<button data-m="${k}" aria-pressed="${S.mode===k}">${t}</button>`).join('')+(S.miss.length||S.mode==='miss'?`<button data-m="miss" aria-pressed="${S.mode==='miss'}">My mistakes (${S.miss.length})</button>`:'');
  $('flt').hidden=S.mode!=='full';
  const[lv,part]=level(),n=today(),r=run();$('prog').innerHTML=`<div><b>${Math.min(n,999)} of ${GOAL} today</b><span class="mini"><i style="width:${Math.min(100,n/GOAL*100)}%"></i></span></div><div><b>Level ${lv}</b><span class="mini"><i style="width:${part*100}%"></i></span></div><div><b>${r} day${r===1?'':'s'} in a row</b><span>${n>=GOAL?'Goal done':`${GOAL-n} answer${GOAL-n===1?'':'s'} to go`}</span></div>`;
  $('flt2').hidden=S.mode!=='spot';
  if(m==='full')drawFull();else if(m==='spot')drawSpot();
  else{
  const hero=`<div class="cards" style="--w:84px">${Q.h.map(c=>card(c)).join('')}</div>`,line=`<div class="line">${SEATS.map((s,i)=>`<span class="${Q.def?i===Q.p?'them':'gone':i<Q.p?'gone':i===Q.p?'me':''}">${s[0]}</span>`).join('')}<span class="${Q.def?'me':''}">BB</span></div>`;
  $('q').innerHTML=m==='hands'?`${line}<h2>You're ${seatName(Q.p)}</h2><p class="soft">${Q.p?'Everyone before you folded.':"Nine players at the table."}</p>${hero}`
   :m==='raise'?`<h2>You're ${{UTG:'first to act',BTN:'on the button'}[SPOTS6[Q.k].seat]||'in '+NAME6[SPOTS6[Q.k].seat]}</h2><p>${story(SPOTS6[Q.k])}.</p><p class="soft">6 players, 100 big blinds each. Pot ${fmt(SPOTS6[Q.k].pot)}, and it costs you ${fmt(SPOTS6[Q.k].call)} to call.</p>${hero}`
   :m==='shove'?`${line}<h2>${Q.def?`${SEATS[Q.p][0]} shoves and you're in the big blind`:`You're ${seatName(Q.p)}`}</h2><p class="soft">${Q.def?'':Q.p?'Everyone before you folded. ':''}Everyone has ${STACKS[Q.si]} big blinds. ${Q.ante?'There\'s an ante of 1 big blind.':'No ante.'}</p>${hero}`
   :m==='limp'?`<h2>${Q.n===1?'One friend has':['','','Two','Three'][Q.n]+' friends have'} just called</h2><p class="soft">${Q.p?"You're in a late seat, on or near the button.":"You're in an early seat, with most of the table still to act."}</p>${hero}`
   :`<div class="cards" style="--w:54px">${Q.b.map(c=>card(c)).join('')}</div>${hero}<h2>They go all in for ${Q.bet}</h2><p class="soft">The pot was ${Q.pot} before the bet. They play loosely and have hit something or have a draw.</p>`;
  const opts=m==='hands'?['Raise','Fold']:m==='raise'?shown6(Q.k).map(i=>words6(SPOTS6[Q.k].acts[i])):m==='shove'?[Q.def?'Call':'Shove','Fold']:m==='limp'?['Raise','Call','Fold']:['Call','Fold'];
  $('ans').innerHTML=Q.got?'<button class="go" data-next>Next hand</button>':opts.map(o=>`<button class="ans" data-a="${o}">${o}</button>`).join('');
  $('res').innerHTML=!Q.got?'':`<h2>${isRight(Q)?'Right':'Not this time'}: ${(isRight(Q)?Q.got:m==='raise'?SPOTS6[Q.k].acts.map(words6).filter((t,i)=>mix6(Q.k,label(...Q.h)).f[i]>=.24).join(' or '):Q.right).toLowerCase()}</h2><p style="margin-top:8px">${m==='hands'?where(label(...Q.h)):m==='raise'?raiseWhy(Q):m==='shove'?shoveWhy(Q):m==='limp'?`${nice(label(...Q.h))}. ${WHY[Q.right]}`:`You pay ${Q.bet} to win ${Q.pot+Q.bet}, so you need ${pct(Q.nd)}. You have ${pct(Q.eq)}.`}</p>${m==='raise'?`<div class="opts six" style="margin-top:12px">${shown6(Q.k).map(i=>[words6(SPOTS6[Q.k].acts[i]),mix6(Q.k,label(...Q.h)).f[i]]).map(([t,f])=>`<div class="bar ${t===Q.got?'now':''}"><span>${t}${t===Q.got?' (you)':''}</span><span><i style="width:${Math.max(f*100,.6)}%"></i></span><b>${pct(f)}</b></div>`).join('')}</div>`:''}${m!=='call'?'':`<div class="eqb">${bar(Q.eq,Q.nd)}</div>`}`}
  const[a,b,c]=S.score[m];$('score').textContent=b?m==='full'?`${pct(a/b)} good choices out of ${b}. ${c} in a row.`:`${a} right out of ${b} (${pct(a/b)}). ${c} in a row.`:'No answers yet.';$('zero').hidden=!b;drawStats();
}
const KEYS={spot:q=>`Quick spots: ${STREET[q.street].toLowerCase()}, ${['you can check','facing a bet','facing a raise'][q.kind]}`,raise:q=>{const d=SPOTS6[q.k];return`Facing a raise: ${d.raises>1?'after a re-raise':d.seat==='BB'?'in the big blind':'in other seats'}`},hands:q=>`Raise or fold: ${q.p<3?'early seats':q.p<5?'middle seats':q.p<7?'cutoff and button':'small blind'}`,limp:q=>`Friends just call: ${q.p?'late seat':'early seat'}`,shove:q=>q.def?'Shove or fold: calling a shove':`Shove or fold: ${q.p<5?'early and middle seats':'late seats'}`,call:q=>`Call or fold: ${q.b.length===3?'flop':'turn'}`};
function drawStats(){
  const E=Object.entries(S.stats).map(([k,[m,n,ok,loss]])=>({k,m,n,r:ok/n,loss})).filter(x=>x.n>=3).sort((a,b)=>a.r-b.r);
  $('stats').hidden=!E.length;$('weak').innerHTML=E.map(x=>`<div class="wk"><span>${esc(x.k)}</span><span class="mini2"><i style="width:${x.r*100}%"></i></span><b>${pct(x.r)}</b><small class="soft">${x.n} answers${x.loss>.05?`, ${bb(x.loss/x.n)} lost each`:''}</small><button data-w="${esc(x.m)}">Practice</button></div>`).join('');
}
$('weak').onclick=e=>{const b=e.target.closest('[data-w]');if(b){S.mode=b.dataset.w;save();ask();scrollTo(0,0)}};
$('modes').onclick=e=>{const b=e.target.closest('button');if(b){S.mode=b.dataset.m;save();ask()}};
for(const k of['fspot','fseat','fstreet','fkind']){$(k).value=S[k];$(k).onchange=()=>{S[k]=+$(k).value;save();ask()}}
$('ans').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('next'in d)ask();else if('s'in d){Q.got=+d.s;const ok=spotRight(Q);record('spot',KEYS.spot(Q),ok);keep(ok);drawDrill()}else if('c'in d)choose(+d.c);else if('go'in d){Q.node=Q.got.t[5][Q.got.a][2];step()}
  else{Q.got=d.a;const ok=isRight(Q);record(Q.m,KEYS[Q.m](Q),ok);keep(ok);drawDrill()}
  $('ans').querySelector('button')?.focus({preventScroll:true})};
$('zero').onclick=()=>{S.score[Q.m]=[0,0,0];save();drawDrill()};

/* Review: reads hand histories on this device */
let RV=null;
const KIND={open:['when everyone folded to you','hands'],limp:['after someone just called','limp'],face:['facing a raise','raise'],again:['after you raised and got re-raised','raise'],shove:['with a short stack','shove']},DID={Fold:'folded',Call:'called',Raise:'raised',Check:'checked'};
const sgn=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(Math.round(n*10)/10));
function drawReview(){
  const o=$('rout');if(!RV){o.innerHTML='';return}
  if(!RV.n){o.innerHTML=`<p class="err">No hands found in that text. It reads No Limit Hold'em histories from PokerStars and GGPoker.</p>`;return}
  const r=RV;
  o.innerHTML=`<h2>${r.leaks.length?`You ${DID[r.leaks[0].did]} ${r.leaks[0].list.length} hand${r.leaks[0].list.length>1?'s':''} the charts ${r.leaks[0].want.toLowerCase()}, ${KIND[r.leaks[0].kind][0]}`:'Your choices match the charts'}</h2>
  <div class="figs">${[[r.n,r.n===1?'hand':'hands'],[sgn(r.net),'big blinds won or lost'],[r.checked?pct(r.right/r.checked):'–',`of ${r.checked} choices match the charts`],[pct(r.vpip/r.n),'of hands played'],[pct(r.pfr/r.n),'of hands raised']].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('')}</div>
  ${r.n<200?'<p class="soft">Winnings over a few hundred hands are mostly luck. Look at the choices first.</p>':''}
  <div class="two"><div class="stackv"><h3>What to work on</h3>${r.leaks.length?r.leaks.slice(0,6).map(g=>`<div class="leak"><b>You ${DID[g.did]}, the chart says ${g.want.toLowerCase()}, ${KIND[g.kind][0]}: ${g.list.length}</b><p class="soft">${g.list.slice(0,8).map(c=>`${c.l} (${esc(c.spot)})`).join(', ')}${g.list.length>8?` and ${g.list.length-8} more`:''}</p><button data-d="${KIND[g.kind][1]}">Practice this</button></div>`).join(''):'<p>Nothing stood out before the flop.</p>'}</div>
  <div class="stackv"><h3>Result by seat</h3><table><thead><tr><th>Seat</th><th class="n">Hands</th><th class="n">Played</th><th class="n">Result</th></tr></thead><tbody>${r.by.filter(p=>p.n).map(p=>`<tr><td>${p.p}</td><td class="n">${p.n}</td><td class="n">${pct(p.vpip/p.n)}</td><td class="n">${sgn(p.net)}</td></tr>`).join('')}</tbody></table>
  ${r.worst.length?`<h3>Your biggest losses</h3>${r.worst.map((h,i)=>`<div class="row"><span class="cards" style="--w:30px;gap:3px">${[...h.cards,...h.board].map((c,j)=>card(c,`style="box-shadow:0 0 0 1px #0003;border-radius:4px;${j===2?'margin-inline-start:10px':''}"`)).join('')}</span><b>${sgn(h.net)}</b><button data-o="${i}">Open in Odds</button></div>`).join('')}`:''}</div></div>
  <p class="soft">This checks your choices before the flop with 40 big blinds or more, or short stacks of 15 or fewer. Where the best strategy mixes, any choice it makes a quarter of the time counts as right. It skips pots where someone raised and others called, and everything after the flop.${r.bad?` ${r.bad} hand${r.bad>1?'s':''} couldn't be read.`:''}</p>`;
}
$('rgo').onclick=()=>{RV=review($('rtext').value);drawReview()};
$('rfile').onchange=async e=>{const t=await Promise.all([...e.target.files].map(f=>f.text()));$('rtext').value='';RV=review(t.join('\n\n'));drawReview();e.target.value=''};
$('rout').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.d){S.mode=b.dataset.d;save();Q=null;location.hash='practice'}else{const h=RV.worst[+b.dataset.o];mark();S.cards=[...h.cards,...h.board,...Array(7)].slice(0,7).map(c=>c??null);S.rank=null;next();redraw();location.hash='odds'}};

/* Sessions */
const sign=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));let gone=null;
const sorted=()=>[...S.log].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id-b.id);
function drawLog(){
  const L=sorted(),tot=L.reduce((n,s)=>n+s.o-s.i,0),hr=L.reduce((n,s)=>n+s.h,0),th=L.filter(s=>s.h).reduce((n,s)=>n+s.o-s.i,0),w=L.filter(s=>s.o>s.i).length;
  $('stitle').textContent=!L.length?'Track what you win and lose':tot>0?`You're up ${fmt(tot)}`:tot<0?`You're down ${fmt(-tot)}`:"You're even";
  $('figs').innerHTML=L.length?[[L.length,L.length>1?'sessions':'session'],[`${w} of ${L.length}`,'ended ahead'],[hr?sign(Math.round(th/hr*10)/10):'–','per hour'],[fmt(hr),'hours played']].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('')+(L.length<30?`<p class="soft" style="grid-column:1/-1">Luck swings results a lot over fewer than about 30 sessions, so don't read much into these yet.</p>`:''):`<p style="grid-column:1/-1">Most people guess wrong about whether they win at poker. Add each session below, good or bad, and you'll see your total and what you make per hour.</p>`;
  $('stable').innerHTML=L.length?`<thead><tr><th>Date</th><th>Where</th><th class="n">Bought in</th><th class="n">Cashed out</th><th class="n">Hours</th><th class="n">Result</th><th></th></tr></thead><tbody>`+L.reverse().map(s=>`<tr><td data-l="Date">${esc(new Date(s.d+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}))}</td><td data-l="Where">${esc(s.p)}</td><td class="n" data-l="Bought in">${fmt(s.i)}</td><td class="n" data-l="Cashed out">${fmt(s.o)}</td><td class="n" data-l="Hours">${s.h?fmt(s.h):'–'}</td><td class="n" data-l="Result"><b>${sign(s.o-s.i)}</b></td><td class="n" data-l=" "><button data-x="${+s.id}">Delete</button></td></tr>`).join('')+'</tbody>':'';
  $('bk').value=L.length?JSON.stringify(S.log):'';drawChart();
}
function drawChart(){
  const v=$('chart'),L=sorted(),W=v.clientWidth,H=220;v.style.display=L.length>1?'block':'none';if(L.length<2||!W)return;
  let t=0;const P=[0,...L.map(s=>t+=s.o-s.i)],hiY=Math.max(...P,0),lo=Math.min(...P,0),y=n=>20+(hiY-n)/(hiY-lo||1)*(H-40),x=i=>8+i/(P.length-1)*(W-80),e=P.length-1;
  v.setAttribute('viewBox',`0 0 ${W} ${H}`);
  v.innerHTML=`<line x1="8" x2="${W-72}" y1="${y(0)}" y2="${y(0)}" stroke="#ffffff80" stroke-dasharray="4 5"/>${Math.abs(y(0)-y(P[e]))>16?`<text x="${W-62}" y="${y(0)+5}" fill="#ffd9e4" font-size="14">Even</text>`:''}<polyline fill="none" stroke="#7fd0f7" stroke-width="3.5" stroke-linejoin="round" points="${P.map((n,i)=>x(i)+','+y(n)).join(' ')}"/><circle cx="${x(e)}" cy="${y(P[e])}" r="6" fill="#fff"/><text x="${W-62}" y="${y(P[e])+5}" fill="#fff" font-size="16" font-weight="700">${sign(P[e])}</text>`;
}
const chartRO=new ResizeObserver(drawChart);chartRO.observe($('chart').parentNode);
const F=['sdate','splace','sin','sout','shours'];
for(const k of F){$(k).value=S.draft[k]||'';$(k).oninput=()=>{S.draft[k]=$(k).value;save()}}
$('sf').onsubmit=e=>{e.preventDefault();
  const raw=k=>$(k).value.trim().replace(/,/g,''),good=k=>/^\d*\.?\d+$/.test(raw(k)),n=new Date(),td=[n.getFullYear(),n.getMonth()+1,n.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
  if(!good('sin')||!good('sout')){$('smsg').textContent='Enter what you bought in for and what you cashed out, as plain numbers. Use 0 if you lost it all.';return}
  if(raw('shours')&&!good('shours')){$('smsg').textContent='Hours should be a number, like 2.5.';return}
  S.log.push({id:Date.now(),d:$('sdate').value||td,p:$('splace').value.trim(),i:+raw('sin'),o:+raw('sout'),h:+raw('shours')||0});S.draft={};for(const k of F)$(k).value='';$('smsg').textContent='';save();drawLog()};
$('stable').onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;const i=S.log.findIndex(s=>s.id===+b.dataset.x);gone=S.log.splice(i,1)[0];save();drawLog();$('smsg').innerHTML='Session deleted. <button id="undel" type="button">Undo</button>';$('undel').onclick=()=>{S.log.push(gone);$('smsg').textContent='';save();drawLog()}};
$('bcopy').onclick=async()=>{try{await navigator.clipboard.writeText($('bk').value);$('bmsg').textContent='Copied.'}catch{$('bk').select();$('bmsg').textContent="Couldn't copy. The text is selected, so copy it by hand."}};
$('brest').onclick=()=>{try{const a=JSON.parse($('bk').value).map(s=>({id:+s.id,d:String(s.d),p:String(s.p||''),i:+s.i,o:+s.o,h:+s.h||0}));if(a.some(s=>!/^\d{4}-\d\d-\d\d$/.test(s.d)||![s.id,s.i,s.o,s.h].every(isFinite)))throw 0;const ids=new Set(S.log.map(s=>s.id)),add=a.filter(s=>!ids.has(s.id));S.log.push(...add);save();drawLog();$('bmsg').textContent=`Added ${add.length} session${add.length===1?'':'s'}.`}catch{$('bmsg').textContent="That doesn't look like a backup. Paste the whole text."}};

/* Cheat sheet */
$('rk').innerHTML=[['Royal flush','AsKsQsJsTs'],['Straight flush','9h8h7h6h5h'],['Four of a kind','QsQhQdQc4s'],['Full house','JsJhJd8c8s'],['Flush','AdTd7d5d2d'],['Straight','Ts9h8c7d6s'],['Three of a kind','7s7h7dKcAs'],['Two pair','AhAc9d9s5c'],['Pair','KdKh8s6c3d'],['High card','AcJd8h5s2c']].map(([n,c])=>`<div class="rk"><b>${n}</b><div class="cards">${C(c).map(x=>card(x)).join('')}</div></div>`).join('');
const tbl=(h,r)=>`<table><thead><tr>${h.map((x,i)=>`<th class="${i?'n':''}" style="color:inherit">${x}</th>`).join('')}</tr></thead><tbody>${r.map(q=>`<tr>${q.map((x,i)=>`<td class="${i?'n':''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
$('ot').innerHTML=tbl(['Draw','Cards','Next card','Both cards'],[['Pocket pair to three of a kind',2],['Inside straight',4],['Two overcards to a pair',6],['Open-ended straight',8],['Flush',9],['Flush and inside straight',12],['Flush and open-ended straight',15]].map(([n,o])=>[n,o,pct(o/47),pct(1-(47-o)*(46-o)/47/46)]));
$('bt').innerHTML=tbl(['They bet','You need to win'],[['A quarter of the pot',.25],['A third',1/3],['Half',.5],['Two thirds',2/3],['Three quarters',.75],['The whole pot',1],['Twice the pot',2]].map(([n,b])=>[n,pct(b/(1+2*b))]));
$('mt').innerHTML=tbl(['Matchup','First hand wins'],[['Aces against kings','82%'],['Queens against AK suited','54%'],['Twos against AK offsuit','53%'],['Kings against A7 offsuit','71%'],['AK against AQ, offsuit','74%'],['AK offsuit against 10-9 suited','59%']]);

/* Sections */
const V=['odds','hands','practice','review','sessions','cheat-sheet'];
function show(){const h=location.hash.slice(1),v=V.includes(h)?h:'odds';for(const k of V)$('v-'+k).hidden=k!==v;for(const a of document.querySelectorAll('nav a'))a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');if(v==='practice'&&!Q)ask();if(v==='sessions')drawLog()}
addEventListener('hashchange',()=>{show();scrollTo(0,0)});
drawCards();calc();drawHands();show();

/* Report a problem / Suggest an improvement: each opens an email with the details that help fix it. Money and sessions are never put in */
const FEEDBACK='wordwise.fb@gmail.com';
const short=a=>a.filter(c=>c!=null).map(c=>RANKS[c>>2]+'shdc'[c&3]).join(' ')||'none';
const mail=(subject,body)=>`mailto:${FEEDBACK}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g,'\r\n'))}`;
function details(){
  const v=V.find(k=>!$('v-'+k).hidden),L=[`Version ${VERSION}, ${v==='cheat-sheet'?'Guide':v==='sessions'?'Log':v[0].toUpperCase()+v.slice(1)} tab`];
  if(v==='odds')L.push(`Cards: ${short(S.cards.slice(0,2))}`,`Board: ${short(S.cards.slice(2))}`,`Opponents: ${S.opps}, ${$('range').selectedOptions[0].text}, hit the flop: ${S.hit?'yes':'no'}`,`Pot ${S.pot||0}, to call ${S.call||0}`,`It said: ${$('eq').textContent}, ${$('verdict').textContent}`);
  if(v==='hands')L.push(`Showing: ${$('htitle').textContent}, ${$('pos').querySelector('[aria-pressed=true]').textContent}`,$('hinfo').textContent);
  if(v==='practice'&&Q)L.push(Q.m==='spot'?Q.wait?'Quick spots, loading':`Quick spots, number ${Q.i}. You picked: ${Q.got==null?'nothing yet':moveText(Q.moves[Q.got],Q)}`:Q.m==='full'?Q.wait?'Full hands, loading':`Full hands, set ${Q.sp}, hand ${Q.i}, choice ${Q.node}: ${Q.log.join(' ')}`:`${DRILL[Q.m]}. Hand: ${short(Q.h)}${Q.b?`, board ${short(Q.b)}`:''}. ${$('q').querySelector('h2').textContent}. Right answer: ${Q.right}. You picked: ${Q.got||'nothing yet'}`);
  L.push(`Screen: ${innerWidth} x ${innerHeight}`,`Browser: ${navigator.userAgent}`);return L.join('\n');
}
const fill=()=>{$('rpgo').href=mail("Hold'em coach problem",`What went wrong?\n\n\nWhat did you expect to happen?\n\n\nA screenshot helps if you have one.\n\n--- Please leave this part in ---\n${details()}`);$('rpidea').href=mail("Hold'em coach idea","What would you like Hold'em coach to do, or do better?\n\n\n")};
$('rpaddr').textContent=FEEDBACK;$('ver').textContent='Version '+VERSION;fill();
for(const e of['pointerdown','focus','click'])$('rpgo').addEventListener(e,fill);
$('rpcopy').onclick=async()=>{try{await navigator.clipboard.writeText(FEEDBACK);$('rpmsg').textContent='Copied.'}catch{$('rpmsg').textContent="Couldn't copy. Tap the address to select it."}};

/* Installing and updates. Neither runs inside Claude, where the page can't be installed */
let ask2;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask2=e;$('inst').hidden=false});
$('inst').onclick=async()=>{if(!ask2)return;ask2.prompt();await ask2.userChoice.catch(()=>{});ask2=null;$('inst').hidden=true};
addEventListener('appinstalled',()=>{$('inst').hidden=true});
$('upd').onclick=()=>location.reload();
if('serviceWorker'in navigator&&/github\.io$|^localhost$/.test(location.hostname)){
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(g=>g.active.postMessage('check')).catch(()=>{});
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='updated')$('upd').hidden=false});
}
}
