// The screens: Odds, Hands, Practice, Sessions and Guide. The poker maths is in engine.js
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const SU=['♠','♥','♦','♣'],SN=['spades','hearts','diamonds','clubs'],RN=['two','three','four','five','six','seven','eight','nine','ten','jack','queen','king','ace'];
const pct=x=>Math.round(x*100)+'%',num=v=>{const n=parseFloat(String(v).replace(/,/g,''));return n>=0&&isFinite(n)?n:0},fmt=n=>(Math.round(n*100)/100).toLocaleString();
const card=(c,x='',t='span',cls='')=>`<${t} class="pc s${c&3} ${cls}" ${x}>${RANKS[c>>2]==='T'?'10':RANKS[c>>2]}<small>${SU[c&3]}</small></${t}>`;
const C=s=>[...s.matchAll(/../g)].map(m=>RANKS.indexOf(m[0][0])*4+'shdc'.indexOf(m[0][1]));
const topSet=p=>{if(p>=1)return null;const S=new Set();let n=0;for(const l of ORDER){if(n/1326>=p)break;S.add(l);n+=count(l)}return S};
const nice=l=>{const r=x=>x==='T'?'10':x;return l.length===2?`Pair of ${RN[RANKS.indexOf(l[0])]}${l[0]==='6'?'es':'s'}`:`${r(l[0])}${l.includes('T')?'-':''}${r(l[1])} ${l[2]==='s'?'suited':'offsuit'}`};

// Everything worth keeping lives in S and is saved in this browser
let S={cards:[...C('AsKsQs7s2h'),null,null],at:5,rank:null,opps:1,range:.4,hit:true,pot:'60',call:'20',sit:'open',pos:5,sel:'A9s',mode:'hands',score:{hands:[0,0,0],call:[0,0,0]},log:[],draft:{}};
const KEY='holdem-coach-1';
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
S.score={hands:[0,0,0],call:[0,0,0],limp:[0,0,0],...S.score};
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
const SEATS=[['UTG','first to act, 9 players'],['UTG+1','second to act, 9 players'],['UTG+2','third to act, 9 players'],['LJ','the lojack, first to act with 6 players'],['HJ','the hijack, two seats before the button'],['CO','the cutoff, one seat before the button'],['BTN','the button'],['SB','the small blind']];
const OPEN=['77+,ATs+,A5s,KTs+,QJs,JTs,T9s,AQo+','66+,ATs+,A5s-A4s,KTs+,QTs+,JTs,T9s,AQo+','55+,A9s+,A5s-A4s,KTs+,QTs+,JTs,T9s,98s,AJo+,KQo','44+,A2s+,K9s+,Q9s+,J9s+,T9s,98s,87s,76s,ATo+,KJo+','22+,A2s+,K8s+,Q9s+,J9s+,T8s+,98s,87s,76s,65s,ATo+,KJo+,QJo','22+,A2s+,K5s+,Q8s+,J8s+,T8s+,97s+,87s,76s,65s,54s,A8o+,A5o,KTo+,QTo+,JTo','22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,53s+,A2o+,K8o+,Q9o+,J9o+,T8o+,98o','22+,A2s+,K2s+,Q5s+,J7s+,T7s+,96s+,86s+,75s+,65s,54s,A2o+,K9o+,Q9o+,J9o+,T9o'].map(parse);
const FACE=[{n:'They raised from an early seat',r:parse('QQ+,AKs,AKo,A5s'),c:parse('77-JJ,ATs-AQs,KJs+,QJs,JTs,AQo')},{n:'They raised from a late seat',r:parse('TT+,AQs+,A5s-A4s,KQs,AQo+'),c:parse('22-99,A9s-AJs,KTs-KJs,QTs+,JTs,T9s,98s,87s,76s,AJo,KQo')}];
// Someone called the big blind without raising, the usual home-game start
const LIMP=[{r:parse('TT+,AJs+,KQs,AQo+'),c:parse('22-99,A2s-ATs,KTs-KJs,QTs+,JTs,T9s,98s,AJo,KQo')},{r:parse('88+,ATs+,KTs+,QJs,AJo+,KQo'),c:parse('22-77,A2s-A9s,K8s-K9s,Q9s-QTs,J9s+,T8s+,97s+,87s,76s,65s,54s,ATo,KTo-KJo,QJo')}];
const limpDo=(l,p)=>LIMP[p].r.has(l)?'Raise':LIMP[p].c.has(l)?'Call':'Fold',WHY={Raise:'You\'re likely ahead, so make them pay to stay in.',Call:'Worth a cheap look at the flop, but too weak to raise.',Fold:'Too weak, even for a cheap flop.'};
function drawHands(){
  const open=S.sit==='open',limp=S.sit==='limp',T=limp?LIMP:FACE;if(!open&&S.pos>1)S.pos=0;
  $('sit').innerHTML=[['open','Everyone folded to you'],['limp','Someone just called'],['face','Someone raised first']].map(([k,t])=>`<button data-k="${k}" aria-pressed="${S.sit===k}">${t}</button>`).join('');
  $('pos').innerHTML=(open?SEATS.map(s=>s[0]):limp?['You sit early','You sit late']:['From an early seat','From a late seat']).map((t,i)=>`<button data-p="${i}" aria-pressed="${S.pos===i}">${t}</button>`).join('');
  const r=open?OPEN[S.pos]:T[S.pos].r,c=open?new Set():T[S.pos].c;
  $('htitle').textContent=open?'Which hands to raise first':limp?'When friends just call':'What to do after a raise';
  $('hsum').textContent=open?`${SEATS[S.pos][0]} is ${SEATS[S.pos][1]}. Raise ${pct(share(r))} of hands here and fold the rest.`:limp?`Raise ${pct(share(r))} of hands, call with ${pct(share(c))}, fold the rest. Raise to about 4 big blinds, plus one for each person who called. Go bigger if they call that too. In the big blind checking is free, so don't fold there.`:`${FACE[S.pos].n}. Re-raise ${pct(share(r))} of hands, call with ${pct(share(c))}, fold the rest.`;
  $('key').innerHTML=(open?[['felt','Raise'],['tint','Fold']]:[['felt',limp?'Raise':'Re-raise'],['skybg','Call'],['tint','Fold']]).map(([v,t])=>`<span><i style="background:var(--${v})"></i>${t}</span>`).join('');
  let h='';for(let i=12;i>=0;i--)for(let j=12;j>=0;j--){const l=i===j?RANKS[i]+RANKS[i]:i>j?RANKS[i]+RANKS[j]+'s':RANKS[j]+RANKS[i]+'o';h+=`<button data-l="${l}" class="${r.has(l)?'r':c.has(l)?'c':''} ${l===S.sel?'sel':''}">${l}</button>`}
  $('grid').innerHTML=h;
  $('hinfo').textContent=open?where(S.sel):limp?`${nice(S.sel)}: ${limpDo(S.sel,S.pos).toLowerCase()}. ${WHY[limpDo(S.sel,S.pos)]}`:`${nice(S.sel)}: ${r.has(S.sel)?'re-raise':c.has(S.sel)?'call':'fold'}.`;
}
function where(l){const ok=OPEN.map(s=>s.has(l)),f=ok.indexOf(true);return f<0?`${nice(l)}: fold from every seat.`:f===0?`${nice(l)}: raise from every seat.`:f===7?`${nice(l)}: raise only from the small blind.`:`${nice(l)}: raise from ${SEATS[f][0]}${ok.slice(f,7).every(Boolean)?f<6?' or later':'':''}${ok[7]?f===6?' and the small blind':'':', but not the small blind'}.`}
$('sit').onclick=e=>{const b=e.target.closest('button');if(b){S.sit=b.dataset.k;S.pos=S.sit==='open'?5:0;drawHands();save()}};
$('pos').onclick=e=>{const b=e.target.closest('button');if(b){S.pos=+b.dataset.p;drawHands();save()}};
$('grid').onclick=e=>{const b=e.target.closest('button');if(b){S.sel=b.dataset.l;drawHands();$('grid').querySelector('.sel').focus({preventScroll:true});save()}};

/* Practice */
let Q=null;const any=a=>a[Math.random()*a.length|0];
function ask(){
  if(S.mode==='hands'){let h,i;do{h=rnd(2);i=ORDER.indexOf(label(...h))}while((i>110&&Math.random()<.8)||(i<12&&Math.random()<.5));const p=Math.random()*8|0;Q={h,p,right:OPEN[p].has(label(...h))?'Raise':'Fold'}}
  else if(S.mode==='limp'){let h,i;do{h=rnd(2);i=ORDER.indexOf(label(...h))}while(i>95&&Math.random()<.85);const p=Math.random()*2|0;Q={h,p,n:1+(Math.random()*3|0),right:limpDo(label(...h),p)}}
  else{const R=topSet(.4),want=Math.random()<.5;let best;
    for(let t=0;t<40;t++){let h;do{h=rnd(2)}while(ORDER.indexOf(label(...h))>75);const b=rnd(any([3,3,4]),h),pot=any([20,40,50,80,100,120,200]),bet=Math.round(pot*any([.33,.5,.75,1,1.5])/5)*5||5,nd=need(pot+bet,bet),eq=simulate(h,b,1,R,true,1500).eq;
      if(Math.abs(eq-nd)<.07||eq>.85)continue;best={h,b,pot,bet,nd,right:eq>nd?'Call':'Fold'};if((eq>nd)===want)break}
    if(!best)return ask();Q=best;Q.eq=simulate(Q.h,Q.b,1,R,true,20000).eq}
  drawDrill();
}
function drawDrill(){
  $('modes').innerHTML=[['hands','Raise or fold'],['limp','Friends just call'],['call','Call or fold']].map(([k,t])=>`<button data-m="${k}" aria-pressed="${S.mode===k}">${t}</button>`).join('');
  const hero=`<div class="cards" style="--w:84px">${Q.h.map(c=>card(c)).join('')}</div>`;
  $('q').innerHTML=S.mode==='hands'?`<div class="line">${SEATS.map((s,i)=>`<span class="${i<Q.p?'gone':i===Q.p?'me':''}">${s[0]}</span>`).join('')}<span>BB</span></div><h2>You're ${Q.p===7?'in the small blind':Q.p===6?'on the button':['first to act (UTG)','second to act (UTG+1)','third to act (UTG+2)','in the lojack (LJ)','in the hijack (HJ)','in the cutoff (CO)'][Q.p]}</h2><p class="soft">${Q.p?'Everyone before you folded.':"Nine players at the table."}</p>${hero}`
   :S.mode==='limp'?`<h2>${Q.n===1?'One friend has':['','','Two','Three'][Q.n]+' friends have'} just called</h2><p class="soft">${Q.p?"You're in a late seat, on or near the button.":"You're in an early seat, with most of the table still to act."}</p>${hero}`
   :`<div class="cards" style="--w:54px">${Q.b.map(c=>card(c)).join('')}</div>${hero}<h2>They go all in for ${Q.bet}</h2><p class="soft">The pot was ${Q.pot} before the bet. They play loosely and have hit something or have a draw.</p>`;
  const opts=S.mode==='hands'?['Raise','Fold']:S.mode==='limp'?['Raise','Call','Fold']:['Call','Fold'];
  $('ans').innerHTML=Q.got?'<button class="go" data-next>Next hand</button>':opts.map(o=>`<button class="ans" data-a="${o}">${o}</button>`).join('');
  $('res').innerHTML=!Q.got?'':`<h2>${Q.got===Q.right?'Right':'Not this time'}: ${Q.right.toLowerCase()}</h2><p style="margin-top:8px">${S.mode==='hands'?where(label(...Q.h)):S.mode==='limp'?`${nice(label(...Q.h))}. ${WHY[Q.right]}`:`You pay ${Q.bet} to win ${Q.pot+Q.bet}, so you need ${pct(Q.nd)}. You have ${pct(Q.eq)}.`}</p>${S.mode!=='call'?'':`<div class="eqb">${bar(Q.eq,Q.nd)}</div>`}`;
  const[a,b,c]=S.score[S.mode];$('score').textContent=b?`${a} right out of ${b} (${pct(a/b)}). ${c} in a row.`:'No answers yet.';$('zero').hidden=!b;
}
$('modes').onclick=e=>{const b=e.target.closest('button');if(b){S.mode=b.dataset.m;save();ask()}};
$('ans').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('next'in b.dataset)ask();else{Q.got=b.dataset.a;const s=S.score[S.mode],ok=Q.got===Q.right;s[1]++;if(ok){s[0]++;s[2]++}else s[2]=0;save();drawDrill()}($('ans').querySelector('button')).focus({preventScroll:true})};
$('zero').onclick=()=>{S.score[S.mode]=[0,0,0];save();drawDrill()};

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
const V=['odds','hands','practice','sessions','cheat-sheet'];
function show(){const h=location.hash.slice(1),v=V.includes(h)?h:'odds';for(const k of V)$('v-'+k).hidden=k!==v;for(const a of document.querySelectorAll('nav a'))a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');if(v==='practice'&&!Q)ask();if(v==='sessions')drawLog()}
addEventListener('hashchange',()=>{show();scrollTo(0,0)});
drawCards();calc();drawHands();show();

/* Report a problem / Suggest an improvement: each opens an email with the details that help fix it. Money and sessions are never put in */
const VERSION='0.4',FEEDBACK='wordwise.fb@gmail.com';
const short=a=>a.filter(c=>c!=null).map(c=>RANKS[c>>2]+'shdc'[c&3]).join(' ')||'none';
const mail=(subject,body)=>`mailto:${FEEDBACK}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g,'\r\n'))}`;
function details(){
  const v=V.find(k=>!$('v-'+k).hidden),L=[`Version ${VERSION}, ${v==='cheat-sheet'?'Guide':v[0].toUpperCase()+v.slice(1)} tab`];
  if(v==='odds')L.push(`Cards: ${short(S.cards.slice(0,2))}`,`Board: ${short(S.cards.slice(2))}`,`Opponents: ${S.opps}, ${$('range').selectedOptions[0].text}, hit the flop: ${S.hit?'yes':'no'}`,`Pot ${S.pot||0}, to call ${S.call||0}`,`It said: ${$('eq').textContent}, ${$('verdict').textContent}`);
  if(v==='hands')L.push(`Showing: ${$('htitle').textContent}, ${$('pos').querySelector('[aria-pressed=true]').textContent}`,$('hinfo').textContent);
  if(v==='practice'&&Q)L.push(`Hand: ${short(Q.h)}${Q.b?`, board ${short(Q.b)}`:''}`,$('q').querySelector('h2').textContent,`Right answer: ${Q.right}. You picked: ${Q.got||'nothing yet'}`);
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
