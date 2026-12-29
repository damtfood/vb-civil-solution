// NetBird / Tailscale / LAN tick boxes.  Run: node tests/tailscale.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
await p.addInitScript(()=>{window.__cmd=[];window.__hosts=[];const req=(o)=>{window.__hosts.push(o.host);const h={};const r={on(k,f){h[k]=f;return r},setTimeout(){},write(){},destroy(){},end(){setTimeout(()=>h.error&&h.error({code:'EHOSTUNREACH'}),5)}};return r};
 const m={http:{request:req,get:(o)=>{const r=req(o);return r},Agent:function(){},createServer(){}},child_process:{execFile(f,a,o,cb){window.__cmd.push(f+' '+a.join(' '));cb=cb||o;setTimeout(()=>cb(null,/tailscale/i.test(f)?JSON.stringify({BackendState:'Running',Self:{TailscaleIPs:['100.1.2.3']},Peer:{a:{Online:true}}}):JSON.stringify({management:{connected:true},netbirdIp:'100.9.9.9/16'}),''),5)}},
  fs:{existsSync:()=>false,readFileSync(){throw 1},writeFile(a,b,c){c&&c()},writeFileSync(){},renameSync(){},mkdirSync(){},readdirSync:()=>[],statSync(){throw 1},copyFileSync(){},unlinkSync(){},promises:{}},electron:{shell:{openExternal(){}}},os:{hostname:()=>'PC',networkInterfaces:()=>Object.fromEntries([['Wi-Fi','10.0.0.9'],['Ethernet','10.0.1.9'],['wt0','100.9.9.9'],['Tailscale','100.1.2.3']].map(([n,ip])=>[n,[{family:'IPv4',internal:false,address:ip}]]))},path:{join:(...a)=>a.join('/'),dirname:x=>x,basename:x=>x}};
 window.require=n=>m[n]||{};window.process={env:{},getSystemVersion:()=>'10',platform:'win32',execPath:'/x/app',resourcesPath:'/x'};
 window.Buffer=function(s){return s};Object.assign(window.Buffer,{byteLength:s=>String(s).length,from:s=>s,concat:a=>a.join('')});});
await p.goto('file://'+require('./_html.js').file);await p.waitForTimeout(1500);
const has=await p.evaluate(()=>!!window.__NB);ok(has,'network layer loaded');
await p.evaluate(()=>{try{swMain('netsync')}catch(e){}});await p.waitForTimeout(300);
ok(await p.evaluate(()=>['nb-uwifi','nb-ulan','nb-unb','nb-uts','nb-host3'].every(i=>document.getElementById(i))),'four tick boxes and Tailscale address shown');
const H=['10.0.0.1','10.0.1.1','100.2.2.2','100.3.3.3'],IDS=['nb-uwifi','nb-ulan','nb-unb','nb-uts'];
for(const mask of [1,2,4,8,3,15]){const want=H.filter((h,i)=>mask>>i&1);
 await p.evaluate(([mask,H,IDS])=>{['nb-hostw','nb-host','nb-host2','nb-host3'].forEach((i,n)=>document.getElementById(i).value=H[n]);IDS.forEach((i,n)=>document.getElementById(i).checked=!!(mask>>n&1));document.getElementById('nb-mode').value='client';__NB.save()},[mask,H,IDS]);await p.waitForTimeout(2500);
 await p.evaluate(()=>{try{swMain('netsync')}catch(e){};window.__hosts=[];__NB.syncOn()});await p.waitForTimeout(800);
 const got=await p.evaluate(()=>[...new Set(window.__hosts)].sort());ok(JSON.stringify(got)===JSON.stringify(want.slice().sort()),'ticked mask '+mask+' tries only '+got.join(', '));}
// selection survives a restart, and each tick box sits on one line with its label
await p.evaluate(()=>{const c=document.getElementById('nb-uwifi');c.checked=false;__NB.ticks()});await p.reload();await p.waitForFunction(()=>window.swMain&&window.__NB&&document.getElementById('nb-uwifi'),null,{timeout:40000});await p.evaluate(()=>swMain('netsync'));await p.waitForTimeout(300);
ok(await p.evaluate(()=>['nb-uwifi','nb-ulan','nb-unb','nb-uts'].map(i=>+document.getElementById(i).checked).join('')==='0111'),'ticks are kept after restart');
ok(await p.evaluate(()=>[...document.querySelectorAll('#pane-netsync label.nb-ck')].slice(0,4).every(l=>{const a=l.children[0].getBoundingClientRect(),b=l.children[1].getBoundingClientRect();return a.width<30&&b.left>a.right&&Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)<8})),'tick box and label side by side');
await p.locator('#pane-netsync .box').nth(1).screenshot({path:'/tmp/netsync.png'});
const cmds=await p.evaluate(()=>window.__cmd);ok(cmds.some(c=>/tailscale status --json/.test(c)),'Tailscale status is read');
ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));await b.close();process.exit(fail?1:0)})();
