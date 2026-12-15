#!/usr/bin/env node
/* Library Server: a small reference server for the Library App.
   It keeps a library (the same folders and _library catalogue the app uses on Google Drive) in a folder on disk
   and serves it over the Library Server API (docs/SERVER-API.md), so the app works on any device, phones included.
   It can also serve the app itself, so one address gives both.

   No dependencies: Node 18 or newer.  Start it with
     LIBRARY_DIR=/path/to/library KEYS_FILE=keys.json node server/server.mjs
   Settings (environment variables):
     LIBRARY_DIR   folder holding the library (required)
     PORT          port to listen on (default 8787)
     KEYS_FILE     JSON file of access keys: {"keys":[{"key":"…","name":"Sam","role":"editor"}]}
                   roles: "viewer" (read only) or "editor" (read and write). With no keys file, anyone can read and write
     ALLOW_ORIGIN  web addresses allowed to use the API from a browser, comma separated (default *)
     APP_DIR       folder holding the app's files to serve at / (default: the folder above this one)
     NAME          library name shown when connecting (default: the name in _library/library.json)
*/
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.LIBRARY_DIR || '');
const PORT = +(process.env.PORT || 8787);
const APP_DIR = path.resolve(process.env.APP_DIR || path.join(HERE, '..'));
const ORIGINS = (process.env.ALLOW_ORIGIN || '*').split(',').map(s => s.trim()).filter(Boolean);
const VERSION = '1';
if (!process.env.LIBRARY_DIR) { console.error('Set LIBRARY_DIR to the library folder.'); process.exit(1); }
fs.mkdirSync(ROOT, { recursive: true });

function loadKeys() {
  const f = process.env.KEYS_FILE; if (!f) return null;
  try { return JSON.parse(fs.readFileSync(f, 'utf8')).keys || []; } catch (e) { console.error('Could not read KEYS_FILE:', e.message); process.exit(1); }
}
const KEYS = loadKeys();

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };
const mime = p => MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';

/* a library path ("Musicals/Chess/Anthem - Piano-Vocal.pdf") -> a real path inside ROOT, or null if it would leave it */
function safe(rel) {
  rel = String(rel || '').replace(/\\/g, '/');
  if (rel.split('/').some(p => p === '..' || p === '.')) return null;
  const full = path.resolve(ROOT, '.' + path.sep + rel);
  return full === ROOT || full.startsWith(ROOT + path.sep) ? full : null;
}
function who(req) {
  if (!KEYS) return { name: 'anyone', role: 'editor' };
  const h = req.headers.authorization || ''; const k = h.startsWith('Bearer ') ? h.slice(7) : '';
  return KEYS.find(x => x.key && x.key === k) || null;
}
function cors(req, res) {
  const o = req.headers.origin;
  if (ORIGINS.includes('*')) res.setHeader('Access-Control-Allow-Origin', '*');
  else if (o && ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'X-Modified');
}
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

async function api(req, res, ep, q) {
  const u = who(req);
  if (!u) return send(res, 401, { error: 'Access key needed or wrong' });
  const write = req.method !== 'GET';
  if (write && u.role !== 'editor') return send(res, 403, { error: 'This key can only view' });
  if (ep === 'info') {
    let name = process.env.NAME; if (!name) try { name = JSON.parse(await fsp.readFile(path.join(ROOT, '_library/library.json'), 'utf8')).name; } catch (e) { }
    return send(res, 200, { api: VERSION, name: name || path.basename(ROOT), user: u.name, role: u.role });
  }
  const p = safe(q.get('path') || '');
  if (p === null) return send(res, 400, { error: 'Bad path' });
  let st = null; try { st = await fsp.stat(p); } catch (e) { }
  switch (ep) {
    case 'stat':
      if (!st) return send(res, 404, { error: 'Not found' });
      return send(res, 200, { kind: st.isDirectory() ? 'directory' : 'file', size: st.size, modified: st.mtimeMs });
    case 'list': {
      if (!st || !st.isDirectory()) return send(res, 404, { error: 'Not found' });
      const out = [];
      for (const d of await fsp.readdir(p, { withFileTypes: true })) {
        if (d.isDirectory()) out.push({ name: d.name, kind: 'directory' });
        else if (d.isFile()) { const s = await fsp.stat(path.join(p, d.name)); out.push({ name: d.name, kind: 'file', size: s.size, modified: s.mtimeMs }); }
      }
      return send(res, 200, { entries: out });
    }
    case 'json-dir': {
      if (!st || !st.isDirectory()) return send(res, 404, { error: 'Not found' });
      const files = [];
      for (const d of await fsp.readdir(p, { withFileTypes: true }))
        if (d.isFile() && d.name.endsWith('.json')) try { files.push(JSON.parse(await fsp.readFile(path.join(p, d.name), 'utf8'))); } catch (e) { }
      return send(res, 200, { files });
    }
    case 'file':
      if (req.method === 'GET') {
        if (!st || !st.isFile()) return send(res, 404, { error: 'Not found' });
        res.writeHead(200, { 'Content-Type': mime(p), 'Content-Length': st.size, 'X-Modified': String(Math.round(st.mtimeMs)) });
        return fs.createReadStream(p).pipe(res);
      }
      if (req.method === 'PUT') {
        await fsp.mkdir(path.dirname(p), { recursive: true });
        const tmp = p + '.upload-' + process.pid + '-' + Date.now();
        await new Promise((ok, bad) => { const w = fs.createWriteStream(tmp); req.pipe(w); w.on('finish', ok); w.on('error', bad); req.on('error', bad); });
        await fsp.rename(tmp, p);   // whole file appears at once, never half-written
        return send(res, 200, { ok: true });
      }
      if (req.method === 'DELETE') {
        if (!st) return send(res, 404, { error: 'Not found' });
        await fsp.rm(p, { recursive: st.isDirectory() });
        return send(res, 200, { ok: true });
      }
      break;
    case 'mkdir':
      if (req.method === 'POST') { await fsp.mkdir(p, { recursive: true }); return send(res, 200, { ok: true }); }
      break;
  }
  send(res, 404, { error: 'Unknown request' });
}

async function staticFile(req, res, pathname) {
  let rel = decodeURIComponent(pathname); if (rel.endsWith('/')) rel += 'index.html';
  const full = path.resolve(APP_DIR, '.' + rel);
  if (!full.startsWith(APP_DIR) || full.includes(path.sep + 'server' + path.sep)) { res.writeHead(404); return res.end(); }
  try { const st = await fsp.stat(full); if (!st.isFile()) throw 0; res.writeHead(200, { 'Content-Type': mime(full), 'Content-Length': st.size }); fs.createReadStream(full).pipe(res); }
  catch (e) { res.writeHead(404); res.end('Not found'); }
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) {
      cors(req, res);
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
      const m = url.pathname.match(/^\/api\/v1\/([a-z-]+)$/);
      if (!m) return send(res, 404, { error: 'Unknown request' });
      return await api(req, res, m[1], url.searchParams);
    }
    return await staticFile(req, res, url.pathname);
  } catch (e) { console.error(e); if (!res.headersSent) send(res, 500, { error: String(e.message || e) }); else res.end(); }
}).listen(PORT, () => console.log(`Library Server: ${ROOT}\n  app and API on http://localhost:${PORT}\n  ${KEYS ? KEYS.length + ' access key(s)' : 'no access keys: anyone can read and write'}`));
