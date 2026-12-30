# Publicar no Cloudflare (para quem continuar daqui)

Conta `8fc3be0ed7ef9a5c0a55a8bdc0e87bbd`, Worker `thoth-ultra-app`, subdomínio workers.dev `thothassessoria` (já registrado).
Endereço: https://thoth-ultra-app.thothassessoria.workers.dev
Precisa do ambiente "Thoth Ultra App" (libera api.cloudflare.com e o endereço acima). No ambiente padrão o envio dá 403 no proxy.
Situação em 2026-12-29: publicado no endereço de teste (commit 3301269), sem nenhuma chave cadastrada. Banco de teste pronto (`tukpuedelqxkyglhxttu`), sem nenhum usuário.
Nos primeiros segundos depois de criar o Worker, algumas rotas respondem 404 em texto puro do próprio Cloudflare; confira de novo antes de procurar erro.

1. `git clone repositorio.bundle ultra` e trabalhe na cópia. As imagens soltas desta pasta ganham metadados no disco compartilhado, então só o bundle é fiel.
2. `node teste/manifesto.js` mostra o manifesto. Pelo conector do Cloudflare (`execute`), POST `/accounts/{conta}/workers/scripts/thoth-ultra-app/assets-upload-session` com `{ manifest }`. Volta um `jwt` de 1 hora e `buckets`. Sem buckets, o próprio jwt já serve no passo 4.
3. Grave o jwt em `/tmp/jwt` e rode `node teste/sobe-arquivos.js` na raiz da cópia. Ele envia em dois lotes. A última resposta (HTTP 201) traz o jwt de conclusão. Apague `/tmp/jwt`.
4. `npm ci && npx wrangler deploy --dry-run --minify --outdir /tmp/dr`. Envie `/tmp/dr/index.js` pelo `execute`: PUT `/accounts/{conta}/workers/scripts/thoth-ultra-app`, multipart, parte `index.js` do tipo `application/javascript+module`. Confira o sha256 do texto dentro do `execute` antes do PUT. Metadados:
   - `main_module: "index.js"`, `compatibility_date` igual ao `wrangler.jsonc`, `observability: { enabled: true }`
   - `assets: { jwt: <conclusão>, config: { html_handling: "auto-trailing-slash", not_found_handling: "none", _headers: <texto de public/_headers> } }`
   - `bindings`: `{ type: "assets", name: "ASSETS" }` e as três `vars` do `wrangler.jsonc` como `plain_text`
   - `keep_bindings: ["secret_text"]`, para não apagar as chaves que a pessoa cadastrou. Se ela já tiver preenchido `N8N_MCP_URL` no painel, leia o valor antes e mantenha.
5. POST `/accounts/{conta}/workers/scripts/thoth-ultra-app/subdomain` com `{ enabled: true, previews_enabled: false }`.
6. Confira: `/entrar` abre com os cabeçalhos de `_headers`; `/api/eu` e `/api/docs` dão 401 sem sessão (503 se faltar o segredo do banco); POST sem Origin dá 403; `/src/index.js` dá 404.

## Subdomínio próprio (ultra.thothassessoria.com)
O domínio não usa o DNS do Cloudflare, e o Worker só aceita domínio próprio de zona hospedada lá. Por isso existe o projeto Pages `thoth-ultra-app` (https://thoth-ultra-app.pages.dev): ele só repassa tudo ao Worker pela ligação de serviço `APP` (código em `entrada/_worker.js`). O domínio está cadastrado nesse projeto e depende de um CNAME `ultra` apontando para `thoth-ultra-app.pages.dev` no DNS do domínio.
Publicar versão nova continua igual: só o Worker muda, o Pages não precisa ser reenviado.
O login vale por endereço: quem entrou em um precisa entrar de novo no outro.

## Chaves, sempre digitadas pela pessoa no painel do Cloudflare, nunca no chat
Worker thoth-ultra-app > Settings > Variables and Secrets:
- `SUPABASE_SECRET` (Secret): Supabase > Project Settings > API Keys > Secret keys
- `N8N_TOKEN` (Secret): n8n > Settings > Instance-level MCP > Connect > API key. Gerar outra derruba a anterior.
- `N8N_MCP_URL` (texto): o Server URL da mesma tela, termina em `/mcp-server/http`
- `CLICKUP_TOKEN` (Secret): ClickUp > Settings > Apps > API Token

Primeiro acesso: criar o usuário em Supabase > Authentication > Users, desligar o cadastro aberto e rodar `select primeiro_admin('email','Nome')`.
Aviso para a pessoa: com as chaves cadastradas, mover uma tarefa para "subir conteúdo" publica de verdade, também no endereço de teste.
