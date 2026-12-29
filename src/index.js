import { chama } from './conexoes.js';
import { Erro } from './erro.js';
import { FIXAS } from './fixas.js';

/* ---------- respostas ---------- */
const J = (o, st = 200, h = {}) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'], MAX = 6 * 1024 * 1024;

/* Corpo em JSON com limite de tamanho */
const corpo = async (rq, max = 250000) => {
  if (!/^application\/json/.test(rq.headers.get('content-type') || '')) throw new Erro(415, 'formato', 'formato não aceito');
  const t = await rq.text(); if (t.length > max) throw new Erro(413, 'grande', 'conteúdo grande demais');
  try { const j = JSON.parse(t); if (j && typeof j === 'object' && !Array.isArray(j)) return j; } catch {}
  throw new Erro(400, 'formato', 'pedido inválido');
};
const txt = (v, max, nome) => { const s = String(v ?? '').trim(); if (s.length > max) throw new Erro(400, 'invalido', `${nome} grande demais`); return s; };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/* ---------- Supabase ---------- */
const sb = async (env, path, { method = 'GET', body, headers = {}, publica } = {}) => {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET) throw new Erro(503, 'banco', 'o banco ainda não foi configurado');
  const k = publica ? env.SUPABASE_PUBLICA : env.SUPABASE_SECRET;
  /* Chaves antigas (JWT) também vão no Authorization; as novas (sb_secret_) só no apikey. */
  const h = { apikey: k, ...(k?.startsWith('eyJ') ? { authorization: 'Bearer ' + k } : {}), ...headers };
  try { return await fetch(env.SUPABASE_URL.replace(/\/$/, '') + path, { method, body, headers: h }); } catch { throw new Erro(502, 'banco', 'sem conexão com o banco'); }
};
/* cru: devolve o texto da resposta sem abrir, para gastar menos processamento */
const rpc = async (env, fn, args = {}, cru) => {
  const r = await sb(env, '/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(args), headers: { 'content-type': 'application/json' } }), t = await r.text();
  if (!r.ok) { let e = {}; try { e = JSON.parse(t); } catch {} console.error('banco', fn, r.status, e.code, e.message); throw e.code === 'P0001' ? new Erro(400, 'invalido', e.message) : new Erro(502, 'banco', 'o banco recusou a operação'); }
  return cru ? t : t ? JSON.parse(t) : null;
};
const auth = async (env, path, o) => { const r = await sb(env, '/auth/v1/' + path, { ...o, body: o.body && JSON.stringify(o.body), headers: { 'content-type': 'application/json', ...o.headers } }); return { ok: r.ok, st: r.status, j: await r.json().catch(() => ({})) }; };

/* ---------- sessão ---------- */
const CK = (n, v, s) => `__Host-${n}=${v}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${s}`;
const lerCk = rq => Object.fromEntries((rq.headers.get('cookie') || '').split(/;\s*/).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const cks = s => [CK('s', s.access_token, Math.max(60, +s.expires_in || 3600)), CK('r', s.refresh_token, 30 * 86400)];
const semCk = [CK('s', '', 0), CK('r', '', 0)];
const comCk = (r, l) => { l?.forEach(c => r.headers.append('set-cookie', c)); return r; };
/* Guarda por 30 s quem é o dono de cada sessão. Desativar alguém vale em até 30 s. */
const vistos = new Map();
const chave = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const dono = async (env, tk) => {
  const k = await chave(tk), v = vistos.get(k); if (v && v.ate > Date.now()) return v.eu;
  const u = await auth(env, 'user', { headers: { authorization: 'Bearer ' + tk }, publica: true });
  if (!u.ok) { if (u.st >= 500 || u.st === 429) throw new Erro(502, 'banco', 'o login não respondeu'); return null; }
  const eu = await rpc(env, 'quem', { p_id: u.j.id }); if (vistos.size > 500) vistos.clear();
  if (eu) vistos.set(k, { eu, ate: Date.now() + 30000 }); return eu;
};
/* Devolve { eu, novos }. novos são os cookies renovados, quando a sessão curta venceu. */
const sessao = async (rq, env) => {
  const c = lerCk(rq), s = c['__Host-s'], r = c['__Host-r'];
  if (s) { const eu = await dono(env, s); if (eu) return { eu, tk: s }; }
  if (r) { const n = await auth(env, 'token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: r }, publica: true });
    if (n.ok && n.j.access_token) { const eu = await dono(env, n.j.access_token); if (eu) return { eu, tk: n.j.access_token, novos: cks(n.j) }; }
    else if (n.st >= 500 || n.st === 429) throw new Erro(502, 'banco', 'o login não respondeu'); }
  throw new Erro(401, 'sessao', 'entre de novo para continuar');
};
const exige = (eu, ...p) => { if (!p.includes(eu.papel)) throw new Erro(403, 'papel', 'seu acesso é só de consulta'); };
const ip = rq => rq.headers.get('cf-connecting-ip') || 'local';
const freio = async (env, ch, max, seg) => { if (!await rpc(env, 'pode_tentar', { p_chave: ch, p_max: max, p_seg: seg })) throw new Erro(429, 'espere', 'muitas tentativas. Espere alguns minutos'); };
const novaSenha = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(16)); return [...b].map((x, i) => (i && i % 4 === 0 ? '-' : '') + a[x % a.length]).join(''); };
const token = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');

/* ---------- imagens ---------- */
const arte = async (env, id) => { const r = await sb(env, '/storage/v1/object/artes/' + id); if (!r.ok) throw new Erro(404, 'arte', 'imagem não encontrada'); const t = r.headers.get('content-type')?.split(';')[0]; return new Response(r.body, { headers: { 'content-type': TIPOS.includes(t) ? t : 'application/octet-stream', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'", 'referrer-policy': 'no-referrer' } }); };
const ARTE = /^[0-9a-f]{32}$/;

/* ---------- entrada e saída ---------- */
const livres = {
  'POST /api/entrar': async (rq, env) => {
    const d = await corpo(rq, 2000), email = txt(d.email, 200, 'e-mail').toLowerCase(), senha = String(d.senha || '').slice(0, 200);
    if (!email || !senha) throw new Erro(400, 'login', 'preencha e-mail e senha');
    await freio(env, 'ip:' + ip(rq), 40, 900); await freio(env, 'em:' + email, 8, 900);
    const r = await auth(env, 'token?grant_type=password', { method: 'POST', body: { email, password: senha }, publica: true });
    if (!r.ok && (r.st >= 500 || r.st === 429)) throw new Erro(502, 'banco', 'o login não respondeu. Tente de novo em instantes');
    const eu = r.ok && await dono(env, r.j.access_token); if (!eu) throw new Erro(401, 'login', 'e-mail ou senha incorretos');
    await rpc(env, 'limpa_tentativas', { p_chave: 'em:' + email }); return comCk(J({ ok: true, trocar: eu.trocar_senha }), cks(r.j));
  },
  'POST /api/sair': async (rq, env) => { const s = lerCk(rq)['__Host-s']; if (s) { vistos.delete(await chave(s)); await auth(env, 'logout?scope=local', { method: 'POST', headers: { authorization: 'Bearer ' + s }, publica: true }).catch(() => {}); } return comCk(J({ ok: true }), semCk); }
};

/* ---------- rotas da equipe ---------- */
const equipe = {
  'GET /api/eu': async (rq, env, eu) => J({ id: eu.id, nome: eu.nome, papel: eu.papel, trocar: eu.trocar_senha }),
  'POST /api/senha': async (rq, env, eu, tk) => {
    const d = await corpo(rq, 2000), s = String(d.nova || ''); if (s.length < 10 || s.length > 72) throw new Erro(400, 'senha', 'use pelo menos 10 caracteres');
    await freio(env, 'se:' + eu.id, 8, 900);
    const at = await auth(env, 'token?grant_type=password', { method: 'POST', body: { email: eu.email, password: String(d.atual || '') }, publica: true }); if (!at.ok) throw new Erro(400, 'senha', 'a senha atual não confere');
    if (s === d.atual) throw new Erro(400, 'senha', 'escolha uma senha diferente da atual');
    const r = await auth(env, 'admin/users/' + eu.id, { method: 'PUT', body: { password: s } }); if (!r.ok) throw new Erro(400, 'senha', 'essa senha não foi aceita. Tente uma mais longa');
    await rpc(env, 'senha_trocada', { p_id: eu.id, p_trocar: false }); vistos.clear();
    const n = await auth(env, 'token?grant_type=password', { method: 'POST', body: { email: eu.email, password: s }, publica: true }); return comCk(J({ ok: true }), n.ok ? cks(n.j) : semCk);
  },
  'GET /api/docs': async (rq, env) => { const d = new URL(rq.url).searchParams.get('desde'); if (d && isNaN(Date.parse(d))) throw new Erro(400, 'invalido', 'data inválida'); return J(await rpc(env, 'docs_le', { p_desde: d || null }, true)); },
  'POST /api/docs': async (rq, env, eu) => {
    const d = await corpo(rq); if (d.col !== 'ses') exige(eu, 'admin', 'aprova');
    if (!['app', 'tcard', 'ses', 'cron'].includes(d.col) || !/^[\w-]{1,120}$/.test(d.id || '') || !(d.dados === null || (d.dados && typeof d.dados === 'object' && !Array.isArray(d.dados)))) throw new Erro(400, 'invalido', 'item inválido');
    return J(await rpc(env, 'docs_grava', { p_col: d.col, p_id: d.id, p_dados: d.dados, p_rev: d.rev | 0, p_por: eu.nome }, true));
  },
  'POST /api/chama': async (rq, env, eu) => { const d = await corpo(rq, 20000); return J(await chama(env, eu, d.s, d.t, d.i || {})); },
  'POST /api/arte': async (rq, env, eu) => {
    exige(eu, 'admin', 'aprova'); const t = rq.headers.get('content-type'), n = +rq.headers.get('content-length'); if (!TIPOS.includes(t)) throw new Erro(415, 'arte', 'use JPG, PNG ou WebP'); if (!n || n > MAX) throw new Erro(413, 'arte', 'a imagem passa de 6 MB');
    const id = crypto.randomUUID().replace(/-/g, ''), r = await sb(env, '/storage/v1/object/artes/' + id, { method: 'POST', body: await rq.arrayBuffer(), headers: { 'content-type': t } }); if (!r.ok) { console.error('arte', r.status, await r.text()); throw new Erro(502, 'arte', 'o envio foi recusado'); } return J({ id });
  },
  'GET /api/link': async (rq, env) => J({ link: await rpc(env, 'link_atual', { p_cron: cron(new URL(rq.url).searchParams.get('c')) }) }),
  'POST /api/link': async (rq, env, eu) => {
    exige(eu, 'admin', 'aprova'); const d = await corpo(rq, 2000), c = cron(d.c); if (d.cancelar) return J(await rpc(env, 'link_cancela', { p_cron: c, p_por: eu.nome }));
    const cl = txt(d.cliente, 80, 'nome'); if (!cl) throw new Erro(400, 'invalido', 'falta o nome do cliente');
    return J({ link: await rpc(env, 'link_cria', { p_token: token(), p_cron: c, p_cliente: cl, p_mes: txt(d.mes, 40, 'mês'), p_dias: 45, p_por: eu.nome }) });
  },
  'GET /api/equipe': async (rq, env, eu) => { exige(eu, 'admin'); return J(await rpc(env, 'equipe_lista', {}, true)); },
  'POST /api/equipe': async (rq, env, eu) => {
    exige(eu, 'admin'); const d = await corpo(rq, 3000), nome = txt(d.nome, 60, 'nome'), email = txt(d.email, 200, 'e-mail').toLowerCase(), papel = d.papel, ibis = txt(d.nome_ibis, 60, 'nome') || null; let id = d.id, senha = null;
    if (nome.length < 2 || !['admin', 'aprova', 'consulta'].includes(papel) || (id ? !UUID.test(id) : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw new Erro(400, 'invalido', 'confira nome, e-mail e permissão');
    if (!id) { senha = novaSenha(); const r = await auth(env, 'admin/users', { method: 'POST', body: { email, password: senha, email_confirm: true } }); if (!r.ok) throw new Erro(400, 'invalido', r.st === 422 ? 'esse e-mail já tem acesso' : 'não deu para criar o acesso'); id = r.j.id; }
    else if (!(await rpc(env, 'equipe_lista')).some(p => p.id === id)) throw new Erro(404, 'invalido', 'pessoa não encontrada');
    try { await rpc(env, 'equipe_salva', { p_id: id, p_nome: nome, p_email: email, p_papel: papel, p_nome_ibis: ibis, p_ativo: d.ativo !== false, p_por: eu.nome }); } catch (e) { if (senha) await auth(env, 'admin/users/' + id, { method: 'DELETE' }); throw e; }
    vistos.clear(); return J({ ok: true, senha });
  },
  'POST /api/equipe/senha': async (rq, env, eu) => {
    exige(eu, 'admin'); const { id } = await corpo(rq, 500); if (!UUID.test(id || '') || !(await rpc(env, 'equipe_lista')).some(p => p.id === id)) throw new Erro(404, 'invalido', 'pessoa não encontrada');
    const senha = novaSenha(), r = await auth(env, 'admin/users/' + id, { method: 'PUT', body: { password: senha } }); if (!r.ok) throw new Erro(502, 'banco', 'não deu para trocar a senha'); await rpc(env, 'senha_trocada', { p_id: id, p_trocar: true }); vistos.clear(); return J({ ok: true, senha });
  }
};
const cron = c => { if (!/^\w{1,40}$/.test(c || '')) throw new Erro(400, 'invalido', 'cronograma inválido'); return c; };

/* ---------- rotas do cliente: só o que o link permite ---------- */
const MSG = { link: 'Este link venceu ou foi trocado. Peça um novo para a Thoth.', nome: 'Escreva seu nome antes de responder.', post: 'Este post não existe mais.', mudou: 'Este post mudou desde que você abriu a página. Confira de novo antes de responder.', texto: 'Escreva o que precisa mudar.', muitos: 'Este post já tem comentários demais. Fale direto com a Thoth.', falta: 'Ainda há posts esperando sua resposta.', acao: 'Pedido inválido.' };
const cliente = async (rq, env, tk, resto) => {
  const nao = k => J({ code: k, erro: MSG[k] || MSG.acao }, k === 'link' ? 404 : 409), k = `${rq.method} ${resto}`;
  if (rq.method === 'GET' && resto === '') { const t = await rpc(env, 'cliente_le', { p_token: tk }, true); return t && t !== 'null' ? J(t) : nao('link'); }
  const a = resto.match(/^\/arte\/([0-9a-f]{32})$/); if (rq.method === 'GET' && a) { if (!await rpc(env, 'cliente_arte', { p_token: tk, p_arte: a[1] })) throw new Erro(404, 'arte', 'imagem não encontrada'); return arte(env, a[1]); }
  if (k !== 'POST /resposta' && k !== 'POST /fim') throw new Erro(404, 'rota', 'não encontrado');
  const d = await corpo(rq, 5000); await freio(env, 'cl:' + tk.slice(0, 12), 200, 3600);
  const r = k === 'POST /fim' ? await rpc(env, 'cliente_conclui', { p_token: tk, p_nome: String(d.nome || '') }) : await rpc(env, 'cliente_responde', { p_token: tk, p_n: d.n | 0, p_rev: d.rev | 0, p_acao: String(d.acao || ''), p_nome: String(d.nome || ''), p_texto: String(d.texto || '') });
  return r.erro ? nao(r.erro) : J(r);
};

/* ---------- entrada ---------- */
export default {
  async fetch(rq, env) {
    const u = new URL(rq.url), k = `${rq.method} ${u.pathname}`;
    try {
      /* Página do cliente: o endereço muda, o arquivo é sempre o mesmo */
      if (rq.method === 'GET' && /^\/aprovar\/[\w-]{22,64}$/.test(u.pathname)) return env.ASSETS.fetch(new URL('/aprovar', u));
      /* Nenhum outro site pode mandar pedidos em nome de quem está logado */
      if (rq.method !== 'GET' && rq.headers.get('origin') !== u.origin) throw new Erro(403, 'origem', 'pedido de outro endereço');
      const cl = u.pathname.match(/^\/api\/cliente\/([\w-]{22,64})(\/.*)?$/); if (cl) return await cliente(rq, env, cl[1], cl[2] || '');
      if (livres[k]) return await livres[k](rq, env);
      const im = u.pathname.match(/^\/_blob\/([0-9a-f]{32})$/), del = rq.method === 'DELETE' && u.pathname.match(/^\/api\/arte\/([0-9a-f]{32})$/);
      /* Imagens do próprio app, iguais para todo mundo */
      if (im && rq.method === 'GET' && FIXAS[im[1]]) return env.ASSETS.fetch(new URL(`/_blob/${im[1]}.${FIXAS[im[1]]}`, u));
      if (!equipe[k] && !del && !(im && rq.method === 'GET')) throw new Erro(404, 'rota', 'não encontrado');
      const { eu, tk, novos } = await sessao(rq, env); let r;
      if (eu.trocar_senha && k !== 'GET /api/eu' && k !== 'POST /api/senha') throw new Erro(403, 'trocar', 'troque a senha provisória para continuar');
      try {
        if (im) r = await arte(env, im[1]);
        else if (del) { exige(eu, 'admin', 'aprova'); const x = await sb(env, '/storage/v1/object/artes/' + del[1], { method: 'DELETE' }); r = J({ ok: x.ok }); }
        else r = await equipe[k](rq, env, eu, tk);
      } catch (e) { r = falha(e); }
      return r.headers.has('set-cookie') ? r : comCk(r, novos);
    } catch (e) { const r = falha(e); return e.code === 'sessao' ? comCk(r, semCk) : r; }
  }
};
const falha = e => { if (!(e instanceof Erro)) console.error(e); return e instanceof Erro ? J({ code: e.code, erro: e.message }, e.st) : J({ code: 'interno', erro: 'algo falhou no servidor' }, 500); };
