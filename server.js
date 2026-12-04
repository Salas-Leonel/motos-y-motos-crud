/* MOTOS Y MOTOS - servidor Node.js para Taller de Programación Web.
   API REST + persistencia en archivo JSON (sin base de datos). */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'productos.json');
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MAX_BODY = 15 * 1024 * 1024;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'admin123');
const sessions = new Map();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function send(res, status, payload, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(payload));
}
function readProducts() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!Array.isArray(parsed)) throw new Error('El archivo de productos debe contener un arreglo JSON.');
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
function writeProducts(products) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const temporary = `${DATA_FILE}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(products, null, 2), 'utf8');
  fs.renameSync(temporary, DATA_FILE);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY) {
        reject(Object.assign(new Error('La solicitud supera el límite permitido de 15 MB.'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(Object.assign(new Error('El cuerpo debe contener JSON válido.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function validateProduct(product) {
  if (!product || typeof product !== 'object' || Array.isArray(product)) return 'El producto debe ser un objeto JSON.';
  const required = ['tipo', 'categoria', 'nombre', 'descripcion', 'precio'];
  for (const field of required) {
    if (product[field] === undefined || product[field] === null || String(product[field]).trim() === '') return `El campo ${field} es obligatorio.`;
  }
  if (!['producto', 'servicio'].includes(product.tipo)) return 'El tipo debe ser producto o servicio.';
  if (!Number.isFinite(Number(product.precio)) || Number(product.precio) < 0) return 'El precio debe ser un número válido mayor o igual a cero.';
  if (typeof product.nombre !== 'string' || product.nombre.length > 150) return 'El nombre no puede superar 150 caracteres.';
  return null;
}
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.gif':'image/gif', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.txt':'text/plain; charset=utf-8' };

function getCookie(req, name) {
  const cookies = String(req.headers.cookie || '').split(';');
  const entry = cookies.map(item => item.trim()).find(item => item.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : '';
}
function isAdmin(req) {
  const token = getCookie(req, 'mymotos_admin');
  const expires = sessions.get(token);
  if (!token || !expires) return false;
  if (expires < Date.now()) { sessions.delete(token); return false; }
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  return true;
}
function requireAdmin(req, res) {
  if (isAdmin(req)) return true;
  send(res, 401, { error: 'Debes iniciar sesión como administrador para modificar el catálogo.' });
  return false;
}

async function handleApi(req, res, url) {
  if (url.pathname === '/api/admin/login' && req.method === 'POST') {
    if (!ADMIN_PASSWORD) return send(res, 503, { error: 'Configura ADMIN_PASSWORD en las variables de entorno del servidor.' });
    const body = await readBody(req);
    if (body.usuario !== 'admin' || body.contrasena !== ADMIN_PASSWORD) return send(res, 401, { error: 'Usuario o contraseña incorrectos.' });
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_TTL_MS);
    return send(res, 200, { ok: true, usuario: 'admin', nombre: 'Administrador', rol: 'administrador' }, {
      'Set-Cookie': `mymotos_admin=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_MS / 1000}`
    });
  }
  if (url.pathname === '/api/admin/logout' && req.method === 'POST') {
    sessions.delete(getCookie(req, 'mymotos_admin'));
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'mymotos_admin=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' });
  }
  if (url.pathname === '/api/health' && req.method === 'GET') return send(res, 200, { ok: true, service: 'Motos y Motos API', storage: 'JSON file' });
  if (url.pathname !== '/api/productos' && !url.pathname.startsWith('/api/productos/')) return send(res, 404, { error: 'Ruta API no encontrada.' });
  if (req.method !== 'GET' && !requireAdmin(req, res)) return;
  try {
    const products = readProducts();
    const match = url.pathname.match(/^\/api\/productos\/(\d+)$/);
    if (url.pathname === '/api/productos' && req.method === 'GET') return send(res, 200, products);
    if (url.pathname === '/api/productos' && req.method === 'POST') {
      const body = await readBody(req);
      const problem = validateProduct(body);
      if (problem) return send(res, 400, { error: problem });
      let id = Date.now();
      while (products.some(item => Number(item.id) === id)) id += 1;
      const created = { ...body, id, precio: Number(body.precio) };
      products.push(created); writeProducts(products);
      return send(res, 201, created);
    }
    if (match && req.method === 'PUT') {
      const id = Number(match[1]);
      const index = products.findIndex(item => Number(item.id) === id);
      if (index < 0) return send(res, 404, { error: 'Producto no encontrado.' });
      const body = await readBody(req);
      const updated = { ...products[index], ...body, id };
      const problem = validateProduct(updated);
      if (problem) return send(res, 400, { error: problem });
      updated.precio = Number(updated.precio);
      products[index] = updated; writeProducts(products);
      return send(res, 200, updated);
    }
    if (match && req.method === 'DELETE') {
      const id = Number(match[1]);
      const index = products.findIndex(item => Number(item.id) === id);
      if (index < 0) return send(res, 404, { error: 'Producto no encontrado.' });
      const [deleted] = products.splice(index, 1); writeProducts(products);
      return send(res, 200, { message: 'Producto eliminado correctamente.', producto: deleted });
    }
    return send(res, 405, { error: 'Método no permitido.' }, { Allow: 'GET, POST, PUT, DELETE' });
  } catch (error) {
    console.error('Error en API:', error);
    return send(res, error.status || 500, { error: error.status ? error.message : 'Error interno del servidor.' });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Método no permitido.' });
  let requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  // El archivo de datos se consulta desde la API; no se expone como archivo estático.
  if (requested === '/data' || requested.startsWith('/data/')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Recurso no encontrado.');
  }
  const file = path.resolve(ROOT, `.${requested}`);
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) return send(res, 403, { error: 'Acceso denegado.' });
  fs.stat(file, (error, stats) => {
    if (error || !stats.isFile()) { res.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' }); return res.end('Página no encontrada.'); }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});
server.listen(PORT, HOST, () => console.log(`Motos y Motos disponible en http://localhost:${PORT}`));
