#include "ev.h"
#include <omp.h>
// Shove-or-fold equilibrium, folded to you, equal stacks. At most one caller is counted
static float E[169][169],C[169][169];static int hc[169][12][2],nc[169];
static float push[169],call[8][169];
int main(){ // class id: hi*13+lo suited, lo*13+hi offsuit, r*14 pair
  for(int a=0;a<52;a++)for(int b=a+1;b<52;b++){int hi=b>>2,lo=a>>2,k=hi==lo?hi*14:(a&3)==(b&3)?hi*13+lo:lo*13+hi;hc[k][nc[k]][0]=a;hc[k][nc[k]++][1]=b;}
  #pragma omp parallel for schedule(dynamic,1)
  for(int x=0;x<169;x++){uint64_t s=0x9E3779B97F4A7C15ULL*(x+7)|1;for(int y=x;y<169;y++){
    int ok=0;for(int i=0;i<nc[x];i++)for(int j=0;j<nc[y];j++)if(!(hc[x][i][0]==hc[y][j][0]||hc[x][i][0]==hc[y][j][1]||hc[x][i][1]==hc[y][j][0]||hc[x][i][1]==hc[y][j][1]))ok++;
    C[x][y]=C[y][x]=ok;double e=0;int n=0,NS=60000;
    while(n<NS){
      #define R() (s^=s<<13,s^=s>>7,s^=s<<17,(s>>16))
      int*a=hc[x][R()%nc[x]],*b=hc[y][R()%nc[y]];if(a[0]==b[0]||a[0]==b[1]||a[1]==b[0]||a[1]==b[1])continue;
      uint64_t u=1ULL<<a[0]|1ULL<<a[1]|1ULL<<b[0]|1ULL<<b[1];int h[7],g[7];for(int i=0;i<5;){int c=R()%52;if(u>>c&1)continue;u|=1ULL<<c;h[i]=g[i]=c;i++;}
      h[5]=a[0];h[6]=a[1];g[5]=b[0];g[6]=b[1];int p=ev7(h,7),q=ev7(g,7);e+=p>q?1:p==q?.5:0;n++;}
    E[x][y]=e/n;E[y][x]=1-E[x][y];}}
  int K=12*13+11;fprintf(stderr,"AA-KK %.3f  AKs-QQ %.3f 22-AKo %.3f\n",E[168][154],E[K][140],E[0][11*13+12]);
  int st[]={2,3,4,5,6,7,8,9,10,11,12,13,14,15,17,20};
  printf("{");
  for(int an=0;an<2;an++){printf("%s\"%d\":{",an?",":"",an);
  for(int nb=1;nb<=8;nb++){printf("%s\"%d\":[",nb>1?",":"",nb);
    for(int si=0;si<16;si++){double SK=st[si],ante=an;
      // the big blind pays the ante. pushing loses SK if called and beaten
      for(int i=0;i<169;i++){push[i]=.5;for(int j=0;j<nb;j++)call[j][i]=.2;}
      double hsb=nb==1?.5:0; // blind the shover has already put in
      double dead=1.5+ante; // everything in the middle before the shove
      for(int it=1;it<=3000;it++){double lr=1.0/(it+1);float np[169],ncl[8][169];
        #pragma omp parallel for
        for(int x=0;x<169;x++){double pf=1,ev=0;for(int j=0;j<nb;j++){double w=0,cw=0,ce=0;for(int y=0;y<169;y++){double c=C[x][y];w+=c;cw+=c*call[j][y];ce+=c*call[j][y]*E[x][y];}
            double pc=cw/w,eq=cw>0?ce/cw:0;double bl=j==nb-1?1:(j==nb-2?.5:0); // blind that caller has in
            double as=0; double pot=2*SK+(dead-ante-bl-hsb)+ante; // both stacks, other blinds, ante
            (void)as;ev+=pf*pc*(eq*pot-(SK-hsb));pf*=1-pc;}
          ev+=pf*dead;np[x]=ev>0?1:0;}
        for(int j=0;j<nb;j++){double bl=j==nb-1?1:(j==nb-2?.5:0);
          for(int y=0;y<169;y++){double w=0,e=0;for(int x=0;x<169;x++){double c=C[x][y]*push[x];w+=c;e+=c*E[y][x];}double eq=w>0?e/w:0;double pot=2*SK+(dead-ante-bl-hsb)+ante;ncl[j][y]=eq*pot-(SK-bl)>0?1:0;}}
        for(int x=0;x<169;x++){push[x]+=lr*(np[x]-push[x]);for(int j=0;j<nb;j++)call[j][x]+=lr*(ncl[j][x]-call[j][x]);}}
      double a=0,b=0;for(int x=0;x<169;x++){a+=push[x]*nc[x];b+=call[nb-1][x]*nc[x];}
      if(!an||nb==1)fprintf(stderr,"ante %d behind %d stack %d: shove %.1f%% bb calls %.1f%%\n",an,nb,st[si],a/13.26,b/13.26);
      printf("%s[\"",si?",":"");for(int x=0;x<169;x++)putchar(push[x]>.5?'1':'0');printf("\",\"");for(int x=0;x<169;x++)putchar(call[nb-1][x]>.5?'1':'0');printf("\"]");}
    printf("]");}
  printf("}");}
  printf("}\n");}
