# Turns Leakproof's preflop ranges (nodes.json) into ../ranges.js
# Usage: python3 ranges.py path/to/nodes.json
import json,base64,sys
R='23456789TJQKA';N=json.load(open(sys.argv[1]));out=[]
def cid(l):
    x,y=R.index(l[0]),R.index(l[1]);return y*13+x if l[2:]=='o' else x*13+y
for n in N:
    k=len(n['actions']);b=bytearray([255]*(169*(k+1)))
    for l,v in n['classes'].items():
        p=[round(100*x) for x in v['strategy']];p[p.index(max(p))]+=100-sum(p);i=cid(l)*(k+1);b[i]=max(1,round(100*v['reach']));b[i+1:i+1+k]=bytes(p)
    out.append([n['line'],n['actor'],n['raises'],n['pot_bb'],n['to_call_bb'],n['actions'],base64.b64encode(b).decode()])
open('../ranges.js' if len(sys.argv)<3 else sys.argv[2],'w').write('''// What to do before the flop once someone has raised: 6 players, 100 big blinds, solved.
// Preflop ranges: Leakproof 6max-100bb-norake 1.0.0 (https://github.com/a-hanamoto/leakproof-preflop-ranges),
// CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed: stored in a smaller format by solver/ranges.py.
// Each entry: what has happened, who acts, raises so far, pot, cost to call, choices, then for each of the 169 hands
// how often it gets here and how often it takes each choice, in percent (255 means it never gets here).
if(typeof require==='function'&&typeof module!=='undefined')Object.assign(globalThis,require('./engine.js'));
const SPOTS6=('''+json.dumps(out,separators=(',',':'))+''').map(([line,seat,raises,pot,call,acts,s])=>({line,seat,raises,pot,call,acts,s}));
const cellId=l=>{const x=RANKS.indexOf(l[0]),y=RANKS.indexOf(l[1]);return l[2]==='o'?y*13+x:x*13+y};
// How often a hand gets to a spot and what it does there, or null
function mix6(n,l){const d=SPOTS6[n],k=d.acts.length+1,b=d.b=d.b||(typeof atob==='function'?Uint8Array.from(atob(d.s),c=>c.charCodeAt(0)):Uint8Array.from(Buffer.from(d.s,'base64'))),i=cellId(l)*k;return b[i]===255?null:{reach:b[i]/100,f:[...b.slice(i+1,i+k)].map(x=>x/100)}}
const find6=(line,seat)=>SPOTS6.findIndex(d=>d.line===line&&d.seat===seat);
if(typeof module!=='undefined')module.exports={SPOTS6,mix6,find6};
''')
