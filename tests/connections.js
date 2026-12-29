// 15 connection combinations + disconnect / lost reply / simultaneous upload.  Run: node tests/connections.js
// The four "adapters" are separate loopback addresses with real sockets; the sync code sees them as Wi-Fi, LAN, NetBird, Tailscale.
const http=require('http'),zlib=require('zlib'),fs=require('fs'),path=require('path');
const {fullLoader,mkDB,node,sleep}=require('./sync_harness.js');
const L=fullLoader(require('./_html.js').file);
const K=[['useWifi','hostW','Wi-Fi',2],['useLan','host','Ethernet',3],['useNb','host2','wt0',4],['useTs','host3','Tailscale',5]];
const nics=net=>Object.fromEntries(K.map(k=>[k[2],[{family:'IPv4',internal:false,address:'127.0.'+net+'.'+k[3]}]]));
const cfg=(mask,extra)=>Object.assign(Object.fromEntries(K.flatMap((k,i)=>[[k[0],!!(mask>>i&1)],[k[1],'127.0.0.'+k[3]]])),extra);
let pass=0,fail=0; const ok=(n,c,d)=>{ c?pass++:fail++; console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+JSON.stringify(d))); };
const view=n=>{ const d=n.win.DB; return {bills:d.sales.map(s=>s.bill_no).sort().join(), stock:d.invMain[0].total_stock-d.sales.reduce((t,s)=>t+s.qty,0)}; };
let nid=1000; const bill=(n,no,qty)=>n.edit(d=>d.sales.push({id:++nid,bill_no:no,qty}));
const settle=async(ns,ms=9000)=>{ const end=Date.now()+ms; while(Date.now()<end){ await sleep(250); if(new Set(ns.map(n=>JSON.stringify(view(n)))).size===1&&ns.every(n=>!n.V().isDirty())) return true; } return false; };
function db(){ const d=mkDB(0); d.invMain[0].total_stock=1000; return d; }
(async()=>{
let port=19100;
for(let mask=1;mask<16;mask++){ port++;
  const label=K.filter((k,i)=>mask>>i&1).map((k,i)=>({'Wi-Fi':'Wi-Fi',Ethernet:'LAN',wt0:'NetBird',Tailscale:'Tailscale'})[k[2]]).join(' + ');
  let cut=false, puts=0; const hh=Object.assign({},http,{createServer:h=>http.createServer((q,r)=>{ if(cut) return q.socket.destroy(); if(q.method==='PUT'&&++puts===2){ r.writeHead=()=>{}; r.end=()=>q.socket.destroy(); } h(q,r); })});
  const H=await node(L,{cfg:cfg(mask,{mode:'host',port}),db:db(),http:hh,nics:nics(0),bootWait:300}).start();
  const mk=net=>node(L,{cfg:cfg(mask,{mode:'client',port,every:1}),db:db(),nics:nics(net),name:'PC'+net,bootWait:600}).start();
  const A=await mk(1), B=await mk(2), all=[H,A,B];
  await settle(all,4000);
  bill(H,'VBC-000001',1); await settle(all);
  bill(A,'VBC-100001',2); bill(B,'VBC-200001',3); bill(H,'VBC-000002',4); const s1=await settle(all);        // same instant (2nd upload loses its reply)
  cut=true; bill(A,'VBC-100002',5); bill(B,'VBC-200002',6); bill(H,'VBC-000003',7); await sleep(1500);          // all connections cut
  cut=false; const s2=await settle(all,14000);
  const v=all.map(view);
  ok(label+': 3 PCs equal, 7 bills once each, stock 972', s1&&s2&&new Set(v.map(x=>JSON.stringify(x))).size===1&&H.win.DB.sales.length===7&&new Set(H.win.DB.sales.map(s=>s.bill_no)).size===7&&v[0].stock===972,v);
  all.forEach(n=>{ n.V().__t.setCfg({mode:'off'}); n.stop(); });
}
// unticked connections carry nothing
for(const [hm,cm,want] of [[1,2,false],[4,8,false],[3,2,true],[2,3,true]]){ port++;
  const H=await node(L,{cfg:cfg(hm,{mode:'host',port}),db:db(),nics:nics(0),bootWait:300}).start();
  const C=await node(L,{cfg:cfg(cm,{mode:'client',port,every:1}),db:db(),nics:nics(1),bootWait:600}).start();
  await sleep(800); bill(C,'VBC-100001',2); await sleep(2500);
  ok('host ticks '+hm+', client ticks '+cm+' (bits Wi-Fi,LAN,NetBird,Tailscale): '+(want?'syncs':'nothing passes'),(H.win.DB.sales.length===1)===want,H.win.DB.sales.length);
}
// lost reply followed by a change on the host: the +5 must be counted once
{ port++; let drop=0; const hh=Object.assign({},http,{createServer:h=>http.createServer((q,r)=>{ if(q.method==='PUT'&&drop>0){ drop--; r.end=()=>q.socket.destroy(); r.writeHead=()=>{}; } h(q,r); })});
  const H=await node(L,{cfg:cfg(2,{mode:'host',port}),db:db(),http:hh,nics:nics(0)}).start();
  const C=await node(L,{cfg:cfg(2,{mode:'client',port,every:1}),db:db(),nics:nics(1)}).start(); await sleep(1000);
  drop=1; C.edit(d=>{ d.invMain[0].total_stock+=5; }); await sleep(1000); H.edit(d=>{ d.note='x'; }); await sleep(9000);
  ok('lost reply + host change: stock counted once',H.win.DB.invMain[0].total_stock===1005&&C.win.DB.invMain[0].total_stock===1005,[H.win.DB.invMain[0].total_stock,C.win.DB.invMain[0].total_stock]);
  // two uploads against the same revision, finishing at the same instant
  const h={'x-vbcs-proto':'3','content-encoding':'gzip'};
  const rev=await new Promise(res=>http.get({host:'127.0.0.3',port,path:'/ping?pin=1234',headers:{'x-vbcs-proto':'3'}},r=>{ let b=''; r.on('data',d=>b+=d); r.on('end',()=>res(JSON.parse(b).rev)); }));
  const put=no=>new Promise(res=>{ const d=JSON.parse(JSON.stringify(H.win.DB)); d.sales=[{id:1,bill_no:no,qty:1}]; const q=http.request({host:'127.0.0.3',port,method:'PUT',path:'/state?pin=1234&base='+rev,headers:h},r=>{ r.resume(); res(r.statusCode); }); q.write(zlib.gzipSync(JSON.stringify(d))); setTimeout(()=>q.end(),400); });
  const st=(await Promise.all([put('P1'),put('P2')])).sort();
  ok('simultaneous uploads: one accepted, the other told to merge first',String(st)==='200,409',st);
  const dir=path.join(H.dir,'Backups');
  ok('backup taken before applying, and sync log written',fs.readdirSync(dir).some(f=>/^BeforeSync_/.test(f))&&fs.existsSync(path.join(H.dir,'sync_log.jsonl')),fs.readdirSync(dir));
}
console.log(pass+' passed, '+fail+' failed'); process.exit(fail?1:0);
})();
