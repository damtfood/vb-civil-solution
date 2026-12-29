// The same goods returned on two PCs.  Run: node tests/returns_two_pc.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('dialog',d=>d.accept());await p.goto('file://'+require('./_html.js').file);await p.waitForTimeout(900);
console.log(await p.evaluate(()=>{const c=x=>JSON.parse(JSON.stringify(x));const o={};
 const base=freshDB();base.invMain.forEach(r=>r.total_stock=1000);const use=(d,f)=>{const old=window.DB;window.DB=d;try{return f()}finally{window.DB=old}};
 const n=base.invMain[0].product;use(base,()=>{const r=apiCreateSite({customer:'A',phone:'9000000001',address:''});o.create=r.status;o.out=apiAddSiteOut(r.site.id,'2026-12-01',[{name:n,qty:10,price:5}]).status;});
 for(const [label,q1,q2,want] of [['both return all 10',10,10,0],['partial 3 and 4',3,4,3],['overlap 8 and 7',8,7,0]]){
  const h=c(base),m=c(base);use(h,()=>apiAddSiteIn(h.sites[0].id,'2026-12-03',[{name:n,qty:q1}],0,'h'));use(m,()=>apiAddSiteIn(m.sites[0].id,'2026-12-03',[{name:n,qty:q2}],0,'m'));
  const r=__mergeDB(base,m,h);o[label+' (out should be '+want+')']=use(r.db,()=>{reconcileStock();const i=r.db.invMain[0];return (i.out_qty-i.in_qty)+' batches='+r.db.sites[0].inBatches.length+' conflicts='+r.conflicts.length+' '+JSON.stringify(r.db.sites[0].inBatches[0]).slice(0,200)})}
 const bad=Object.keys(o).filter(k=>{const m=k.match(/should be (\d+)/);return m&&parseInt(o[k])!==+m[1]});return (bad.length?'FAIL ':'PASS ')+JSON.stringify(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,String(v).split(' {')[0]])))}));await b.close();})();
