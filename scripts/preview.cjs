const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = fs.realpathSync(path.resolve(__dirname, '..'));
const files = new Set(['index.html', 'style.css', 'script.js', 'bouquet3d.js', 'hero-carousel.js']);
const types = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'
}));
const server = http.createServer((req, res) => {
  if (!['localhost:8768','127.0.0.1:8768'].includes(req.headers.host)) return res.writeHead(403).end();
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  try {
    const name = decodeURIComponent(req.url.split('?')[0].slice(1)) || 'index.html';
    const mime = types.get(path.extname(name));
    if (!mime || (!files.has(name) && !/^assets\/(images|models|vendor)\/[\w./-]+$/.test(name)) ||
        name.split('/').some(part => part.startsWith('.'))) return res.writeHead(404).end();
    const file = fs.realpathSync(path.join(root, name));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type': mime, 'Cache-Control': 'no-cache'});
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
});
server.listen(8768, '127.0.0.1');
