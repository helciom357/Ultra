{
const { $, esc, ic } = T;
const WS = '9013058853';
/* Etapas do material fixo. cu: situações do ClickUp que caem na etapa (a primeira é usada ao mover) */
const ET = [
  { n: 'Briefing', cu: ['para fazer', 'to do'] },
  { n: 'Produção', cu: ['em progresso', 'liberado para produção', 'vídeo pronto'] },
  { n: 'Aprovação interna', cu: ['aprovação interna'] },
  { n: 'Aprovação do cliente', cu: ['aprovação cliente'] },
  { n: 'Ajustes', cu: ['aguardando alteração'] },
  { n: 'Subir conteúdo', cu: ['subir conteúdo', 'aprovado'] }
], FIM = ['conteúdo programado', 'conteúdo postado', 'complete'], PRONTO = 6, PARADO = 5;
const etapa = s => FIM.includes(s) ? PRONTO : ET.findIndex(e => e.cu.includes(s));
const S = { mes: '', et: null, imp: null, ed: null, quem: T.ls.get('cliquem', ''), aj: '', txt: '' };
const pl = (n, u, v) => `${n} ${n === 1 ? u : v}`;
const mesN = k => { const m = T.MES[+k.slice(5) - 1]; return `${m[0].toUpperCase()}${m.slice(1)} de ${k.slice(0, 4)}`; };
const dias = t => Math.floor((Date.now() - +t.date_updated) / 864e5);

/* ---------- leitura das tarefas ---------- */
/* Mês do cronograma pelo nome da tarefa. Sem ano no nome, vale o ano mais perto da última mudança. */
const mesDe = t => { const n = T.norm(t.name), i = T.MES.findIndex(m => n.includes(T.norm(m))); if (i < 0) return ''; const y = n.match(/\b20\d\d\b/), d = new Date(+t.date_updated || Date.now()), p = a => Math.abs(Date.UTC(a, i, 1) - d); const a = y ? +y[0] : [-1, 0, 1].map(x => d.getUTCFullYear() + x).sort((a, b) => p(a) - p(b))[0]; return `${a}-${T.p2(i + 1)}`; };
const dist = (a, b) => { if (Math.abs(a.length - b.length) > 1) return 9; let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
/* Cliente pelo nome da tarefa, aceitando espaço trocado e uma letra errada */
const palavras = s => T.norm(s).split(/[^a-z0-9]+/).filter(Boolean);
const igual = (a, b) => a === b || (a.length > 5 && b.length > 5 && dist(a, b) < 2);
const achar = (nome, cs) => { const w = palavras(nome), j = w.join(''); return cs.find(c => palavras(c).join('').length > 3 && j.includes(palavras(c).join(''))) || cs.find(c => palavras(c).every(p => w.some(x => igual(x, p)))) || cs.find(c => palavras(c).some(p => p.length > 1 && w.some(x => igual(x, p)) && cs.filter(k => palavras(k).some(q => igual(q, p))).length === 1)) || ''; };
const demo = () => { const h = T.hoje(), m = T.addD(h.slice(0, 7) + '-28', 7).slice(0, 7), nm = T.MES[+m.slice(5) - 1] + ' ' + m.slice(0, 4); return [['Loja Aurora', 'aprovação cliente', 2], ['Clínica Vale', 'em progresso', 1], ['Auto Center Sul', 'aprovação interna', 7]].map(([c, status, d], i) => ({ id: 'cdemo' + i, name: `Planejamento ${c} - ${nm}`, status, url: '', date_updated: String(Date.now() - d * 864e5) })); };
const busca = () => T.get('cron', async () => {
  const out = [], lim = Date.now() - 75 * 864e5;
  for (let p = 0, i = 0; p != null && i < 6; i++) {
    const r = await T.call('ClickUp', 'clickup_filter_tasks', { workspace_id: WS, statuses: [...ET.flatMap(e => e.cu), ...FIM], subtasks: false, include_closed: false, fields: ['status', 'date_updated'], order_by: 'updated', page: p });
    if (!r.tasks) throw { message: 'resposta sem tarefas' };
    out.push(...r.tasks); p = r.has_more && +r.tasks.at(-1)?.date_updated > lim ? r.next_page : null;
  }
  return out.filter(t => /cronograma|planejamento/i.test(t.name));
}, demo);
let L = [], C = [];
const carrega = async () => {
  const [t, c] = await Promise.all([busca(), T.clientes().catch(() => [])]);
  C = [...new Set(c.filter(x => x.ativo !== false).map(x => x.cliente))];
  L = t.map(x => ({ ...x, mes: mesDe(x), cli: achar(x.name, C), et: etapa(x.status) })).filter(x => x.et >= 0);
  if (!S.mes) { const h = T.hoje(), prox = T.addD(h.slice(0, 7) + '-28', 7).slice(0, 7); S.mes = +h.slice(8) > 10 && L.some(x => x.mes === prox) ? prox : h.slice(0, 7); }
};

/* ---------- posts do cronograma ---------- */
/* No exemplo nada é gravado no banco */
let loc = null;
const DEMO = () => { const m = demo()[0], k = mesDe(m), p = (n, tipo, d, hora, leg, a, st, com = []) => ({ c: 'cdemo0', n, tipo, data: `${k}-${d}`, hora, leg, artes: a.map(([id, r]) => ({ id: T.A[id], r })), video: '', st, com });
  return { 'cdemo0-p1': p(1, 'Feed + Story', '05', '12:00', 'Três cuidados antes da primeira revisão.\n\nSalve este post para consultar depois.', [['suv', 'Feed'], ['chave', 'Story']], 'ok'), 'cdemo0-p2': p(2, 'Feed + Story', '09', '15:00', 'Conheça o modelo que acabou de chegar na loja.', [['hatch', 'Feed']], 'aj', [{ q: 'Cliente', p: 'cliente', t: 'Trocar a foto pela versão branca.', em: new Date().toISOString() }]), 'cdemo0-p3': p(3, 'Feed', '14', '12:00', 'Horário especial nesta semana. Venha tomar um café com a gente.', [['coupe', 'Feed']], 'pend') }; };
const banco = () => T.src === 'demo' ? (loc = loc || DEMO()) : T.coll('cron');
const grava = (id, d) => { if (T.src === 'demo') { banco(); loc = { ...loc, [id]: d }; re(); return Promise.resolve(true); } return T.save('cron', id, d); };
const apaga = id => { if (T.src === 'demo') { loc = { ...loc }; delete loc[id]; re(); } else return T.del('cron', id); };
const posts = c => Object.entries(banco()).filter(([, p]) => p.c === c && p.n).map(([id, p]) => ({ id, ...p, artes: p.artes || [], com: p.com || [] })).sort((a, b) => a.n - b.n);
const ST = { pend: ['Aguardando', ''], ok: ['Aprovado', 'ok'], aj: ['Pediu ajuste', 'er'], feito: ['Ajuste feito', 'ac'] };
const chip = s => `<span class="chip ${ST[s][1]}">${ST[s][0]}</span>`;
const conta = l => ({ t: l.length, ok: l.filter(p => p.st === 'ok').length, aj: l.filter(p => p.st === 'aj').length });
const quando = p => p.data ? `${T.DSL[T.wd(p.data)]}, ${T.brs(p.data)}${p.hora ? ` às ${T.hc(p.hora)}` : ''}` : 'Sem data';
const src = id => /^blob:/.test(id) ? esc(id) : T.img(id);
const arte = (p, g) => p.artes.length ? `<div class="arts ${g ? 'gr' : ''}">${p.artes.map(a => `<figure><img src="${src(a.id)}" alt="${esc(a.r || 'Arte')} do post ${p.n}" loading="lazy">${g && a.r ? `<figcaption>${esc(a.r)}</figcaption>` : ''}</figure>`).join('')}</div>` : '<div class="arts vz">Sem arte</div>';
const vid = p => /^https:\/\//.test(p.video || '') ? `<a class="btn sm" target="_blank" rel="noopener" href="${T.url(p.video)}">Assistir ao vídeo</a>` : '';
const coms = p => p.com.length ? `<ul class="coms">${p.com.map(c => `<li class="${c.p}"><b>${esc(c.q)}</b><small>${T.when(c.em)}</small><p>${esc(c.t)}</p></li>`).join('')}</ul>` : '';

/* ---------- lista de todos os clientes ---------- */
const trilha = i => `<ol class="tri" aria-hidden="true">${ET.map((e, j) => `<li class="${i > j ? 'ft' : i === j ? 'at' : ''}"></li>`).join('')}</ol>`;
const parado = t => t.et < PRONTO && dias(t) >= PARADO;
const desde = t => { const d = dias(t); return d < 1 ? 'Mudou hoje' : `Sem mudança há ${pl(d, 'dia', 'dias')}`; };
const linha = t => { const k = conta(posts(t.id)); return `<a class="cr" href="#ibis-cronogramas-${esc(t.id)}"><span class="cn"><b>${esc(t.cli || t.name)}</b>${t.cli ? `<small>${esc(t.name)}</small>` : ''}</span>${trilha(t.et)}<span class="ce"><span class="chip ${t.et === PRONTO ? 'ok' : t.et === 4 ? 'er' : 'ac'}">${t.et === PRONTO ? 'Programado' : ET[t.et].n}</span><small class="${parado(t) ? 'wa' : ''}">${k.t ? `${k.ok} de ${k.t} posts aprovados${k.aj ? `, ${pl(k.aj, 'ajuste', 'ajustes')}` : ''}` : t.et === PRONTO ? 'Finalizado' : desde(t)}</small></span></a>`; };
const pintaL = () => {
  const b = $('#cr'); if (!b) return;
  const l = L.filter(t => t.mes === S.mes).sort((a, b) => a.et - b.et || a.cli.localeCompare(b.cli)), v = S.et == null ? l : l.filter(t => t.et === S.et);
  const sem = C.filter(c => !l.some(t => t.cli === c)), out = S.et == null ? L.filter(t => !t.mes && t.et < PRONTO) : [], pr = l.filter(parado).length, atras = L.filter(t => t.mes && t.mes < S.mes && t.et < PRONTO);
  $('#cm').textContent = mesN(S.mes);
  b.innerHTML = `<div class="ets" role="group" aria-label="Filtrar por etapa">${[...ET.map(e => e.n), 'Programado'].map((n, i) => `<button data-act="cret" data-i="${i}" aria-pressed="${S.et === i}"><b>${l.filter(t => t.et === i).length}</b><span>${n}</span></button>`).join('')}</div>
  ${l.length ? `<p class="s crs">${pl(l.length, 'cronograma', 'cronogramas')} no mês. ${pr ? `<span class="wa">${pl(pr, 'está', 'estão')} sem mudança há ${PARADO} dias ou mais.</span>` : 'Nenhum parado.'}</p>` : ''}
  <div class="crl">${v.map(linha).join('') || `<div class="empty"><p>${S.et == null ? 'Nenhum cronograma deste mês no ClickUp.' : 'Nenhum cronograma nesta etapa.'}</p></div>`}</div>
  ${S.et == null && sem.length && l.length ? `<details class="crx"><summary>Clientes sem cronograma neste mês (${sem.length})${ic('r', 16)}</summary><p>${esc(sem.join(', '))}</p><p class="s">Não encontrei no ClickUp uma tarefa de cronograma ou planejamento com o nome do cliente e o mês.</p></details>` : ''}
  ${atras.length && S.et == null ? `<details class="crx"><summary>Meses anteriores ainda abertos (${atras.length})${ic('r', 16)}</summary><div class="crl">${atras.map(linha).join('')}</div></details>` : ''}
  ${out.length ? `<details class="crx"><summary>Campanhas e outros, sem mês no nome (${out.length})${ic('r', 16)}</summary><div class="crl">${out.map(linha).join('')}</div></details>` : ''}`;
};
T.act.cret = b => { const i = +b.dataset.i; S.et = S.et === i ? null : i; pintaL(); $(`[data-act=cret][data-i="${i}"]`)?.focus(); };
T.act.crmes = b => { S.mes = T.addM(S.mes, +b.dataset.n); S.et = null; pintaL(); };

/* ---------- um cronograma ---------- */
const tarefa = id => L.find(t => t.id === id);
const resumo = (t, l) => { const k = conta(l), f = banco()[t.id + '-fim']; if (!k.t) return '';
  const m = (i, n) => t.et === i ? '' : `<button class="btn sm pri" data-act="crmv" data-id="${esc(t.id)}" data-i="${i}">${n}</button>`;
  return `<div class="pn rsm"><div class="rst"><strong>${k.ok} de ${k.t}</strong> <span>posts aprovados${k.aj ? `, ${pl(k.aj, 'com pedido de ajuste', 'com pedido de ajuste')}` : ''}.${f ? ` ${esc(f.quem)} concluiu a revisão em ${T.when(f.em)}.` : ''}</span></div><div class="bar"><i style="width:${Math.round(k.ok / k.t * 100)}%"></i></div>${k.aj ? m(4, 'Mover para Ajustes') : k.ok === k.t ? m(5, 'Mover para Subir conteúdo') : ''}</div>`; };
const cartao = p => `<article class="pn cp" id="${esc(p.id)}">${arte(p)}<div class="cpt"><div class="row"><h3>Post ${p.n}</h3>${chip(p.st)}</div><small>${esc(p.tipo || 'Post')}. ${quando(p)}</small><p class="leg">${esc(p.leg || 'Sem legenda.')}</p>${coms(p)}<div class="row">${p.st === 'aj' ? `<button class="btn sm pri" data-act="crfeito" data-id="${esc(p.id)}">Marcar ajuste feito</button>` : ''}${vid(p)}<button class="btn sm" data-act="cred" data-id="${esc(p.id)}">Editar</button></div></div></article>`;
const pintaD = id => {
  const b = $('#cd'), t = tarefa(id); if (!b) return;
  if (!t) { b.innerHTML = '<div class="empty"><p>Não encontrei este cronograma nas tarefas recentes do ClickUp.</p><a class="btn" href="#ibis-cronogramas">Ver todos</a></div>'; return; }
  const l = posts(id);
  b.innerHTML = `<div class="hd"><div><a class="volta" href="#ibis-cronogramas">${ic('l', 16)}Cronogramas</a><h1>${esc(t.cli || t.name)}</h1><p>${t.mes ? mesN(t.mes) + '. ' : ''}${desde(t)}.</p></div><div class="row">${/^https:/.test(t.url) ? `<a class="btn" target="_blank" rel="noopener" href="${T.url(t.url)}">Abrir no ClickUp</a>` : ''}${l.length ? `<a class="btn ${T.casa ? '' : 'pri'}" href="#aprovar-${esc(id)}">Ver tela do cliente</a>${T.casa ? `<button class="btn pri" data-act="crlink" data-c="${esc(id)}" data-cli="${esc(t.cli || t.name)}" data-mes="${t.mes ? mesN(t.mes).toLowerCase() : ''}">Link do cliente</button>` : ''}` : ''}</div></div>
  ${T.demoNote()}<ol class="pas">${ET.map((e, i) => `<li class="${t.et > i ? 'ft' : t.et === i ? 'at' : ''}"><button data-act="crmv" data-id="${esc(id)}" data-i="${i}" ${t.et === i ? 'aria-current="step"' : ''}><i>${t.et > i ? ic('ok', 14) : i + 1}</i>${e.n}</button></li>`).join('')}</ol>
  ${t.et === PRONTO ? '<div class="note ok">Este cronograma já foi programado. Os posts estão no calendário.</div>' : ''}${resumo(t, l)}
  <div class="hd cph"><div><h2 class="h1">Posts do mês</h2><p>${l.length ? 'O que o cliente vai aprovar, um por um.' : 'Traga os posts para acompanhar a aprovação de cada um.'}</p></div>${l.length ? `<div class="row"><button class="btn" data-act="crpdf">Importar PDF</button><button class="btn" data-act="cred" data-c="${esc(id)}">${ic('plus', 16)}Adicionar post</button></div>` : ''}</div>
  ${l.length ? `<div class="cps">${l.map(cartao).join('')}</div>` : `<div class="empty"><p>O app separa os posts do PDF de aprovação que vocês já fazem, com arte, data e legenda.</p><div class="row"><button class="btn pri" data-act="crpdf">Importar PDF de aprovação</button><button class="btn" data-act="cred" data-c="${esc(id)}">Adicionar post</button></div></div>`}<input type="file" id="cpdf" accept="application/pdf,.pdf" data-chg="crarq" data-c="${esc(id)}" hidden>`;
};
T.act.crmv = async b => {
  const t = tarefa(b.dataset.id), i = +b.dataset.i; if (!t || t.et === i) return; const k = conta(posts(t.id));
  const falta = i === 5 && k.t && k.ok < k.t ? ` ${pl(k.t - k.ok, 'post ainda não foi aprovado', 'posts ainda não foram aprovados')}.` : '';
  if (!await T.ask({ t: `Mover para ${ET[i].n}?`, p: `${t.name}. A etapa muda também no ClickUp.${falta}`, yes: 'Mover', warn: i === 5 ? 'A Íbis lê o PDF anexado na tarefa e programa os posts de verdade.' : '' })) return;
  const vai = () => { Object.assign(t, { status: ET[i].cu[0], et: i, date_updated: String(Date.now()) }); re(); };
  if (T.src === 'demo') { vai(); T.toast('Movido só neste exemplo.'); return; }
  try { const r = await T.call('ClickUp', 'clickup_update_task', { task_id: t.id, workspace_id: WS, status: ET[i].cu[0] }); if (r.error) throw { message: typeof r.error === 'string' ? r.error : 'o ClickUp recusou' }; T.drop('ktar'); T.drop('cron'); vai(); T.toast(`Agora em ${ET[i].n}.`); }
  catch (e) { T.toast(T.errTxt(e, 'ClickUp') + ' A lista pode não ter essa etapa.'); }
};
const limpo = ({ id, ...p }) => p;
const post = id => { const p = banco()[id]; return p && { id, ...p, artes: p.artes || [], com: p.com || [] }; };
T.act.crfeito = async b => { const p = post(b.dataset.id); if (p && await grava(p.id, { ...limpo(p), st: 'feito' })) T.toast('Ajuste marcado. O cliente revisa este post de novo.'); };

/* ---------- adicionar e editar ---------- */
const manda = async bl => T.src === 'demo' || !T.assets ? URL.createObjectURL(bl) : (await T.assets.upload(bl)).id;
const podeArte = () => T.src === 'demo' || !!T.assets;
const fora = ids => { if (T.src !== 'demo' && T.assets) ids.filter(i => !/^blob:/.test(i)).forEach(i => T.assets.delete(i).catch(() => {})); };
T.act.cred = b => {
  const id = b.dataset.id, c = b.dataset.c, l = c ? posts(c) : [], p = id ? post(id) : { c, n: Math.max(0, ...l.map(x => x.n)) + 1, tipo: 'Feed + Story', data: '', hora: '12:00', leg: '', video: '', artes: [], com: [], st: 'pend' }; S.ed = { id, p, artes: [...p.artes] };
  T.dlg(`<form data-form="cred"><h2>${id ? `Post ${p.n}` : 'Novo post'}</h2><div class="fg"><label>Formato<select name="tipo">${T.opt(['Feed + Story', 'Feed', 'Story', 'Reels', 'Carrossel', ...(['Feed + Story', 'Feed', 'Story', 'Reels', 'Carrossel'].includes(p.tipo) ? [] : [p.tipo])], p.tipo)}</select></label><label>Horário<input type="time" name="hora" value="${esc(p.hora)}"></label><label>Data<input type="date" name="data" value="${esc(p.data)}" required></label><label>Link do vídeo<input type="url" name="video" value="${esc(p.video)}" placeholder="https://"></label><label class="w">Legenda<textarea name="leg" rows="6" maxlength="2200">${esc(p.leg)}</textarea></label><label class="w">Arte<input type="file" accept="image/*" multiple data-chg="crimg" ${podeArte() ? '' : 'disabled'}></label></div><div id="ceda" class="eda"></div><p class="err" role="alert"></p><div class="end">${id ? `<button type="button" class="btn bad" data-act="crdel" data-id="${esc(id)}">Excluir</button><span class="sp"></span>` : ''}<button type="button" class="btn" data-act="dlgNo">Cancelar</button><button class="btn pri">Salvar</button></div></form>`); pintaA();
};
const pintaA = () => { const e = $('#ceda'); if (e) e.innerHTML = S.ed.artes.map((a, i) => `<span><img src="${src(a.id)}" alt="${esc(a.r || 'Arte')}"><button type="button" class="ico" data-act="crtira" data-i="${i}" aria-label="Tirar arte ${i + 1}">${ic('x', 16)}</button></span>`).join(''); };
T.act.crtira = b => { S.ed.artes.splice(+b.dataset.i, 1); pintaA(); };
const reduz = async f => { const im = await createImageBitmap(f), k = Math.min(1, 1350 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, 'image/jpeg', .86)); };
T.act.crimg = async e => { const er = $('#dlg .err'), ed = S.ed; er.textContent = 'Enviando…'; e.disabled = true; try { for (const f of e.files) ed.artes.push({ id: await manda(await reduz(f)), r: f.name.replace(/\.\w+$/, '').slice(0, 40) }); er.textContent = ''; } catch (x) { er.textContent = 'A imagem não foi enviada. ' + (x?.message || ''); } e.disabled = false; e.value = ''; if (S.ed === ed) pintaA(); };
T.form.cred = async d => {
  const { id, p, artes } = S.ed, at = (id && post(id)) || p, leg = d.leg.trim(); if (d.video && !/^https:\/\//.test(d.video)) { $('#dlg .err').textContent = 'O link do vídeo precisa começar com https://'; return; }
  const mudou = leg !== p.leg || d.data !== p.data || d.hora !== p.hora || d.video !== p.video || JSON.stringify(artes) !== JSON.stringify(p.artes);
  T.dlgClose(); const ok = await grava(id || `${p.c}-p${p.n}`, { ...limpo(at), tipo: d.tipo, data: d.data, hora: d.hora, leg, video: d.video, artes, st: id && mudou && at.st !== 'pend' ? 'feito' : at.st });
  if (ok) { fora(p.artes.filter(a => !artes.some(b => b.id === a.id)).map(a => a.id)); T.toast(id && mudou && p.st === 'ok' ? 'Salvo. O cliente precisa aprovar de novo.' : 'Salvo.'); } else if (!T.db) T.toast(T.savedTxt());
};
T.act.crdel = async b => { const p = post(b.dataset.id); T.dlgClose(); if (p && await T.ask({ t: `Excluir o post ${p.n}?`, p: 'A arte, a legenda e os comentários deste post saem do app. O ClickUp não muda.', yes: 'Excluir' })) { await apaga(p.id); fora(p.artes.map(a => a.id)); } };

/* ---------- importar o PDF de aprovação ---------- */
T.act.crpdf = () => $('#cpdf')?.click();
const script = u => new Promise((r, x) => { const s = document.createElement('script'); s.src = u; s.onload = r; s.onerror = () => x({ message: 'leitor de PDF não carregou' }); document.head.append(s); });
let pj; const leitor = () => pj = pj || script('pdfjs/pdf.worker.min.js').then(() => script('pdfjs/pdf.min.js')).then(() => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.js'; return window.pdfjsLib; }).catch(e => { pj = null; throw e; });
/* Junta os pedaços de texto em linhas, de cima para baixo, com y medido do topo */
const linhas = (tc, H) => { const l = []; for (const i of tc.items) { if (!i.str) continue; const y = H - i.transform[5], h = Math.abs(i.transform[3]) || i.height; let g = l.find(q => Math.abs(q.y - y) < 2.5); if (!g) l.push(g = { y, h, p: [] }); g.h = Math.max(g.h, h); g.p.push({ x: i.transform[4], w: i.width, s: i.str }); }
  return l.map(g => { g.p.sort((a, b) => a.x - b.x); let s = '', f = null; for (const q of g.p) { if (f != null && q.x - f > g.h * .22 && !/\s$/.test(s) && !/^\s/.test(q.s)) s += ' '; s += q.s; f = q.x + q.w; } return { ...g, x: g.p[0].x, s: s.replace(/\s+/g, ' ').trim(), j: s.replace(/\s+/g, '').toUpperCase() }; }).filter(g => g.s).sort((a, b) => a.y - b.y); };
/* Recorta um pedaço da página e tira a sobra de fundo em volta */
const recorta = (cv, x, y, w, h) => { const k = c => Math.max(0, Math.round(c)), X = k(x), Y = k(y), W = Math.min(cv.width - X, k(w)), H = Math.min(cv.height - Y, k(h)); if (W < 40 || H < 40) return null; const d = cv.getContext('2d').getImageData(X, Y, W, H).data, bg = [d[0], d[1], d[2]], dif = (i, j) => { const o = (j * W + i) * 4; return Math.abs(d[o] - bg[0]) + Math.abs(d[o + 1] - bg[1]) + Math.abs(d[o + 2] - bg[2]) > 60; };
  const lin = j => { let n = 0; for (let i = 0; i < W; i += 3) if (dif(i, j) && ++n > W / 40) return true; return false; }, colu = i => { let n = 0; for (let j = 0; j < H; j += 3) if (dif(i, j) && ++n > H / 40) return true; return false; };
  let a = 0, b = H - 1, c = 0, e = W - 1; while (a < b && !lin(a)) a++; while (b > a && !lin(b)) b--; while (c < e && !colu(c)) c++; while (e > c && !colu(e)) e--; if (b - a < 60 || e - c < 60) return null;
  const o = document.createElement('canvas'); o.width = e - c + 1; o.height = b - a + 1; o.getContext('2d').drawImage(cv, X + c, Y + a, o.width, o.height, 0, 0, o.width, o.height); return new Promise(r => o.toBlob(r, 'image/jpeg', .88)); };
const lePdf = async (f, mes, aviso) => {
  const lib = await leitor(), doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false, disableFontFace: true, useSystemFonts: false }).promise, out = []; let ano = +(mes || T.hoje()).slice(0, 4);
  for (let n = 1; n <= doc.numPages; n++) {
    aviso(`Lendo a página ${n} de ${doc.numPages}…`); const pg = await doc.getPage(n), v = pg.getViewport({ scale: 1 }), l = linhas(await pg.getTextContent(), v.height), ti = l.find(g => /^POST\s*\d+/i.test(g.s) && g.y < v.height * .2);
    if (!ti) { const y = n === 1 && l.map(g => g.s).join(' ').match(/(?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\D{0,6}(20\d\d)/i); if (y) ano = +y[1]; if (!out.length || n === 1) continue; }
    const le = l.find(g => /^Legenda:?/i.test(g.s)), pe = l.find(g => /^(Redes Sociais\s*\||Arquivo no Drive)/i.test(g.s) && g.y > v.height * .6), dt = l.map(g => g.s.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?.*?(\d{1,2})\s*[h:]\s*(\d{2})?/i)).find(Boolean), tp = ti && l.find(g => g.y > ti.y && g.y < ti.y + 40 && g.x < v.width * .4 && /FEED|STOR|REEL|CARROSSEL|V[ÍI]DEO/.test(g.j));
    const ro = l.filter(g => !ti || g.y > ti.y + 24).find(g => (!le || g.y < le.y) && g !== tp && /^\W*(FEED|STORY|STORIES)/.test(g.j) && g.j.length < 24), as = l.find(g => /assistir/i.test(g.s) && (!le || g.y < le.y) && /drive/i.test(g.s)), sc = 2.4;
    const vp = pg.getViewport({ scale: sc }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d', { willReadFrequently: true }), viewport: vp }).promise;
    const y0 = (ro ? ro.y + 5 : tp ? tp.y + 8 : ti ? ti.y + 22 : 20) * sc, y1 = (as ? as.y - as.h - 10 : le ? le.y - le.h - 8 : pe ? pe.y - 20 : v.height - 30) * sc, ps = ro ? ro.p.filter(q => q.s.trim()) : [], ix = ro ? [...ro.j.matchAll(/FEED|STOR(?:Y|IES)/g)].map(m => m[0]) : [];
    const artes = []; let meio = 0; if (ix.length > 1) { let g = 0; for (let i = 1; i < ps.length; i++) { const d = ps[i].x - ps[i - 1].x - ps[i - 1].w; if (d > g) { g = d; meio = (ps[i].x + ps[i - 1].x + ps[i - 1].w) / 2; } } }
    for (const [x, w, r] of meio ? [[0, meio, 'Feed'], [meio, v.width - meio, 'Story']] : [[0, v.width, tp && /REEL/.test(tp.j) ? 'Reels' : '']]) { const bl = await recorta(cv, x * sc, y0, w * sc, y1 - y0); if (bl) artes.push({ bl, r, u: URL.createObjectURL(bl) }); }
    cv.width = 1; let leg = ''; if (le) { const c = l.filter(g => g.y > le.y + 2 && (!pe || g.y < pe.y - 2)), gp = c.slice(1).map((g, i) => g.y - c[i].y).sort((a, b) => a - b), pq = gp[0] || 12; c.forEach((g, i) => { leg += (i ? g.y - c[i - 1].y > pq * 1.25 ? '\n\n' : ' ' : '') + g.s; }); }
    if (!ti) { const u = out.at(-1); u.artes.push(...artes); if (leg) u.leg += (u.leg ? '\n\n' : '') + leg; continue; }
    const m = dt && +dt[2], y = dt ? (dt[3] ? (dt[3].length < 4 ? 2000 + +dt[3] : +dt[3]) : ano + (mes && +mes.slice(5) === 12 && m === 1 ? 1 : 0)) : 0, links = (await pg.getAnnotations()).map(a => a.url).filter(u => /^https:\/\//.test(u || ''));
    out.push({ n: +ti.s.match(/\d+/)[0], tipo: tp ? tp.j.split('+').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' + ').slice(0, 30) : 'Post', data: dt ? `${y}-${T.p2(m)}-${T.p2(+dt[1])}` : '', hora: dt ? `${T.p2(+dt[4])}:${dt[5] || '00'}` : '', leg: leg.slice(0, 2200), video: tp && /REEL|V[ÍI]DEO/.test(tp.j) ? links[0] || '' : '', artes });
  }
  doc.destroy(); return out;
};
T.act.crarq = async e => {
  const f = e.files[0], c = e.dataset.c, t = tarefa(c); e.value = ''; if (!f) return;
  T.dlg('<h2>Lendo o PDF</h2><p id="cpg" role="status" style="margin-top:12px">Abrindo…</p>'); const av = m => { const x = $('#cpg'); if (x) x.textContent = m; };
  try {
    const l = await lePdf(f, t?.mes, av); if (!$('#cpg')) return; if (!l.length) throw { message: 'não encontrei páginas com o título "POST 1", "POST 2" e assim por diante' };
    const dm = l.map(p => p.data.slice(0, 7)).find(Boolean); S.imp = { c, l };
    T.dlg(`<form data-form="crimp"><h2>${pl(l.length, 'post encontrado', 'posts encontrados')}</h2>${t?.mes && dm && dm !== t.mes ? `<div class="note" style="margin:0">As datas são de ${mesN(dm).toLowerCase()}, mas este cronograma é de ${mesN(t.mes).toLowerCase()}. Confira se é o PDF certo.</div>` : ''}<div class="imp">${l.map((p, i) => { const a = post(`${c}-p${p.n}`); return `<label class="ck"><input type="checkbox" name="i${i}" ${a?.st === 'ok' ? '' : 'checked'}>${p.artes[0] ? `<img src="${esc(p.artes[0].u)}" alt="">` : '<span class="ph2"></span>'}<span>Post ${p.n}, ${esc(p.tipo)}<small>${quando(p)}${a ? `. ${a.st === 'ok' ? 'Já aprovado, marque só se mudou' : 'Substitui o atual'}` : ''}</small></span></label>`; }).join('')}</div>${podeArte() ? '' : '<p class="err">Sem permissão para enviar imagens aqui. Os posts entram sem arte.</p>'}<p class="err" role="alert"></p><div class="end"><button type="button" class="btn" data-act="dlgNo">Cancelar</button><button class="btn pri">Trazer posts</button></div></form>`);
  } catch (x) { console.warn(x); if ($('#dlg').open) T.dlg(`<h2>Não deu para ler o PDF</h2><p style="margin:12px 0 18px">${esc(x?.message || 'O arquivo pode estar protegido ou danificado.')}</p><div class="end"><button class="btn" data-act="dlgNo">Fechar</button></div>`); }
};
T.form.crimp = async (d, f) => {
  const { c, l } = S.imp, v = l.filter((_, i) => d['i' + i]), er = [...f.querySelectorAll('.err')].at(-1), bt = $('.btn.pri', f); if (!v.length) { er.textContent = 'Marque pelo menos um post.'; return; } bt.disabled = true; let n = 0, ruim = '';
  for (const p of v) { bt.textContent = `Trazendo ${++n} de ${v.length}…`; const id = `${c}-p${p.n}`, a = post(id), artes = []; if (podeArte()) for (const x of p.artes) try { artes.push({ id: await manda(x.bl), r: x.r }); } catch (e) { ruim = e?.message || 'envio recusado'; }
    const ok = await grava(id, { c, n: p.n, tipo: p.tipo, data: p.data, hora: p.hora, leg: p.leg, video: p.video, artes, com: a?.com || [], st: a && a.st !== 'pend' ? 'feito' : 'pend' }); if (ok && a) fora(a.artes.map(x => x.id)); }
  T.dlgClose(); T.toast(ruim ? 'Alguma arte não foi enviada: ' + ruim : `${pl(v.length, 'post trazido', 'posts trazidos')}. ${T.db || T.src === 'demo' ? '' : T.savedTxt()}`);
};

/* ---------- tela do cliente ---------- */
const pode = p => p.st === 'pend' || p.st === 'feito';
const cli = p => `<article class="cv" id="cv-${esc(p.id)}">${arte(p, 1)}<div class="cvt"><div class="row"><h2>Post ${p.n}</h2>${chip(p.st)}</div><p class="s">${esc(p.tipo || 'Post')}. ${quando(p)}</p>${vid(p)}<p class="leg">${esc(p.leg || 'Sem legenda.')}</p>${coms(p)}${S.aj === p.id ? `<form data-form="craj" class="ajf"><label>O que precisa mudar neste post?<textarea name="t" rows="4" maxlength="1000" required data-inp="crtx">${esc(S.txt)}</textarea></label><div class="row"><button class="btn pri">Enviar pedido</button><button type="button" class="btn" data-act="crajx">Cancelar</button></div></form>` : `<div class="row">${p.st === 'ok' ? '' : `<button class="btn pri" data-act="crok" data-id="${esc(p.id)}">${ic('ok', 18)}Aprovar</button>`}<button class="btn" data-act="craj" data-id="${esc(p.id)}">${p.st === 'aj' ? 'Comentar mais' : 'Pedir ajuste'}</button></div>`}</div></article>`;
const pintaC = id => {
  const b = $('#cv'), t = tarefa(id); if (!b) return; const l = posts(id), k = conta(l), fim = banco()[id + '-fim'], fa = l.filter(pode).length;
  if (!t || !l.length) { b.innerHTML = '<div class="empty"><p>Este cronograma ainda não tem posts para aprovar.</p><a class="btn" href="#ibis-cronogramas">Voltar</a></div>'; return; }
  const at = document.activeElement?.name === 't' && document.activeElement.selectionStart;
  b.innerHTML = `<div class="pvw"><span>${T.casa ? 'Prévia da tela do cliente. As respostas só valem pelo link.' : 'Prévia da tela do cliente. O que for marcado aqui fica registrado.'}</span><a class="btn sm" href="#ibis-cronogramas-${esc(id)}">Voltar</a></div><section class="capa"><img src="${T.img(T.A.thoth)}" alt="THOTH"><h1>Aprovação de conteúdos</h1><p>${esc(t.cli || t.name)}${t.mes ? `, ${mesN(t.mes).toLowerCase()}` : ''}</p></section><label class="qm">Seu nome<input id="cq" value="${esc(S.quem)}" maxlength="60" autocomplete="name" data-inp="crq" placeholder="Quem está revisando?"></label>${l.map(cli).join('')}<div class="cvb"><div><b>${k.ok} de ${k.t} aprovados</b><small>${fa ? `${pl(fa, 'post espera', 'posts esperam')} sua resposta` : k.aj ? `${pl(k.aj, 'pedido de ajuste enviado', 'pedidos de ajuste enviados')}` : 'Tudo aprovado'}</small></div><button class="btn ${fa ? '' : 'pri'}" data-act="crfim" data-id="${esc(id)}">${fa ? 'Ir para o próximo' : fim ? 'Concluir de novo' : 'Concluir revisão'}</button></div>`;
  if (at !== false) { const x = $('.ajf textarea', b); if (x) { x.focus({ preventScroll: true }); x.setSelectionRange(at, at); } }
};
T.act.crq = e => { S.quem = e.value; T.ls.set('cliquem', S.quem); }; T.act.crtx = e => { S.txt = e.value; };
const nome = () => { if (T.casa) { T.toast('Aqui é só a prévia. A resposta vale pelo link do cliente.'); return ''; } const q = S.quem.trim(); if (!q) { const e = $('#cq'); e.scrollIntoView({ block: 'center' }); e.focus(); T.toast('Escreva seu nome antes de responder.'); } return q; };
const atualC = () => pintaC(alvo());
T.act.crok = async b => { const q = nome(); if (!q) return; const p = post(b.dataset.id); if (await grava(p.id, { ...limpo(p), st: 'ok', por: q, em: new Date().toISOString() })) T.toast(`Post ${p.n} aprovado.`); };
T.act.craj = b => { if (!nome()) return; S.aj = b.dataset.id; S.txt = ''; atualC(); $('.ajf textarea')?.focus(); };
T.act.crajx = () => { S.aj = S.txt = ''; atualC(); };
T.form.craj = async d => { const q = nome(), t = d.t.trim(), p = post(S.aj); if (!q || !t || !p) return; const txt = S.txt; S.aj = S.txt = ''; const em = new Date().toISOString(); if (await grava(p.id, { ...limpo(p), st: 'aj', por: q, em, com: [...p.com, { q, p: 'cliente', t: t.slice(0, 1000), em }] })) T.toast('Pedido enviado para a equipe.'); else { S.aj = p.id; S.txt = txt; atualC(); } };
T.act.crfim = async b => { const id = b.dataset.id, l = posts(id), f = l.find(pode); if (f) { document.getElementById('cv-' + f.id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); return; } const q = nome(); if (!q) return; if (await grava(id + '-fim', { c: id, quem: q, em: new Date().toISOString() })) T.dlg(`<h2>Revisão concluída</h2><p style="margin:12px 0 18px">${l.some(p => p.st === 'aj') ? 'A equipe da Thoth vai fazer os ajustes e pedir uma nova revisão só dos posts que mudaram.' : 'Todos os posts foram aprovados. A equipe da Thoth cuida do resto.'}</p><div class="end"><button class="btn pri" data-act="dlgNo">Fechar</button></div>`); };

/* ---------- rotas ---------- */
const alvo = () => (location.hash.match(/^#(?:ibis-cronogramas|aprovar)-(\w+)$/) || [])[1] || '';
const re = () => { const h = location.hash; if (h.startsWith('#aprovar-')) pintaC(alvo()); else if (h.startsWith('#ibis-cronogramas')) alvo() ? pintaD(alvo()) : L.length && pintaL(); };
T.on('cron', re);
T.routes['ibis-cronogramas'] = (el, id) => {
  if (id) { el.innerHTML = '<div id="cd"></div>'; T.load($('#cd', el), 'o cronograma', 'ClickUp', carrega, () => pintaD(id)); return; }
  el.innerHTML = T.head('Cronogramas', 'Os posts fixos do mês de cada cliente, do briefing até subir.', `<div class="mesn"><button class="btn rd" data-act="crmes" data-n="-1" aria-label="Mês anterior">${ic('l')}</button><b id="cm" aria-live="polite">${S.mes ? mesN(S.mes) : ''}</b><button class="btn rd" data-act="crmes" data-n="1" aria-label="Próximo mês">${ic('r')}</button></div><button class="btn" data-act="refresh">Atualizar</button>`) + '<div id="dn"></div><div id="cr"></div>';
  T.load($('#cr', el), 'os cronogramas', 'ClickUp', carrega, () => { $('#dn', el).innerHTML = T.demoNote(); pintaL(); });
};
T.routes.aprovar = (el, id) => { document.body.classList.add('clt'); T.leave = () => document.body.classList.remove('clt'); S.aj = S.txt = ''; el.innerHTML = '<div id="cv"></div>'; T.load($('#cv', el), 'os posts', 'ClickUp', carrega, () => pintaC(id)); };
}
