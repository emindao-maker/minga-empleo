// Servidor de pruebas: sirve la app y responde como Supabase usando un PostgreSQL local.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { pathToFileURL } from 'node:url';
import pg from 'pg';
const raiz = path.resolve(import.meta.dirname, '..'), P = +process.env.PUERTO || 8123, SERV = 'servicio';
const pool = new pg.Pool({ host: '/var/run/postgresql', user: 'postgres', database: 'minga' });
const archivos = new Map(); let manejador;
globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: `http://localhost:${P}`, SUPABASE_SERVICE_ROLE_KEY: SERV })[k] }, serve: h => { manejador = h; } };
await import(pathToFileURL(path.join(raiz, 'supabase/functions/cuenta/index.ts')));
const quien = req => { const t = (req.headers.authorization || '').replace('Bearer ', ''); if (t === SERV) return { rol: 'service_role' }; if (/^t-/.test(t)) { const [, id, exp] = t.match(/^t-(.{36})-(\d+)$/) || []; return +exp > Date.now() ? { rol: 'authenticated', id } : { vencido: true }; } return { rol: 'anon' }; };
async function como(q, f) { const c = await pool.connect(); try { await c.query('begin'); await c.query(`select set_config('request.jwt.claims',$1,true)`, [JSON.stringify({ sub: q.id || '' })]); await c.query(`set local role ${q.rol}`); const r = await f(c); await c.query('commit'); return r; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } }
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json' };
const sesion = id => ({ access_token: `t-${id}-${Date.now() + 3600e3}`, refresh_token: `r-${id}`, expires_in: 3600, user: { id } });
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), j = (c, s = 200) => { res.writeHead(s, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); res.end(c === undefined ? '' : JSON.stringify(c)); };
  const trozos = []; for await (const t of req) trozos.push(t); const cuerpo = Buffer.concat(trozos); const datos = () => cuerpo.length ? JSON.parse(cuerpo) : {};
  try {
    const q = quien(req); if (q.vencido) return j({ message: 'JWT expired' }, 401);
    if (u.pathname.startsWith('/rest/v1/rpc/')) {
      const f = u.pathname.split('/').pop().replace(/\W/g, ''), d = datos(), k = Object.keys(d).map(x => x.replace(/\W/g, ''));
      try { const r = await como(q, c => c.query(`select public.${f}(${k.map((x, i) => `${x}=>$${i + 1}`).join(',')}) as r`, k.map(x => d[x] !== null && typeof d[x] === 'object' && !Array.isArray(d[x]) ? JSON.stringify(d[x]) : d[x]))); return j(r.rows[0].r === '' ? null : r.rows[0].r); }
      catch (e) { if (e.code !== 'P0001') console.log('SQL', f, e.message); return j({ code: e.code, message: e.message, hint: e.hint }, e.code === '42501' ? 403 : 400); }
    }
    if (u.pathname === '/auth/v1/token') {
      const d = datos();
      if (u.searchParams.get('grant_type') === 'refresh_token') return j(sesion(d.refresh_token.slice(2)));
      const r = await pool.query('select id from auth.users where email=$1 and clave=$2', [d.email, d.password]); return r.rows[0] ? j(sesion(r.rows[0].id)) : j({ error_code: 'invalid_credentials' }, 400);
    }
    if (u.pathname === '/auth/v1/logout') return j({});
    if (u.pathname === '/auth/v1/user') return q.id ? j({ id: q.id }) : j({}, 401);
    if (u.pathname.startsWith('/auth/v1/admin/users')) {
      if (q.rol !== 'service_role') return j({}, 403); const id = u.pathname.split('/')[5], d = datos();
      if (req.method === 'POST') return j((await pool.query('insert into auth.users(email,clave) values($1,$2) returning id', [d.email, d.password])).rows[0]);
      if (req.method === 'PUT') { await pool.query('update auth.users set clave=$2 where id=$1', [id, d.password]); return j({ id }); }
      await pool.query('delete from auth.users where id=$1', [id]); return j({});
    }
    if (u.pathname === '/functions/v1/cuenta') { const r = await manejador(new Request('http://x/', { method: req.method, headers: { ...req.headers, 'x-forwarded-for': '1.1.1.1' }, body: cuerpo.length ? cuerpo : undefined })); res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text()); }
    if (u.pathname.startsWith('/storage/v1/object/')) {
      const r = decodeURIComponent(u.pathname.slice('/storage/v1/object/'.length));
      if (req.method === 'DELETE') { for (const n of datos().prefixes) { const x = await como(q, c => c.query('delete from storage.objects where bucket_id=$1 and name=$2', [r, n])); if (x.rowCount) archivos.delete(n); } return j([]); }
      const n = r.replace(/^(authenticated\/)?documentos\//, '');
      if (req.method === 'POST') { await como(q, c => c.query("insert into storage.objects(bucket_id,name) values('documentos',$1)", [n])); archivos.set(n, [cuerpo, req.headers['content-type']]); return j({ Key: n }); }
      const x = await como(q, c => c.query("select 1 from storage.objects where bucket_id='documentos' and name=$1", [n])); if (!x.rowCount) return j({ message: 'Object not found' }, 400);
      res.writeHead(200, { 'content-type': archivos.get(n)[1] }); return res.end(archivos.get(n)[0]);
    }
    let f = path.join(raiz, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f)) { res.writeHead(404); return res.end('no'); }
    let b = fs.readFileSync(f); if (u.pathname.endsWith('config.js')) b = `export const API='http://localhost:${P}',LLAVE='anon',REPO='';`; if (u.pathname === '/') b = b.toString().replace(/https:\/\/\w+\.supabase\.co/g, `http://localhost:${P}`);
    res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(b);
  } catch (e) { console.log('ERR', req.method, u.pathname, e.message); j({ message: e.message, code: e.code }, e.code === '42501' ? 403 : 500); }
}).listen(P, () => console.log('listo', P));
