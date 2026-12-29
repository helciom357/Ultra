{
const { $, esc, ic } = T;
const AG = 'RdWHZLN7EdQacyzT';
const NST = { pendente: 'Na fila', agendado: 'Agendado', publicado: 'Publicado', erro: 'Com erro', cancelado: 'Cancelado', apagado: 'Apagado' };
const SIT = T.SIT = { erro: ['Erro', 'er'], atrasado: ['Atrasado', 'am'], programado: ['Programado', 'ac'], publicado: ['Publicado', 'ok'], cancelado: ['Cancelado', ''], plano: ['Planejado', 'pl'] };
const JAN = ['08:00', '12:00', '15:00', '19:00'], DSL = T.DSL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const S = T.state.ibis = { msgs: T.ls.get('chat', []), ses: T.ls.get('ses', ''), quem: T.ls.get('quem', ''), draft: T.ls.get('rasc', ''), busy: false, dia: T.hoje(), ym: T.hoje().slice(0, 7), vis: T.ls.get('calvis', 'mes'), cli: '', rede: '', st: '', per: '7', tudo: false, mais: {} };
const hc = T.hc = h => h.endsWith(':00') ? +h.slice(0, 2) + 'h' : h.replace(':', 'h');
const qd = T.qd = d => `${T.brs(T.dk(d))} às ${hc(T.hm(d))}`;

/* ---------- dados ---------- */
const demoPosts = ym => {
  const out = [], cs = ['Loja Aurora', 'Clínica Vale', 'Auto Center Sul'], caps = ['Três cuidados antes da primeira revisão.', 'Horário especial de feriado nesta semana.', 'Bastidores da nossa equipe em um dia de entrega.', 'Respondemos a dúvida que mais chega no direct.'];
  for (let d = 1; d <= 28; d++) for (const [i, rede] of ['instagram', 'facebook'].entries()) {
    if (d % 4 === 0) continue;
    const when = T.fromKey(`${ym}-${T.p2(d)}`, ['12:00', '15:00', '19:00'][d % 3]), past = +when < Date.now(), er = d === 26 && !i;
    out.push({ id: `d${ym}${d}${i}`, task_id: '', cliente: cs[d % 3], post_ref: 'Post ' + d, rede, arquivos: JSON.stringify([{ name: `POST ${d}.png`, mimeType: 'image/png', w: 1080, h: 1350 }]), legenda: caps[d % 4], publicar_em: when.toISOString(), status: past ? (er ? 'erro' : 'publicado') : i ? 'agendado' : 'pendente', erro: er && past ? 'A imagem está fora da proporção aceita.' : '', tentativas: er && past ? 3 : 0 });
  }
  return out;
};
const bounds = ym => { const [y, m] = ym.split('-').map(Number); return [new Date(Date.UTC(y, m - 1, 1, 3)).toISOString(), new Date(Date.UTC(y, m, 1, 3)).toISOString()]; };
T.addM = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${T.p2(d.getUTCMonth() + 1)}`; };
T.posts = ym => T.get('posts' + ym, () => { const [a, b] = bounds(ym); return T.rows('8ItTKr9mxB3Y9wpn', { sortBy: 'publicar_em:asc', filters: [{ columnName: 'publicar_em', condition: 'gte', value: a }, { columnName: 'publicar_em', condition: 'lt', value: b }] }); }, () => demoPosts(ym));
T.clientes = () => T.get('clientes', () => T.rows('8Lh43jUuIsV8Q0kA', { sortBy: 'cliente:asc' }), () => ['Auto Center Sul', 'Clínica Vale', 'Loja Aurora'].map(c => ({ cliente: c, clickup_space_id: '', ativo: true })));
T.errosWf = () => T.get('erros', () => T.rows('npXZkta030TpvKKt', { sortBy: 'quando:desc', max: 100 }), () => []);
T.equipe = () => T.get('equipe', async () => (await T.rows('sshabCQiB3iWwpvU', { max: 100 })).filter(e => e.ativo !== false && e.nome), () => [{ nome: 'Pessoa de exemplo', papel: 'aprova' }]);
const js = s => { try { const a = typeof s === 'string' ? JSON.parse(s) : s; return Array.isArray(a) ? a : []; } catch { return []; } };
const G = {}; /* chave -> post agrupado */
/* Um post = Instagram + Facebook + story do mesmo cliente, número e horário */
const grupos = T.grupos = rows => {
  const m = new Map(), ag = Date.now();
  for (const r of rows) { const story = / · Story$/i.test(r.post_ref || ''), ref = String(r.post_ref || 'Post').replace(/ · Story$/i, ''), k = [r.cliente, ref, r.publicar_em, r.task_id].join('|');
    let g = m.get(k); if (!g) m.set(k, g = { k, cliente: r.cliente || '', ref, em: r.publicar_em, task: r.task_id, leg: '', arq: [], ig: null, fb: null, st: null });
    g[story ? 'st' : r.rede === 'facebook' ? 'fb' : 'ig'] = r; if (!story || !g.leg) g.leg = r.legenda || g.leg; if (!story || !g.arq.length) g.arq = js(r.arquivos); }
  return [...m.values()].map(g => { const rs = [g.ig, g.fb, g.st].filter(Boolean), t = +new Date(g.em), has = x => rs.some(r => r.status === x);
    g.sit = has('erro') ? 'erro' : rs.some(r => r.status === 'pendente' && t < ag - 36e5) ? 'atrasado' : rs.some(r => r.status === 'pendente' || (r.status === 'agendado' && t > ag)) ? 'programado' : has('publicado') || has('agendado') ? 'publicado' : 'cancelado';
    g.semFb = g.sit === 'programado' && !!g.ig && !g.fb; g.t = t; g.dia = T.dk(g.em); g.hora = T.hm(g.em);
    g.tipo = !g.ig && !g.fb ? 'Story' : g.arq.length > 1 ? 'Carrossel' : /video|\.mp4|\.mov/i.test((g.arq[0]?.mimeType || '') + (g.arq[0]?.name || '')) ? 'Reels' : 'Imagem'; return G[g.k] = g; }).sort((a, b) => a.t - b.t || a.cliente.localeCompare(b.cliente));
};
T.meses = async ms => grupos((await Promise.all([...new Set(ms)].map(T.posts))).flat());
T.recente = () => { const h = T.hoje(), m = h.slice(0, 7); return T.meses([T.addD(h, -7).slice(0, 7), m, T.addM(m, 1)]); };
const planos = () => Object.entries(T.coll('app')).filter(([k]) => k.startsWith('plano-')).map(([id, p]) => G[id] = { ...p, k: id, plano: 1, ref: p.titulo, sit: 'plano', em: T.fromKey(p.dia, p.hora).toISOString(), t: +T.fromKey(p.dia, p.hora) });
const nomes = l => [...new Set(l.map(p => p.cliente))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
const chip = (c, t) => `<span class="chip ${c}">${esc(t)}</span>`;
const li = T.liPost = g => `<button class="it" data-act="post" data-k="${esc(g.k)}"><span class="t">${esc(g.cliente)}<small>${esc(g.ref)}, ${g.tipo}</small></span>${g.sit === 'programado' && !g.semFb ? '' : chip(g.semFb ? 'am' : SIT[g.sit][1], g.semFb ? 'Sem Facebook' : SIT[g.sit][0])}</button>`;
const porHora = T.porHora = l => [...new Set(l.map(g => g.hora))].map(h => `<div class="jan"><h3>${hc(h)}</h3><div class="lst">${l.filter(g => g.hora === h).map(li).join('')}</div></div>`).join('');

/* ---------- detalhe do post ---------- */
const fila = g => [g.ig, g.st].filter(r => r && ['pendente', 'erro'].includes(r.status));
const refs = g => fila(g).map(r => `${r.post_ref} (linha ${r.id})`).join(' e ');
T.act.post = b => {
  const g = G[b.dataset.k]; if (!g) return; if (g.plano) return planeja(g);
  const linha = (n, r) => r ? `<div><span class="t">${n}<small>${esc(r.rede === 'facebook' && r.status === 'agendado' ? (g.t < Date.now() ? 'Agendado na Meta, o horário já passou' : 'Agendado direto na Meta') : r.status === 'pendente' ? 'Sai na janela das ' + hc(g.hora) : NST[r.status] || r.status)}${r.tentativas ? `, ${+r.tentativas} ${+r.tentativas === 1 ? 'tentativa' : 'tentativas'}` : ''}${r.erro ? `<br><span class="dn">${esc(r.erro)}</span>` : ''}</small></span></div>` : '';
  const f = fila(g), bt = (k, t, c = '') => `<button class="btn sm ${c}" data-act="pedir" data-k="${esc(g.k)}" data-o="${k}">${t}</button>`;
  T.drawer(`<h2>${esc(g.cliente)}</h2><p class="s" style="margin:4px 0 12px">${esc(g.ref)}</p><div class="row">${chip(SIT[g.sit][1], SIT[g.sit][0])}${chip('', g.tipo)}${chip('', `${T.br(g.dia)} às ${hc(g.hora)}`)}</div>
  ${g.semFb ? '<div class="note" style="margin:14px 0 0">Está só na fila do Instagram. A Meta agenda no Facebook com até 30 dias de antecedência, então confira se a tarefa precisa ser reprocessada.</div>' : ''}
  <div class="lst" style="margin-top:12px">${linha('Instagram', g.ig)}${linha('Story', g.st)}${linha('Facebook', g.fb)}</div>
  <h3 style="margin:20px 0 8px">Legenda</h3><div class="cap">${esc(g.leg || 'Sem legenda.')}</div>
  <p class="s" style="margin-top:10px">${g.arq.map(x => esc(x.name)).join('<br>') || 'Arquivos não informados.'}</p>
  <div class="row" style="margin-top:12px"><button class="btn sm" data-act="copy" data-txt="${esc(g.leg)}">Copiar legenda</button>${/^[\w-]+$/.test(g.task || '') ? `<a class="btn sm" target="_blank" rel="noopener" href="https://app.clickup.com/t/${g.task}">Abrir tarefa</a>` : ''}${T.src === 'live' && g.arq[0]?.id ? `<a class="btn sm" target="_blank" rel="noopener" href="https://drive.google.com/file/d/${encodeURIComponent(g.arq[0].id)}/view">Ver arte</a>` : ''}</div>
  <h3 style="margin:24px 0 8px">Pedir à Íbis</h3><div class="row">${f.length ? bt('hora', 'Mudar horário') + bt('leg', 'Trocar legenda') : ''}${f.some(r => r.status === 'erro') ? bt('tenta', 'Tentar de novo') : ''}${g.sit === 'atrasado' ? bt('agora', 'Publicar agora') : ''}${g.task ? bt('repro', 'Reprocessar tarefa') : ''}${bt('info', 'Perguntar')}${f.length ? bt('canc', 'Cancelar no Instagram', 'bad') : ''}</div><p class="s" style="margin-top:10px">O pedido vai pronto para o chat. A Íbis confirma com você antes de executar.${g.fb?.status === 'agendado' ? ' Post já agendado no Facebook muda só no Planejador da Meta.' : ''}</p>`);
};
T.act.pedir = b => {
  const g = G[b.dataset.k], o = b.dataset.o;
  if (o === 'hora' || o === 'leg') return T.dlg(`<form data-form="pedir"><h2>${o === 'hora' ? 'Mudar horário' : 'Trocar legenda'}</h2><p class="s">${esc(g.cliente)}, ${esc(g.ref)}. Vale para o Instagram.</p><input type="hidden" name="k" value="${esc(g.k)}"><input type="hidden" name="o" value="${o}">${o === 'hora' ? `<div class="fg"><label>Novo dia<input type="date" name="d" required min="${T.hoje()}" value="${esc(b.dataset.dia || g.dia)}"></label><label>Janela<select name="h">${T.opt(JAN.map(h => [h, hc(h)]), g.hora)}</select></label></div>` : `<label>Nova legenda<textarea name="l" rows="9" required maxlength="2200">${esc(g.leg)}</textarea></label>`}<p class="err" role="alert"></p><div class="end"><button type="button" class="btn" data-act="dlgNo">Voltar</button><button class="btn pri">Levar para a Íbis</button></div></form>`);
  T.askIbis({ tenta: `Tenta de novo o ${refs(g)} de ${g.cliente}, que deu erro no Instagram.`, agora: `Publica agora o ${refs(g)} de ${g.cliente}, que passou do horário na fila do Instagram.`, canc: `Cancela na fila do Instagram o ${refs(g)} de ${g.cliente}, marcado para ${qd(g.em)}.`, repro: `Reprocessa a task ${g.task} (${g.cliente}).`, info: `Como está o ${g.ref} de ${g.cliente}, marcado para ${qd(g.em)}?` }[o]);
};
T.form.pedir = (d, f) => { const g = G[d.k]; if (d.o === 'hora' && +T.fromKey(d.d, d.h) < Date.now()) { $('.err', f).textContent = 'Escolha um horário no futuro.'; return; } T.dlgClose(); T.askIbis(d.o === 'hora' ? `Muda para ${T.br(d.d)} às ${hc(d.h)} o ${refs(g)} de ${g.cliente} na fila do Instagram.` : `Troca a legenda do ${refs(g)} de ${g.cliente} na fila do Instagram. Nova legenda, exatamente assim:\n${d.l}`); };
const rasc = t => { S.draft = t; T.ls.set('rasc', t); };
T.askIbis = t => { rasc(t); T.act.closeAll(); T.go('ibis-chat'); };

/* ---------- planejamento ---------- */
const planeja = async p => { const c = await T.clientes().catch(() => []); T.act.closeAll(); T.dlg(`<form data-form="plano"><h2>${p.k ? 'Post planejado' : 'Planejar post'}</h2><input type="hidden" name="k" value="${esc(p.k || '')}"><div class="fg"><label>Cliente<select name="cliente" required>${T.opt([...new Set([...c.map(x => x.cliente), ...(p.cliente ? [p.cliente] : [])])], p.cliente)}</select></label><label>Formato<select name="tipo">${T.opt(['Imagem', 'Carrossel', 'Reels', 'Story'], p.tipo)}</select></label><label class="w">Tema<input name="titulo" required maxlength="120" value="${esc(p.titulo)}"></label><label>Dia<input type="date" name="dia" required value="${esc(p.dia)}"></label><label>Janela<select name="hora">${T.opt(JAN.map(h => [h, hc(h)]), p.hora || '12:00')}</select></label><label class="w">Legenda ou briefing<textarea name="leg" rows="4" maxlength="2200">${esc(p.leg)}</textarea></label></div><p class="s">O planejado fica só aqui no app. Para publicar, segue o fluxo de sempre no ClickUp.</p><div class="end">${p.k ? `<button type="button" class="btn bad" data-act="planoDel" data-k="${esc(p.k)}">Apagar</button>` : ''}<button type="button" class="btn" data-act="dlgNo">Cancelar</button><button class="btn pri">Salvar</button></div></form>`); };
T.act.planejar = b => planeja({ dia: b.dataset.dia || T.hoje(), cliente: S.cli });
T.form.plano = d => { const { k, ...x } = d; T.dlgClose(); T.save('app', k || 'plano-' + T.uid(), x); T.toast(T.savedTxt()); T.render(); };
T.act.planoDel = b => { T.dlgClose(); T.del('app', b.dataset.k); T.render(); };

/* ---------- chat ---------- */
const INI = ['O que sai hoje?', 'O que sai amanhã?', 'Deu erro em algum post?', 'O que está na fila?'];
const fmt = t => esc(t).replace(/(https:\/\/[^\s<]+[^\s<.,)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|\s)_([^_\n]+)_(?=\s|$|[.,])/g, '$1<i>$2</i>');
const guarda = () => { T.ls.set('chat', S.msgs.slice(-80)); T.ls.set('ses', S.ses); };
T.chatHtml = () => `<section class="ch" id="ch" aria-label="Conversa com a Íbis"><div id="th" role="log" aria-live="polite"></div><div class="pe"><form class="cmp" data-form="chat"><label class="sr" for="ct">Mensagem para a Íbis</label><textarea id="ct" name="t" rows="2" data-inp="draft" placeholder="Pergunte ou peça algo para a Íbis"></textarea><div class="row"><select id="qm" data-chg="quem" aria-label="Quem está falando"><option value="">Quem está falando?</option></select><span class="sp"></span><button id="sendb" class="btn pri rd" aria-label="Enviar">${ic('send')}</button></div></form><div id="cps"></div></div></section>`;
const paint = T.chatPaint = () => {
  const c = $('#ch'); if (!c) return; const tem = S.msgs.length > 0, ul = S.msgs.at(-1); c.classList.toggle('novo', !tem);
  let u = ''; $('#th').innerHTML = tem ? `<div class="fio">${S.msgs.map(m => { const d = T.dk(m.t), s = d !== u ? `<span class="dd">${d === T.hoje() ? 'Hoje' : T.br(d)}</span>` : ''; u = d; return s + `<div class="m ${m.eu ? 'me' : ''} ${m.er ? 'er' : ''}">${m.eu ? esc(m.x) : fmt(m.x)}<time>${T.hm(m.t)}</time></div>`; }).join('')}${S.busy ? '<div class="m">Consultando…</div>' : ''}</div>`
    : `<div class="ola"><span class="ava">Í</span><h1>O que você precisa${S.quem ? ', ' + esc(S.quem.split(' ')[0]) : ''}?</h1><p>Pergunte sobre posts, fila, erros e anúncios, ou peça uma mudança. A Íbis confirma antes de executar.</p></div>`;
  const conf = !S.busy && ul && !ul.eu && !ul.er && /\?\s*$|confirma|posso (fazer|seguir)/i.test(ul.x);
  $('#cps').innerHTML = `<div class="chips">${(conf ? ['Sim, pode fazer', 'Não, cancela'] : INI).map(t => `<button data-act="chip">${t}</button>`).join('')}${tem && !conf ? '<button data-act="nova">Nova conversa</button>' : ''}</div>`;
  $('#sendb').disabled = S.busy; const th = $('#th'); th.scrollTop = th.scrollHeight;
};
const falar = async t => {
  t = String(t || '').trim(); if (!t || S.busy) return; let eq;
  try { eq = await T.equipe(); } catch (e) { return T.toast('Não carreguei a equipe. ' + T.errTxt(e, 'n8n')); }
  const p = eq.find(e => e.nome === S.quem);
  if (!p) { rasc(t); return T.dlg(`<div class="stk"><h2>Quem está falando?</h2><p class="s">A Íbis usa isso para saber quem pode executar ações.</p><div class="lst">${eq.map(e => `<button class="it" data-act="soueu" data-n="${esc(e.nome)}"><span class="t">${esc(e.nome)}</span>${chip(e.papel === 'aprova' ? 'ac' : '', e.papel === 'aprova' ? 'Executa ações' : 'Só consulta')}</button>`).join('') || '<p>Ninguém ativo no cadastro da equipe.</p>'}</div><div class="end"><button class="btn" data-act="dlgNo">Voltar</button></div></div>`); }
  S.msgs.push({ eu: 1, x: t, t: Date.now() }); rasc(''); const c = $('#ct'); if (c) { c.value = ''; c.style.height = ''; } S.busy = true; paint();
  try {
    let r;
    if (T.src === 'demo') { await T.wait(600); r = await exemplo(t); }
    else { const q = { type: 'message', message: `[remetente: ${p.nome} | telefone: ${String(p.telefone || '').replace(/\D/g, '')} | papel: ${p.papel === 'aprova' ? 'aprova' : 'consulta'} | canal: tela web]\n${t.slice(0, 3000)}` }; if (S.ses) q.sessionId = S.ses;
      const j = await T.call('n8n', 'call_agent', { agentId: AG, request: q }); S.ses = j.sessionId || S.ses; r = j.response || (j.ok === false ? '' : 'A Íbis pediu uma aprovação dentro do n8n. Abra o n8n para continuar.'); if (!r) throw { message: j.error?.message || j.error || 'sem resposta' }; }
    S.msgs.push({ x: String(r), t: Date.now() });
  } catch (e) { S.msgs.push({ er: 1, x: 'Não consegui falar com a Íbis. ' + T.errTxt(e, 'n8n') + ' Se era uma mudança, confira se ela aconteceu antes de repetir.', t: Date.now() }); }
  S.busy = false; guarda(); T.drop('posts'); paint(); T.monPaint?.();
};
const exemplo = async t => { const n = T.norm(t), g = await T.recente(), l = x => x.map(p => `*${p.cliente}*, ${p.ref}, ${qd(p.em)}`).join('\n') || 'Nenhum post.', a = T.addD(T.hoje(), 1); return (/erro|falh/.test(n) ? 'Com erro:\n' + l(g.filter(p => p.sit === 'erro')) : /amanha/.test(n) ? 'Amanhã:\n' + l(g.filter(p => p.dia === a)) : /hoje|saiu/.test(n) ? 'Hoje:\n' + l(g.filter(p => p.dia === T.hoje())) : 'Na fila:\n' + l(g.filter(p => p.sit === 'programado').slice(0, 6))) + '\n\n_Resposta de exemplo_'; };
T.form.chat = d => falar(d.t); T.act.chip = b => falar(b.textContent);
T.act.soueu = b => { S.quem = b.dataset.n; T.ls.set('quem', S.quem); T.dlgClose(); const q = $('#qm'); if (q) q.value = S.quem; falar(S.draft); };
T.act.quem = e => { S.quem = e.value; T.ls.set('quem', S.quem); paint(); };
T.act.nova = async () => { if (await T.ask({ t: 'Começar outra conversa?', p: 'O histórico desta tela é apagado. O que a Íbis já executou continua valendo.', yes: 'Começar' })) { S.msgs = []; S.ses = ''; guarda(); paint(); } };
T.act.draft = e => { rasc(e.value); e.style.height = 'auto'; e.style.height = Math.min(e.scrollHeight, 160) + 'px'; };
document.addEventListener('keydown', e => { if (e.target.id === 'ct' && e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } });
T.chatOn = () => { paint(); const c = $('#ct'); c.value = S.draft; if (S.draft) T.act.draft(c); T.equipe().then(l => { const q = $('#qm'); if (q) { if (S.quem && !l.some(e => e.nome === S.quem)) S.quem = ''; q.innerHTML = '<option value="">Quem está falando?</option>' + T.opt(l.map(e => e.nome), S.quem); } }).catch(() => {}); };
T.routes['ibis-chat'] = el => { el.innerHTML = `<div class="chp">${T.chatHtml()}<div id="mon"></div></div>`; T.chatOn(); if (S.draft) $('#ct').focus(); T.monPaint = async () => { const m = $('#mon'); if (m) try { const r = await T.resumo(); if (m.isConnected) m.innerHTML = T.faixa(r); } catch (e) { m.innerHTML = `<div class="mon">${esc(T.errTxt(e, 'n8n'))}</div>`; } }; T.monPaint(); };

/* ---------- monitoramento ---------- */
T.resumo = async () => { const [g, w] = await Promise.all([T.recente(), T.errosWf()]), h = T.hoje(), lim = T.addD(h, -7), pr = g.filter(x => x.sit === 'programado' && x.t > Date.now()), px = pr[0] ? pr.filter(x => x.em === pr[0].em) : []; return { g, w, pub: g.filter(x => x.dia === h && x.sit === 'publicado'), pr, px, atr: g.filter(x => x.sit === 'atrasado'), er: g.filter(x => x.sit === 'erro' && x.dia >= lim), w24: w.filter(e => Date.now() - new Date(e.quando) < 864e5) }; };
T.faixa = r => { const p = (n, um, v) => n === 1 ? um : v, i = [['pub', r.pub.length, p(r.pub.length, 'publicado hoje', 'publicados hoje'), 'ok'], ['px', r.px.length, r.px[0] ? `${p(r.px.length, 'sai', 'saem')} em ${qd(r.px[0].em)}` : 'na fila', 'ac'], ['atr', r.atr.length, p(r.atr.length, 'atrasado', 'atrasados'), r.atr.length ? 'am' : ''], ['er', r.er.length + r.w24.length, p(r.er.length + r.w24.length, 'erro em 7 dias', 'erros em 7 dias'), r.er.length + r.w24.length ? 'er' : '']]; return `<div class="mon">${i.map(([k, n, t, c]) => `<button data-act="monver" data-k="${k}"><span class="pt ${c}"></span><b>${n}</b> ${t}</button>`).join('')}</div>`; };
T.act.monver = async b => { const r = await T.resumo(), k = b.dataset.k, l = r[k]; T.drawer(`<h2>${{ pub: 'Publicados hoje', px: 'Próxima saída', atr: 'Atrasados', er: 'Erros dos últimos 7 dias' }[k]}</h2>${k === 'er' && r.w24.length ? `<div class="lst">${r.w24.map(e => `<div><span class="t">${esc(e.workflow)}<small>${qd(e.quando)}. ${esc(e.mensagem)}</small></span></div>`).join('')}</div>` : ''}${k === 'er' ? `<div class="lst">${l.map(g => `<button class="it" data-act="post" data-k="${esc(g.k)}"><span class="t">${esc(g.cliente)}, ${esc(g.ref)}<small>${qd(g.em)}. ${esc([g.ig, g.st, g.fb].map(x => x?.erro).filter(Boolean)[0] || 'Falhou ao publicar')}</small></span></button>`).join('')}</div>` : porHora(l)}${l.length || (k === 'er' && r.w24.length) ? '' : '<p class="s" style="margin-top:12px">Nada por aqui agora.</p>'}`); };

/* ---------- calendário ---------- */
let base = [];
const flt = () => [...base, ...planos()].filter(g => (!S.cli || g.cliente === S.cli) && (!S.st || g.sit === S.st) && (!S.rede || g.plano || g[S.rede]) && g.sit !== 'cancelado').sort((a, b) => a.t - b.t);
const PIOR = ['erro', 'atrasado', 'programado', 'publicado', 'plano'];
const semana = () => { const a = T.addD(S.dia, -T.wd(S.dia)); return [...Array(7)].map((_, i) => T.addD(a, i)); };
T.act.cset = e => { S[e.dataset.k] = e.value; paintCal(); };
T.act.cmove = b => { const n = +b.dataset.n, h = T.hoje(); if (!n) { S.dia = h; S.ym = h.slice(0, 7); } else if (S.vis === 'sem') { S.dia = T.addD(S.dia, 7 * n); S.ym = S.dia.slice(0, 7); } else { S.ym = T.addM(S.ym, n); S.dia = S.ym === h.slice(0, 7) ? h : S.ym + '-01'; } T.render(); };
T.act.cview = b => { S.vis = b.dataset.v; T.ls.set('calvis', S.vis); T.render(); };
T.act.refresh = () => { T.drop('posts'); T.drop('erros'); T.drop('fluxos'); T.drop('ktar'); T.drop('cron'); T.render(); T.toast('Atualizando…'); };
T.act.cday = b => { S.dia = b.dataset.k; paintCal(); if (innerWidth < 1120) $('#dp')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
const tdia = k => `${DSL[T.wd(k)]}, ${T.brs(k)}`;
const paintCal = () => {
  const g = $('#calg'); if (!g) return; const l = flt(), by = {}, h = T.hoje(); l.forEach(p => (by[p.dia] = by[p.dia] || []).push(p));
  if (S.vis === 'mes') { const a = S.ym + '-01', s = T.addD(a, -T.wd(a)), n = Math.ceil((T.wd(a) + new Date(Date.UTC(+S.ym.slice(0, 4), +S.ym.slice(5), 0)).getUTCDate()) / 7) * 7, d = by[S.dia] || [];
    g.innerHTML = `<div class="calg"><div class="cal">${T.DS.map(x => `<b>${x}</b>`).join('')}${[...Array(n)].map((_, i) => { const k = T.addD(s, i), e = by[k] || [], p = PIOR.find(x => e.some(q => q.sit === x)); return `<button class="dc ${k.slice(0, 7) !== S.ym ? 'fo' : ''} ${k === h ? 'hj' : ''} ${k === S.dia ? 'sel' : ''}" data-act="cday" data-k="${k}" aria-label="${T.br(k)}, ${e.length} posts" aria-pressed="${k === S.dia}"><b>${+k.slice(8)}</b>${e.length ? `<span class="chip ${SIT[p][1]}">${e.length}<em>${e.length === 1 ? ' post' : ' posts'}</em></span>` : ''}</button>`; }).join('')}</div><section class="pn dp" id="dp"><div class="row"><h2 class="sp">${tdia(S.dia)}</h2><button class="btn sm" data-act="planejar" data-dia="${S.dia}">${ic('plus', 16)}Planejar</button></div>${d.length ? porHora(d) : '<p class="s" style="margin-top:14px">Dia livre. Nenhum post nesta data.</p>'}</section></div>`; }
  else if (S.vis === 'sem') g.innerHTML = `<div class="sm7">${semana().map(k => { const e = by[k] || []; return `<section class="day ${k === h ? 'hj' : ''}" data-dia="${k}"><header><small>${T.DS[T.wd(k)]}</small><b>${+k.slice(8)}</b></header>${[...new Set(e.map(x => x.hora))].map(o => { const x = e.filter(q => q.hora === o); return `<div><h3>${hc(o)}</h3>${x.map(q => `<button class="chip ${SIT[q.sit][1]}" data-act="post" data-k="${esc(q.k)}" ${q.sit === 'programado' && fila(q).length ? 'draggable="true"' : ''}>${esc(q.cliente)}</button>`).join('')}</div>`; }).join('') || '<small>Livre</small>'}</section>`; }).join('')}</div><p class="s" style="margin-top:12px">Arraste um post programado para outro dia e o pedido vai pronto para a Íbis.</p>`;
  else g.innerHTML = `<div class="pn">${Object.keys(by).sort().filter(k => k.startsWith(S.ym) && (S.ym !== h.slice(0, 7) || k >= h)).map(k => `<section style="padding-bottom:20px"><h2>${tdia(k)}</h2>${porHora(by[k])}</section>`).join('') || '<p class="s">Nada por vir neste mês com estes filtros.</p>'}</div>`;
};
T.routes['ibis-calendario'] = el => {
  const w = semana(), M = T.MES[+S.ym.slice(5) - 1], t = S.vis === 'sem' ? `${T.brs(w[0])} a ${T.brs(w[6])}` : `${M[0].toUpperCase() + M.slice(1)} de ${S.ym.slice(0, 4)}`;
  el.innerHTML = T.head(t, '', `<button class="btn rd" data-act="cmove" data-n="-1" aria-label="Anterior">${ic('l')}</button><button class="btn" data-act="cmove" data-n="0">Hoje</button><button class="btn rd" data-act="cmove" data-n="1" aria-label="Próximo">${ic('r')}</button><div class="seg" role="group" aria-label="Visão">${[['mes', 'Mês'], ['sem', 'Semana'], ['lista', 'Lista']].map(([v, n]) => `<button data-act="cview" data-v="${v}" aria-pressed="${S.vis === v}">${n}</button>`).join('')}</div>`) + `<div id="dn"></div><div class="flt" id="cf"></div><div id="calg"></div>`;
  const a = S.ym + '-01', ms = S.vis === 'sem' ? w.map(k => k.slice(0, 7)) : S.vis === 'mes' ? [T.addD(a, -T.wd(a)).slice(0, 7), S.ym, T.addM(S.ym, 1)] : [S.ym];
  T.load($('#calg', el), 'os posts', 'n8n', () => T.meses(ms), r => { base = r; $('#dn', el).innerHTML = T.demoNote();
    $('#cf', el).innerHTML = `<select aria-label="Cliente" data-chg="cset" data-k="cli">${T.opt([...new Set([...nomes(base), ...(S.cli ? [S.cli] : [])])], S.cli, 'Todos os clientes')}</select><select aria-label="Rede" data-chg="cset" data-k="rede">${T.opt([['ig', 'Instagram'], ['fb', 'Facebook'], ['st', 'Story']], S.rede, 'Todas as redes')}</select><select aria-label="Situação" data-chg="cset" data-k="st">${T.opt(Object.entries(SIT).filter(x => x[0] !== 'cancelado').map(([k, v]) => [k, v[0]]), S.st, 'Todas as situações')}</select><button class="btn" data-act="refresh">Atualizar</button>`; paintCal(); });
};
let drag = null; const limpa = z => document.querySelectorAll('.over').forEach(x => x !== z && x.classList.remove('over'));
document.addEventListener('dragstart', e => { const v = e.target.closest?.('[draggable=true]'); if (v) { drag = v.dataset; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', '1'); } });
document.addEventListener('dragover', e => { const z = drag && e.target.closest?.(drag.k ? '.day' : '.kc[data-g]'); limpa(z); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragend', () => { drag = null; limpa(); });
document.addEventListener('drop', e => { const z = drag && e.target.closest?.(drag.k ? '.day' : '.kc[data-g]'); if (!z) return; e.preventDefault(); const d = drag; drag = null; limpa();
  if (d.k) { if (z.dataset.dia < T.hoje()) return T.toast('Esse dia já passou.'); if (z.dataset.dia !== G[d.k].dia) T.act.pedir({ dataset: { k: d.k, o: 'hora', dia: z.dataset.dia } }); } else moveG(d.id, z.dataset.g); });

/* ---------- kanban: o caminho do post pela Íbis, da aprovação até o ar ---------- */
const WS = '9013058853', APR = ['aprovação interna', 'aguardando alteração', 'aprovação cliente'], SUB = 'subir conteúdo', CABE = 8, up = s => s[0].toUpperCase() + s.slice(1);
let tasks = {}, kerr = '', kposts = [], comPost = new Set(), motivo = {}, kq = '', kcs = [];
const demoTasks = () => [['Planejamento de janeiro - Loja Aurora', APR[2], 0], ['VU de quinta - Auto Center Sul', APR[0], 1], ['PA de feriado - Clínica Vale', APR[1], 2], ['Cronograma da semana - Clínica Vale', SUB, 26]].map(([name, status, h], i) => ({ id: 'demo' + i, name, status, url: '', date_updated: String(Date.now() - h * 36e5) }));
const tipoT = n => /^\W*(vu'?s?|carros)\b/i.test(n) ? 'VU' : /^\W*pa\b/i.test(n) ? 'Post avulso' : /cronograma|planejamento/i.test(n) ? 'Cronograma' : /\bposts?\b/i.test(n) ? 'Posts' : 'Demanda';
/* Cliente pelo nome da tarefa: nome inteiro ou palavra que só um cliente usa */
const achaCli = n => { const x = ' ' + T.norm(n).replace(/[^a-z0-9]+/g, ' ') + ' ', w = c => T.norm(c).split(/[^a-z0-9]+/).filter(Boolean); return kcs.find(c => x.includes(' ' + w(c).join(' ') + ' ')) || kcs.find(c => w(c).some(p => x.includes(' ' + p + ' ') && kcs.filter(k => w(k).includes(p)).length === 1)) || ''; };
const buscaT = T.aprov = () => T.get('ktar', async () => { const out = []; for (let p = 0, i = 0; p != null && i < 4; i++) { const r = await T.call('ClickUp', 'clickup_filter_tasks', { workspace_id: WS, statuses: [...APR, SUB], subtasks: false, include_closed: false, fields: ['status', 'date_updated'], order_by: 'updated', page: p }); if (!r.tasks) throw { message: 'resposta sem tarefas' }; out.push(...r.tasks); p = r.has_more ? r.next_page : null; } return out; }, demoTasks);
const ini = () => T.addD(T.hoje(), -(+S.per || 7) + 1), quando = t => +t.date_updated || 0;
const suspeitas = () => Object.values(tasks).filter(t => t.status === SUB && tipoT(t.name) !== 'Demanda' && quando(t) > Date.now() - 31 * 864e5);
/* Tarefa em "subir conteúdo" sem nenhum post criado: não subiu. O motivo vem do comentário da Íbis. */
const investiga = async () => {
  const l = suspeitas(), tem = new Set(kposts.map(g => g.task)); let falta = l.filter(t => !tem.has(t.id));
  if (T.src === 'demo') { motivo = { demo3: 'Não encontrei o PDF de aprovação anexado na task.' }; }
  else { const ach = await Promise.all(falta.map(t => T.rows('8ItTKr9mxB3Y9wpn', { filters: [{ columnName: 'task_id', condition: 'eq', value: t.id }], max: 100 }).then(r => r.length > 0))); falta.forEach((t, i) => ach[i] && tem.add(t.id)); falta = falta.filter(t => !tem.has(t.id));
    await Promise.all(falta.slice(0, 15).map(async t => { try { const c = (await T.call('ClickUp', 'clickup_get_task_comments', { task_id: t.id, workspace_id: WS })).comments || [], m = c.filter(x => /nada foi programado/i.test(x.comment_text || '')).sort((a, b) => b.date - a.date)[0]; motivo[t.id] = m ? m.comment_text.split('\n').filter(x => /^\s*•/.test(x)).map(x => x.replace(/^\s*•\s*/, '')).slice(0, 3).join(' ') : ''; } catch { motivo[t.id] = ''; } })); }
  comPost = tem;
};
const PT = [[/^fatal\W*$/i, 'A Meta recusou a publicação sem explicar o motivo.'], [/caption was too long/i, 'A legenda passou do limite do Instagram.'], [/aspect ratio|proporção/i, 'A imagem ou o vídeo está em uma proporção que o Instagram não aceita.'], [/token|session has expired|access/i, 'O acesso à conta na Meta precisa ser renovado.'], [/too many|limit/i, 'O Instagram limitou as publicações dessa conta por um tempo.']];
const porque = g => { const e = [g.ig, g.st, g.fb].map(x => x?.erro).filter(Boolean)[0] || ''; return g.sit === 'atrasado' ? 'Passou do horário e ainda está na fila.' : (PT.find(([r]) => r.test(e)) || [])[1] || e || 'Falhou ao publicar.'; };
const quais = g => [g.ig && 'Instagram', g.fb && 'Facebook', g.st && 'Story'].filter(Boolean).join(', ');
const diaT = k => k === T.hoje() ? 'Hoje' : k === T.addD(T.hoje(), 1) ? 'Amanhã' : k === T.addD(T.hoje(), -1) ? 'Ontem' : `${DSL[T.wd(k)]}, ${T.brs(k)}`;
const cT = (t, x = '', c = '') => `<button class="kd ${c}" draggable="true" data-act="task" data-id="${esc(t.id)}"><small>${esc(tipoT(t.name))}</small><strong>${esc(achaCli(t.name) || t.name)}</strong>${achaCli(t.name) ? `<small>${esc(t.name)}</small>` : ''}${x}</button>`;
const cP = (g, x = '', c = '') => `<button class="kd ${c}" data-act="post" data-k="${esc(g.k)}"><small>${c ? qd(g.em) : hc(g.hora)}</small><strong>${esc(g.cliente)}</strong><small>${esc(g.ref)}, ${g.tipo}</small>${x || `<small>${quais(g)}</small>`}</button>`;
const paintK = () => {
  const g = $('#kb'); if (!g) return; const de = ini(), agora = Date.now(), bate = (cli, tx) => (!S.cli || cli === S.cli) && (!kq || T.norm(cli + ' ' + tx).includes(T.norm(kq)));
  const ts = Object.values(tasks).filter(t => bate(achaCli(t.name), t.name)).sort((a, b) => quando(b) - quando(a)), ap = ts.filter(t => APR.includes(t.status)), fora = ap.filter(t => tipoT(t.name) === 'Demanda');
  const sem = ts.filter(t => t.status === SUB && tipoT(t.name) !== 'Demanda' && !comPost.has(t.id)), nova = sem.filter(t => agora - quando(t) < 15 * 6e4 && !motivo[t.id]), presa = sem.filter(t => !nova.includes(t) && T.dk(quando(t)) >= de && t.id in motivo);
  const ps = kposts.filter(x => bate(x.cliente, x.ref + ' ' + x.leg)), dias = (l, r) => { let u = ''; return l.map(x => { const h = x.dia !== u ? `<h3>${diaT(x.dia)}</h3>` : ''; u = x.dia; return h + r(x); }); };
  const fila = ps.filter(x => x.sit === 'programado'), nao = ps.filter(x => x.sit === 'atrasado' || (x.sit === 'erro' && x.dia >= de)).sort((a, b) => b.t - a.t), foi = ps.filter(x => x.sit === 'publicado' && x.dia >= de).sort((a, b) => b.t - a.t);
  const ruim = t => `<span class="pq">${esc(t)}</span>`;
  const cols = [
    ['aprov', 'Em aprovação', 'Ainda não chegou na Íbis', ap.length - (S.tudo ? 0 : fora.length), ap.filter(t => S.tudo || tipoT(t.name) !== 'Demanda').map(t => cT(t, `<span class="row">${chip(t.status === APR[1] ? 'am' : '', up(t.status))}</span>`)), kerr || 'Nada em aprovação agora.', fora.length ? `<button class="btn sm" data-act="ktudo">${S.tudo ? 'Esconder' : 'Mostrar'} outras tarefas (${fora.length})</button>` : ''],
    ['fila', 'Na fila', 'Programado, vai subir sozinho', nova.length + fila.length, [...nova.map(t => cT(t, `<span class="row">${chip('ac', 'Subindo agora')}</span>`)), ...dias(fila, x => cP(x, x.semFb ? `<span class="row">${chip('am', 'Só no Instagram')}</span>` : ''))], 'A fila está vazia.'],
    ['nao', 'Não subiu', 'Precisa de alguém', presa.length + nao.length, [...presa.map(t => cT(t, ruim(motivo[t.id] || 'Foi para "subir conteúdo", mas nenhum post entrou na fila.'), 'er')), ...nao.map(x => cP(x, ruim(porque(x)), 'er'))], 'Nada parado. Tudo certo por aqui.'],
    ['foi', 'Postado', { 1: 'Hoje', 7: 'Últimos 7 dias', 30: 'Últimos 30 dias' }[S.per || 7], foi.length, dias(foi, x => cP(x)), 'Nenhum post no período.']];
  const sx = $('.kb', g)?.scrollLeft || 0, sy = Object.fromEntries([...g.querySelectorAll('.kc')].map(c => [c.dataset.g, $('div', c).scrollTop]));
  g.innerHTML = `<div class="kb">${cols.map(([k, n, sub, q, c, vz, fim = '']) => { const m = S.mais[k]; return `<section class="kc k-${k}" data-g="${k}"><h2>${n}<span>${q}</span></h2><small>${sub}</small><div>${(m ? c : c.slice(0, CABE)).join('') || `<p class="s">${esc(vz)}</p>`}${c.length > CABE ? `<button class="btn sm" data-act="kmais" data-m="${k}">${m ? 'Mostrar menos' : `Ver mais ${c.length - CABE}`}</button>` : ''}${fim}</div></section>`; }).join('')}</div>`;
  $('.kb', g).scrollLeft = sx; g.querySelectorAll('.kc').forEach(c => $('div', c).scrollTop = sy[c.dataset.g] || 0);
};
T.act.kmais = b => { S.mais[b.dataset.m] = !S.mais[b.dataset.m]; paintK(); }; T.act.ktudo = () => { S.tudo = !S.tudo; paintK(); }; T.act.kq = e => { kq = e.value; paintK(); }; T.act.kset = e => { S[e.dataset.k] = e.value; paintK(); };
T.act.task = b => { const t = tasks[b.dataset.id], c = achaCli(t.name), pr = t.status === SUB && !comPost.has(t.id) && t.id in motivo; T.drawer(`<h2>${esc(t.name)}</h2><div class="row" style="margin:12px 0 16px">${pr ? chip('er', 'Não subiu') : chip('ac', up(t.status))}${chip('', tipoT(t.name))}${c ? chip('', c) : ''}</div>${pr ? `<div class="note">${esc(motivo[t.id] || 'Foi para "subir conteúdo", mas nenhum post entrou na fila.')}</div><p class="s" style="margin:12px 0">Depois de corrigir na tarefa, peça para a Íbis tentar de novo.</p>` : ''}<div class="row">${pr ? `<button class="btn sm pri" data-act="krepro" data-id="${esc(t.id)}">Tentar de novo</button>` : ''}${/^https:/.test(t.url) ? `<a class="btn sm" target="_blank" rel="noopener" href="${T.url(t.url)}">Abrir no ClickUp</a>` : ''}<button class="btn sm" data-act="ktxt" data-id="${esc(t.id)}">Perguntar à Íbis</button></div>${pr ? '' : `<label style="margin:20px 0">Mudar etapa<select data-chg="kmv" data-id="${esc(t.id)}">${T.opt([...APR, SUB].map(x => [x, x === SUB ? 'Aprovado, pode subir' : up(x)]), t.status)}</select></label>`}`); };
T.act.krepro = b => T.askIbis(`Reprocessa a task ${b.dataset.id} (${tasks[b.dataset.id].name}).`);
T.act.ktxt = b => T.askIbis(`Me dá um resumo da task ${b.dataset.id} (${tasks[b.dataset.id].name}) e diz se falta alguma coisa.`);
T.act.kmv = async e => { const id = e.dataset.id, ok = await mover(id, e.value); if (ok) T.act.closeAll(); else if (e.isConnected) e.value = tasks[id].status; };
const moveG = (id, k) => { const t = tasks[id]; if (!t) return; if (k === 'fila') return t.status === SUB ? T.toast('Essa tarefa já foi enviada. Abra o cartão para tentar de novo.') : mover(id, SUB); if (k !== 'aprov') return T.toast('Essa coluna se atualiza sozinha.'); if (APR.includes(t.status)) return; T.dlg(`<form data-form="kmg"><h2>Voltar para aprovação?</h2><p>${esc(t.name)}</p><input type="hidden" name="id" value="${esc(id)}"><label>Etapa<select name="st">${T.opt(APR.map(x => [x, up(x)]))}</select></label><div class="end"><button type="button" class="btn" data-act="dlgNo">Cancelar</button><button class="btn pri">Voltar para aprovação</button></div></form>`); };
T.form.kmg = d => { T.dlgClose(); mover(d.id, d.st, true); };
const mover = async (id, st, certo) => {
  const t = tasks[id]; if (!t || t.status === st) return false; const sobe = st === SUB, tp = tipoT(t.name);
  if (!certo && !await T.ask({ t: sobe ? 'Aprovar e subir?' : `Mover para "${up(st)}"?`, p: t.name, yes: sobe ? 'Pode subir' : 'Mover', warn: sobe ? (tp === 'Cronograma' ? 'A Íbis vai ler o PDF da tarefa e programar os posts.' : tp === 'Demanda' ? 'Isso dispara a automação de postagem.' : 'Isso pode publicar na hora no Instagram e no Facebook do cliente.') : '' })) return false;
  const old = t; tasks[id] = { ...t, status: st, date_updated: String(Date.now()) }; delete motivo[id]; paintK(); if (T.src === 'demo') { T.toast('Movido só neste exemplo.'); return true; }
  try { const r = await T.call('ClickUp', 'clickup_update_task', { task_id: id, workspace_id: WS, status: st }); if (r.error) throw { message: typeof r.error === 'string' ? r.error : 'o ClickUp recusou' }; T.drop('ktar'); T.toast(sobe ? 'Enviado para a Íbis. Atualize em alguns minutos.' : 'Tarefa em ' + up(st) + '.'); return true; }
  catch (e) { tasks[id] = old; paintK(); T.toast(T.errTxt(e, 'ClickUp') + ' A lista pode não ter essa etapa.'); return false; }
};
T.routes['ibis-kanban'] = el => {
  el.innerHTML = T.head('Kanban', 'O caminho de cada post, da aprovação até o ar.', '<button class="btn" data-act="refresh">Atualizar</button>') + `<div id="dn"></div><div class="flt"><select id="kc" aria-label="Cliente" data-chg="kset" data-k="cli">${T.opt(S.cli ? [S.cli] : [], S.cli, 'Todos os clientes')}</select><select aria-label="Período" data-chg="kset" data-k="per">${T.opt([['1', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias']], String(S.per || 7))}</select><input type="search" aria-label="Buscar" placeholder="Buscar" data-inp="kq" value="${esc(kq)}"></div><div id="kb"></div>`;
  T.load($('#kb', el), 'os posts', 'n8n', async () => {
    await T.ready; const h = T.hoje(), m = h.slice(0, 7), tk = buscaT().then(l => { kerr = ''; return l; }, e => { kerr = 'Não consegui ler as aprovações. ' + T.errTxt(e, 'ClickUp'); return []; });
    const [p, l, c] = await Promise.all([T.meses([T.addD(h, -30).slice(0, 7), m, T.addM(m, 1)]), tk, T.clientes()]); kposts = p; kcs = c.map(x => x.cliente); tasks = {}; motivo = {}; l.forEach(t => tasks[t.id] = t); comPost = new Set(p.map(x => x.task)); await investiga().catch(e => console.warn(e)); }, () => {
    $('#dn', el).innerHTML = T.demoNote(); $('#kc', el).innerHTML = T.opt([...new Set([...kcs, ...(S.cli ? [S.cli] : [])])], S.cli, 'Todos os clientes'); paintK(); });
};
T.on('app', () => { if (/^#ibis-cal/.test(location.hash) && !$('#dlg').open && $('#calg .cal, #calg .sm7, #calg .pn')) paintCal(); });
}
