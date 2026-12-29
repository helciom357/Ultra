/* Tela que o cliente abre pelo link. Não carrega nada do app interno. */
{
const $ = (s, e = document) => e.querySelector(s), tk = location.pathname.split('/')[2], base = '/api/cliente/' + tk;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], ST = { pend: ['Aguardando', ''], ok: ['Aprovado', 'ok'], aj: ['Pediu ajuste', 'er'], feito: ['Ajuste feito', 'ac'] };
const pl = (n, u, v) => `${n} ${n === 1 ? u : v}`, falta = p => p.st === 'pend' || p.st === 'feito';
const hora = h => h.endsWith(':00') ? +h.slice(0, 2) + 'h' : h.replace(':', 'h');
const quando = p => /^\d{4}-\d\d-\d\d$/.test(p.data || '') ? `${DS[new Date(p.data + 'T12:00:00Z').getUTCDay()]}, ${p.data.slice(8)}/${p.data.slice(5, 7)}${p.hora ? ` às ${hora(p.hora)}` : ''}` : 'Data a definir';
const em = d => new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(', ', ' às ');
let D = null, aj = 0, txt = '', ocupado = false, tt, quem = ''; try { quem = localStorage.getItem('cliente.nome') || ''; } catch {}
const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 4500); };
const api = async (u, b) => { try { const r = await fetch(base + u, b ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) } : {}); return { http: r.ok, ...(await r.json().catch(() => ({}))) }; } catch { return { http: false, erro: 'Sem conexão com a internet. Sua resposta não foi enviada.' }; } };
const post = p => `<article class="cv" id="p${p.n}"><div class="arts gr">${p.artes.map(a => `<figure><img src="${base}/arte/${esc(a.id)}" alt="${esc(a.r || 'Arte')} do post ${p.n}" loading="lazy">${a.r ? `<figcaption>${esc(a.r)}</figcaption>` : ''}</figure>`).join('')}</div><div class="cvt"><div class="row"><h2>Post ${p.n}</h2><span class="chip ${(ST[p.st] || ST.pend)[1]}">${(ST[p.st] || ST.pend)[0]}</span></div><p class="s">${esc(p.tipo || 'Post')}. ${quando(p)}</p>${/^https:\/\//.test(p.video || '') ? `<a class="btn sm" target="_blank" rel="noopener noreferrer" href="${esc(p.video)}">Assistir ao vídeo</a>` : ''}<p class="leg">${esc(p.leg || 'Sem legenda.')}</p>${p.com.length ? `<ul class="coms">${p.com.map(c => `<li class="${c.p === 'cliente' ? 'cliente' : ''}"><b>${esc(c.q)}</b><small>${em(c.em)}</small><p>${esc(c.t)}</p></li>`).join('')}</ul>` : ''}${aj === p.n ? `<form class="ajf" data-n="${p.n}"><label>O que precisa mudar neste post?<textarea name="t" rows="4" maxlength="1000" required>${esc(txt)}</textarea></label><div class="row"><button class="btn pri" ${ocupado ? 'disabled' : ''}>Enviar pedido</button><button type="button" class="btn" data-a="volta">Cancelar</button></div></form>` : `<div class="row">${p.st === 'ok' ? '' : `<button class="btn pri" data-a="ok" data-n="${p.n}">Aprovar</button>`}<button class="btn" data-a="aj" data-n="${p.n}">${p.st === 'aj' ? 'Comentar mais' : 'Pedir ajuste'}</button></div>`}</div></article>`;
const pinta = () => {
  const l = D.posts, ok = l.filter(p => p.st === 'ok').length, f = l.filter(falta).length, n = l.filter(p => p.st === 'aj').length, foco = document.activeElement?.name === 't';
  $('#cv').innerHTML = `<section class="capa"><img src="/_blob/2a28a6982aa99271d4ed29d728ee9aa5" alt="THOTH"><h1>Aprovação de conteúdos</h1><p>${esc(D.cliente)}${D.mes ? `, ${esc(D.mes)}` : ''}</p></section>${l.length ? `<label class="qm">Seu nome<input id="cq" value="${esc(quem)}" maxlength="60" autocomplete="name" placeholder="Quem está revisando?"></label>${l.map(post).join('')}<div class="cvb"><div><b>${ok} de ${l.length} aprovados</b><small>${f ? `${pl(f, 'post espera', 'posts esperam')} sua resposta` : D.fim ? `Revisão concluída por ${esc(D.fim.quem)}` : n ? pl(n, 'pedido de ajuste enviado', 'pedidos de ajuste enviados') : 'Tudo aprovado'}</small></div><button class="btn ${f ? '' : 'pri'}" data-a="fim">${f ? 'Ir para o próximo' : D.fim ? 'Concluir de novo' : 'Concluir revisão'}</button></div>` : '<div class="empty"><p>Ainda não há posts para aprovar.</p></div>'}`;
  if (foco) { const x = $('.ajf textarea'); x?.focus({ preventScroll: true }); x?.setSelectionRange(x.value.length, x.value.length); }
};
const le = async () => { const r = await api(''); if (r.http) { D = r; pinta(); } else if (!D || r.code === 'link') { D = null; $('#cv').innerHTML = `<div class="empty"><p>${esc(r.code === 'link' ? r.erro : 'Não deu para abrir seus posts agora.')}</p>${r.code === 'link' ? '' : '<button class="btn" data-a="recarrega">Tentar de novo</button>'}</div>`; } return r.http; };
const nome = () => { const q = quem.trim(); if (q.length < 2) { const e = $('#cq'); e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); toast('Escreva seu nome antes de responder.'); return ''; } return q; };
const responde = async (n, acao, texto = '') => {
  const q = nome(), p = D.posts.find(x => x.n === n); if (!q || !p || ocupado) return false; ocupado = true;
  const r = await api('/resposta', { n, rev: p.rev, acao, nome: q, texto }); ocupado = false;
  if (!r.http) { toast(r.erro || 'Não foi enviado. Tente de novo.'); if (r.code) await le(); return false; } return true;
};
const A = {
  recarrega: le, volta: () => { aj = 0; txt = ''; pinta(); },
  ok: async b => { const n = +b.dataset.n; b.disabled = true; if (await responde(n, 'aprova')) { await le(); toast(`Post ${n} aprovado.`); } b.disabled = false; },
  aj: b => { if (!nome()) return; aj = +b.dataset.n; txt = ''; pinta(); $('.ajf textarea').focus(); },
  fim: async b => { const f = D.posts.find(falta); if (f) return $('#p' + f.n).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); const q = nome(); if (!q) return; b.disabled = true; const r = await api('/fim', { nome: q }); b.disabled = false; if (!r.http) { toast(r.erro || 'Não foi enviado. Tente de novo.'); return le(); } await le();
    const d = $('#dlg'); d.innerHTML = `<h2>Revisão concluída</h2><p style="margin:12px 0 18px">${D.posts.some(p => p.st === 'aj') ? 'A equipe da Thoth vai fazer os ajustes e pedir uma nova revisão só dos posts que mudaram.' : 'Todos os posts foram aprovados. A equipe da Thoth cuida do resto.'}</p><div class="end"><button class="btn pri" data-a="fecha">Fechar</button></div>`; d.showModal(); },
  fecha: () => $('#dlg').close()
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b); });
document.addEventListener('input', e => { if (e.target.id === 'cq') { quem = e.target.value; try { localStorage.setItem('cliente.nome', quem); } catch {} } else if (e.target.name === 't') txt = e.target.value; });
document.addEventListener('submit', async e => { e.preventDefault(); const n = +e.target.dataset.n, t = txt.trim(); if (!t) return; const b = $('.btn.pri', e.target); b.disabled = true; if (await responde(n, 'ajuste', t)) { aj = 0; txt = ''; await le(); toast('Pedido enviado para a equipe da Thoth.'); } else b.disabled = false; });
/* Traz mudanças da equipe quando a pessoa volta para a página */
document.addEventListener('visibilitychange', () => { if (!document.hidden && D && !aj) le(); });
le();
}
