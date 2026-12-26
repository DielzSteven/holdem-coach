# Turns the solver's output into the solved-N.js files the app loads
import json,glob,base64,struct,sys
src,dst=sys.argv[1],sys.argv[2]
for s in range(3):
    F=[json.load(open(f)) for f in sorted(glob.glob(f'{src}/{s}-*.json'))]
    if not F: continue
    T=F[0]['tree'];dec=[k for k,t in enumerate(T) if t[0]==0]
    dec.sort(key=lambda k:T[k][6]);H=[];flops=[];cut=[0,0]
    for d in F:
        assert d['tree']==T,'trees differ';assert abs(sum(d['ev'])-d['P0'])<.02 and d['exploit']<1.2,(d['flop'],d['exploit'])
        for h in d['hands']:
            b=bytearray([h['p'],*h['h'],*h['v'],*h['b']])
            for i,k in enumerate(dec):
                n=len(T[k][5]);fr=list(h['fr'][i*3:i*3+n]);mine=T[k][1]==h['p']
                if mine and not h['fl'][i]:
                    # in lines a hand rarely takes, the average still holds noise from the first rounds:
                    # drop options that are worse than the best one by over 3% of the pot
                    ev=h['ev'][i*3:i*3+n];pot=d['P0']+T[k][3]+T[k][4];top=max(ev);cut[1]+=1
                    keep=[f if top-e<=.03*pot else 0 for f,e in zip(fr,ev)]
                    if sum(keep)<1e-6: keep=[1.0 if e==top else 0 for e in ev]
                    if sum(fr)-sum(keep)>.1: cut[0]+=1
                    fr=[f/sum(keep) for f in keep]
                b+=bytes(min(100,max(0,round(100*x))) for x in fr)
                if mine:
                    b+=b''.join(struct.pack('<h',round(100*x)) for x in h['ev'][i*3:i*3+n]);b.append(h['fl'][i])
            H.append(b)
        R=[]
        for k in sorted(d['range'],key=int):
            v=d['range'][k];q=bytearray([255]*507)
            for c,x in v['h'].items():
                c=int(c);x=[round(y) for y in x];x[x.index(max(x))]+=100-sum(x);q[c*3:c*3+3]=bytes(x)
            a=[round(100*y) for y in v['all']];a[a.index(max(a))]+=100-sum(a);R.append({'all':a,'h':base64.b64encode(q).decode()})
        flops.append({'f':d['flop'],'exploit':d['exploit'],'r':R})
    z=max(map(len,H));raw=b''.join(bytes(b)+bytes(z-len(b)) for b in H)
    o={'P0':F[0]['P0'],'S':F[0]['S'],'count':len(H),'size':z,'order':dec,'tree':[t[:6] for t in T],'flops':flops,'hands':base64.b64encode(raw).decode()}
    open(f'{dst}/solved-{s}.js','w').write('// Made by solver/pack.py from solver/solver.c. '+', '.join(d['flop'] for d in F)+f'\n(window.SOLVED=window.SOLVED||{{}})[{s}]='+json.dumps(o,separators=(',',':'))+';\n')
    print(f'cleaned {cut[0]} of {cut[1]} choices;',s,len(F),'flops',len(H),'hands',z,'bytes each, worst exploit',max(d['exploit'] for d in F))
