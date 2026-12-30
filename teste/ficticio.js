/* Percorre o T.Card e o Reportados vazios e depois com um cadastro, e acusa qualquer sobra de dado fictício. */
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'), X = require('./falso.js'), B='http://localhost:8787';
(async()=>{ const srv=await X.liga(8200); for(let i=0;i<60;i++){try{await fetch(B);break}catch{await new Promise(r=>setTimeout(r,500))}}
await X.usuario('ana@x.com','senha-da-ana'); await X.su.query("select primeiro_admin('ana@x.com','Ana Teste')");
await X.su.query("insert into docs(col,id,dados,rev,por) select 'ses','velha',$1::jsonb,1,(select id from equipe limit 1)",[JSON.stringify({at:1,ev:[],au:[{at:Date.now(),t:'store',id:'barra',nome:'Demo Motors Barra',acao:'editou',dif:[],tenant:'demo',por:'Administrador'}]})]).catch(e=>console.log('ses',e.message));
const b=await chromium.launch({args:['--no-sandbox']}),er=[],p=await (await b.newContext({viewport:{width:1360,height:860}})).newPage(); p.setDefaultTimeout(5000); p.on('pageerror',e=>er.push(e.message));
await p.goto(B+'/'); await p.waitForSelector('#login:not([hidden])'); await p.fill('[name=email]','ana@x.com'); await p.fill('[name=senha]','senha-da-ana'); await p.click('#login .btn'); await p.waitForSelector('#nav a'); await p.waitForTimeout(700);
const ve=async h=>{await p.goto(B+'/#'+h);await p.waitForTimeout(350);const t=await p.innerText('main');console.log('##',h,/Demo Motors|example\.com|Marcus|simulad|fictíci|Claude|demonstra|undefined|\bNaN\b/.exec(t)?.[0]||'limpo','|',t.replace(/\s+/g,' ').slice(0,150));};
const T=['inicio','solucoes','rep-relatorios','rep-clientes','tcard-abertura','tcard-cartao','tcard-loja','painel-inicio','painel-clientes','painel-lojas','painel-vendedores','painel-tags','painel-relatorios','painel-usuarios','painel-historico','painel-sistema'];
for(const h of T)await ve(h);
const salva=async()=>{await p.click('#dlg .btn.pri');await p.waitForTimeout(400);const e=await p.locator('#dlg[open] .err').innerText().catch(()=>'');if(e)console.log('ERRO FORM',e)};
await ve('painel-clientes'); await p.click('[data-act=edit][data-t=tenant]'); await p.fill('#dlg [name=name]','Cliente Real'); await salva();
await ve('painel-lojas'); await p.click('[data-act=edit][data-t=store]'); await p.fill('#dlg [name=name]','Loja Um'); await p.fill('#dlg [name=whatsapp]','21999990000'); await p.fill('#dlg [name=address]','Rua A, 1'); await p.fill('#dlg [name=city]','Rio'); await p.fill('#dlg [name=state]','RJ'); await salva();
await ve('painel-vendedores'); await p.click('[data-act=edit][data-t=seller]'); await p.fill('#dlg [name=name]','Bruno Silva'); await p.fill('#dlg [name=role]','Vendas'); await p.fill('#dlg [name=whatsapp]','21999990001'); await salva();
await ve('painel-tags'); await p.click('[data-act=novaTag]'); await salva(); await p.waitForTimeout(300);await p.screenshot({path:'/tmp/ficticio-d.png'}); console.log(await p.innerText('#pb')); await p.click('[data-act=verTag]'); await p.waitForTimeout(200); console.log('sem domínio:',await p.innerText('#toast'));
await ve('painel-sistema'); await p.fill('[name=dom]','https://www.Cartao.com.br/x'); await p.click('[data-form=dom] .btn'); await p.waitForTimeout(400); console.log('dom',await p.inputValue('[name=dom]'));
await ve('painel-tags'); await p.click('[data-act=verTag]'); await p.waitForTimeout(200); console.log((await p.innerText('#drawer')).match(/https:\S+/)[0]); await p.click('[data-act=closeAll]');
for(const h of T)await ve(h);
await p.goto(B+'/#tcard-abertura');await p.waitForTimeout(2800);await p.screenshot({path:'/tmp/ficticio-a.png'}); await p.goto(B+'/#painel-inicio');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/ficticio-b.png'}); await p.goto(B+'/#tcard-cartao');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/ficticio-c.png'});
await p.goto(B+'/#painel-inicio');await p.selectOption('[data-chg=papel]',{index:1});await p.waitForTimeout(300);await ve('painel-inicio');
console.log('erros',er);await b.close();srv.close();process.exit()})().catch(async e=>{console.error(e.message.slice(0,900));process.exit(1)});
