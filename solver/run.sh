#!/bin/bash
# Makes the solved hands again. Takes about 40 minutes on two cores and up to 2.5 GB of memory.
# To add a flop, add "situation:flop" below. 0 button against big blind, 1 hijack against big blind, 2 the 30 big blind tournament
cd "$(dirname "$0")" && mkdir -p out && gcc -O3 -march=native -ffast-math -fopenmp solver.c -o solver -lm || exit 1
i=0
for x in 0:As7h2d 0:KhTh4s 0:Qs8h3d 0:JhTh6s 0:7s5h2d 0:8s8h3d 1:Ks7h2h 1:AsJhTd 1:QhTs5h 1:9h6s2h 1:TsTh6d 1:AhQh3h 2:Ah8s4h 2:KsJh5d 2:QsQh7d 2:Th7s3h 2:6s5h4d 2:Kh8h2h; do
  i=$((i+1)); s=${x%%:*}; f=${x#*:}; [ -f "out/$s-$f.json" ] || { ./solver "$s" "$f" 120 80 out/.tmp $i && mv out/.tmp "out/$s-$f.json"; }
done
python3 pack.py out ..
# push.c makes the shove-or-fold charts: gcc -O3 -march=native -ffast-math -fopenmp push.c -o push -lm && ./push > push.json
