#!/bin/bash
# uso: lh.sh <nome> [desktop]
P=""; [ "$2" = desktop ] && P="--preset=desktop"
npx lighthouse http://127.0.0.1:5173/ $P --quiet --chrome-flags="--headless=new --no-sandbox" --output=json --output=html --output-path=./lh-$1 >/dev/null 2>&1
node -e '
const r=require("./lh-'$1'.report.json");
const c=r.categories;console.log("'$1'",Object.values(c).map(x=>x.title+": "+Math.round(x.score*100)).join(" | "));
for (const [k,cat] of Object.entries(c)) for (const ref of cat.auditRefs){const a=r.audits[ref.id]; if(a.score!==null && a.score<0.9 && ref.weight>0) console.log("  ["+k+"] "+a.id+" ("+a.score+") "+(a.displayValue||""))}
const m=r.audits; console.log("  LCP",m["largest-contentful-paint"].displayValue,"CLS",m["cumulative-layout-shift"].displayValue,"TBT",m["total-blocking-time"].displayValue)'
