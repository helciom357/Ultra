{
const K = T.tc = {}; const { esc } = T;
/* Loja de demonstração: tudo aqui é inventado e só aparece no artefato. No app próprio o cadastro começa vazio. Edições ficam no banco, uma por item. */
const SEED = T.casa ? { set: { main: { falha: false, cron: 0 } } } : {
  tenant: { demo: { name: 'Demo Motors', slug: 'demo-motors', tag_limit: 10, privacy_url: 'https://example.com/privacidade', pixel_id: '000000000000000', test_code: 'TEST00000', meta: true, status: 1 } },
  store: {
    barra: { tenant: 'demo', name: 'Demo Motors Barra', slug: 'barra', color: '#D61F38', logo: 'demo', whatsapp: '5521900000010', phone: '552100000010', email: 'barra@example.com', address: 'Av. das Américas, 5000', city: 'Rio de Janeiro', bairro: 'Barra da Tijuca', state: 'RJ', lat: '-23.0003', lng: '-43.3500', hours: 'Seg a sex, 8h às 19h. Sáb, 9h às 14h.', status: 1 },
    sul: { tenant: 'demo', name: 'Demo Motors Zona Sul', slug: 'zona-sul', color: '#2BB3F5', logo: 'demo', whatsapp: '5521900000020', phone: '552100000020', email: 'zonasul@example.com', address: 'Rua Voluntários da Pátria, 100', city: 'Rio de Janeiro', bairro: 'Botafogo', state: 'RJ', lat: '-22.9500', lng: '-43.1850', hours: 'Seg a sex, 9h às 18h.', status: 1 }
  },
  seller: Object.fromEntries([['marcus', 'sul', 'Marcus Vidal', 'Consultor de novos', 'Seu próximo {palavra} está aqui', 'SUV, hatch, coupé', 'Test drive, Avalie seu usado, Financiamento'], ['cidney', 'barra', 'Cidney Ramos', 'Seminovos', 'Fale comigo sobre {palavra}', 'seminovos, test drive, financiamento', 'Test drive, Avalie seu usado, Financiamento'], ['juliana', 'barra', 'Juliana Prado', 'Consultora de novos', 'Vamos achar o seu {palavra}', 'SUV, hatch, sedã', 'Test drive, Pronta entrega, Troca'], ['rafael', 'barra', 'Rafael Nunes', 'Vendas diretas', 'Atendo {palavra} aqui', 'CNPJ, produtor rural, PCD', 'CNPJ, PCD, Frota'], ['patricia', 'barra', 'Patrícia Lemos', 'Pós-venda', 'Cuido da sua {palavra}', 'revisão, garantia, entrega', 'Revisão, Acessórios, Garantia']].map(([id, store, name, role, frase, palavras, selos], i) => [id, { tenant: 'demo', store, name, slug: T.slug(name.split(' ')[0]), role, photo: id, whatsapp: '552190000000' + (i + 1), email: id + '@example.com', bio: '', msg: `Oi, ${name.split(' ')[0]}! Peguei seu cartão digital e quero falar com você.`, frase, palavras, selos, order: i + 1, status: 1 }])),
  tag: Object.fromEntries([['K7M2QX', 'seller', 'marcus', 'Crachá do Marcus'], ['B4T9WN', 'seller', 'cidney', 'Crachá do Cidney'], ['H3R6JP', 'seller', 'juliana', 'Mesa da Juliana'], ['D8V5FA', 'seller', 'rafael', 'Mesa do Rafael'], ['N2C7YE', 'store', 'barra', 'Balcão da entrada'], ['W6G4UK', 'store', 'sul', 'Vitrine Zona Sul']].map(([c, tt, t, label]) => [c, { tenant: 'demo', type: tt, target: t, label, status: 1 }])),
  user: { u1: { name: 'Agência Thoth', email: 'agencia@example.com', role: 'admin', tenant: '', status: 1 }, u2: { name: 'Gestor Demo Motors', email: 'gestor@example.com', role: 'gestor', tenant: 'demo', status: 1 } },
  redir: {}, set: { main: { falha: false, cron: 0 } }
};
K.TYPES = { set: 'configuração', tenant: 'cliente', store: 'loja', seller: 'vendedor', tag: 'tag', user: 'usuário' };
K.obj = t => { const o = {}; for (const [id, d] of Object.entries(SEED[t] || {})) o[id] = d; for (const [k, d] of Object.entries(T.coll('tcard'))) if (d.t === t) o[d.id] = d.d; return o; };
K.all = t => Object.entries(K.obj(t)).map(([id, d]) => ({ id, ...d }));
K.one = (t, id) => { const d = K.obj(t)[id]; return d ? { id, ...d } : null; };
K.put = (t, id, d, quiet) => {
  const old = K.obj(t)[id], nd = { ...(old || {}), ...d }; delete nd.id;
  if (!quiet) { const dif = Object.keys(d).filter(k => k !== 'id' && String(old?.[k] ?? '') !== String(nd[k] ?? '')).map(k => ({ k, de: String(old?.[k] ?? '').slice(0, 80), para: String(nd[k] ?? '').slice(0, 80) })); if (old && !dif.length) return Promise.resolve(true); audit(t, id, nd.name || nd.label || id, old ? 'editou' : 'criou', dif, nd.tenant || (t === 'tenant' ? id : '')); }
  return T.save('tcard', `${t}-${id}`, { t, id, d: nd });
};
/* Visão escolhida: 'admin' ou 'gestor:cliente' */
const visao = () => { const r = T.ls.get('role', 'admin'); if (r === 'gestor') return T.casa ? 'admin' : 'gestor:demo'; return r.startsWith('gestor:') && !K.one('tenant', r.slice(7)) ? 'admin' : r; };
K.vis = visao; K.role = () => visao() === 'admin' ? 'admin' : 'gestor'; K.gt = () => visao() === 'admin' ? '' : visao().slice(7);
K.mine = t => { const g = K.gt(); return K.all(t).filter(x => !g || (t === 'tenant' ? x.id === g : x.tenant === g)); };

/* Sessão: eventos e histórico deste navegador, num documento só */
const sid = 's' + T.uid(); const ses = { at: Date.now(), ev: [], au: [] }; let tm;
const keep = () => { clearTimeout(tm); tm = setTimeout(() => T.save('ses', sid, { at: ses.at, ev: ses.ev.slice(-300), au: ses.au.slice(-200) }), 900); };
/* No app próprio, o que foi gravado com a antiga loja de demonstração não aparece */
const real = x => !T.casa || x.tenant !== 'demo';
const audit = (t, id, nome, acao, dif, tenant) => { ses.au.push({ at: Date.now(), t, id, nome, acao, dif, tenant, por: T.casa ? T.eu?.nome || 'Equipe' : K.role() === 'admin' ? 'Administrador' : 'Gestor' }); keep(); };
K.audits = () => [...Object.entries(T.coll('ses')).filter(([k]) => k !== sid).flatMap(([, d]) => d.au || []), ...ses.au].filter(real).sort((a, b) => b.at - a.at);

/* 30 dias de movimento de exemplo, sempre igual */
const seedEv = T.casa ? [] : (() => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, o = [], ps = [['sul', 'marcus', 'K7M2QX', 5], ['barra', 'cidney', 'B4T9WN', 6], ['barra', 'juliana', 'H3R6JP', 4], ['barra', 'rafael', 'D8V5FA', 2], ['barra', 'patricia', '', 1]], t0 = +T.fromKey(T.hoje());
  for (let d = 1; d <= 30; d++) for (const [st, se, tag, w] of ps) for (let i = 0, q = Math.floor(r() * w + (T.wd(T.addD(T.hoje(), -d)) ? .6 : 0)); i < q; i++) {
    const at = t0 - d * 864e5 + (9 + r() * 9) * 36e5, src = tag ? (r() < .7 ? 'nfc' : 'qr') : 'link', c = r() < .72, e = (name, act = '') => o.push({ id: 'x' + o.length, at: at + o.length % 60 * 1000, tenant: 'demo', st, se, tag, name, act, src, cons: c, status: c ? 'enviado' : 'interno', why: c ? '' : 'sem consentimento' });
    if (tag) e('VisitaLoja'); e('ViewContent'); if (r() < .42) e('Contact', 'whatsapp'); if (r() < .16) e('Lead', 'vcard'); if (r() < .12) e('FindLocation', r() < .5 ? 'waze' : 'maps');
  } return o; })();
K.events = () => { const g = K.gt(), l = [...seedEv, ...Object.entries(T.coll('ses')).filter(([k]) => k !== sid).flatMap(([, d]) => d.ev || []), ...ses.ev].filter(real).sort((a, b) => b.at - a.at); return g ? l.filter(e => e.tenant === g) : l; };
K.own = () => ses.ev;

/* Motor de eventos */
const WAIT = [1, 5, 15, 60, 240]; K.WAIT = WAIT;
K.vid = (() => { let v = T.ls.get('vid'); if (!v) T.ls.set('vid', v = T.uid()); return v; })();
K.cons = tn => { const c = T.ls.get('cons.' + tn); return c && Date.now() - c.at < 180 * 864e5 ? c.v : null; };
const envia = e => { if (T.casa) { e.status = 'interno'; e.why = 'prévia, nada vai para a Meta'; } else if (K.obj('set').main.falha) { const w = WAIT[e.att || 0]; e.att = (e.att || 0) + 1; if (w) { e.status = 'fila'; e.next = Date.now() + w * 6e4; e.why = `Meta recusou, reenvio ${e.att} de 5`; } else { e.status = 'descartado'; e.next = 0; e.why = 'falhou em todas as tentativas'; } } else { e.status = 'enviado'; e.next = 0; e.why = 'simulado'; } };
K.track = (name, { st, se = '', tag = '', src = 'link', act = '', bot = false }) => {
  const s = K.one('store', st), tn = K.one('tenant', s?.tenant); if (!s?.status || !tn?.status) return null;
  if (name === 'VisitaLoja' && !['nfc', 'qr'].includes(src)) return null;
  if (ses.ev.filter(e => Date.now() - e.at < 6e4).length >= 60) { T.toast('Limite de 60 eventos por minuto atingido. Este foi recusado.'); return null; }
  const c = K.cons(tn.id), e = { id: T.uid(), at: Date.now(), tenant: tn.id, st, se, tag, name, act, src, cons: c === 'sim', status: '', why: '', att: 0, next: 0 };
  const dup = name === 'VisitaLoja' && ses.ev.some(x => x.name === name && x.st === st && x.status !== 'duplicado' && !x.bot && e.at - x.at < 18e5);
  if (bot) { e.bot = true; e.status = 'robô'; e.why = 'prévia de link ou robô'; }
  else if (dup) { e.status = 'duplicado'; e.why = 'mesmo celular em menos de 30 min'; }
  else if (c !== 'sim') { e.status = 'interno'; e.why = c === 'nao' ? 'visitante recusou' : 'aguardando consentimento'; e.esp = c == null; }
  else if (!tn.meta || !tn.pixel_id) { e.status = 'interno'; e.why = 'Meta não configurada'; }
  else envia(e);
  ses.ev.push(e); keep(); K.onTrack?.(e); return e;
};
K.setCons = (tn, v) => { T.ls.set('cons.' + tn, { v, at: Date.now() }); const m = K.one('tenant', tn); if (v === 'sim') ses.ev.filter(e => e.esp && e.tenant === tn).forEach(e => { e.cons = true; e.esp = false; if (m.meta && m.pixel_id) envia(e); else e.why = 'Meta não configurada'; }); else ses.ev.filter(e => e.esp && e.tenant === tn).forEach(e => { e.esp = false; e.why = 'visitante recusou'; }); keep(); K.onTrack?.(); };
K.cron = todos => { let k = 0; ses.ev.filter(e => e.status === 'fila' && (todos || e.next <= Date.now())).forEach(e => { envia(e); k++; }); K.put('set', 'main', { cron: Date.now() }, true); keep(); return k; };

/* Endereços */
/* O domínio vai gravado nas tags e nos QR. No app próprio ele precisa ser definido em Sistema antes de imprimir. */
const dom = () => K.obj('set').main?.dom || '';
K.domOk = () => !T.casa || !!dom();
Object.defineProperty(K, 'DOM', { get: () => dom() || (T.casa ? 'dominio-a-definir' : 'tcard.com.br') });
K.semDom = () => { if (K.domOk()) return false; T.toast('Defina o domínio em Sistema antes de gravar ou imprimir tags.'); return true; };
K.logo = (s, st = '') => s.logo ? `<img src="${T.img(s.logo)}" alt="${esc(s.name)}" ${st}>` : `<strong>${esc(s.name)}</strong>`;
K.link = (st, se) => { const s = K.one('store', st), t = K.one('tenant', s?.tenant), v = se && K.one('seller', se); return `https://${t?.slug}.${K.DOM}/${s?.slug}${v ? '/' + v.slug : ''}`; };
K.tagLink = (c, k) => `https://${K.DOM}/c/${c}/${k}`;
const destino = (st, se, src, tag, redir) => { const s = K.one('store', st), t = s && K.one('tenant', s.tenant), v = se && K.one('seller', se); if (!s?.status || !t?.status) return { v: 'off', src, tag }; if (se && !v?.status) return { v: 'loja', st, src, tag, nota: 'Vendedor inativo: abre a página da loja.' }; return v ? { v: 'card', st: v.store, se, src, tag, redir } : { v: 'loja', st, src, tag, redir }; };
K.resolve = raw => {
  const u = String(raw).trim().replace(/^https?:\/\//, '').split(/[?#]/)[0].replace(/\/+$/, ''), p = u.split('/'), host = p.shift() || '';
  if (p[0] === 'c' && p[1]) { const g = K.one('tag', p[1].toUpperCase()), src = p[2] === 'q' ? 'qr' : p[2] === 'n' ? 'nfc' : 'link'; if (!g?.status) return { v: 'off', nota: g ? 'Tag desativada.' : 'Tag não existe.' }; const sl = g.type === 'seller' && K.one('seller', g.target); return destino(sl ? sl.store : g.target, sl ? g.target : '', src, g.id); }
  if (p[0] === 'admin') return { v: 'admin' };
  const sub = host.endsWith('.' + K.DOM) ? host.slice(0, -K.DOM.length - 1) : p.shift(), find = (t, slug, f = () => true) => { let x = K.all(t).find(y => y.slug === slug && f(y)); if (x) return [x]; const r = K.all('redir').find(y => y.e === t && y.old === slug && K.one(t, y.to) && f(K.one(t, y.to))); return r ? [K.one(t, r.to), true] : []; };
  const [t, r1] = find('tenant', sub); if (!t) return { v: '404' }; if (!t.status) return { v: 'off' };
  if (!p[0]) { const l = K.all('store').filter(s => s.tenant === t.id && s.status); return l.length === 1 ? { v: 'loja', st: l[0].id } : { v: 'cliente', tn: t.id }; }
  const [s, r2] = find('store', p[0], x => x.tenant === t.id); if (!s) return { v: '404' }; if (!p[1]) return destino(s.id, '', 'link', '', r1 || r2);
  let [v, r3] = find('seller', p[1], x => x.store === s.id); if (!v) { [v] = find('seller', p[1], x => x.tenant === t.id); r3 = true; } if (!v) return { v: '404' };
  if (p[2] === 'vcard') return { v: 'vcard', st: v.store, se: v.id }; return destino(v.store, v.id, 'link', '', r1 || r2 || r3);
};
K.on = hex => { const c = parseInt(String(hex || '#888888').slice(1), 16), f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, l = .2126 * f(c >> 16) + .7152 * f(c >> 8 & 255) + .0722 * f(c & 255); return l > .19 ? '#050506' : '#ffffff'; };
K.light = hex => { const c = parseInt(String(hex || '#888888').slice(1), 16), m = v => Math.round(v + (255 - v) * .45); return `rgb(${m(c >> 16)},${m(c >> 8 & 255)},${m(c & 255)})`; };
K.face = v => v?.photo ? `<img src="${T.img(v.photo)}" alt="${esc(v.name)}">` : `<span>${esc((v?.name || '?').split(' ').map(x => x[0]).slice(0, 2).join(''))}</span>`;
K.vcard = v => { const s = K.one('store', v.store), e = x => String(x || '').replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n'), p = v.name.trim().split(' '); return ['BEGIN:VCARD', 'VERSION:3.0', `N:${e(p.slice(1).join(' '))};${e(p[0])};;;`, `FN:${e(v.name)}`, `ORG:${e(s.name)}`, `TITLE:${e(v.role)}`, v.whatsapp && `TEL;TYPE=CELL:+${v.whatsapp}`, s.phone && `TEL;TYPE=WORK:+${s.phone}`, v.email && `EMAIL;TYPE=INTERNET:${e(v.email)}`, `ADR;TYPE=WORK:;;${e(s.address)};${e(s.city)};${e(s.state)};;Brasil`, `URL:${K.link(s.id, v.id)}`, 'END:VCARD'].filter(Boolean).join('\r\n'); };
K.saveVcf = v => T.file(v.slug + '.vcf', K.vcard(v), 'text/vcard');
}
