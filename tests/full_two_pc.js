// Every bill / stock / money operation, at random, on two PCs, then merged.  Run: node tests/full_two_pc.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('dialog',d=>d.accept());await p.goto('file://'+require('./_html.js').file);await p.waitForTimeout(900);
const out=await p.evaluate(()=>{const c=x=>JSON.parse(JSON.stringify(x));let seed=1;const R=n=>(seed=(seed*16807)%2147483647)%n,pick=a=>a[R(a.length)];
const use=(d,f)=>{const o=window.DB;window.DB=d;try{return f()}finally{window.DB=o}};const found={},used={};
const note=(k,info)=>{found[k]=found[k]||{n:0,first:info};found[k].n++};
const low=s=>String(s||'').toLowerCase().trim(),sum=(a,f)=>a.reduce((t,x)=>t+(Number(f(x))||0),0);
function act(d,pc){use(d,()=>{const P=DB.invMain.slice(0,2).map(x=>x.product),t=R(10);let r;try{
 if(t===0)r=apiAddOrder({billNo:newBN(),customer:'C'+R(3),phone:'9000000001',address:'',outDate:'2026-12-01',inDate:'2026-12-04',days:3,months:1,items:[{name:pick(P),qty:1+R(8),price:10,group:'MAIN',category:'MAIN',calcType:'daily',amount:30}],total:100,balance:100,advance:0});
 else if(t===1&&DB.sales.length){const s=pick(DB.sales),i=s.items[0];r=apiAddReturn({returnBillNo:newBN(),originalBillNo:s.bill_no,customer:s.customer,phone:s.phone,returnDate:'2026-12-03',actualDays:2,actualMonths:1,items:[{name:i.product,qty:1+R(Number(i.qty)),price:10,group:'MAIN',calcType:'daily',amount:20}],total:50,totalAmount:50,finalBalance:50})}
 else if(t===2&&DB.sales.length){const s=pick(DB.sales);r=apiSettlePayment({billNo:s.bill_no,payAmount:1+R(20),type:'DISPATCH',method:'Cash'})}
 else if(t===3&&DB.returns.length){const s=pick(DB.returns);r=apiSettlePayment({billNo:s.return_bill_no,payAmount:1+R(20),type:'RETURN',method:'Cash'})}
 else if(t===4&&DB.sites.length){const s=pick(DB.sites);r=apiAddSiteOut(s.id,'2026-12-01',[{name:pick(P),qty:1+R(8),price:5}])}
 else if(t===5&&DB.sites.length){const s=pick(DB.sites);r=apiAddSiteIn(s.id,'2026-12-03',[{name:pick(P),qty:1+R(5)}],R(2)?10:0,pc)}
 else if(t===6&&DB.sites.length){const s=pick(DB.sites);r=apiMarkSiteMissing(s.id,'2026-12-03',[{name:pick(P),qty:1+R(3),price:5,group:'MAIN'}])}
 else if(t===7&&DB.sites.length){const s=pick(DB.sites),m=(s.missingItems||[])[0];if(m)r=apiResolveMissingItem(s.id,m.id,'2026-12-04')}
 else if(t===8&&DB.returns.length){const x=pick(DB.returns),s=DB.sales.find(q=>q.bill_no===x.original_bill_no);if(s)r=apiSettleMissingItems({returnBillNo:x.return_bill_no,items:[{name:s.items[0].product,qty:1+R(3),group:'MAIN',price:10}],chargeType:'fixed',fixedAmount:10,resolveDate:'2026-12-05'})}
 else if(t===9&&DB.sites.length){const s=pick(DB.sites);r=apiSettleSitePayment(s.id,1+R(5),pc,'2026-12-03','Cash')}
 if(r&&r.status==='ok')used[t]=(used[t]||0)+1;
 (DB.paymentLog||[]).forEach(x=>{if(!x.pc){x.pc=pc;x.ts+=pc}}); /* two real PCs never write identical entries */}catch(e){used['err'+t]=e.message.slice(0,80)}})}
for(let k=0;k<600;k++){seed=1000+k*7;const base=freshDB();base.invMain.forEach(x=>x.total_stock=100000);
 use(base,()=>{apiCreateSite({customer:'S',phone:'9000000002',address:''})});for(let i=0;i<3+R(6);i++)act(base,'b');
 const h=c(base),m=c(base);for(let i=0;i<1+R(4);i++)act(h,'h');for(let i=0;i<1+R(4);i++)act(m,'m');
 let r;try{r=__mergeDB(c(base),c(m),c(h)).db}catch(e){note('merge crashed',k+' '+e.message);continue}
 const hard=(name,db)=>{const bad=[];use(db,()=>{
   reconcileStock(); // the app does this right after joining
   if(reconcileStock().changes.length)bad.push('stock does not settle');
   db.invMain.forEach(x=>{if(x.out_qty-x.in_qty<0||x.out_qty-x.in_qty>x.total_stock)bad.push('impossible stock')});
   db.sales.forEach(s=>{const got={};db.returns.filter(x=>x.original_bill_no===s.bill_no).forEach(x=>x.items.forEach(i=>got[low(i.product)]=(got[low(i.product)]||0)+Number(i.qty)));for(const q in got){const sold=sum(s.items.filter(i=>low(i.product)===q),i=>i.qty);if(got[q]>sold)bad.push('returned more than sold on a bill')}});
   db.returns.forEach(x=>{if(x.original_bill_no&&!db.sales.some(s=>s.bill_no===x.original_bill_no))bad.push('return without bill')});
   db.sites.forEach(s=>{const o={};(s.outBatches||[]).forEach(z=>z.items.forEach(i=>o[low(i.product)]=(o[low(i.product)]||0)+Number(i.qty)));(s.inBatches||[]).forEach(z=>z.items.forEach(i=>o[low(i.product)]=(o[low(i.product)]||0)-Number(i.qty)));if(Object.values(o).some(v=>v<0))bad.push('site returned more than sent')});
   const nos=db.sales.map(s=>s.bill_no).concat(db.returns.map(x=>x.return_bill_no));if(new Set(nos).size!==nos.length)bad.push('duplicate bill number');
   const rc=(db.paymentLog||[]).map(x=>x.receipt_no);if(new Set(rc).size!==rc.length)bad.push('duplicate receipt number');
 });bad.forEach(x=>note(name+x,k))};
 hard('',r);
 const before=db=>new Set((db.paymentLog||[]).map(x=>x.ts+x.amount+x.kind));const all=before(r);[h,m].forEach(s=>s.paymentLog.forEach(x=>{if(!all.has(x.ts+x.amount+x.kind))note('a receipt was lost',k)}));
 base.sales.forEach(s=>{const f=r.sales.find(x=>x.bill_no===s.bill_no);if(!f){note('a bill disappeared',k);return}if(f.status==='RETURNED')return;const paid=sum([h,m],d=>sum(d.paymentLog.slice(base.paymentLog.length).filter(x=>x.ref===s.bill_no),x=>x.amount));if(Math.abs(f.balance-Math.max(0,s.balance-paid))>0.01)note('bill balance wrong',k+' '+f.balance+' want '+Math.max(0,s.balance-paid))});
 // the host already has this PC's work but the reply was lost
 const again=__mergeDB(c(base),c(m),c(m)).db;['sales','returns','paymentLog','sites'].forEach(q=>{if(again[q].length!==m[q].length)note('lost reply duplicates '+q,k)});
 use(again,()=>{reconcileStock()});const s2=c(m);use(s2,()=>{reconcileStock()});if(again.invMain.some((x,i)=>x.out_qty!==s2.invMain[i].out_qty||x.in_qty!==s2.invMain[i].in_qty))note('lost reply changes stock',k);
}
return {found,used};});
console.log((Object.keys(out.found).length?'FAIL ':'PASS 600 random two-PC histories ')+JSON.stringify(out));await b.close();process.exit(Object.keys(out.found).length?1:0);})();
