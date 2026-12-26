// Reads hand histories from PokerStars and GGPoker (the same text layout) and compares your choices
// before the flop with the charts. Nothing leaves the device.
if(typeof require==='function'&&typeof module!=='undefined')Object.assign(globalThis,require('./engine.js'),require('./charts.js'));
const money=s=>parseFloat(String(s).replace(/[^\d.]/g,''))||0;
const toCards=s=>(s.match(/[2-9TJQKA][shdc]/g)||[]).map(c=>RANKS.indexOf(c[0])*4+'shdc'.indexOf(c[1]));
function readHand(txt){
  const L=txt.split(/\r?\n/).map(l=>l.trim()),h={seats:[],acts:[],board:[],put:{},won:{}};
  if(!/Hold'?em/i.test(L[0])||!/No Limit/i.test(L[0]))return null;
  const st=L[0].match(/\(([^()\/]*\d)\/([^()\/ ]*\d)[^()]*\)/);if(!st)return null;h.bb=money(st[2]);h.tour=/Tournament/i.test(L[0]);if(!h.bb)return null;
  let street=0,now={};const end=()=>{for(const p in now)h.put[p]=(h.put[p]||0)+now[p];now={}};
  for(const l of L.slice(1)){let m;
    if(/^\*\*\* SUMMARY/.test(l))break;
    if((m=l.match(/^\*\*\* (?:FIRST )?(FLOP|TURN|RIVER)/))){end();street={FLOP:1,TURN:2,RIVER:3}[m[1]];h.board=toCards(l);continue}
    if(/^\*\*\* (HOLE|SHOW)/.test(l))continue;
    if((m=l.match(/^Seat (\d+): (.+) \(([^()]*?)(?: in chips)?(?:, .*)?\)(.*)$/))){if(!/sitting out/.test(m[4]))h.seats.push({n:m[2],stack:money(m[3])});continue}
    if((m=l.match(/^Dealt to (.+?) \[(.+)\]/))){const c=toCards(m[2]);if(c.length===2){h.hero=m[1];h.cards=c}continue}
    if((m=l.match(/^Uncalled bet \((.+?)\) returned to (.+)$/))){now[m[2]]=(now[m[2]]||0)-money(m[1]);continue}
    if((m=l.match(/^(.+?) collected (\S+)/))){h.won[m[1]]=(h.won[m[1]]||0)+money(m[2]);continue}
    if((m=l.match(/^(.+): posts (?:the )?(small blind|big blind|small & big blinds|ante|straddle|missed blind|dead)\D*([\d.,]+)/i))){const w=m[2].toLowerCase(),v=money(m[3]);
      if(w==='ante'||w==='dead')h.put[m[1]]=(h.put[m[1]]||0)+v;else now[m[1]]=(now[m[1]]||0)+v;
      if(w==='big blind'&&!h.bbp)h.bbp=m[1];if(w==='small blind'&&!h.sbp)h.sbp=m[1];if(w==='straddle')h.odd=true;continue}
    if((m=l.match(/^(.+): (folds|checks|calls|bets|raises)\b(.*)$/))){const a=m[2],v=m[3];
      if(a==='raises'){const t=v.match(/to \D*([\d.,]+)/);now[m[1]]=money(t?t[1]:v);h.acts.push({n:m[1],a,street,to:now[m[1]]/h.bb});continue}else if(a==='calls'||a==='bets')now[m[1]]=(now[m[1]]||0)+money((v.match(/[\d.,]+/)||[0])[0]);
      h.acts.push({n:m[1],a,street,allin:/all-in/.test(v)})}
  }
  end();if(!h.hero||!h.bbp||h.seats.length<2)return null;
  const N=h.seats.map(s=>s.n),b=N.indexOf(h.bbp);if(b<0||!N.includes(h.hero))return null;
  const order=[...N.slice(b+1),...N.slice(0,b+1)],pos={};order.pop();pos[h.bbp]=8;
  if(h.sbp&&order[order.length-1]===h.sbp){order.pop();pos[h.sbp]=7}
  order.reverse().forEach((n,i)=>pos[n]=Math.max(0,6-i));
  h.pos=pos;h.p=pos[h.hero];h.stack=h.seats.find(s=>s.n===h.hero).stack/h.bb;h.net=((h.won[h.hero]||0)-(h.put[h.hero]||0))/h.bb;return h;
}
const POS=['UTG','UTG+1','UTG+2','LJ','HJ','CO','BTN','SB','BB'];
// Your first choice before the flop against the chart that fits. Null when no chart fits
function firstChoice(h){
  const i=h.acts.findIndex(a=>a.street===0&&a.n===h.hero);if(i<0||h.odd)return null;
  const before=h.acts.slice(0,i),r=before.filter(a=>a.a==='raises'),calls=before.filter(a=>a.a==='calls'),l=label(...h.cards),did={folds:'Fold',calls:'Call',checks:'Check',raises:'Raise'}[h.acts[i].a];
  const o={l,did,h};
  if(!r.length&&!calls.length){if(h.p===8)return null;
    // with a short stack, going by everyone's chips still to act isn't possible here, so your own stack is used
    if(h.stack<=15.5){let s=0;while(s<15&&STACKS[s]<Math.round(h.stack))s++;return{...o,kind:'shove',want:shove(l,h.p,s,h.tour,false)?'Raise':'Fold',spot:`${POS[h.p]} with ${Math.round(h.stack)} big blinds`}}
    if(h.stack<40)return null;
    return{...o,kind:'open',want:OPEN[h.p].has(l)?'Raise':'Fold',spot:POS[h.p]}}
  if(h.stack<40)return null;
  if(!r.length&&h.p===8)return null;
  if(!r.length){const q=h.p<=3?0:1;return{...o,kind:'limp',want:LIMP[q].r.has(l)?'Raise':LIMP[q].c.has(l)?'Call':'Fold',spot:`${POS[h.p]} after a call`}}
  if(r.length===1&&!calls.length){
    const p=h.pos[r[0].n],spot=`${POS[h.p]} facing a raise from ${POS[p]}`;
    // the solved ranges are for raises to 2 to 3 big blinds. Bigger ones and earlier seats use the tighter hand-made chart
    if(p>=3&&r[0].to<=3.6){const n=SPOTS6.findIndex(d=>d.raises===1&&d.seat===SIX[h.p]&&d.line.startsWith(SIX[p]+' '));if(n>=0)return solved(o,n,'face',spot)}
    if(h.p===8)return null;const q=p<=3?0:1;return{...o,kind:'face',want:FACE[q].r.has(l)?'Raise':FACE[q].c.has(l)?'Call':'Fold',spot}}
  return null;
}
const SIX={3:'UTG',4:'HJ',5:'CO',6:'BTN',7:'SB',8:'BB'},KINDOF=a=>a==='fold'?'Fold':a==='call'?'Call':'Raise';
// Right means anything the solver does at least a quarter of the time with that hand
function solved(o,n,kind,spot){
  const x=mix6(n,o.l);if(!x)return null;const t={Fold:0,Call:0,Raise:0};SPOTS6[n].acts.forEach((a,i)=>t[KINDOF(a)]+=x.f[i]);
  const want=Object.keys(t).reduce((a,b)=>t[b]>t[a]?b:a);return{...o,kind,spot,want:t[o.did]>=.24?o.did:want};
}
// You raised first and one player raised again: your answer to that
function secondChoice(h){
  if(h.stack<40||h.odd)return null;const A=h.acts.filter(a=>a.street===0),i=A.findIndex(a=>a.n===h.hero);
  if(i<0||A[i].a!=='raises'||A.slice(0,i).some(a=>a.a!=='folds'))return null;
  const j=A.findIndex((a,k)=>k>i&&a.n===h.hero);if(j<0)return null;const mid=A.slice(i+1,j).filter(a=>a.a!=='folds');
  if(mid.length!==1||mid[0].a!=='raises'||A[i].to>3.6)return null;
  const p=h.pos[mid[0].n],n=SPOTS6.findIndex(d=>d.raises===2&&d.seat===SIX[h.p]&&d.line.includes(', '+SIX[p]+' '));if(n<0)return null;
  const size=+SPOTS6[n].line.match(/raise ([\d.]+)bb$/)[1];if(mid[0].to>size*1.4)return null;
  return solved({l:label(...h.cards),did:{folds:'Fold',calls:'Call',raises:'Raise'}[A[j].a],h},n,'again',`${POS[h.p]} raised, ${POS[p]} raised again`);
}
function review(text){
  const parts=text.replace(/\uFEFF/g,'').split(/(?=^(?:PokerStars|Poker) .*?(?:Hand|Game) #)/m).filter(p=>/Hand #|Game #/.test(p)),seen=new Set(),H=[];let bad=0;
  for(const p of parts){const id=(p.match(/#(\S+?):/)||[])[1];if(id&&seen.has(id))continue;seen.add(id);let h=null;try{h=readHand(p)}catch{}if(h)H.push(h);else bad++}
  const n=H.length,mine=(h,f)=>h.acts.some(a=>a.street===0&&a.n===h.hero&&f(a.a));
  const by=POS.map((p,i)=>{const X=H.filter(h=>h.p===i);return{p,n:X.length,net:X.reduce((s,h)=>s+h.net,0),vpip:X.filter(h=>mine(h,a=>a==='calls'||a==='raises')).length}});
  const C=H.flatMap(h=>[firstChoice(h),secondChoice(h)]).filter(Boolean),wrong=C.filter(c=>c.did!==c.want),G={};
  for(const c of wrong){const k=c.kind+c.did+c.want;(G[k]=G[k]||{kind:c.kind,did:c.did,want:c.want,list:[]}).list.push(c)}
  return{n,bad,vpip:H.filter(h=>mine(h,a=>a==='calls'||a==='raises')).length,pfr:H.filter(h=>mine(h,a=>a==='raises')).length,net:H.reduce((s,h)=>s+h.net,0),by,checked:C.length,right:C.length-wrong.length,leaks:Object.values(G).sort((a,b)=>b.list.length-a.list.length),worst:H.filter(h=>h.net<0).sort((a,b)=>a.net-b.net).slice(0,8)};
}
if(typeof module!=='undefined')module.exports={readHand,review,firstChoice,secondChoice};
