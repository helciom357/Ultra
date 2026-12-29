const $ = s => document.querySelector(s), q = new URLSearchParams(location.search);
const api = async (m, u, b) => { try { const r = await fetch(u, { method: m, headers: b ? { 'content-type': 'application/json' } : {}, body: b && JSON.stringify(b) }); return { ok: r.ok, ...(await r.json().catch(() => ({}))) }; } catch { return { ok: false, erro: 'sem conexão com a internet' }; } };
const volta = () => location.replace('/#' + encodeURIComponent(q.get('v') || 'inicio'));
const mostra = f => { $('#login').hidden = f !== 'login'; $('#troca').hidden = f !== 'troca'; $(`#${f} input`).focus(); };
const manda = (f, fn) => $(f).addEventListener('submit', async e => {
  e.preventDefault(); const b = $(f + ' .btn'), er = $(f + ' .err'); er.textContent = ''; b.disabled = true;
  const r = await fn(Object.fromEntries(new FormData(e.target))); b.disabled = false; if (!r.ok) er.textContent = (r.erro || 'não funcionou').replace(/^./, c => c.toUpperCase()) + '.'; });
manda('#login', async d => { const r = await api('POST', '/api/entrar', d); if (r.ok) { if (r.trocar) { $('#troca [name=atual]').value = d.senha; mostra('troca'); $('#troca [name=nova]').focus(); } else volta(); } return r; });
manda('#troca', async d => { if (d.nova !== d.de) return { ok: false, erro: 'as duas senhas não são iguais' }; const r = await api('POST', '/api/senha', { atual: d.atual, nova: d.nova }); if (r.ok) volta(); return r; });
api('GET', '/api/eu').then(e => e.ok ? e.trocar || q.has('senha') ? mostra('troca') : volta() : mostra('login'));
