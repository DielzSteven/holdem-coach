#include "ev.h"
#include <omp.h>
// Heads-up postflop solver (discounted CFR over every turn and river). Player 0 acts first (big blind), 1 is the raiser
#define MH 760
enum{DEC,FOLD,SHOW,CHANCE};
typedef struct{int type,pl,na,street,ch[3];float c0,c1,amt[3];int kind[3];int id;size_t off;float*reg,*avg;}Node; // kind 0 check 1 bet 2 fold 3 call 4 raise
static Node T[4000];static int nT=0,nDec=0;
static float P0,S;static float FB[2]={.33f,.75f};
static int N[2],H[2][MH][2],same[2][MH],cls[2][MH];static float W[2][MH];static int F[3];
static int newn(int type,int street,float a,float b){Node*n=&T[nT];memset(n,0,sizeof*n);n->type=type;n->street=street;n->c0=a;n->c1=b;return nT++;}
static int street0(int st,float c);
static int after(int st,float c){ // both have put in c, street over
  if(st==2)return newn(SHOW,2,c,c);
  int k=newn(CHANCE,st,c,c);int ch=(c>=S-1e-3)?(after(st+1,c)):street0(st+1,c);T[k].ch[0]=ch;return k;}
static int dec(int pl,int st,float a,float b,int na){int k=newn(DEC,st,a,b);T[k].pl=pl;T[k].na=na;T[k].id=nDec++;return k;}
static int foldn(int st,int folder,float a,float b){int k=newn(FOLD,st,a,b);T[k].pl=folder;return k;}
#define SET(k,i,kn,am,c) do{int _c=(c);T[k].kind[i]=kn;T[k].amt[i]=am;T[k].ch[i]=_c;}while(0)
static int facing(int pl,int st,float c,float bet){ // pl faces a bet
  float R=S-c;int can=bet<R-1e-3;float a=c+(pl?bet:0),b=c+(pl?0:bet);
  int k=dec(pl,st,a,b,can?3:2);
  SET(k,0,2,0,foldn(st,pl,a,b));SET(k,1,3,bet,after(st,c+bet));
  if(can){float to=st==1?R:3*bet;if(to>.6f*R)to=R;
    float a2=pl?c+bet:c+to,b2=pl?c+to:c+bet;int q=dec(!pl,st,a2,b2,2);
    SET(q,0,2,0,foldn(st,!pl,a2,b2));SET(q,1,3,to-bet,after(st,c+to));SET(k,2,4,to,q);}
  return k;}
static float size(float f,float c){float R=S-c,b=f*(P0+2*c);return b>.7f*R?R:b;}
static int street0(int st,float c){
  if(st==0){int k=dec(1,0,c,c,3);SET(k,0,0,0,after(0,c));for(int i=0;i<2;i++){float b=size(FB[i],c);SET(k,i+1,1,b,facing(0,0,c,b));}return k;}
  float b=size(st==1?.66f:.75f,c);
  int k=dec(0,st,c,c,2);int q=dec(1,st,c,c,2);SET(q,0,0,0,after(st,c));SET(q,1,1,b,facing(0,st,c,b));
  SET(k,0,0,0,q);SET(k,1,1,b,facing(1,st,c,b));return k;}
static uint16_t *ord[52][52][2];static int *str_[52][52][2];
static int rep[52],swA[52],swB[52],mult1=0; // turn representatives
static int rrep[52][52],rA[52][52],rB[52][52];
static uint16_t *sw[4][4][2];
static int has(int p,int i,int c){return H[p][i][0]==c||H[p][i][1]==c;}
static int find(int p,int a,int b){for(int i=0;i<N[p];i++)if((H[p][i][0]==a&&H[p][i][1]==b)||(H[p][i][0]==b&&H[p][i][1]==a))return i;return -1;}
static int swc(int c,int a,int b){int s=c&3;return (c&~3)|(s==a?b:s==b?a:s);}
static int sym(uint64_t bd,int a,int b){for(int r=0;r<13;r++)if(((bd>>(r*4+a))&1)!=((bd>>(r*4+b))&1))return 0;return 1;}
static float wT; static int iter,mode; // 0 cfr, 1 best response, 2 average EV
static inline size_t bidx(int st,int t,int r){return st==0?0:st==1?t:(size_t)t*52+r;}
static void strat(Node*n,size_t base,int nh,float*s,int useavg){
  int na=n->na;const float*q=(useavg?n->avg:n->reg)+base;
  for(int h=0;h<nh;h++){float t=0;for(int a=0;a<na;a++){float v=q[a*nh+h];t+=v>0?v:0;}
    if(t>1e-12f)for(int a=0;a<na;a++){float v=q[a*nh+h];s[a*nh+h]=v>0?v/t:0;}
    else if(useavg){const float*g=n->reg+base;float u=0;for(int a=0;a<na;a++)u+=g[a*nh+h]>0?g[a*nh+h]:0;for(int a=0;a<na;a++)s[a*nh+h]=u>0?(g[a*nh+h]>0?g[a*nh+h]/u:0):1.f/na;}
    else for(int a=0;a<na;a++)s[a*nh+h]=1.f/na;}}
typedef struct{int hero,h,v,t,r;float*fr,*ev;unsigned char*flag;}Scen;static Scen SC[400];static int nSC=0;
static void compat(int p,const float*ro,float*out){ // opponent weight that doesn't share a card
  int o=!p;float cs[52]={0},tot=0;for(int j=0;j<N[o];j++){float v=ro[j];tot+=v;cs[H[o][j][0]]+=v;cs[H[o][j][1]]+=v;}
  for(int i=0;i<N[p];i++)out[i]=tot-cs[H[p][i][0]]-cs[H[p][i][1]]+(same[p][i]>=0?ro[same[p][i]]:0);}
static void trav(int k,int p,int t,int r,const float*rp,const float*ro,float*out){
  Node*n=&T[k];int o=!p,np=N[p],no=N[o];
  if(mode==0){float q=0;for(int i=0;i<no;i++)q+=ro[i];if(q<1e-9f){memset(out,0,sizeof(float)*np);return;}}
  if(n->type==FOLD){compat(p,ro,out);float mine=p?n->c1:n->c0,opp=p?n->c0:n->c1;float pay=n->pl==p?-mine:P0+opp;for(int i=0;i<np;i++)out[i]*=pay;return;}
  if(n->type==SHOW){
    float tot[MH];compat(p,ro,tot);float c=n->c0,win=P0+c,los=-c,tie=P0/2;
    int a=t<r?t:r,b=t<r?r:t;const uint16_t*op=ord[a][b][p],*oo=ord[a][b][o];const int*sp=str_[a][b][p],*so=str_[a][b][o];
    float cs[52]={0},sum=0,less[MH];int j=0;
    for(int x=0;x<np;x++){int i=op[x],v=sp[i];if(v<0){less[i]=0;continue;}while(j<no&&so[oo[j]]<v){int q=oo[j++];float w=ro[q];sum+=w;cs[H[o][q][0]]+=w;cs[H[o][q][1]]+=w;}less[i]=sum-cs[H[p][i][0]]-cs[H[p][i][1]];}
    memset(cs,0,sizeof cs);sum=0;j=no-1;
    for(int x=np-1;x>=0;x--){int i=op[x],v=sp[i];if(v<0){out[i]=0;continue;}while(j>=0&&so[oo[j]]>v){int q=oo[j--];float w=ro[q];sum+=w;cs[H[o][q][0]]+=w;cs[H[o][q][1]]+=w;}
      float more=sum-cs[H[p][i][0]]-cs[H[p][i][1]];out[i]=win*less[i]+los*more+tie*(tot[i]-less[i]-more);}
    return;}
  if(n->type==CHANCE){
    memset(out,0,sizeof(float)*np);int ch=n->ch[0];
    if(n->street==0){
      static float buf[52][MH];
      #pragma omp parallel for schedule(dynamic,1)
      for(int c=0;c<52;c++){if(rep[c]!=c)continue;float a[MH],b[MH];for(int i=0;i<np;i++)a[i]=has(p,i,c)?0:rp[i];for(int i=0;i<no;i++)b[i]=has(o,i,c)?0:ro[i];trav(ch,p,c,-1,a,b,buf[c]);for(int i=0;i<np;i++)if(has(p,i,c))buf[c][i]=0;}
      for(int c=0;c<52;c++){if(rep[c]<0)continue;if(rep[c]==c)for(int i=0;i<np;i++)out[i]+=buf[c][i];else{uint16_t*m=sw[swA[c]][swB[c]][p];for(int i=0;i<np;i++)out[i]+=buf[rep[c]][m[i]];}}
      for(int i=0;i<np;i++)out[i]/=45;
    }else{
      float a[MH],b[MH],v[MH];
      for(int c=0;c<52;c++){if(rrep[t][c]!=c)continue;for(int i=0;i<np;i++)a[i]=has(p,i,c)?0:rp[i];for(int i=0;i<no;i++)b[i]=has(o,i,c)?0:ro[i];trav(ch,p,t,c,a,b,v);for(int i=0;i<np;i++)if(has(p,i,c))v[i]=0;
        for(int d=c;d<52;d++){if(rrep[t][d]!=c)continue;if(d==c)for(int i=0;i<np;i++)out[i]+=v[i];else{uint16_t*m=sw[rA[t][d]][rB[t][d]][p];for(int i=0;i<np;i++)out[i]+=v[m[i]];}}}
      for(int i=0;i<np;i++)out[i]/=44;}
    return;}
  int na=n->na,nh=N[n->pl];size_t base=bidx(n->street,t,r)*na*nh;float s[3*MH],v[3][MH];
  strat(n,base,nh,s,mode!=0);
  if(n->pl==p){
    float nr[MH];for(int a=0;a<na;a++){for(int i=0;i<np;i++)nr[i]=rp[i]*s[a*np+i];trav(n->ch[a],p,t,r,nr,ro,v[a]);}
    if(mode==1){for(int i=0;i<np;i++){float m=v[0][i];for(int a=1;a<na;a++)if(v[a][i]>m)m=v[a][i];out[i]=m;}return;}
    memset(out,0,sizeof(float)*np);for(int a=0;a<na;a++)for(int i=0;i<np;i++)out[i]+=s[a*np+i]*v[a][i];
    if(mode==2){float cw[MH];compat(p,ro,cw);float mine=p?n->c1:n->c0;for(int q=0;q<nSC;q++){Scen*z=&SC[q];if(z->hero!=p||(n->street>0&&z->t!=t)||(n->street>1&&z->r!=r))continue;float w=cw[z->h];z->flag[n->id]=w<2e-3f;for(int a=0;a<na;a++){z->fr[n->id*3+a]=s[a*np+z->h];z->ev[n->id*3+a]=w>1e-9f?v[a][z->h]/w+mine:0;}}return;}
    float it=iter,pa=powf(it,1.5f),pd=pa/(pa+1),nd=.5f,g=powf(it/(it+1),2);
    for(int a=0;a<na;a++){float*R=n->reg+base+a*np,*A=n->avg+base+a*np;for(int i=0;i<np;i++){float x=R[i];x*=x>0?pd:nd;R[i]=x+v[a][i]-out[i];A[i]=A[i]*g+rp[i]*s[a*np+i];}}
  }else{
    if(mode==2)for(int q=0;q<nSC;q++){Scen*z=&SC[q];if(z->hero!=p||(n->street>0&&z->t!=t)||(n->street>1&&z->r!=r))continue;for(int a=0;a<na;a++)z->fr[n->id*3+a]=s[a*no+z->v];}
    float nr[MH];memset(out,0,sizeof(float)*np);for(int a=0;a<na;a++){for(int i=0;i<no;i++)nr[i]=ro[i]*s[a*no+i];trav(n->ch[a],p,t,r,rp,nr,v[0]);for(int i=0;i<np;i++)out[i]+=v[0][i];}
  }}
static void parse(int p,const char*s){static float w[13][13];memset(w,0,sizeof w);char b[4000];strcpy(b,s); // w[hi][lo] suited, w[lo][hi] offsuit
  for(char*t=strtok(b,",");t;t=strtok(0,",")){
    int x=strchr(RK,t[0])-RK,y=strchr(RK,t[1])-RK;char k=x==y?0:t[2];char*pl=strchr(t,'+'),*d=strchr(t,'-');int e=y;
    if(x==y){int hi=pl?12:d?strchr(RK,d[1])-RK:y;int lo=y<hi?y:hi,h2=y<hi?hi:y;for(int r=lo;r<=h2;r++)w[r][r]=1;}
    else{if(pl)e=x-1;else if(d)e=strchr(RK,d[2])-RK;int lo=y<e?y:e,h2=y<e?e:y;for(int r=lo;r<=h2;r++){if(k=='s')w[x][r]=1;else w[r][x]=1;}}}
  N[p]=0;for(int a=0;a<52;a++)for(int c=a+1;c<52;c++){if(a==F[0]||a==F[1]||a==F[2]||c==F[0]||c==F[1]||c==F[2])continue;int hi=c>>2,lo=a>>2,su=(a&3)==(c&3);float q=hi==lo?w[hi][hi]:su?w[hi][lo]:w[lo][hi];if(q>0){H[p][N[p]][0]=a;H[p][N[p]][1]=c;W[p][N[p]]=q;cls[p][N[p]]=hi==lo?hi*13+hi:su?hi*13+lo:lo*13+hi;N[p]++;}}
  if(N[p]>MH){fprintf(stderr,"too many\n");exit(1);}}
static void initrep(){uint64_t fb=1ULL<<F[0]|1ULL<<F[1]|1ULL<<F[2];
  for(int p=0;p<2;p++)for(int a=0;a<4;a++)for(int b=0;b<4;b++){sw[a][b][p]=malloc(2*MH);for(int i=0;i<N[p];i++){int q=find(p,swc(H[p][i][0],a,b),swc(H[p][i][1],a,b));sw[a][b][p][i]=q<0?0:q;}}
  for(int c=0;c<52;c++){if(fb>>c&1){rep[c]=-1;continue;}rep[c]=c;for(int a=0;a<(c&3);a++)if(sym(fb,a,c&3)){rep[c]=(c&~3)|a;swA[c]=a;swB[c]=c&3;break;}
    uint64_t b2=fb|1ULL<<c;for(int d=0;d<52;d++){if(b2>>d&1){rrep[c][d]=-1;continue;}rrep[c][d]=d;for(int a=0;a<(d&3);a++)if(sym(b2,a,d&3)){rrep[c][d]=(d&~3)|a;rA[c][d]=a;rB[c][d]=d&3;break;}}}
}
static int*cmpS;static int cmpf(const void*a,const void*b){int x=cmpS[*(uint16_t*)a],y=cmpS[*(uint16_t*)b];return (x>y)-(x<y);}
static double total(int p){float o[MH];trav(0,p,-1,-1,W[p],W[!p],o);double v=0;for(int i=0;i<N[p];i++)v+=o[i]*W[p][i];return v;}
int main(int c,char**v){ // solver spot flop iters nscen out seed
  int spot=atoi(v[1]),iters=atoi(v[3]),ns=atoi(v[4]);rs^=(uint64_t)atoi(v[6])*0x9E3779B97F4A7C15ULL;for(int i=0;i<30;i++)rnd();
  for(int i=0;i<3;i++)F[i]=(strchr(RK,v[2][i*2])-RK)*4+(strchr(SU,v[2][i*2+1])-SU);
  const char*BTN="22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,53s+,A2o+,K8o+,Q9o+,J9o+,T8o+,98o",*HJ="22+,A2s+,K8s+,Q9s+,J9s+,T8s+,98s,87s,76s,65s,ATo+,KJo+,QJo";
  const char*R0[3]={"22-TT,A2s-AJs,K2s-KJs,Q2s-QJs,J4s-JTs,T6s-T9s,95s-98s,85s-87s,74s-76s,64s-65s,53s-54s,43s,A2o-AJo,K7o-KQo,Q8o-QJo,J8o-JTo,T8o-T9o,98o,87o","22-JJ,A2s-AQs,K6s-KQs,Q8s-QJs,J8s-JTs,T8s-T9s,97s-98s,86s-87s,75s-76s,64s-65s,54s,A9o-AQo,KTo-KQo,QTo-QJo,JTo","22-77,A2s-A9s,K2s-KTs,Q2s-QTs,J3s-JTs,T5s-T9s,95s-98s,84s-87s,74s-76s,63s-65s,53s-54s,43s,A2o-A8o,K5o-KTo,Q7o-QTo,J7o-JTo,T7o-T9o,97o-98o,87o,76o"};
  const char*R1[3]={BTN,HJ,BTN};P0=spot==2?5.9f:5.5f;S=spot==2?27.8f:97.5f;parse(0,R0[spot]);parse(1,R1[spot]);initrep();
  for(int p=0;p<2;p++)for(int i=0;i<N[p];i++)same[p][i]=find(!p,H[p][i][0],H[p][i][1]);
  uint64_t fb=1ULL<<F[0]|1ULL<<F[1]|1ULL<<F[2];
  for(int a=0;a<52;a++)for(int b=a+1;b<52;b++){if((fb>>a&1)||(fb>>b&1))continue;for(int p=0;p<2;p++){ord[a][b][p]=malloc(2*N[p]);str_[a][b][p]=malloc(4*N[p]);for(int i=0;i<N[p];i++){ord[a][b][p][i]=i;int q[7]={F[0],F[1],F[2],a,b,H[p][i][0],H[p][i][1]};str_[a][b][p][i]=has(p,i,a)||has(p,i,b)?-1:ev7(q,7);}cmpS=str_[a][b][p];qsort(ord[a][b][p],N[p],2,cmpf);}}
  street0(0,0);
  size_t mem=0;for(int k=0;k<nT;k++)if(T[k].type==DEC){size_t z=(T[k].street==0?1:T[k].street==1?52:2704)*(size_t)T[k].na*N[T[k].pl];T[k].reg=calloc(z,4);T[k].avg=calloc(z,4);mem+=z*8;}
  double w=0;{float o[MH];compat(0,W[1],o);for(int i=0;i<N[0];i++)w+=o[i]*W[0][i];}
  double t0=omp_get_wtime(),ex=0;
  for(iter=1;iter<=iters;iter++){float o[MH];mode=0;trav(0,1,-1,-1,W[1],W[0],o);trav(0,0,-1,-1,W[0],W[1],o);
    if((iter>=60&&iter%10==0)||iter==iters){mode=1;double b0=total(0)/w,b1=total(1)/w;ex=(b0+b1-P0)/2;fprintf(stderr,"%s it %d exploit %.3f%% pot  %.0fs mem %.1fG N %d %d dec %d\n",v[2],iter,100*ex/P0,omp_get_wtime()-t0,mem/1e9,N[0],N[1],nDec);if(100*ex/P0<1.0)break;}}
  mode=2;double e0,e1;
  // deal the practice hands
  while(nSC<ns){Scen*z=&SC[nSC];z->hero=nSC&1;int p=z->hero;z->h=rnd()%N[p];z->v=rnd()%N[!p];int*a=H[p][z->h],*b=H[!p][z->v];if(a[0]==b[0]||a[0]==b[1]||a[1]==b[0]||a[1]==b[1])continue;
    z->t=rnd()%52;z->r=rnd()%52;if(rep[z->t]!=z->t||z->r==z->t||rrep[z->t][z->r]!=z->r)continue;int bad=0;for(int i=0;i<2;i++)bad|=a[i]==z->t||a[i]==z->r||b[i]==z->t||b[i]==z->r;if(bad)continue;
    z->fr=calloc(nDec*3,4);z->ev=calloc(nDec*3,4);z->flag=calloc(nDec,1);nSC++;}
  e0=total(0)/w;e1=total(1)/w;
  FILE*f=fopen(v[5],"w");fprintf(f,"{\"spot\":%d,\"flop\":\"%s\",\"exploit\":%.3f,\"ev\":[%.3f,%.3f],\"P0\":%.2f,\"S\":%.2f,\"tree\":[",spot,v[2],100*ex/P0,e0,e1,P0,S);
  for(int k=0;k<nT;k++){Node*n=&T[k];fprintf(f,"%s[%d,%d,%d,%.2f,%.2f,[",k?",":"",n->type,n->pl,n->street,n->c0,n->c1);if(n->type==DEC)for(int a=0;a<n->na;a++)fprintf(f,"%s[%d,%.2f,%d]",a?",":"",n->kind[a],n->amt[a],n->ch[a]);else if(n->type==CHANCE)fprintf(f,"%d",n->ch[0]);fprintf(f,"],%d]",n->id);}
  fprintf(f,"],\"range\":{");
  // whole-range view of the first decisions, by hand type
  {float s0[3*MH],s[3*MH];Node*r0=&T[0];strat(r0,0,N[1],s0,1);for(int x=0;x<3;x++){int k=x==0?0:T[0].ch[x],p=T[k].pl;strat(&T[k],0,N[p],s,1);double q[169][4];memset(q,0,sizeof q);double al[3]={0},tt=0;for(int i=0;i<N[p];i++){q[cls[p][i]][3]+=W[p][i];tt+=W[p][i];for(int a=0;a<T[k].na;a++){q[cls[p][i]][a]+=W[p][i]*s[a*N[p]+i];al[a]+=W[p][i]*s[a*N[p]+i];}}
    fprintf(f,"%s\"%d\":{\"all\":[%.3f,%.3f,%.3f],\"h\":{",x?",":"",k,al[0]/tt,al[1]/tt,al[2]/tt);int first=1;for(int i=0;i<169;i++)if(q[i][3]>0){fprintf(f,"%s\"%d\":[%.0f,%.0f,%.0f]",first?"":",",i,100*q[i][0]/q[i][3],100*q[i][1]/q[i][3],100*q[i][2]/q[i][3]);first=0;}fprintf(f,"}}");}}
  fprintf(f,"},\"hands\":[");
  for(int q=0;q<nSC;q++){Scen*z=&SC[q];int p=z->hero;fprintf(f,"%s{\"p\":%d,\"h\":[%d,%d],\"v\":[%d,%d],\"b\":[%d,%d,%d,%d,%d],\"fr\":[",q?",":"",p,H[p][z->h][0],H[p][z->h][1],H[!p][z->v][0],H[!p][z->v][1],F[0],F[1],F[2],z->t,z->r);for(int i=0;i<nDec*3;i++)fprintf(f,"%s%.3g",i?",":"",z->fr[i]);fprintf(f,"],\"ev\":[");for(int i=0;i<nDec*3;i++)fprintf(f,"%s%.3f",i?",":"",z->ev[i]);fprintf(f,"],\"fl\":[");for(int i=0;i<nDec;i++)fprintf(f,"%s%d",i?",":"",z->flag[i]);fprintf(f,"]}");}
  fprintf(f,"]}\n");fclose(f);fprintf(stderr,"%s done ev %.3f %.3f (sum %.3f pot %.2f)\n",v[2],e0,e1,e0+e1,P0);return 0;}
