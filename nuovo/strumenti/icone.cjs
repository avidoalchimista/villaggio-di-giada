// Fotografa le icone (nuovo/icone.html): npx vite --port 5199, poi  node nuovo/strumenti/icone.cjs i  e  node nuovo/strumenti/icone.cjs c ; infine python3 nuovo/strumenti/icone.py
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>/error/i.test(m.type())&&console.log(m.text().slice(0,300)));
await p.goto('http://localhost:5199/nuovo/icone.html');await p.waitForFunction(()=>document.body.dataset.pronto,null,{timeout:40000});
const D=process.env.DOVE||'/tmp/icone';fs.mkdirSync(D,{recursive:true});const [,,che,solo]=process.argv;
const l=await p.evaluate(c=>c==='c'?NOMI_COSTRUZIONI:Object.keys(ICONE),che);const q=solo?l.filter(n=>solo.split(',').includes(n)):l;
for(const n of q){try{const u=await p.evaluate(([n,c])=>c==='c'?fotografaCostruzione(n,224):fotografa(n,224),[n,che]);fs.writeFileSync(`${D}/${che==='c'?'c-':''}${n}.png`,Buffer.from(u.split(',')[1],'base64'))}catch(e){console.log(n,e.message.slice(0,200))}}
if(che!=='c')fs.writeFileSync(D+'/segni.json',JSON.stringify(await p.evaluate(()=>Object.fromEntries(Object.entries(ICONE).map(([k,v])=>[k,v[3]??''])))));
await b.close()})()
