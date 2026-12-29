// Money collected on two PCs for the same bill.  Run: node tests/payments_two_pc.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('dialog',d=>d.accept());await p.goto('file://'+require('./_html.js').file);await p.waitForTimeout(900);
const src=require('fs').readFileSync('tests/sync_merge.js','utf8'); const i=src.indexOf('await p.evaluate(()=>{'), j=src.indexOf('const good=');
await eval('(async()=>{'+src.slice(i,j)+'})()');
console.log(await p.evaluate(()=>{const o={};const use=(d,f)=>{const old=window.DB;window.DB=d;try{return f()}finally{window.DB=old}};
 const go=(n,setup,fh,fm,get)=>{try{const base=mkBase();const k=setup(base);const h=cl(base),m=cl(base);use(h,()=>fh(h,k));use(m,()=>fm(m,k));const r=__mergeDB(base,m,h);o[n]=get(r.db,k)+(r.conflicts.length?' | CONFLICT '+r.conflicts[0].slice(0,70):'')}catch(e){o[n]='ERR '+e.message}};
 const bill=d=>{const bn=sale(d,'A',10);const s=d.sales[0];s.total=s.total||100;s.balance=100;s.status='PENDING';s.amount_paid=0;return bn};
 const pay=a=>(d,bn)=>{const r=apiSettlePayment({billNo:bn,payAmount:a,method:'Cash',type:'DISPATCH'});if(r.status!=='ok')throw new Error(r.message)};
 go('bill paid 40 + 30 (balance 30)',bill,pay(40),pay(30),d=>'balance='+d.sales[0].balance+' collected='+d.sales[0].collected+' log='+d.paymentLog.length);
 go('bill paid full on both (balance 0)',bill,pay(100),pay(100),d=>'balance='+d.sales[0].balance+' log='+d.paymentLog.length);
 go('same amount 30 taken on both (balance 40)',bill,pay(30),(d,bn)=>{const t=Date.now();while(Date.now()===t);pay(30)(d,bn)},d=>'balance='+d.sales[0].balance+' collected='+d.sales[0].collected);
 go('sales invoice collect 40 + 30 (paid 70)',d=>{d.spInvoices=[{id:1,no:'I1',lines:[],total:100,pays:[]}]},d=>d.spInvoices[0].pays.push({method:'Cash',amount:40,date:'2026-12-01',time:'10:00',later:true}),d=>d.spInvoices[0].pays.push({method:'UPI',amount:30,date:'2026-12-01',time:'10:01',later:true}),d=>'paid='+d.spInvoices[0].pays.reduce((s,x)=>s+x.amount,0));
 go('bill pay 40 on one PC, full return on the other',bill,pay(40),(d,bn)=>{ret(d,bn,10);d.returns[0].final_balance=100;},d=>'bill balance='+d.sales[0].balance+' return final='+d.returns[0].final_balance+' total='+(d.returns[0].total_amount||d.returns[0].total)+'');
 go('reverse: return on host, pay 40 on mine',bill,(d,bn)=>{ret(d,bn,10);d.returns[0].final_balance=100;},pay(40),d=>'return final='+d.returns[0].final_balance+' bill='+d.sales[0].balance+' '+d.sales[0].status);
 go('return bill paid 40 + 30',d=>{const bn=bill(d);const rb=ret(d,bn,10);d.returns[0].final_balance=100;d.returns[0].status='BALANCE DUE';return d.returns[0].return_bill_no},(d,rb)=>apiSettlePayment({billNo:rb,payAmount:40,type:'RETURN'}),(d,rb)=>apiSettlePayment({billNo:rb,payAmount:30,type:'RETURN'}),d=>'final='+d.returns[0].final_balance);
 const want=['balance=30 collected=70','balance=0','balance=40 collected=60','paid=70','return final=60','return final=60','final=30'];
 const bad=Object.keys(o).filter((k,n)=>!o[k].includes(want[n]));return (bad.length?'FAIL ':'PASS ')+JSON.stringify(o,null,1)}));
await b.close();})();
