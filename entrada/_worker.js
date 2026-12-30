/* Só repassa para o Worker thoth-ultra-app. Existe porque o subdomínio usa CNAME fora do Cloudflare. */
export default { fetch: (rq, env) => env.APP.fetch(rq) };
