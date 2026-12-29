/* Liga o app ao servidor próprio (Cloudflare), no lugar das conexões do Claude. */
{
const { esc } = T;
T.casa = true;
const fora = () => { location.replace('/entrar' + (location.hash.length > 1 ? '?v=' + encodeURIComponent(location.hash.slice(1)) : '')); return new Promise(() => {}); };
/* Pedido ao servidor. Erros chegam com um texto pronto para mostrar em txt. */
const api = T.api = async (m, u, b, tipo) => {
  let r; try { r = await fetch(u, { method: m, credentials: 'same-origin', headers: b ? { 'content-type': tipo || 'application/json' } : {}, body: b ? (tipo ? b : JSON.stringify(b)) : undefined }); }
  catch { throw { code: 'server_unavailable', retryable: true, retryAfterMs: 1500, message: 'sem internet', txt: 'Sem conexão com a internet.' }; }
  const j = await r.json().catch(() => ({})); if (r.ok) return j;
  if (j.code === 'sessao') return fora(); if (j.code === 'trocar') { location.replace('/entrar'); return new Promise(() => {}); }
  const x = j.erro || 'o servidor não respondeu';
  throw { code: { desligado: 'server_not_connected', fora: 'server_unavailable', papel: 'invalid_argument', espere: 'rate_limited' }[j.code] || j.code || 'tool_error', retryable: j.code === 'fora', message: x, txt: x[0].toUpperCase() + x.slice(1) + (/[.?!]$/.test(x) ? '' : '.') };
};

/* ---------- dados salvos ---------- */
const D = { app: new Map(), tcard: new Map(), ses: new Map(), cron: new Map() }, ouve = {}; let desde = '', lendo = null, falhas = 0;
const foto = n => ({ docs: [...D[n]].filter(([, d]) => d.dados).map(([id, d]) => ({ id, data: () => d.dados })), metadata: { fromCache: false } });
const avisa = n => (ouve[n] || []).forEach(f => f[0](foto(n)));
const le = () => lendo = lendo || (async () => {
  const p = !desde, r = await api('GET', '/api/docs' + (desde ? '?desde=' + encodeURIComponent(desde) : '')), mud = new Set(p ? Object.keys(D) : []);
  for (const d of r.docs) { const a = D[d.col].get(d.id); if (!a || d.rev > a.rev) { D[d.col].set(d.id, { rev: d.rev, dados: d.dados }); mud.add(d.col); } }
  desde = r.agora; falhas = 0; mud.forEach(avisa);
})().finally(() => lendo = null);
const grava = async (k, dados) => {
  const [col, id] = k.split('/'), a = D[col].get(id), r = await api('POST', '/api/docs', { col, id, dados, rev: a?.rev || 0 });
  if (r.ok) { D[col].set(id, { rev: r.rev, dados }); setTimeout(() => avisa(col)); return; }
  D[col].set(id, { rev: r.rev, dados: r.dados }); setTimeout(() => avisa(col)); throw { code: 'conflito' };
};
const db = { collection: n => ({ onSnapshot: (f, e) => { (ouve[n] = ouve[n] || []).push([f, e]); if (desde) f(foto(n)); } }), doc: k => ({ set: d => grava(k, d), delete: () => grava(k, null) }) };
const puxa = () => { if (!document.hidden && desde) le().catch(() => { if (++falhas === 3) T.toast('Sem conexão com o banco. Tentando de novo.'); }); };
setInterval(puxa, 20000); document.addEventListener('visibilitychange', puxa);

/* ---------- o que o app espera encontrar ---------- */
const mcp = { callTool: async (s, t, i) => ({ payload: await api('POST', '/api/chama', { s, t, i }) }) };
const assets = { upload: b => api('POST', '/api/arte', b, b.type), /* O servidor nunca apaga imagens: a versão anterior do post ainda precisa delas */ delete: async () => {} };
const downloads = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } };
const eu = api('GET', '/api/eu').then(e => {
  if (e.trocar) { location.replace('/entrar'); return new Promise(() => {}); }
  /* O histórico do chat fica neste navegador: se entrou outra pessoa, começa limpo */
  if (T.ls.get('dono', '') !== e.id) { limpa(); T.ls.set('dono', e.id); if (T.state.ibis) Object.assign(T.state.ibis, { msgs: [], ses: '', draft: '' }); }
  T.eu = e; T.ls.set('quem', e.nome); if (T.state.ibis) T.state.ibis.quem = e.nome; T.nav(); T.chatPaint?.();
});
const limpa = () => Object.keys(localStorage).filter(k => k.startsWith('thoth.')).forEach(k => localStorage.removeItem(k));
eu.catch(e => { const m = T.$('#main'); m.innerHTML = `<div class="empty"><p>${esc(e.txt || 'O servidor não respondeu.')}</p><button class="btn" data-act="denovo">Tentar de novo</button></div>`; });
T.act.denovo = () => location.reload();
window.claude = { use: async n => { await eu.catch(() => new Promise(() => {})); if (n === 'db') { le().catch(() => ['app', 'tcard', 'ses', 'cron'].forEach(c => (ouve[c] || []).forEach(f => f[1]?.({ code: 'fora' })))); return db; } return { mcp, assets, downloads }[n] || null; } };

/* ---------- conta e equipe ---------- */
const PAP = { admin: 'Administra', aprova: 'Executa ações', consulta: 'Só consulta' };
T.conta = () => T.eu ? `<a href="#conta" ${location.hash === '#conta' ? 'aria-current="page"' : ''}>${T.ic('cli', 18)}${esc(T.eu.nome)}</a>` : '';
T.act.sairApp = async () => { await api('POST', '/api/sair', {}).catch(() => {}); limpa(); location.replace('/entrar'); };
T.act.copia = async b => { b.disabled = true; try { await T.file(`ultra-app-copia-${T.hoje()}.json`, JSON.stringify(await api('GET', '/api/copia')), 'application/json'); } catch (e) { T.toast(e.txt || 'Não deu para baixar.'); } b.disabled = false; };
let gente = [];
const pinta = el => T.load(el, 'a equipe', 'servidor', () => api('GET', '/api/equipe'), l => {
  gente = l; el.innerHTML = `<div class="lst">${l.map(p => `<button class="it" data-act="pessoa" data-id="${esc(p.id)}"><span class="t">${esc(p.nome)}<small>${esc(p.email)}</small></span><span class="chip ${!p.ativo ? '' : p.papel === 'consulta' ? '' : 'ac'}">${p.ativo ? PAP[p.papel] : 'Sem acesso'}</span></button>`).join('')}</div>`;
});
T.routes.conta = el => {
  el.innerHTML = T.head('Conta e equipe', 'Seu acesso e, para quem administra, o acesso das outras pessoas.', '<button class="btn" data-act="sairApp">Sair</button>') + `<section class="pn"><h2>${esc(T.eu?.nome || '')}</h2><p class="s" style="margin:6px 0 14px">${PAP[T.eu?.papel] || ''}</p><div class="row"><a class="btn sm" href="/entrar?senha=1">Trocar minha senha</a>${T.eu?.papel === 'admin' ? '<button class="btn sm" data-act="copia">Baixar cópia dos dados</button>' : ''}</div></section>${T.eu?.papel === 'admin' ? '<div class="hd" style="margin-top:28px"><div><h2 class="h1">Equipe</h2><p>Quem só consulta vê tudo, mas não muda nada. Quem executa ações move etapas, edita posts e pede mudanças para a Íbis.</p></div><button class="btn pri" data-act="pessoa">Adicionar pessoa</button></div><div id="eqp"></div>' : ''}`;
  const e = T.$('#eqp', el); if (e) pinta(e); else if (!T.eu) eu.then(() => T.render(), () => {});
};
T.act.pessoa = b => { const p = gente.find(x => x.id === b.dataset.id) || { papel: 'consulta', ativo: true };
  T.dlg(`<form data-form="pessoa"><h2>${p.id ? esc(p.nome) : 'Nova pessoa'}</h2><input type="hidden" name="id" value="${esc(p.id)}"><div class="fg"><label>Nome<input name="nome" required minlength="2" maxlength="60" value="${esc(p.nome)}"></label><label>E-mail<input type="email" name="email" required maxlength="200" value="${esc(p.email)}" ${p.id ? 'readonly' : ''}></label><label>Permissão<select name="papel">${T.opt(Object.entries(PAP), p.papel)}</select></label><label>Nome no cadastro da Íbis<input name="nome_ibis" maxlength="60" value="${esc(p.nome_ibis)}" placeholder="Só se for diferente"></label></div><p class="s">Para a Íbis executar um pedido, a pessoa também precisa estar no cadastro dela com permissão de aprovar.</p>${p.id ? `<label class="ck"><input type="checkbox" name="ativo" ${p.ativo ? 'checked' : ''}><span>Pode entrar no app</span></label>` : ''}<p class="err" role="alert"></p><div class="end">${p.id ? `<button type="button" class="btn" data-act="novasenha" data-id="${esc(p.id)}">Gerar nova senha</button><span class="sp"></span>` : ''}<button type="button" class="btn" data-act="dlgNo">Cancelar</button><button class="btn pri">Salvar</button></div></form>`); };
const mostra = (s, n) => T.dlg(`<h2>Senha provisória</h2><p style="margin:12px 0">Envie para ${esc(n)}. Ela aparece só agora, e o app pede uma nova no primeiro acesso.</p><input readonly aria-label="Senha provisória" value="${esc(s)}" style="font-family:monospace"><div class="end" style="margin-top:16px"><button class="btn" data-act="dlgNo">Fechar</button><button class="btn pri" data-act="copy" data-txt="${esc(s)}">Copiar</button></div>`);
T.form.pessoa = async (d, f) => { const bt = T.$('.btn.pri', f); bt.disabled = true; try { const r = await api('POST', '/api/equipe', { ...d, id: d.id || undefined, ativo: d.id ? !!d.ativo : true }); if (r.senha) mostra(r.senha, d.nome); else { T.dlgClose(); T.toast('Salvo.'); } const e = T.$('#eqp'); if (e) pinta(e); } catch (e) { T.$('.err', f).textContent = e.txt || 'Não salvou.'; bt.disabled = false; } };
T.act.novasenha = async b => { const p = gente.find(x => x.id === b.dataset.id); T.dlgClose(); if (!await T.ask({ t: `Gerar nova senha para ${p.nome}?`, p: 'A senha atual para de funcionar na hora.', yes: 'Gerar' })) return; try { mostra((await api('POST', '/api/equipe/senha', { id: p.id })).senha, p.nome); } catch (e) { T.toast(e.txt || 'Não deu para gerar.'); } };

/* ---------- link do cliente ---------- */
const janela = (c, cli, mes, l) => { const u = l && `${location.origin}/aprovar/${l.token}`, at = `data-c="${esc(c)}" data-cli="${esc(cli)}" data-mes="${esc(mes)}"`;
  T.dlg(`<h2>Link do cliente</h2>${l ? `<p style="margin:12px 0">${esc(cli)} aprova os posts por este endereço, sem precisar de login. Quem tiver o link consegue responder.</p><input readonly aria-label="Link do cliente" value="${esc(u)}"><p class="s" style="margin-top:8px">Vale até ${T.br(T.dk(l.vence_em))}.</p><div class="end" style="margin-top:16px"><button class="btn bad" data-act="lkfim" ${at}>Cancelar link</button><span class="sp"></span><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Abrir</a><button class="btn pri" data-act="copy" data-txt="${esc(u)}">Copiar</button></div>` : `<p style="margin:12px 0 18px">O app cria um endereço só para ${esc(cli)}, válido por 45 dias. Nada é enviado: você copia e manda quando quiser.</p><div class="end"><button class="btn" data-act="dlgNo">Voltar</button><button class="btn pri" data-act="lknovo" ${at}>Criar link</button></div>`}`); };
T.act.crlink = async b => { const { c, cli, mes } = b.dataset; try { janela(c, cli, mes, (await api('GET', '/api/link?c=' + c)).link); } catch (e) { T.toast(e.txt || 'Não deu para buscar o link.'); } };
T.act.lknovo = async b => { b.disabled = true; const { c, cli, mes } = b.dataset; try { janela(c, cli, mes, (await api('POST', '/api/link', { c, cliente: cli, mes })).link); } catch (e) { b.disabled = false; T.toast(e.txt || 'Não deu para criar o link.'); } };
T.act.lkfim = async b => { const { c, cli } = b.dataset; T.dlgClose(); if (!await T.ask({ t: 'Cancelar o link?', p: `${cli} não consegue mais abrir a página. O que já foi respondido continua salvo.`, yes: 'Cancelar link', no: 'Voltar' })) return; try { await api('POST', '/api/link', { c, cancelar: true }); T.toast('Link cancelado.'); } catch (e) { T.toast(e.txt || 'Não deu para cancelar.'); } };
}
