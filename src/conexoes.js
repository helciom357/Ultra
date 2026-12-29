import { Erro } from './erro.js';

/* O que o app pode pedir ao n8n e ao ClickUp. Fora desta lista, o servidor recusa. */
const PID = 'Zt7dEtZ9JZjqpowg', WS = '9013058853', AG = 'RdWHZLN7EdQacyzT', EQ = 'sshabCQiB3iWwpvU', WF = 'BgMPJHeMPQ2LVzjx', PUB = 'SHwkl32ZWiKFxGHm';
const TAB = ['8ItTKr9mxB3Y9wpn', '8Lh43jUuIsV8Q0kA', 'npXZkta030TpvKKt', 'SbqyEwUW88Ut8gnG', 'pt6MSiDcHpigOQYn', 'kx4QgRSXRsj4zEiI'];
const ETAPAS = ['para fazer', 'to do', 'em progresso', 'liberado para produção', 'vídeo pronto', 'aprovação interna', 'aprovação cliente', 'aguardando alteração', 'subir conteúdo', 'aprovado', 'conteúdo programado', 'conteúdo postado', 'complete'];
const MOVE = ['para fazer', 'em progresso', 'aprovação interna', 'aprovação cliente', 'aguardando alteração', 'subir conteúdo'];
const nao = m => { throw new Erro(400, 'invalido', m); };
const executa = eu => { if (eu.papel === 'consulta') throw new Erro(403, 'papel', 'seu acesso é só de consulta'); };

/* ---------- n8n, pelo servidor MCP da própria conta ---------- */
let nid = 0;
const n8n = async (env, tool, args) => {
  if (!env.N8N_MCP_URL || !env.N8N_TOKEN) throw new Erro(503, 'desligado', 'a conexão com o n8n ainda não foi configurada');
  let r; try { r = await fetch(env.N8N_MCP_URL, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + env.N8N_TOKEN }, body: JSON.stringify({ jsonrpc: '2.0', id: ++nid, method: 'tools/call', params: { name: tool, arguments: args } }) }); } catch { throw new Erro(502, 'fora', 'o n8n não respondeu'); }
  const t = await r.text();
  if (r.status === 401 || r.status === 403) throw new Erro(503, 'desligado', 'o n8n recusou a chave de acesso'); if (!r.ok) { console.error('n8n', tool, r.status, t.slice(0, 300)); throw new Erro(502, 'fora', 'o n8n não respondeu'); }
  let j; try { j = JSON.parse(/^\s*\{/.test(t) ? t : t.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).findLast(l => l.includes('"result"') || l.includes('"error"'))); } catch { throw new Erro(502, 'fora', 'resposta do n8n sem sentido'); }
  if (j.error) throw new Erro(502, 'ferramenta', String(j.error.message || 'erro no n8n').slice(0, 200));
  const c = (j.result?.content || []).filter(x => x.type === 'text').map(x => x.text).join('');
  if (j.result?.isError) throw new Erro(502, 'ferramenta', c.slice(0, 200) || 'erro no n8n');
  if (j.result?.structuredContent) return j.result.structuredContent; try { return JSON.parse(c); } catch { throw new Erro(502, 'ferramenta', c.slice(0, 200) || 'resposta vazia'); }
};
const linhas = (env, id, x = {}) => n8n(env, 'get_data_table_rows', { dataTableId: id, projectId: PID, limit: 100, skip: 0, ...x });

/* A Íbis confere a permissão pelo telefone. Ele sai do cadastro do n8n aqui no servidor e nunca vai para a tela. */
const cadastro = async (env, eu) => { const p = ((await linhas(env, EQ)).rows || []).find(e => e.ativo !== false && e.nome === eu.nome_ibis); const ap = eu.papel !== 'consulta' && p?.papel === 'aprova'; return { papel: ap ? 'aprova' : 'consulta', fone: ap ? String(p.telefone || '').replace(/\D/g, '') : '' }; };
const filtros = f => { if (!f) return undefined; const l = f.filters; if (!Array.isArray(l) || l.length > 6) nao('filtro inválido'); return { type: 'and', filters: l.map(x => /^\w{1,40}$/.test(x.columnName) && ['eq', 'neq', 'gte', 'gt', 'lt', 'lte'].includes(x.condition) && ['string', 'number', 'boolean'].includes(typeof x.value) ? { columnName: x.columnName, condition: x.condition, value: x.value } : nao('filtro inválido')) }; };

/* ---------- ClickUp ---------- */
const cu = async (env, path, o = {}) => {
  if (!env.CLICKUP_TOKEN) throw new Erro(503, 'desligado', 'a conexão com o ClickUp ainda não foi configurada');
  let r; try { r = await fetch((env.CLICKUP_URL || 'https://api.clickup.com/api/v2/') + path, { ...o, headers: { authorization: env.CLICKUP_TOKEN, 'content-type': 'application/json' } }); } catch { throw new Erro(502, 'fora', 'o ClickUp não respondeu'); }
  if (r.status === 401) throw new Erro(503, 'desligado', 'o ClickUp recusou a chave de acesso'); if (r.status === 429) throw new Erro(429, 'espere', 'muitas consultas seguidas. Espere um minuto');
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Erro(r.status < 500 ? 400 : 502, 'ferramenta', String(j.err || 'o ClickUp recusou').slice(0, 200)); return j;
};
const TASK = /^\w{1,40}$/;

const pode = {
  n8n: {
    get_data_table_rows: async (env, eu, i) => {
      if (i.dataTableId === EQ) { const c = await cadastro(env, eu); return { rows: [{ nome: eu.nome, papel: c.papel, ativo: true }], count: 1 }; }
      if (!TAB.includes(i.dataTableId)) nao('tabela fora do app');
      const s = i.sortBy; if (s && !/^\w{1,40}:(asc|desc)$/.test(s)) nao('ordem inválida'); const f = filtros(i.filter);
      return linhas(env, i.dataTableId, { limit: Math.min(100, Math.max(1, i.limit | 0 || 100)), skip: Math.max(0, i.skip | 0), ...(s ? { sortBy: s } : {}), ...(f ? { filter: f } : {}) });
    },
    search_workflows: async env => { const r = await n8n(env, 'search_workflows', { limit: 200 }); return { data: (r.data || []).map(w => ({ id: w.id, name: w.name, active: w.active })) }; },
    search_workflow_executions: async (env, eu, i) => { if (i.workflowId !== PUB) nao('fluxo fora do app'); const r = await n8n(env, 'search_workflow_executions', { workflowId: PUB, limit: 1 }); return { data: (r.data || []).map(x => ({ startedAt: x.startedAt, status: x.status })) }; },
    call_agent: async (env, eu, i) => {
      const m = String(i.request?.message || '').replace(/^\[remetente:[^\]]*\]\s*/, '').replace(/\[\s*remetente\s*:/gi, '(remetente:').slice(0, 3000).trim(); if (!m) nao('mensagem vazia');
      const c = await cadastro(env, eu), nome = eu.nome.replace(/[|\[\]\n]/g, ' '), s = i.request.sessionId;
      const r = await n8n(env, 'call_agent', { agentId: AG, request: { type: 'message', message: `[remetente: ${nome} | telefone: ${c.fone} | papel: ${c.papel} | canal: tela web]\n${m}`, ...(typeof s === 'string' && s.length < 200 ? { sessionId: s } : {}) } });
      return { ok: r.ok, response: r.response, sessionId: r.sessionId, error: r.error };
    },
    execute_workflow: async (env, eu, i) => {
      executa(eu); if (i.workflowId !== WF) nao('fluxo fora do app'); const b = i.inputs?.webhookData?.body || {}, D = /^\d{4}-\d\d-\d\d$/; if (!b.cliente || String(b.cliente).length > 80 || !D.test(b.inicio) || !D.test(b.fim) || !/^\w{1,20}$/.test(b.tipo || '')) nao('dados do relatório inválidos');
      return n8n(env, 'execute_workflow', { workflowId: WF, executionMode: 'manual', triggerNodeName: 'Gerar para um cliente', inputs: { webhookData: { method: 'POST', body: { cliente: String(b.cliente), tipo: b.tipo, inicio: b.inicio, fim: b.fim } } } });
    },
    get_workflow_execution: async (env, eu, i) => { if (i.workflowId !== WF || !/^\d{1,20}$/.test(i.executionId || '')) nao('execução fora do app'); const r = await n8n(env, 'get_workflow_execution', { workflowId: WF, executionId: i.executionId }); return { execution: { status: r.execution?.status } }; }
  },
  ClickUp: {
    clickup_filter_tasks: async (env, eu, i) => {
      const st = (Array.isArray(i.statuses) ? i.statuses : []).filter(s => ETAPAS.includes(s)), p = Math.min(50, Math.max(0, i.page | 0)); if (!st.length) nao('etapa inválida');
      const q = new URLSearchParams({ page: p, order_by: 'updated', subtasks: 'false', include_closed: 'false' }); st.forEach(s => q.append('statuses[]', s));
      const r = await cu(env, `team/${WS}/task?${q}`), l = r.tasks || [], mais = r.last_page === undefined ? l.length === 100 : !r.last_page;
      return { tasks: l.map(t => ({ id: t.id, name: t.name, status: t.status?.status, url: t.url, date_updated: t.date_updated })), has_more: mais, next_page: mais ? p + 1 : null };
    },
    clickup_get_task_comments: async (env, eu, i) => { if (!TASK.test(i.task_id || '')) nao('tarefa inválida'); const r = await cu(env, `task/${i.task_id}/comment`); return { comments: (r.comments || []).map(c => ({ date: c.date, comment_text: c.comment_text })) }; },
    clickup_update_task: async (env, eu, i) => { executa(eu); if (!TASK.test(i.task_id || '') || !MOVE.includes(i.status)) nao('mudança inválida'); const r = await cu(env, 'task/' + i.task_id, { method: 'PUT', body: JSON.stringify({ status: i.status }) }); console.log('etapa', eu.id, i.task_id, i.status); return { id: r.id, status: r.status?.status }; }
  }
};
export const chama = (env, eu, s, t, i) => { const f = Object.hasOwn(pode, s) && Object.hasOwn(pode[s], t) && pode[s][t]; if (!f) nao('ação fora do app'); return f(env, eu, i); };
