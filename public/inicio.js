{
const { $, esc, ic } = T;
T.fluxos = () => T.get('fluxos', async () => { const [w, x] = await Promise.all([T.call('n8n', 'search_workflows', { limit: 200 }), T.call('n8n', 'search_workflow_executions', { workflowId: 'SHwkl32ZWiKFxGHm', limit: 1 }).catch(() => ({}))]); if (!Array.isArray(w.data)) throw { message: 'lista de fluxos vazia' }; return { l: w.data, ult: x.data?.[0] || null }; }, () => null);
/* id do fluxo, o que ele faz (ligado), o que muda quando está desligado, se parar derruba o módulo */
const IB = [['pOeqg3hEMRXKsVJ4', 'Programa os posts do ClickUp', 'Não está programando os posts do ClickUp', 1], ['SHwkl32ZWiKFxGHm', 'Publica no Instagram na hora certa', 'Não está publicando no Instagram', 1], ['oUc1VThVuhRetdnb', 'Executa o que você pede no chat', 'Não executa pedidos do chat', 1], ['BQMsjDUgZYzLQyiw', 'Consulta os anúncios dos clientes', 'Não consegue consultar anúncios'], ['W69lZTkQUFkhKSr7', 'Avisa quando algo dá errado', 'Não registra quando algo dá errado']];
const RP = [['1MxOiuMcIWvcIpfR', 'Link do relatório abre para o cliente', 'Link do relatório não abre para o cliente', 1], ['nPGl2V0fApvJsCdD', 'Pronto para receber dados do Google Ads', 'Não recebe dados do Google Ads'], ['BgMPJHeMPQ2LVzjx', 'Gera sozinho nos dias 1 e 23', 'Ainda não gera sozinho nos dias 1 e 23']];
const pl = (n, um, v) => `${n} ${n === 1 ? um : v}`;
const ha = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? 'agora mesmo' : m < 60 ? `há ${m} minutos` : m < 1440 ? `há ${pl(Math.floor(m / 60), 'hora', 'horas')}` : `há ${pl(Math.floor(m / 1440), 'dia', 'dias')}`; };
/* módulo: { k âncora em Saúde do sistema, n nome, c cor, st situação curta, p frase }. Os detalhes ficam na página. */
const saude = async () => {
  const [f, r] = await Promise.all([T.fluxos(), T.resumo()]);
  if (!f) return null;
  const at = id => f.l.find(w => w.id === id)?.active, itens = l => l.map(([id, sim, nao]) => at(id) ? [sim, 'ok'] : [nao, 'am']), cai = l => l.some(([id, , , c]) => c && !at(id));
  const u = f.ult && +new Date(f.ult.startedAt), velho = u && Date.now() - u > 2.5 * 36e5, mot = [], nEr = r.er.length + r.w24.length;
  if (r.atr.length) mot.push(pl(r.atr.length, 'post passou do horário', 'posts passaram do horário')); if (r.er.length) mot.push(pl(r.er.length, 'post deu erro nos últimos 7 dias', 'posts deram erro nos últimos 7 dias')); if (r.w24.length) mot.push(pl(r.w24.length, 'falha nas últimas 24 horas', 'falhas nas últimas 24 horas')); if (velho || f.ult?.status === 'error') mot.push('a fila não é conferida como deveria');
  const ib = itens(IB); if (velho && ib[1][1] === 'ok') ib[1] = ['A fila do Instagram está sem conferência recente', 'am'];
  const parou = cai(IB), fr = l => { const t = l[0]; return t[0].toUpperCase() + t.slice(1) + (l.length > 1 ? `, e mais ${pl(l.length - 1, 'aviso', 'avisos')}.` : '.'); };
  const ia = [...mot, ...ib.filter(x => x[1] !== 'ok' && !(velho && x === ib[1])).map(x => x[0])], ra = itens(RP).filter(x => x[1] !== 'ok').map(x => x[0]), rPar = cai(RP);
  return [{ k: 'ibis', n: 'Íbis', c: parou ? 'er' : ia.length ? 'am' : 'ok', st: parou ? 'Parada' : ia.length ? 'Funcionando, com aviso' : 'Funcionando', p: parou ? 'Uma parte essencial está desligada. Os posts podem não sair.' : ia.length ? fr(ia) : `Cuidando dos posts.${u ? ` Conferiu a fila ${ha(u)}.` : ''}` },
    { k: 'rep', n: 'Reportados', c: rPar ? 'er' : ra.length ? 'am' : 'ok', st: rPar ? 'Parado' : ra.length ? 'Funcionando, em parte' : 'Funcionando', p: rPar ? 'Os clientes não conseguem abrir os relatórios agora.' : ra.length ? fr(ra) : 'Os relatórios saem sozinhos nos dias 1 e 23.' }, tc()];
};
const tc = () => {
  if (!T.casa) return { k: 'tc', n: 'T.Card', c: 'pl', st: 'Em demonstração', p: 'Pronto para testar. Falta instalar no Hostinger.' };
  const at = t => T.tc.all(t).filter(x => x.status).length, l = at('store'), v = at('seller'), ins = T.coll('app')['chk-tc-host']?.ok;
  return { k: 'tc', n: 'T.Card', c: 'pl', st: ins ? 'Instalado' : 'Ainda não está no ar', p: (l ? `${pl(l, 'loja', 'lojas')} e ${pl(v, 'vendedor', 'vendedores')} no cadastro.` : 'Nenhum cliente cadastrado.') + (ins ? '' : ' Falta instalar no servidor.') };
};
['tcard', 'app'].forEach(n => T.on(n, () => { const e = T.casa && $('#sa a[href="#solucoes-tc"]'); if (e) e.outerHTML = modulo(tc()); }));
const SI = { ok: 'ok', am: 'alert', er: 'alert', pl: 'time', '': 'time' };
const modulo = m => `<a class="mod" href="#solucoes-${m.k}"><span class="si ${m.c}">${ic(SI[m.c], 20)}</span><span class="mx"><span class="mt"><b>${m.n}</b><span class="${m.c}">${m.st}</span></span><span class="mp">${esc(m.p)}</span></span>${ic('r', 18)}</a>`;
const geral = l => { const e = l.filter(m => m.c === 'er').map(m => m.n), a = l.filter(m => m.c === 'am').map(m => m.n), j = x => x.join(' e '); return e.length ? `${j(e)} ${e.length > 1 ? 'precisam' : 'precisa'} da sua atenção agora.` : a.length ? `Íbis e Reportados estão no ar. ${a.length > 1 ? 'Os dois têm um aviso para você ver.' : `Há um aviso em ${j(a)}.`}` : 'Íbis e Reportados estão funcionando. Não precisa fazer nada.'; };
T.act.irdia = b => { const S = T.state.ibis; S.vis = 'mes'; S.dia = b.dataset.k; S.ym = S.dia.slice(0, 7); S.cli = S.rede = S.st = ''; T.go('ibis-calendario'); };
const COR = { publicado: 'ok', erro: 'er', atrasado: 'am' };
const blocos = r => { const h = T.hoje(), viv = r.g.filter(x => x.sit !== 'cancelado'), d7 = [...Array(7)].map((_, i) => T.addD(h, i)), tot = viv.filter(x => d7.includes(x.dia)).length;
  return `<div class="hd"><div><h2 class="h1">${T.DSL[T.wd(h)]}, ${+h.slice(8)} de ${T.MES[+h.slice(5, 7) - 1]}</h2><p>${tot} ${tot === 1 ? 'post' : 'posts'} nos próximos 7 dias. Cada bloco é um post.</p></div><div class="row"><button class="btn" data-act="refresh">Atualizar</button></div></div><div class="sem">${d7.map((k, i) => { const l = viv.filter(x => x.dia === k), hs = [...new Set(l.map(x => x.hora))]; return `<button class="${i ? '' : 'hj'}" data-act="irdia" data-k="${k}" aria-label="${T.br(k)}: ${l.length} posts"><span class="pl">${l.slice(0, 40).map(x => `<i class="${COR[x.sit] || ''}"></i>`).join('')}</span><span><b>${l.length}</b><small>${i ? T.DS[T.wd(k)] : 'hoje'} <span>${T.brs(k)}</span></small><small class="hs">${hs.map(T.hc).join(', ') || 'livre'}</small></span></button>`; }).join('')}</div>${T.faixa(r)}`; };
T.routes.inicio = el => {
  el.innerHTML = `<div id="dn"></div>${T.chatHtml()}<section class="bl" aria-label="Monitoramento das postagens" id="mo"></section><section class="bl"><div class="hd"><div><h2 class="h1">Saúde do sistema</h2><p id="sg" role="status">Conferindo se está tudo certo…</p></div><div class="row"><a class="btn" href="#solucoes">Ver o que falta</a></div></div><div class="sau" id="sa"></div></section>`;
  T.chatOn(); const mo = $('#mo', el), sa = $('#sa', el); T.ready.then(() => { const d = $('#dn', el); if (d) d.innerHTML = T.demoNote(); });
  T.load(mo, 'as postagens', 'n8n', T.resumo, r => mo.innerHTML = blocos(r)); T.monPaint = () => T.resumo().then(r => { if (mo.isConnected) mo.innerHTML = blocos(r); }).catch(() => {});
  const sg = $('#sg', el), nada = (st, p) => [['ibis', 'Íbis'], ['rep', 'Reportados']].map(([k, n]) => modulo({ k, n, c: '', st, p })).join('') + modulo(tc());
  sa.innerHTML = nada('Conferindo', 'Só um instante.');
  const sem = t => { sg.textContent = t; sa.innerHTML = nada('Sem informação agora', 'Não quer dizer que parou.'); };
  saude().then(l => { if (!sa.isConnected) return; if (!l) return sem('Para ver a situação real, abra o app com o n8n conectado.'); sg.textContent = geral(l); sa.innerHTML = l.map(modulo).join(''); }, e => { if (sa.isConnected) sem('Não consegui conferir agora. ' + T.errTxt(e, 'n8n')); });
};
const start = d => { if (d?.ibis) { const { ym, dia, cli, rede, st, per } = d.ibis; Object.assign(T.state.ibis, { ym, dia, cli, rede, st, per: per || '7' }); } T.boot(); T.render(); };
window.claude?.hot?.snapshot?.(() => { const { ym, dia, cli, rede, st, per } = T.state.ibis; return { ibis: { ym, dia, cli, rede, st, per } }; });
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
}
