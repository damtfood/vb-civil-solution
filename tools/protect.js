// Build step only (GitHub Actions): makes the shipped code hard to read. Run on the build copy, never on your source.
const fs=require('fs'), O=require('javascript-obfuscator');
const hide=c=>O.obfuscate(c,{compact:true,renameGlobals:false,identifierNamesGenerator:'hexadecimal',stringArray:true,stringArrayThreshold:0.6,stringArrayEncoding:['base64'],target:'browser'}).getObfuscatedCode().replace(/<\/script/gi,'<\\/script');
const html=fs.readFileSync('index.html','utf8'); let n=0;
fs.writeFileSync('index.html',html.replace(/(<script>)([\s\S]*?)(<\/script>)/g,(m,a,code,z)=>{ n++; return a+hide(code)+z; }));
fs.writeFileSync('main.js',O.obfuscate(fs.readFileSync('main.js','utf8'),{compact:true,target:'node',stringArray:true,renameGlobals:false}).getObfuscatedCode());
console.log('protected main.js and',n,'script blocks');
