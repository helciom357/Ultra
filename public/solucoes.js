{
const { $, esc, ic } = T;
const FL = id => d => d.f ? !!d.f.l.find(w => w.id === id)?.active : null;
/* Cada item: id, título, como fazer, quem faz, e (opcional) auto: o app confere sozinho e devolve [feito, detalhe]. x: 1 = só para ficar completo */
const de = (a, b, t) => [b > 0 && a >= b, `${a} de ${b} ${t}`];
const FIM_TESTE = '2026-12-11', REPORTEI = 19;
const SOL = [
  { k: 'ibis', n: 'Íbis', p: 'Programa e publica os posts dos clientes, e responde a equipe.', fl: [['Programar posts da tarefa', 'pOeqg3hEMRXKsVJ4'], ['Publicar no Instagram', 'SHwkl32ZWiKFxGHm'], ['Pedidos pelo chat', 'oUc1VThVuhRetdnb'], ['Chat na tela web', 'ygkTy3J3LijsvfLt'], ['Chat no WhatsApp', 'QRd1rM48sTxAPLOU'], ['Consulta de anúncios', 'BQMsjDUgZYzLQyiw'], ['Registro de erros', 'W69lZTkQUFkhKSr7']],
    it: [
      { id: 'ib-falhas', t: 'Resolver os posts da fila com erro ou atraso', c: 'Abra o kanban e veja a coluna Não subiu. Cada cartão mostra o motivo.', h: ['ibis-kanban', 'Abrir kanban'], a: d => d.r ? (n => [!n, n ? `${n} para resolver` : 'Nenhum agora'])(d.r.er.length + d.r.atr.length) : null },
      { id: 'ib-teste', t: 'Subir um post de teste pelo app', c: 'Escolha uma tarefa de teste, mova para "subir conteúdo" no kanban e confira se o post saiu. A publicação é de verdade.', q: 'Equipe de conteúdo' },
      { id: 'ib-fb', x: 1, t: 'Conferir os posts que estão só no Instagram', c: 'A Meta agenda no Facebook com até 30 dias de antecedência, então os mais distantes podem ter ficado de fora. Abra o post no calendário e use Reprocessar tarefa quando faltar menos de 30 dias.', h: ['ibis-calendario', 'Abrir calendário'], a: d => d.r ? (n => [!n, n ? `${n} na fila sem Facebook` : 'Nenhum na fila'])(d.r.pr.filter(g => g.semFb).length) : null },
      ...(T.casa ? [] : [{ id: 'ib-link', x: 1, t: 'Abrir o link de aprovação para o cliente', c: 'A tela de aprovação post a post já funciona em Cronogramas. Falta colocá-la em um endereço público, com um código só para cada cliente.', h: ['ibis-cronogramas', 'Abrir cronogramas'], q: 'Thoth decide quando publicar' }]),
      { id: 'ib-ler', x: 1, t: 'Fazer a Íbis usar os posts aprovados no app', c: 'Hoje ela programa lendo o PDF anexado na tarefa do ClickUp. Enquanto isso não mudar, o PDF final ainda precisa ir para a tarefa.' },
      { id: 'ib-cel', x: 1, t: 'Receber avisos de erro no celular', c: 'Hoje o erro aparece aqui e na tarefa do ClickUp. Falta escolher o canal, como o grupo da equipe no WhatsApp, e ligar o aviso no n8n.', q: 'Thoth escolhe o canal' },
      { id: 'ib-wa', x: 1, t: 'Religar o chat no WhatsApp', c: 'É opcional, porque o chat deste app fala com a mesma Íbis. Para voltar, conecte o número de novo e ligue o fluxo "Agente no WhatsApp" no n8n.', a: d => FL('QRd1rM48sTxAPLOU')(d) }
    ] },
  { k: 'rep', n: 'Reportados', p: 'Coleta Meta, Google e Instagram e escreve a análise do mês.', fl: [['Gerar relatório', 'BgMPJHeMPQ2LVzjx'], ['Receber Google Ads', 'nPGl2V0fApvJsCdD'], ['Página do cliente com PDF', '1MxOiuMcIWvcIpfR']],
    it: [
      { id: 'rp-conta', t: 'Liberar as contas de anúncio que faltam', c: 'Na BM de cada cliente, em Configurações do negócio, Parceiros, compartilhe a conta com a BM da Thoth. Depois atribua o usuário do sistema a ela, com permissão de ver desempenho.', q: 'Quem administra a BM do cliente', a: d => { if (!d.rp || !d.rc) return null; const u = {}; [...d.rp].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).forEach(r => u[r.cliente] = r); const s = d.rc.filter(c => u[c.cliente] && T.semAds(u[c.cliente])).map(c => c.cliente), f = d.rc.filter(c => !u[c.cliente]).length; return [!s.length && !f, [s.length ? `Sem acesso: ${s.join(', ')}` : '', f ? `${f} ainda sem relatório para conferir` : ''].filter(Boolean).join('. ') || 'Todas lidas nos últimos relatórios']; } },
      { id: 'rp-ig', t: 'Liberar alcance e visitas do Instagram', c: 'O token atual já lê anúncios, páginas e posts. Gere outro para o usuário do sistema, com as mesmas permissões mais instagram_manage_insights e read_insights, e troque nas duas credenciais da Meta no n8n.', q: 'Thoth, na Meta', a: d => { const l = d.rp?.filter(r => r.d?.instagram).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]; const v = !!l?.d.instagram.insights_disponiveis; return d.rp ? [v, v ? 'Vem no último relatório' : l ? 'Não veio no último relatório' : 'Ainda sem relatório para conferir'] : null; } },
      { id: 'rp-gads', t: 'Instalar a coleta do Google Ads', c: 'Cole o arquivo google-ads-script-thoth.js nas contas administradoras do Google Ads e agende para rodar todo dia.', q: 'Quem administra o Google Ads', a: d => d.ga ? (n => [n > 0, n ? 'Dados chegando' : 'Nenhum dado real chegou'])(d.ga.filter(r => String(r.createdAt) >= FIM_TESTE).length) : null },
      { id: 'rp-cad', t: 'Cadastrar todos os clientes', c: 'A tabela rel_clientes, no n8n, precisa ter a conta de anúncios, o Instagram e a página de cada cliente.', h: ['rep-clientes', 'Ver clientes'], a: d => d.rc ? de(d.rc.length, REPORTEI, 'cadastrados') : null },
      { id: 'rp-lista', t: 'Informar a lista do ClickUp de cada cliente', c: 'É nela que cai a tarefa com o link do relatório pronto.', h: ['rep-clientes', 'Ver clientes'], a: d => d.rc ? de(d.rc.filter(c => c.clickup_list_id).length, d.rc.length, 'com lista') : null },
      { id: 'rp-ativ', t: 'Ativar os clientes que vão receber', c: 'O agendamento só gera para quem está com "ativo" marcado em rel_clientes.', h: ['rep-clientes', 'Ver clientes'], a: d => d.rc ? de(d.rc.filter(c => c.ativo).length, d.rc.length, 'ativos') : null },
      { id: 'rp-teste', t: 'Gerar um relatório de teste pelo app', c: 'Use um cliente que já tem a conta liberada. Confira os números, o texto e a tarefa criada no ClickUp.', h: ['rep-relatorios', 'Gerar relatório'], q: 'Equipe de tráfego', a: d => { const l = d.rp?.map(r => String(r.createdAt)).filter(c => c >= '2026-12-28').sort().pop(); return d.rp ? [!!l, l ? `Último gerado em ${T.brs(T.dk(l))}` : 'Nenhum gerado ainda'] : null; } },
      { id: 'rp-ag', t: 'Ligar o agendamento', c: 'No n8n, publique o fluxo "Relatórios — Gerar relatório". Ele roda nos dias 1 e 23. Deixe para depois de ativar os clientes.', a: d => FL('BgMPJHeMPQ2LVzjx')(d) },
      { id: 'rp-comp', t: 'Comparar um mês com o Reportei', c: 'Rode o mesmo mês nos dois. Só troque de vez quando os números baterem.', q: 'Equipe de tráfego' },
      { id: 'rp-envio', x: 1, t: 'Definir quem manda o link ao cliente', c: 'O sistema cria a tarefa com o link. O envio ao cliente ainda é feito por uma pessoa.', q: 'Thoth' },
      { id: 'rp-fb', x: 1, t: 'Incluir os resultados da página do Facebook', c: 'Hoje só vêm os seguidores. Depende da permissão read_insights no mesmo token e de montar a coleta.' },
      { id: 'rp-gmn', x: 1, t: 'Incluir o Perfil da Empresa no Google', c: 'O Google exige um pedido de acesso antes. A coleta é montada depois da aprovação.' },
      { id: 'rp-ga4', x: 1, t: 'Incluir o Google Analytics', c: 'Falta montar a coleta no n8n para os clientes que usam.' },
      { id: 'rp-fim', x: 1, t: 'Baixar os relatórios antigos e cancelar o Reportei', c: 'Salve em PDF o que já foi enviado a clientes. Os links antigos podem parar de abrir depois do cancelamento.', q: 'Thoth' }
    ] },
  { k: 'tc', n: 'T.Card', p: 'Cartão digital por NFC e QR que vira público para anúncio.', st: ok => [['Cadastro e prévia dos cartões', 'Pronto neste app', 'ok'], ...(T.casa ? [['Cartão aberto ao público', ok('tc-host') ? 'No ar' : 'Depende da instalação', ok('tc-host') ? 'ok' : 'am']] : [['Painel completo', 'Pronto neste app', 'ok']]), ['Sistema em PHP 1.0', ok('tc-host') ? 'Instalado' : 'Falta instalar', ok('tc-host') ? 'ok' : 'am'], ['Envio real à Meta', ok('tc-pix') ? 'Testado' : ok('tc-host') ? 'Falta testar' : 'Depende da instalação', ok('tc-pix') ? 'ok' : 'am']],
    it: [
      { id: 'tc-dom', t: 'Definir o domínio', c: 'O endereço fica gravado nas tags e nos QR impressos. Decida antes de gravar qualquer uma.', q: 'Thoth', ...(T.casa ? { h: ['painel-sistema', 'Definir domínio'], a: () => [T.tc.domOk(), T.tc.domOk() ? T.tc.DOM : 'Ainda não definido'] } : {}) },
      { id: 'tc-host', t: 'Instalar no Hostinger', c: 'Envie os arquivos, crie o banco MySQL, ligue o HTTPS e use PHP 8.1 ou mais novo.', q: 'Quem cuida da hospedagem' },
      { id: 'tc-conf', t: 'Guardar uma cópia do config.php', c: 'Sem esse arquivo, os tokens da Meta salvos no sistema não podem mais ser lidos. Guarde em local seguro e ligue o backup do banco.', q: 'Quem cuida da hospedagem' },
      { id: 'tc-cron', t: 'Agendar a rotina de reenvio', c: 'No hPanel, crie uma tarefa a cada 5 minutos com o comando que está na tela Sistema do painel.', h: ['painel-sistema', 'Ver comando'], q: 'Quem cuida da hospedagem' },
      { id: 'tc-cli', t: 'Cadastrar um cliente piloto', c: 'Loja com logo, cor e endereço, mais os vendedores com foto.', h: ['painel-clientes', 'Abrir painel'], q: 'Thoth', ...(T.casa ? { a: () => { const l = T.tc.all('store').filter(x => x.status).length, v = T.tc.all('seller').filter(x => x.status).length; return [l > 0 && v > 0, l ? `Lojas: ${l}. Vendedores: ${v}` : 'Nenhuma loja cadastrada']; } } : {}) },
      { id: 'tc-sub', t: 'Criar o subdomínio do cliente', c: 'Crie no hPanel e coloque os dois arquivos de ponte na pasta. O passo a passo fica na tela do cliente.', q: 'Quem cuida da hospedagem' },
      { id: 'tc-lgpd', t: 'Revisar os textos de privacidade', c: 'O aviso de cookies e a política de privacidade do cliente precisam passar por um advogado.', q: 'Advogado' },
      { id: 'tc-pix', t: 'Conectar o Pixel e enviar um evento de teste', c: 'Gere o token na BM do cliente, cadastre com o ID do Pixel e use o código de teste do Gerenciador de Eventos.', q: 'Thoth, na Meta' },
      { id: 'tc-tag', t: 'Comprar, gravar e testar as tags NFC', c: 'Grave o link curto de cada tag e teste em um iPhone e em um Android. Teste também o QR impresso.', q: 'Thoth' },
      { id: 'tc-val', t: 'Conferir o piloto depois de 2 semanas', c: 'Veja se os eventos chegaram à Meta e o tamanho do público formado, antes de vender para outros clientes.', q: 'Equipe de tráfego' },
      { id: 'tc-ped', x: 1, t: 'Criar o canal de exclusão de dados', c: 'Um e-mail ou formulário para quem quiser apagar os dados, mais o contrato de tratamento de dados com cada cliente.', q: 'Thoth e advogado' },
      { id: 'tc-pac', x: 1, t: 'Fechar as faixas dos pacotes de tags', c: 'Falta a faixa de 15 a 20, e o 10 aparece em duas faixas.', q: 'Thoth' }
    ] },
  { k: 'app', n: 'App e equipe', p: 'O que vale para o app inteiro, antes de abrir para a equipe.', con: 1,
    it: [
      { id: 'ap-login', t: 'Dar um login próprio a cada pessoa', c: T.casa ? 'Crie um acesso para cada um, com a permissão certa.' : 'Hoje quem abre o app pode escolher qualquer nome no chat, até o de quem aprova. Resolva antes de compartilhar. Vale trocar também os PINs da tela web.', q: 'Thoth define quem pode aprovar', ...(T.casa ? { h: ['conta', 'Abrir equipe'] } : {}) },
      ...(T.casa ? [] : [{ id: 'ap-cx', t: 'Ligar os conectores de cada pessoa', c: 'No Claude, em Configurações, Conectores, cada pessoa liga o n8n e o ClickUp. Sem isso o app mostra dados de exemplo.', q: 'Cada pessoa da equipe' }])
    ] },
  { k: 'fora', n: 'Também da Thoth, fora deste MVP', p: 'Atendentes que rodam no mesmo n8n.', fl: [['atendimento no WhatsApp', '3w3bUwkKGytnLzqD'], ['triagem no Thunder Leads', '4zR7oQenqBbEVszH'], ['estoque do site', 'aoJK1gYYqY2OxVHx'], ['atendimento em teste', 'PoRId6Nj3GcZLoUo'], ['estoque do site', '4LtLhBV5m1gum7ba'], ['atendimento em teste', 'vemIhGfETnM09KYT']],
    it: [
      { id: 'fo-tri', w: '4zR7oQenqBbEVszH', t: 'ligar a triagem no Thunder Leads', c: 'O responsável pelo Thunder Leads precisa chamar o agente a cada mensagem nova. Comece com um número de teste e desligue o agente deles.', q: 'Thunder Leads', a: d => FL('4zR7oQenqBbEVszH')(d) },
      { id: 'fo-est', w: '4LtLhBV5m1gum7ba', t: 'ligar a atualização do estoque', c: 'Sem ela, o agente pode oferecer carro que já saiu do site. Publique o fluxo no n8n.', a: d => FL('4LtLhBV5m1gum7ba')(d) },
      { id: 'fo-wa1', w: 'PoRId6Nj3GcZLoUo', t: 'levar o atendimento do teste para o WhatsApp', c: 'Aprove as respostas na tela de teste. Depois escolha o número e conecte.', q: 'Thoth e o cliente' },
      { id: 'fo-wa2', w: 'vemIhGfETnM09KYT', t: 'levar o atendimento do teste para o WhatsApp', c: 'Aprove as respostas na tela de teste. Depois escolha o número e conecte.', q: 'Thoth e o cliente' }
    ] }
];
const POR = {}; SOL.forEach(s => s.it.forEach(i => POR[i.id] = i));
/* O nome do cliente vem do nome do fluxo no n8n */
const cli = (d, id) => (d.f?.l.find(w => w.id === id)?.name || '').split(/ [-—] /)[0] || 'Cliente';
let D = {}, aberto = new Set(), novo = '';
const ler = async () => {
  const ok = p => p.catch(e => { console.warn(e); D.falhou = 1; return null; });
  D.falhou = 0;
  if (T.src === 'demo') return { demo: 1 };
  const [f, r, rp, rc, ga] = await Promise.all([ok(T.fluxos()), ok(T.resumo()), ok(T.reps()), ok(T.clis()), ok(T.get('gadsl', () => T.rows('kx4QgRSXRsj4zEiI', { sortBy: 'createdAt:desc', max: 100 }), () => null))]);
  return { f, r, rp, rc, ga, falhou: D.falhou };
};
const chk = id => T.coll('app')['chk-' + id];
const sit = i => { if (!i.a) return { ok: !!chk(i.id)?.ok }; const v = i.a(D); return v == null ? { ok: false, auto: 1, det: 'Sem leitura agora' } : Array.isArray(v) ? { ok: v[0], auto: 1, det: v[1] } : { ok: v, auto: 1, det: v ? 'Ligado' : 'Desligado' }; };
const extras = k => Object.entries(T.coll('app')).filter(([id, v]) => id.startsWith('chkx-') && v.s === k).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([id, v]) => ({ id, t: v.t, meu: 1, s: { ok: !!v.ok, em: v.em } }));
const itens = s => [...s.it.map(i => ({ ...i, t: i.w ? `${cli(D, i.w)}: ${i.t}` : i.t, s: { ...sit(i), em: chk(i.id)?.em } })), ...extras(s.k)];
const linha = i => `<li class="${i.s.ok ? 'fe' : ''}">${i.s.auto ? `<span class="cx ${i.s.ok ? 'on' : ''}">${ic(i.s.ok ? 'ok' : 'time', 16)}<span class="sr">${i.s.ok ? 'Feito' : 'Falta'}</span></span>` : `<label class="cx"><input type="checkbox" data-chg="chk" data-id="${esc(i.id)}" ${i.s.ok ? 'checked' : ''} aria-label="${esc(i.t)}"></label>`}${i.meu ? `<div class="tx"><span>${esc(i.t)}</span></div><button class="ico" data-act="chkdel" data-id="${esc(i.id)}" aria-label="Remover ${esc(i.t)}">${ic('x', 16)}</button>` : `<details data-id="${i.id}" ${aberto.has(i.id) ? 'open' : ''}><summary><span>${esc(i.t)}${i.s.auto ? `<small>${esc(i.s.det)}</small>` : i.s.ok && i.s.em ? `<small>Feito em ${T.brs(T.dk(i.s.em))}</small>` : ''}</span>${ic('r', 16)}</summary><p>${esc(i.c)}</p>${i.q ? `<small>Quem faz: ${esc(i.q)}</small>` : ''}${i.s.auto ? '<small>O app confere este item sozinho.</small>' : ''}${i.h ? `<a class="btn sm" href="#${i.h[0]}">${i.h[1]}</a>` : ''}</details>`}</li>`;
const bloco = (t, l) => l.length ? `<h4>${t}</h4><ul class="ck">${l.map(linha).join('')}</ul>` : '';
const lista = s => {
  const l = itens(s), f = l.filter(i => i.s.ok), a = l.filter(i => !i.s.ok);
  return `<div class="pg"><h3>Falta para operar</h3><span>${f.length} de ${l.length} prontos</span><div class="bar"><i style="width:${Math.round(f.length / l.length * 100)}%"></i></div></div>${a.length ? bloco('Essencial', a.filter(i => !i.x && !i.meu)) + bloco('Para ficar completo', a.filter(i => i.x)) + bloco('Adicionados por vocês', a.filter(i => i.meu)) : '<p class="s">Tudo pronto por aqui.</p>'}${f.length ? `<details class="ff" data-id="ff-${s.k}" ${aberto.has('ff-' + s.k) ? 'open' : ''}><summary><span>Já prontos (${f.length})</span>${ic('r', 16)}</summary><ul class="ck">${f.map(linha).join('')}</ul></details>` : ''}${novo === s.k ? `<form class="nv" data-form="chkn"><input type="hidden" name="s" value="${s.k}"><input name="t" maxlength="140" required aria-label="Novo item" placeholder="O que falta?"><div class="row"><button class="btn sm pri">Adicionar</button><button type="button" class="btn sm" data-act="chkoff">Cancelar</button></div></form>` : `<button class="btn sm ad" data-act="chkon" data-k="${s.k}">${ic('plus', 16)}Adicionar item</button>`}`;
};
const chip = (t, c) => `<span class="chip ${c}">${t}</span>`;
const fluxos = s => {
  if (s.con) return T.cons().map(x => [esc(x.n), x.t[0].toUpperCase() + x.t.slice(1), x.c]);
  if (s.st) return s.st(id => !!chk(id)?.ok);
  return s.fl.map(([n, id]) => { const w = D.f?.l.find(x => x.id === id); return [esc(s.k === 'fora' ? `${cli(D, id)}: ${n}` : n), w ? (w.active ? 'No ar' : 'Desligado') : 'Sem leitura', w ? (w.active ? 'ok' : 'am') : '']; });
};
const cartao = s => `<section class="pn sol" id="sol-${s.k}"><h2>${s.n}</h2><p class="s">${s.p}</p><ul class="fx">${fluxos(s).map(([n, t, c]) => `<li><span>${n}</span>${chip(t, c)}</li>`).join('')}</ul><div class="ckl">${lista(s)}</div></section>`;
const pinta = el => {
  const b = $('#sol', el); if (!b) return;
  const at = document.activeElement, foco = b.contains(at) && at.dataset.id, val = novo && $('.nv [name=t]', b)?.value;
  const l = SOL.flatMap(itens), f = l.filter(i => i.s.ok).length, e = l.filter(i => !i.s.ok && !i.x && !i.meu).length;
  $('#sr', el).innerHTML = `<div class="pn res"><div><strong>${f} de ${l.length}</strong> <span>itens prontos. ${e ? `${e === 1 ? 'Falta 1 essencial' : `Faltam ${e} essenciais`} para tudo operar.` : 'Nada essencial em aberto.'}</span></div><div class="bar" role="img" aria-label="${f} de ${l.length} itens prontos"><i style="width:${Math.round(f / l.length * 100)}%"></i></div><nav aria-label="Ir para a solução">${SOL.map(s => { const n = itens(s).filter(i => !i.s.ok).length; return `<button data-act="solir" data-k="${s.k}">${s.k === 'fora' ? 'Outras' : s.n}<b>${n || ic('ok', 16)}</b></button>`; }).join('')}</nav></div>`;
  b.innerHTML = `<div class="g3">${SOL.slice(0, 3).map(cartao).join('')}</div><div class="g2">${SOL.slice(3).map(cartao).join('')}</div>`;
  if (val) $('.nv [name=t]', b).value = val;
  if (foco) $(`input[data-id="${CSS.escape(foco)}"]`, b)?.focus({ preventScroll: true });
};
const re = () => { const el = $('#main'); if (location.hash.startsWith('#solucoes')) pinta(el); };
/* toggle não borbulha: escuta na captura para lembrar o que está aberto */
document.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id && e.target.closest('.sol')) aberto[e.target.open ? 'add' : 'delete'](id); }, true);
T.act.solir = b => $('#sol-' + b.dataset.k)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
T.act.chk = async b => {
  const id = b.dataset.id, ok = b.checked, em = new Date().toISOString();
  const r = id.startsWith('chkx-') ? T.save('app', id, { ...T.coll('app')[id], ok, em }) : T.save('app', 'chk-' + id, { ok, em });
  if (await r) T.toast(ok ? 'Marcado como pronto.' : 'Voltou para a lista do que falta.'); else if (!T.db) T.toast(T.savedTxt());
};
T.act.chkon = b => { novo = b.dataset.k; re(); $('.nv [name=t]')?.focus(); };
T.act.chkoff = () => { novo = ''; re(); };
T.form.chkn = async d => { const t = d.t.trim(); if (!t) return; novo = ''; const r = await T.save('app', 'chkx-' + T.uid(), { s: d.s, t: t.slice(0, 140), ok: false, em: new Date().toISOString() }); if (r || !T.db) T.toast(T.savedTxt()); };
T.act.chkdel = async b => { const v = T.coll('app')[b.dataset.id]; if (v && await T.ask({ t: 'Remover este item?', p: v.t, yes: 'Remover' })) T.del('app', b.dataset.id); };
T.on('app', re); T.on('tcard', re); T.onCon = re;
T.act.solre = () => { ['fluxos', 'posts', 'erros', 'reps', 'relcli', 'gadsl', 'ktar'].forEach(T.drop); T.render(); T.toast('Atualizando…'); T.aprov().catch(() => {}); };
T.routes.solucoes = (el, alvo) => {
  el.innerHTML = T.head('Saúde do sistema', 'O que já roda, o que está parado e o que falta. A situação dos fluxos é lida do n8n.', '<button class="btn" data-act="solre">Atualizar</button>') + '<div id="sn"></div><div id="sr"></div><div id="sol"><p class="load">Conferindo cada solução…</p></div>';
  const k = el._k = {};
  T.ready.then(ler).then(d => { if (el._k !== k || !$('#sol', el)) return; D = d; $('#sn', el).innerHTML = T.demoNote() + (d.falhou ? '<div class="note">Uma parte não respondeu agora. Os itens marcados como "Sem leitura" podem já estar prontos.</div>' : ''); pinta(el); if (alvo) $('#sol-' + CSS.escape(alvo), el)?.scrollIntoView({ block: 'start' }); });
};
}
