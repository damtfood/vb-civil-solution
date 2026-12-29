// Top line text, text size and dark mode.  Run: node tests/look.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1300,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('./_html.js').file);await p.waitForTimeout(900);let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const size=()=>p.evaluate(()=>{const e=document.getElementById('top-text');return [parseInt(e.style.fontSize),e.scrollHeight<=48,e.scrollWidth<=e.clientWidth+1,e.textContent]});
const set=async t=>{await p.evaluate(()=>swMain('settings'));await p.fill('#top-input',t);await p.evaluate(()=>topSave());await p.waitForTimeout(100)};
await set('அகர முதல எழுத்தெல்லாம் ஆதி\nபகவன் முதற்றே உலகு.');let a=await size();ok(a[1]&&a[2]&&a[3].includes('அகர'),'short text shown and fits '+a[0]+'px');
await p.screenshot({path:'/tmp/look.png'});
await set('கற்க கசடறக் கற்பவை கற்றபின் நிற்க அதற்குத் தக. '.repeat(5));let c=await size();ok(c[1]&&c[2]&&c[0]<a[0],'long text shrinks and still fits '+c[0]+'px');
await p.evaluate(()=>lookSet('vb_dark','1'));await p.screenshot({path:'/tmp/dark.png'});await p.evaluate(()=>lookSet('vb_size','1.15'));
await p.reload();await p.waitForTimeout(1500);ok(await p.evaluate(()=>document.documentElement.classList.contains('dark')&&document.body.style.zoom==='1.15'&&!!DB.bannerText),'text, size and dark mode stay after reopening');
ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();process.exit(fail?1:0)})();
