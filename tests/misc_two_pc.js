// Missing items and attendance entered on two PCs.  Run: node tests/misc_two_pc.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('dialog',d=>d.accept());await p.goto('file://'+require('./_html.js').file);await p.waitForTimeout(900);
console.log(await p.evaluate(()=>{const c=x=>JSON.parse(JSON.stringify(x));const use=(d,f)=>{const o=window.DB;window.DB=d;try{return f()}finally{window.DB=o}};const o={};
const base=freshDB();base.invMain.forEach(x=>x.total_stock=1000);const P=base.invMain[0].product;let site,bn,rn;
use(base,()=>{bn=newBN();apiAddOrder({billNo:bn,customer:'A',phone:'9000000001',outDate:'2026-12-01',inDate:'2026-12-04',days:3,months:1,items:[{name:P,qty:10,price:10,group:'MAIN',calcType:'daily',amount:30}],total:100,balance:100});
 rn=newBN();apiAddReturn({returnBillNo:rn,originalBillNo:bn,customer:'A',phone:'9000000001',returnDate:'2026-12-03',actualDays:2,actualMonths:1,items:[{name:P,qty:6,price:10,group:'MAIN',calcType:'daily',amount:20}],total:50,totalAmount:50,finalBalance:50});
 site=apiCreateSite({customer:'S',phone:'9000000002'}).site.id;apiAddSiteOut(site,'2026-12-01',[{name:P,qty:10,price:5}]);apiMarkSiteMissing(site,'2026-12-03',[{name:P,qty:4,price:5,group:'MAIN'}]);
 DB.employees.push({id:DB._eid++,name:'E',salary:500})});
const run=(n,f,get)=>{const h=c(base),m=c(base);use(h,()=>f(h,'h'));use(m,()=>f(m,'m'));const r=__mergeDB(base,m,h);o[n]=use(r.db,()=>{reconcileStock();return get(r.db)})+' | '+r.conflicts.join(';').slice(0,90)};
run('missing items settled on both (charge 40 once: final 90)',()=>apiSettleMissingItems({returnBillNo:rn,items:[{name:P,qty:4,group:'MAIN'}],chargeType:'fixed',fixedAmount:40,resolveDate:'2026-12-05'}),d=>'final='+d.returns[0].final_balance+' in='+d.invMain[0].in_qty);
run('same site missing item found on both',d=>apiResolveMissingItem(site,d.sites[0].missingItems[0].id,'2026-12-04'),d=>'in='+d.invMain[0].in_qty+' missing='+JSON.stringify(d.sites[0].missingItems).slice(0,150)+' inB='+d.sites[0].inBatches.length);
run('same attendance marked on both (1 row)',(d,pc)=>d.attendance.push({id:d._aid++,emp_id:d.employees[0].id,date:'2026-12-02',status:'P'}),d=>'rows='+d.attendance.length);
const want=['final=90 in=6','in=10','rows=1'];const bad=Object.keys(o).filter((k,n)=>!o[k].startsWith(want[n]));return (bad.length?'FAIL ':'PASS ')+JSON.stringify(Object.keys(o))}));await b.close();})();
