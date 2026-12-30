{
const T = window.T = { routes: {}, act: {}, form: {}, state: {}, src: 'wait', db: null };
const IC = {
  menu:'M4 7h16M4 12h16M4 17h16', home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z', chat:'M4 5h16v11H9l-5 4z', cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', kan:'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',
  sau:'M3 12h4l2.5-7 5 14 2.5-7h4',
  cro:'M9 6h11M9 12h11M9 18h7M3.5 6l1 1 2-2M3.5 12l1 1 2-2M4 18h1.5',
  rep:'M5 20V10M12 20V4M19 20v-7', cmp:'M8 4v16M16 4v16M4 8h4M16 14h4', meta:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8z', time:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', cli:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M18 15c3 .5 4 3 4 6',
  alert:'M12 4l9 16H3zM12 10v4M12 17v.1', nfc:'M6 8c2 2 2 6 0 8M10 6c3 3 3 9 0 12M14 4c4 4 4 12 0 16', card:'M3 6h18v12H3zM3 10h18', loja:'M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6', adm:'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  x:'M6 6l12 12M18 6L6 18', send:'M4 12l16-8-6 16-3-7z', l:'M15 5l-7 7 7 7', r:'M9 5l7 7-7 7', plus:'M12 5v14M5 12h14', ok:'M5 13l4 4L19 7', phone:'M6 3h4l2 5-3 2c1 2 3 4 5 5l2-3 5 2v4c0 1-1 2-2 2C10 20 4 14 4 5c0-1 1-2 2-2z', mail:'M3 6h18v12H3zM3 7l9 7 9-7', share:'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8', save:'M12 4v11M7 11l5 5 5-5M5 20h14', pin:'M12 21c5-6 7-9 7-12a7 7 0 10-14 0c0 3 2 6 7 12zM12 7a2 2 0 100 4 2 2 0 000-4z', wa:'M4 20l1.5-4A8 8 0 1112 20a8 8 0 01-4-1zM9 9c0 3 3 6 6 6'
};
T.ic = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n] || ''}"/></svg>`;
T.$ = (s, e = document) => e.querySelector(s);
const esc = T.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
T.url = u => /^https:\/\//.test(u || '') ? esc(u) : '#';
T.n = (v, d = 0) => v == null || isNaN(v) ? 'sem dado' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
T.rs = v => v == null || isNaN(v) ? 'sem dado' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
T.pct = v => v == null || isNaN(v) ? 'sem dado' : T.n(v, 2) + '%';
T.norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
T.slug = s => T.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
T.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
T.wait = ms => new Promise(r => setTimeout(r, ms));

/* Datas sempre no horário de Brasília (UTC-3, sem horário de verão). */
const p2 = n => String(n).padStart(2, '0');
T.p2 = p2;
T.MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
T.DS = ['dom','seg','ter','qua','qui','sex','sáb'];
const bz = d => new Date(+new Date(d) - 108e5);
T.dk = d => { const b = bz(d); return `${b.getUTCFullYear()}-${p2(b.getUTCMonth() + 1)}-${p2(b.getUTCDate())}`; };
T.hm = d => { const b = bz(d); return `${p2(b.getUTCHours())}:${p2(b.getUTCMinutes())}`; };
T.hoje = () => T.dk(Date.now());
T.fromKey = (k, h = '00:00') => new Date(`${k}T${h}:00-03:00`);
T.addD = (k, n) => T.dk(+T.fromKey(k, '12:00') + n * 864e5);
T.wd = k => new Date(k + 'T12:00:00Z').getUTCDay();
T.br = k => k ? k.slice(0, 10).split('-').reverse().join('/') : '';
T.brs = k => k ? `${k.slice(8, 10)}/${k.slice(5, 7)}` : '';
T.when = d => `${T.brs(T.dk(d))} às ${T.hm(d)}`;

/* Guarda local simples */
T.ls = { get(k, d) { try { const v = localStorage.getItem('thoth.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('thoth.' + k, JSON.stringify(v)); } catch {} } };

let tt;
T.toast = m => { const e = T.$('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 4200); };

/* Diálogo e gaveta */
const dlg = T.$('#dlg'); let dlgDone = null;
T.dlg = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); };
T.dlgClose = v => { const f = dlgDone; dlgDone = null; if (dlg.open) dlg.close(); f && f(v); };
dlg.addEventListener('close', () => { const f = dlgDone; dlgDone = null; f && f(false); });
T.ask = ({ t, p, yes = 'Confirmar', no = 'Cancelar', warn }) => new Promise(r => {
  T.dlg(`<h2>${esc(t)}</h2><p style="margin:10px 0 18px">${esc(p)}</p>${warn ? `<div class="note er">${esc(warn)}</div>` : ''}<div class="end"><button class="btn" data-act="dlgNo">${esc(no)}</button><button class="btn pri" data-act="dlgYes">${esc(yes)}</button></div>`);
  dlgDone = r;
});
T.act.dlgNo = () => T.dlgClose(false); T.act.dlgYes = () => T.dlgClose(true);
const drawer = T.$('#drawer'), scrim = T.$('#scrim'); let back = null;
T.drawer = html => { back = document.activeElement; drawer.innerHTML = `<div class="row" style="justify-content:flex-end;margin:-8px -8px 0 0"><button class="ico" data-act="closeAll" aria-label="Fechar detalhes">${T.ic('x')}</button></div>` + html; drawer.hidden = scrim.hidden = false; drawer.scrollTop = 0; T.$('button', drawer).focus(); };
T.act.closeAll = () => { const was = !drawer.hidden; drawer.hidden = scrim.hidden = true; T.$('#nav').classList.remove('on'); T.$('#burger').setAttribute('aria-expanded', 'false'); if (was && back?.isConnected) back.focus(); };
T.act.menu = () => { const on = T.$('#nav').classList.toggle('on'); scrim.hidden = !on; T.$('#burger').setAttribute('aria-expanded', on); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.open) T.act.closeAll(); });

/* Ações delegadas */
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = T.act[b.dataset.act]; if (f) { if (b.tagName !== 'INPUT') e.preventDefault(); f(b, e); } });
document.addEventListener('submit', e => { const f = T.form[e.target.dataset.form]; if (f) { e.preventDefault(); f(Object.fromEntries(new FormData(e.target)), e.target); } });
document.addEventListener('change', e => { const f = T.act[e.target.dataset?.chg]; if (f) f(e.target, e); });
document.addEventListener('input', e => { const f = T.act[e.target.dataset?.inp]; if (f) f(e.target, e); });

/* Conectores */
const say = { needs_reauth:'A conexão com {s} expirou. Entre de novo em Configurações, Conectores, no Claude.', server_not_connected:'O conector {s} não está ligado na sua conta do Claude.', server_not_found:'O conector {s} não está ligado na sua conta do Claude.', selection_required:'Escolha no Claude qual conexão de {s} usar.', server_unavailable:'O {s} não respondeu agora.', blocked_by_policy:'A política da organização bloqueou esta ação no {s}.', approval_required:'Esta ação no {s} precisa ser liberada por você no Claude.', consent_required:'Libere o acesso ao {s} para esta página.', rate_limited:'Muitas consultas seguidas ao {s}. Espere um minuto.', response_too_large:'A resposta do {s} veio grande demais.', cancelled:'A chamada foi cancelada.', not_granted:'Esta página não tem acesso ao {s} nesta visualização.' };
/* No app próprio as conexões ficam no servidor, não na conta do Claude de cada pessoa */
const casaTx = { needs_reauth: 'A chave do {s} venceu. Quem administra o app precisa trocar no servidor.', server_not_connected: 'O {s} não está ligado no servidor do app.', server_unavailable: say.server_unavailable, rate_limited: say.rate_limited, response_too_large: say.response_too_large, cancelled: say.cancelled };
T.errTxt = (e, s) => e?.txt || ((T.casa ? casaTx : say)[e?.code] || `O {s} respondeu com erro: ${String(e?.message || e || 'sem detalhe').slice(0, 180)}`).replace('{s}', s);
let mcp = null;
/* Situação de cada conexão, mostrada no rodapé do menu */
const con = T.con = { n8n: 'wait', ClickUp: 'wait' }, FORA = ['needs_reauth', 'server_not_connected', 'server_not_found', 'selection_required', 'server_unavailable', 'blocked_by_policy', 'consent_required', 'not_granted'];
const CN = { ok: ['ok', 'conectado'], er: ['er', 'sem conexão'], wait: ['', 'conferindo'], demo: ['', 'dados de exemplo'], am: ['am', 'demorando'] };
T.cons = () => [['n8n', con.n8n], ['ClickUp', con.ClickUp], ['Banco do app', { ok: 'ok', err: 'er', none: 'er', slow: 'am' }[T.dbState] || 'wait']].map(([n, k]) => { const [c, t] = CN[T.src === 'demo' ? 'demo' : k]; return { n, c, t }; });
T.conPaint = () => { const e = T.$('#cons'); if (e) e.innerHTML = T.cons().map(x => `<li><span class="pt ${x.c}"></span>${x.n}<span class="sr">: ${x.t}</span></li>`).join(''); T.onCon?.(); };
const marca = (s, k) => { if (con[s] !== k) { con[s] = k; T.conPaint(); } };
T.call = async (server, tool, input) => {
  if (!mcp) throw { code: 'not_granted' };
  let r;
  const f = e => { if (FORA.includes(e?.code)) marca(server, 'er'); throw e; };
  try { r = await mcp.callTool(server, tool, input); }
  catch (e) {
    if (!(e?.retryable && /^(get_|search_|clickup_filter)/.test(tool))) f(e);
    await T.wait(Math.min(e.retryAfterMs || 1200, 8000)); r = await mcp.callTool(server, tool, input).catch(f);
  }
  marca(server, 'ok');
  if (r?.payload && typeof r.payload === 'object') return r.payload;
  const tx = (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  try { return JSON.parse(tx); } catch { throw { code: 'tool_error', message: tx || 'resposta vazia' }; }
};
const PID = 'Zt7dEtZ9JZjqpowg';
T.rows = async (id, { filters, sortBy, max = 1000 } = {}) => {
  const out = [];
  for (let skip = 0; skip < max; skip += 100) {
    const i = { dataTableId: id, projectId: PID, limit: 100, skip };
    if (sortBy) i.sortBy = sortBy; if (filters) i.filter = { type: 'and', filters };
    const r = await T.call('n8n', 'get_data_table_rows', i);
    if (!Array.isArray(r.rows)) throw { code: 'tool_error', message: r.error || 'tabela sem linhas' };
    out.push(...r.rows); if (r.rows.length < 100) break;
  }
  return out;
};
/* Cache por chave, com demonstração quando não há conector */
const cache = {};
T.get = (key, live, demo, fresh) => {
  if (fresh) delete cache[key];
  if (!cache[key]) cache[key] = T.ready.then(() => T.src === 'demo' ? demo() : live()).catch(e => { delete cache[key]; throw e; });
  return cache[key];
};
T.drop = p => { for (const k in cache) if (k.startsWith(p)) delete cache[k]; };
let go; T.ready = new Promise(r => go = r);
T.useDemo = () => { if (T.src !== 'wait' || T.casa) return; /* no app próprio nunca entram dados de exemplo */ T.src = 'demo'; go(); T.render(); };
T.act.useDemo = T.useDemo;
T.act.reload = () => { T.drop(''); T.render(); };
T.boot = async () => {
  const cl = window.claude;
  if (!cl?.use) { T.useDemo(); T.dbReady(null); return; }
  cl.use('mcp').then(m => { if (m) { mcp = m; const was = T.src; T.src = 'live'; if (was === 'demo') { T.drop(''); T.render(); T.toast('Conectado. Mostrando os dados reais.'); } go(); } else T.useDemo(); }, T.useDemo);
  T.ready.then(() => { if (T.src === 'live') setTimeout(() => T.aprov?.().catch(() => {}), 1500); });
  cl.use('db').then(d => T.dbReady(d), () => T.dbReady(null));
  cl.use('downloads').then(d => T.dl = d, () => {});
  cl.use('assets').then(a => T.assets = a, () => {});
};
T.demoNote = () => T.src === 'demo' ? `<div class="note">Dados de exemplo. Abra pelo Claude com os conectores n8n e ClickUp ligados para ver os reais.</div>` : '';
T.loading = (el, what) => { el.innerHTML = `<div class="empty"><p>Buscando ${esc(what)}…</p></div>`; setTimeout(() => { if (T.src === 'wait' && el.isConnected && !T.$('[data-act=useDemo],[data-act=denovo]', el)) el.innerHTML = `<div class="empty"><p>A conexão com seus sistemas está demorando.</p>${T.casa ? '<button class="btn" data-act="denovo">Tentar de novo</button>' : '<button class="btn" data-act="useDemo">Ver com dados de exemplo</button>'}</div>`; }, 9000); };
T.fail = (el, e, s) => { console.warn(e); el.innerHTML = `<div class="empty"><p>${esc(e?.code || e?.message ? T.errTxt(e, s) : 'Não deu para carregar.')}</p><button class="btn" data-act="reload">Tentar de novo</button></div>`; };
/* Carrega e pinta em um elemento; ignora resposta velha */
T.load = async (el, what, s, prom, paint) => {
  const k = el._k = {}; T.loading(el, what);
  try { const v = await prom(); if (el._k === k && el.isConnected) paint(v); } catch (e) { if (el._k === k && el.isConnected) T.fail(el, e, s); }
};

/* Dados salvos: um documento por item, por coleção. Sem banco, ficam só nesta aba. */
const col = {}, subs = {};
T.coll = name => col[name] || (col[name] = {});
T.on = (name, f) => (subs[name] = subs[name] || []).push(f);
const fire = n => (subs[n] || []).forEach(f => f());
T.dbState = 'wait';
T.dbReady = d => {
  T.db = d; T.dbState = d ? 'load' : 'none'; T.conPaint();
  if (!d) { ['app', 'tcard', 'ses', 'cron'].forEach(fire); return; }
  const tm = setTimeout(() => { if (T.dbState === 'load') { T.dbState = 'slow'; T.conPaint(); T.toast('O banco está demorando. O que já estava salvo pode não aparecer ainda.'); } }, 10000);
  for (const n of ['app', 'tcard', 'ses', 'cron']) d.collection(n).onSnapshot(q => {
    const c = {}; q.docs.forEach(x => c[x.id] = x.data()); col[n] = c;
    if (!q.metadata.fromCache) { clearTimeout(tm); if (T.dbState !== 'ok') { T.dbState = 'ok'; T.conPaint(); } }
    fire(n);
  }, e => { clearTimeout(tm); T.dbState = 'err'; T.conPaint(); console.warn(e); });
};
const chain = {};
T.save = (name, id, data) => {
  const before = T.coll(name)[id];
  col[name] = { ...T.coll(name), [id]: data }; fire(name);
  if (!T.db) return Promise.resolve(false);
  const k = name + '/' + id, clean = JSON.parse(JSON.stringify(data));
  return chain[k] = (chain[k] || Promise.resolve()).catch(() => {}).then(() => T.db.doc(k).set(clean)).then(() => true, e => {
    if (before) col[name] = { ...col[name], [id]: before }; else { const c = { ...col[name] }; delete c[id]; col[name] = c; }
    fire(name); T.toast('Não salvou: ' + (e?.code === 'conflito' ? 'outra pessoa mudou este item agora. Confira a versão nova.' : e?.code === 'quota_exceeded' ? 'o banco está cheio.' : e?.code === 'invalid_argument' ? 'seu acesso aqui é só de leitura.' : 'sem conexão com o banco.')); return false;
  });
};
T.del = (name, id) => { const c = { ...T.coll(name) }, old = c[id]; delete c[id]; col[name] = c; fire(name); return T.db ? T.db.doc(name + '/' + id).delete().catch(() => { col[name] = { ...col[name], [id]: old }; fire(name); T.toast('Não deu para remover.'); }) : Promise.resolve(); };
T.savedTxt = () => T.db ? 'Salvo.' : 'Guardado só nesta aba, porque o banco não está disponível aqui.';

/* Arquivos */
T.file = async (filename, data, type = 'text/plain') => {
  if (!T.dl) { T.toast(T.casa ? 'O app ainda está abrindo. Tente de novo em instantes.' : 'Baixar arquivos só funciona com o app aberto no Claude.'); return; }
  try { await T.dl.save({ filename, data: data instanceof Blob ? data : new Blob([data], { type }) }); T.toast('Arquivo pronto: ' + filename); }
  catch (e) { if (e?.code !== 'cancelled') T.toast('O arquivo não foi baixado.'); }
};
T.copy = async (t, m = 'Copiado.') => { try { await navigator.clipboard.writeText(t); T.toast(m); } catch { T.dlg(`<h2>Copie o texto</h2><textarea rows="5" readonly style="margin:14px 0">${esc(t)}</textarea><div class="end"><button class="btn" data-act="dlgNo">Fechar</button></div>`); T.$('textarea', dlg).select(); } };
T.act.copy = b => T.copy(b.dataset.txt);

/* Navegação */
const NAV = [['', [['inicio', 'Início', 'home']]],
  ['Íbis', [['ibis-chat', 'Chat', 'chat'], ['ibis-calendario', 'Calendário', 'cal'], ['ibis-cronogramas', 'Cronogramas', 'cro'], ['ibis-kanban', 'Kanban', 'kan']]],
  ['Reportados', [['rep-relatorios', 'Relatórios', 'rep'], ['rep-comparar', 'Comparar', 'cmp'], ['rep-metas', 'Metas e alertas', 'meta'], ['rep-linha', 'Linha do tempo', 'time'], ['rep-clientes', 'Clientes', 'cli']]],
  ['T.Card', [['tcard-abertura', 'Abertura NFC e QR', 'nfc'], ['tcard-cartao', 'Cartão do vendedor', 'card'], ['tcard-loja', 'Página da loja', 'loja'], ['painel-inicio', 'Painel', 'adm']]]];
T.badge = {};
const parse = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'inicio'; const k = Object.keys(T.routes).filter(r => h === r || h.startsWith(r + '-')).sort((a, b) => b.length - a.length)[0]; return k ? [k, h.slice(k.length + 1)] : ['inicio', '']; };
T.nav = () => { const [k] = parse(); const cur = k.startsWith('painel') ? 'painel-inicio' : k === 'rep-ver' ? 'rep-relatorios' : k === 'aprovar' ? 'ibis-cronogramas' : k;
  T.$('#nav').innerHTML = NAV.map(([t, l]) => (t ? `<p>${t}</p>` : '') + l.map(([h, n, i]) => `<a href="#${h}" ${h === cur ? 'aria-current="page"' : ''}>${T.ic(i, 18)}${n}${T.badge[h] ? `<b>${T.badge[h]}</b>` : ''}</a>`).join('')).join('') + `<div class="nf"><a href="#solucoes" ${k === 'solucoes' ? 'aria-current="page"' : ''}>${T.ic('sau', 18)}Saúde do sistema</a>${T.conta?.() || ''}<ul id="cons" aria-label="Conexões"></ul></div>`; T.conPaint(); };
let last = null;
T.render = () => {
  const [k, a] = parse(), m = T.$('#main'), key = k + a, same = last === key;
  T.leave?.(); T.leave = T.monPaint = null; last = key; T.nav();
  T.routes[k](m, a);
  if (!same) { T.act.closeAll(); scrollTo(0, 0); }
};
T.go = h => { if (location.hash === '#' + h) T.render(); else location.hash = h; };
T.head = (t, p, right = '') => `<div class="hd"><div><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>${right ? `<div class="row">${right}</div>` : ''}</div>`;
T.opt = (list, v, all) => (all != null ? `<option value="">${esc(all)}</option>` : '') + list.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${esc(b)}</option>`; }).join('');
addEventListener('hashchange', () => { T.render(); T.$('#main').focus({ preventScroll: true }); });
T.$('#burger').innerHTML = T.ic('menu');
const A = T.A = { thoth: '2a28a6982aa99271d4ed29d728ee9aa5', demo: '4480e30e1f01b9d88f392d6b05103e48', marcus: 'cc5866b22a424da7ed714afe5f403b96', cidney: 'eda94513c5531a4d24dc013cd454ea9f', juliana: '4c14340a0584ac9fdefe3ea2b2674685', rafael: 'cb5eea04ba6c56273e31c6e938656030', patricia: '1c63fc9dbb935ceb0c5d1ed5f14fb933', suv: '6eea96b6b8d134ee3a3d2d28e810c20e', hatch: '2d7d8198606f148a61232e98f817e58f', coupe: '233a3073cdf4f867aa44e2dfa3d2e008', chave: 'ce2674563045605b987c900617bbf8d1', volante: '4b396d0ed556858f3e3be6a708e33163', preco: '7a95f4353ff041d8979853e26eba4ba4' };
T.img = id => id ? '/_blob/' + esc(A[id] || id) : '';
T.$('#logo').src = T.img('thoth');
}
