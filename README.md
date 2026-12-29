# Thoth Ultra App

Íbis, Reportados e T.Card em um endereço próprio, com login da equipe e link de aprovação para o cliente.

- `public/`: as telas. `nuvem.js` liga o app ao servidor; `aprovar.*` é a página do cliente; `entrar.*` é o login.
- `src/`: o servidor (Cloudflare Workers). `conexoes.js` tem a lista fechada do que o app pode pedir ao n8n e ao ClickUp.
- `supabase/migrations/`: o banco. As tabelas são fechadas; só o servidor acessa.
- `teste/`: testes com imitações, sem tocar em nada real.

## Colocar no ar

1. Crie um projeto no Supabase (região São Paulo), rode `supabase/migrations/0001_inicio.sql` e desligue o cadastro aberto em Authentication.
2. Crie o primeiro usuário em Authentication e rode `select primeiro_admin('email', 'Nome');`. As outras pessoas entram pela tela Conta e equipe.
3. Em `wrangler.jsonc`, preencha `SUPABASE_URL` e `N8N_MCP_URL` (termina em `/mcp-server/http`).
4. Cadastre as chaves no Cloudflare, nunca no código: `npx wrangler secret put SUPABASE_SECRET` e o mesmo para `SUPABASE_PUBLICA`, `N8N_TOKEN` e `CLICKUP_TOKEN`.
5. `npx wrangler deploy`.

Mover uma tarefa para "subir conteúdo" programa e publica posts de verdade, também a partir de um endereço de teste.

## Testar

`npm install`, `teste/banco.sh`, `teste/servidor.sh` em outro terminal, `node teste/api.js`. Rode `teste/banco.sh` de novo antes de `node teste/tela.js [pdf de aprovação]`.

## Pendências conhecidas

- Nada é apagado: itens tirados da tela e versões anteriores ficam em `docs_versoes`, e as imagens ficam no Storage. O administrador baixa uma cópia em Conta e equipe (sem as imagens).
- O plano grátis do Supabase não tem backup automático.
- O T.Card aqui ainda é a demonstração. O sistema real é uma instalação separada, em PHP.
- A Íbis ainda programa os posts lendo o PDF anexado na tarefa, não os posts aprovados no app.
