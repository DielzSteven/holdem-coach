#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
// card = rank*4+suit, rank 0..12, suit s h d c. Same ranking as engine.js
static inline int topb(int m,int n){int r=0;for(int i=0;i<n;i++){int h=m?31-__builtin_clz(m):0;r=r<<4|h;m&=~(1<<h);}return r;}
static inline int strt(int m){int s=m&(m<<1)&(m<<2)&(m<<3)&(m<<4);if(s)return 31-__builtin_clz(s);return (m&0x100F)==0x100F?3:-1;}
static int ev7(const int*c,int n){
  int sm[4]={0,0,0,0},one=0,two=0,thr=0,four=0;
  for(int i=0;i<n;i++){int b=1<<(c[i]>>2);sm[c[i]&3]|=b;four|=thr&b;thr|=two&b;two|=one&b;one|=b;}
  for(int s=0;s<4;s++)if(__builtin_popcount(sm[s])>=5){int h=strt(sm[s]);if(h>=0)return 8<<20|h;if(!four&&!(thr&&(two&~(1<<(31-__builtin_clz(thr))))))return 5<<20|topb(sm[s],5);}
  if(four){int q=31-__builtin_clz(four);return 7<<20|q<<4|topb(one&~(1<<q),1);}
  if(thr){int t=31-__builtin_clz(thr),p=two&~(1<<t);if(p)return 6<<20|t<<4|(31-__builtin_clz(p));}
  int h=strt(one);if(h>=0)return 4<<20|h;
  if(thr){int t=31-__builtin_clz(thr);return 3<<20|t<<8|topb(one&~(1<<t),2);}
  if(two){int p=31-__builtin_clz(two),q=two&~(1<<p);if(q){q=31-__builtin_clz(q);return 2<<20|p<<8|q<<4|topb(one&~(1<<p)&~(1<<q),1);}return 1<<20|p<<12|topb(one&~(1<<p),3);}
  return topb(one,5);
}
static const char*RK="23456789TJQKA";static const char*SU="shdc";
static uint64_t rs=88172645463325252ULL;static inline uint64_t rnd(){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return rs;}
static double urnd(){return (rnd()>>11)*(1.0/9007199254740992.0);}
