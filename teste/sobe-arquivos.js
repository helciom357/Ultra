const fs=require('fs'),path=require('path'),{execFileSync:x}=require('child_process');
const jwt=fs.readFileSync('/tmp/jwt','utf8').trim();
const m=JSON.parse(x('node',['teste/manifesto.js']).toString());
const T={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png'};
const es=Object.entries(m),gs=[es.filter(e=>!/worker/.test(e[0])),es.filter(e=>/worker/.test(e[0]))];
fs.mkdirSync('/tmp/up',{recursive:true});
for(const g of gs){const a=['-sS','--max-time','120','-w','\nHTTP %{http_code}','-X','POST','-H','Authorization: Bearer '+jwt];
for(const [p,v] of g){fs.writeFileSync('/tmp/up/'+v.hash,fs.readFileSync('public'+p).toString('base64'));a.push('-F',`${v.hash}=@/tmp/up/${v.hash};filename=${v.hash};type=${T[path.extname(p)]}`)}
a.push('https://api.cloudflare.com/client/v4/accounts/8fc3be0ed7ef9a5c0a55a8bdc0e87bbd/workers/assets/upload?base64=true');
try{const o=x('curl',a).toString();fs.appendFileSync('/tmp/up.log',o+'\n');console.log(o)}catch(e){console.log('falhou',e.status,String(e.stderr))}}
