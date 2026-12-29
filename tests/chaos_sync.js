// Random bills / returns / payments / deletes / sites on 1 host + 2 clients, with network cuts and lost replies.
// Run: node tests/chaos_sync.js [seed]
const fs0=require('fs'),path=require('path'),http=require('http'); const { chromium } = require('playwright');
const FILE='file://'+require('./_html.js').file;
const SHIM=eval('('+fs0.readFileSync(path.join(__dirname,'sync_network.js'),'utf8').split('const SHIM=')[1].split('\n(async()=>{const b')[0].trim().replace(/;$/,'').replace(/^/,'')+')');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let seed=Number(process.argv[2])||1; const SEED=seed; const rnd=n=>{ seed=(seed*48271)%2147483647; return seed%n; };
const HELP=`window.alert=()=>{}; window.confirm=()=>true;
window.op=function(kind,a,b,tag){ try{
 const prod=DB.invMain[a%3].product;
 if(kind==='sale'){ const q=1+b%5, bn=newBN(); const r=apiAddOrder({billNo:bn,customer:tag,phone:'9000000001',outDate:'2026-12-02',inDate:'2026-12-04',days:3,months:1,items:[{name:prod,qty:q,price:5,group:'MAIN',calcType:'daily'}],total:q*15,balance:q*15}); if(r.status!=='ok') return null; saveDB(); return {kind,tag}; }
 const pick=l=>l.length?l[a%l.length]:null;
 if(kind==='ret'){ const s=pick(DB.sales.filter(s=>s.status!=='RETURNED')); if(!s) return null; const o=billOutstanding(s.bill_no), k=Object.keys(o.map).find(k=>o.map[k].outstanding>0); if(!k) return null; const q=1+b%o.map[k].outstanding;
   const r=apiAddReturn({returnBillNo:newBN(),originalBillNo:s.bill_no,customer:tag,phone:s.phone,returnDate:'2026-12-03',actualDays:2,actualMonths:1,items:[{name:o.map[k].name,qty:q,price:5,group:'MAIN',calcType:'daily',amount:q*10}],total:q*10,totalAmount:q*10,finalBalance:0}); return r.status==='ok'?{kind,tag}:null; }
 if(kind==='pay'){ const s=pick(DB.sales.filter(s=>s.status!=='RETURNED'&&s.balance>0)); if(!s) return null; const amt=1+b%s.balance; const r=apiSettlePayment({billNo:s.bill_no,payAmount:amt,type:'DISPATCH',method:'Cash',notes:tag}); return r.status==='ok'?{kind,tag,amt}:null; }
 if(kind==='del'){ const s=pick(DB.sales.filter(s=>!DB.returns.some(r=>r.original_bill_no===s.bill_no))); if(!s) return null; const t=s.customer; edDelDispatch(s.bill_no); return {kind,tag:t}; }
 if(kind==='retdel'){ const r=pick(DB.returns); if(!r) return null; const tg=r.customer; edDelReturn(r.return_bill_no); return {kind,tag:tg}; }
 if(kind==='delret'){ const r=pick(DB.returns); if(!r) return null; edDelReturn(r.return_bill_no); return {kind,tag:r.customer}; }
 if(kind==='edit'){ const s=pick(DB.sales); if(!s) return null; s.address=tag; saveDB(); return {kind,tag}; }
 if(kind==='stock'){ DB.invMain[a%3].total_stock+=1+b%9; saveDB(); return {kind,i:a%3,n:1+b%9}; }
 if(kind==='site'){ const r=apiCreateSite({customer:tag,phone:'9000000002'}); if(r.status!=='ok') return null; apiAddSiteOut(r.site.id,'2026-12-01',[{name:prod,qty:5,price:5}]); return {kind,tag}; }
 if(kind==='sitein'){ const s=pick(DB.sites.filter(s=>computeSiteTotals(s).totalPending>0)); if(!s) return null; const t=computeSiteTotals(s), k=Object.keys(t.byProduct).find(k=>t.byProduct[k].pending>0); if(!k) return null; const r=apiAddSiteIn(s.id,'2026-12-03',[{name:t.byProduct[k].name,qty:1,price:5,group:'MAIN'}],0,tag); return r.status==='ok'?{kind,tag}:null; }
 if(kind==='sitepay'){ const s=pick(DB.sites); if(!s) return null; const r=apiSettleSitePayment(s.id,1,tag,'2026-12-03','Cash'); return r.status==='ok'?{kind,tag}:null; }
}catch(e){ return {error:kind+': '+e.message}; } };
window.snap=function(){ const c=reconcileStock().changes.length, nos=DB.sales.map(s=>s.bill_no).concat(DB.returns.map(r=>r.return_bill_no)), rc=(DB.paymentLog||[]).map(p=>p.receipt_no).concat([].concat(...DB.sites.map(s=>(s.payments||[]).map(p=>p.receipt_no))));
 const over=[]; DB.sales.forEach(s=>{ const o=billOutstanding(s.bill_no); if(o) Object.values(o.map).forEach(m=>{ if(m.returned>m.dispatched) over.push(s.bill_no); }); });
 const bal=DB.sales.filter(s=>!DB.returns.some(r=>r.original_bill_no===s.bill_no)).filter(s=>{ const paid=DB.paymentLog.filter(p=>p.ref===s.bill_no).reduce((t,p)=>t+p.amount,0); return Math.abs(s.balance-Math.max(0,s.total-paid))>0.01; }).map(s=>s.bill_no+' bal '+s.balance+' total '+s.total+' paid '+DB.paymentLog.filter(p=>p.ref===s.bill_no).map(p=>p.amount));
 return {sales:DB.sales.map(s=>[s.bill_no,s.customer,s.balance]).sort(),returns:DB.returns.map(r=>[r.return_bill_no,r.original_bill_no,r.customer]).sort(),
  sites:DB.sites.map(s=>[s.site_no,s.customer,(s.inBatches||[]).length,(s.payments||[]).map(p=>p.notes).sort()]).sort(),
  pays:DB.paymentLog.map(p=>[p.receipt_no,p.ref,p.notes,p.amount]).sort(),stock:DB.invMain.slice(0,3).map(r=>[r.total_stock,r.out_qty-r.in_qty]),
  recon:c,dupNo:nos.length-new Set(nos).size,dupRc:rc.length-new Set(rc).size,over,bal}; };`;
(async()=>{ const b=await chromium.launch(); const errs=[]; const PORT=18700+SEED%200;
 const hp=await b.newPage(); hp.on('pageerror',e=>errs.push('H '+e.message)); await hp.addInitScript(SHIM('host',PORT)); await hp.goto(FILE); await hp.waitForTimeout(4500); await hp.evaluate(HELP);
 const srv=http.createServer((q,r)=>{ const c=[]; q.on('data',d=>c.push(d)); q.on('end',async()=>{ try{ const o=await hp.evaluate(rq=>__hostCall(rq),{url:q.url,method:q.method,headers:q.headers,body:Buffer.concat(c).toString('base64')}); r.writeHead(o.status,{'Content-Type':'application/json'}); r.end(o.body); }catch(e){ r.writeHead(500); r.end(String(e)); } }); }).listen(PORT);
 await hp.evaluate(()=>{ DB.invMain.forEach(x=>x.total_stock=1000); saveDB(); });
 const net=[{off:false,drop:0},{off:false,drop:0}];
 const mk=async i=>{ const p=await b.newPage(); p.on('pageerror',e=>errs.push('C'+i+' '+e.message)); await p.exposeFunction('__netReq',(o,b64)=>{ const n=net[i]; if(n.off) return {err:'ECONNREFUSED'}; return new Promise(res=>{ const lose=o.method==='PUT'&&n.drop>0; if(lose) n.drop--; const body=Buffer.from(b64,'base64'); const rq=http.request({host:'127.0.0.1',port:PORT,path:o.path,method:o.method,headers:Object.assign({},o.headers,{'Content-Length':body.length})},rs=>{ const c=[]; rs.on('data',d=>c.push(d)); rs.on('end',()=>res(lose?{err:'ETIMEDOUT'}:{status:rs.statusCode,headers:rs.headers,body:Buffer.concat(c).toString('base64')})); }); rq.on('error',e=>res({err:e.code||'ERR'})); rq.end(body); }); });
   await p.addInitScript(SHIM('client',PORT)); await p.goto(FILE); await p.waitForTimeout(5000); await p.evaluate(HELP); return p; };
 const pages=[hp,await mk(0),await mk(1)];
 const done=[]; let tag=0;
 const KINDS=['sale','sale','sale','ret','ret','pay','pay','del','retdel','stock','site','sitein','sitepay','delret','edit','edit'];
 for(let round=0;round<14;round++){
  net.forEach(n=>{ n.off=rnd(3)===0; n.drop=rnd(4)===0?1:0; });
  const batch=[]; for(let k=0;k<6;k++) batch.push([rnd(3),KINDS[rnd(KINDS.length)],rnd(1000),rnd(1000),'T'+(++tag)]);
  const res=await Promise.all(batch.map(([pc,kind,a,x,t])=>pages[pc].evaluate(([k,a,x,t])=>op(k,a,x,t),[kind,a,x,t]).then(r=>r&&Object.assign(r,{pc,round}))));
  res.filter(Boolean).forEach(r=>done.push(r)); await sleep(300+rnd(1200));
 }
 net.forEach(n=>{ n.off=false; n.drop=0; });
 for(let i=0;i<4;i++){ for(const p of pages.slice(1)){ await p.evaluate(()=>__NB.syncNow()); await sleep(1500); } }
 await sleep(6000);
 const S=[]; for(const p of pages) S.push(await p.evaluate(()=>snap()));
 const H=S[0], bad=[];
 const cmp=x=>JSON.stringify([x.sales,x.returns,x.sites,x.pays,x.stock]);
 S.slice(1).forEach((c,i)=>{ if(cmp(c)!==cmp(H)) for(const k of ['sales','returns','sites','pays','stock']) if(JSON.stringify(c[k])!==JSON.stringify(H[k])) bad.push('client'+(i+1)+' differs in '+k+': host-only '+JSON.stringify(H[k].filter(v=>!JSON.stringify(c[k]).includes(JSON.stringify(v))).slice(0,3))+' client-only '+JSON.stringify(c[k].filter(v=>!JSON.stringify(H[k]).includes(JSON.stringify(v))).slice(0,3))); });
 ['recon','dupNo','dupRc'].forEach(k=>S.forEach((s,i)=>{ if(s[k]) bad.push('pc'+i+' '+k+'='+s[k]); }));
 if(H.over.length) bad.push('over-returned '+H.over); if(H.bal.length) bad.push('balance wrong: '+H.bal.slice(0,4).join(' ; '));
 const dels=new Set(done.filter(d=>d.kind==='del').map(d=>d.tag));
 done.filter(d=>d.error).forEach(d=>bad.push('op error '+d.error));
 done.filter(d=>d.kind==='sale').forEach(d=>{ const n=H.sales.filter(s=>s[1]===d.tag).length; if(n!==1&&!(dels.has(d.tag)&&n===0)) bad.push('bill of '+d.tag+' (pc'+d.pc+' round '+d.round+') found '+n+' times'); });
 done.filter(d=>d.kind==='site').forEach(d=>{ const n=H.sites.filter(s=>s[1]===d.tag).length; if(n!==1) bad.push('site '+d.tag+' found '+n+' times'); });
 done.filter(d=>d.kind==='pay').forEach(d=>{ const n=H.pays.filter(p=>p[2]===d.tag).length; const billGone=dels.size||done.some(x=>x.kind==='delret'); if(n>1||(n===0&&!billGone)) bad.push('payment '+d.tag+' found '+n+' times'); });
 done.filter(d=>d.kind==='sitepay').forEach(d=>{ const n=H.sites.reduce((t,s)=>t+s[3].filter(x=>x===d.tag).length,0); if(n!==1) bad.push('site payment '+d.tag+' found '+n+' times'); });
 [0,1,2].forEach(i=>{ const want=1000+done.filter(d=>d.kind==='stock'&&d.i===i).reduce((t,d)=>t+d.n,0); if(H.stock[i][0]!==want) bad.push('total stock item '+i+' = '+H.stock[i][0]+', expected '+want); });
 errs.forEach(e=>bad.push(e));
 console.log((bad.length?'FAIL':'PASS')+' seed '+SEED+' ops='+done.length+' bills='+H.sales.length+' returns='+H.returns.length+' sites='+H.sites.length); bad.slice(0,14).forEach(x=>console.log('  - '+x.slice(0,400)));

 if(H.bal.length){ const no=H.bal[0].split(' ')[0]; for(const p of pages) console.log('TRACE '+await p.evaluate(no=>JSON.stringify({s:DB.sales.filter(s=>s.bill_no===no).map(s=>[s.customer,s.total,s.advance,s.collected,s.balance,s.status]),p:DB.paymentLog.filter(p=>p.ref===no).map(p=>[p.notes,p.amount,p.before,p.after]),a:DB.audit.filter(x=>JSON.stringify(x).includes(no)).map(x=>x.action+' '+String(x.detail).split('|').filter(y=>y.includes(no)||x.action!=='SYNC_MERGE').join('|').slice(0,160))}),no)); console.log('TRACE '+JSON.stringify(done.map(d=>[d.round,d.pc,d.kind,d.tag]))); }
 srv.close(); await b.close(); process.exit(bad.length?1:0); })();
