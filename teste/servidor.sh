#!/bin/bash
# Roda o servidor do app no computador, ligado às imitações.
export WRANGLER_SEND_METRICS=false CI=1
exec npx wrangler dev --local --port 8787 --var SUPABASE_URL:http://127.0.0.1:8200 --var SUPABASE_SECRET:sb_secret_x --var SUPABASE_PUBLICA:sb_publishable_x --var N8N_MCP_URL:http://127.0.0.1:8200/mcp --var N8N_TOKEN:tn8n --var CLICKUP_TOKEN:pkcu --var CLICKUP_URL:http://127.0.0.1:8200/clickup/
