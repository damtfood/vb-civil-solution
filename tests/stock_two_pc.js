// Two PCs changing stock at the same time: nothing may be lost.  Run: node tests/stock_two_pc.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('dialog',d=>d.accept());await p.goto('file://'+require('./_html.js').file);await p.waitForTimeout(900);
const bad=await p.evaluate(()=>{const c=x=>JSON.parse(JSON.stringify(x));let seed=11;const r=n=>(seed=(seed*16807)%2147483647)%n;const bad=[];
for(let k=0;k<300;k++){const base=freshDB();base.invMain[0].total_stock=1000;base.spProducts=[{id:5,name:'X',stock:1000,adjust:1000,price:1}];base.spInvoices=[];base.spReturns=[];
 let add=0,sold=0,rent=0;const pcs=[c(base),c(base)];
 pcs.forEach((d,i)=>{const q=r(20),s=r(20),t=r(20);add+=q;sold+=s;rent+=t;d.spProducts[0].adjust+=q;d.invMain[0].total_stock+=t;if(s)d.spInvoices.push({id:i+1,no:'I'+i,lines:[{pid:5,qty:s}],pays:[],total:s});d.spProducts[0].stock=d.spProducts[0].adjust-s;});
 const m=__mergeDB(base,pcs[1],pcs[0]).db;const old=window.DB;window.DB=m;try{spFixDupes();spRecalc();
  if(m.spProducts[0].stock!==1000+add-sold||m.invMain[0].total_stock!==1000+rent)bad.push([k,m.spProducts[0].stock,1000+add-sold,m.invMain[0].total_stock,1000+rent]);}finally{window.DB=old}}
return bad;});
console.log(bad.length?'FAIL '+JSON.stringify(bad.slice(0,5)):'PASS 300 random two-PC stock merges, no mismatch');await b.close();process.exit(bad.length?1:0);})();
