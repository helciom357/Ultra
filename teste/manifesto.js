/* Lista os arquivos públicos no formato que o Cloudflare pede para o envio direto. */
const fs = require('fs'), path = require('path'), c = require('crypto'); const m = {};
const v = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) return v(p); if (e.name === '_headers') return; const b = fs.readFileSync(p); m['/' + path.relative('public', p)] = { hash: c.createHash('sha256').update(b.toString('base64') + path.extname(p).slice(1)).digest('hex').slice(0, 32), size: b.length }; });
v('public'); console.log(JSON.stringify(m)); if (require.main !== module) module.exports = m;
