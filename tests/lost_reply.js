// The host saves a change but the reply is lost: stock must not be counted twice.  Run: node tests/lost_reply.js
const http=require('http'),path=require('path'); const {loaderOf,mkDB,node,sleep}=require('./sync_harness.js');
(async()=>{const L=loaderOf(require('./_html.js').file); let drop=0;
const hostHttp=Object.assign({},http,{createServer:h=>http.createServer((q,r)=>{ if(q.method==='PUT'&&drop>0){ drop--; r.end=()=>q.socket.destroy(); r.writeHead=()=>{}; } h(q,r); })});
const port=18911;
const H=await node(L,{cfg:{mode:'host',port},db:mkDB(0),http:hostHttp}).start();
const C=await node(L,{cfg:{mode:'client',host:'127.0.0.1',port,every:1},db:mkDB(0)}).start(); await sleep(1500);
drop=1; C.edit(db=>{ db.invMain[0].total_stock+=5; }); await sleep(9000);
const h=H.win.DB.invMain[0].total_stock, c=C.win.DB.invMain[0].total_stock;
console.log((h===15&&c===15?'PASS':'FAIL')+' lost reply: host '+h+', client '+c+', expected 15'); process.exit(h===15&&c===15?0:1);})();
