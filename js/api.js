// Cliente mínimo de Supabase: sesión, funciones, documentos y copia local para cuando no hay datos.
import { API, LLAVE } from './config.js';
export const guardar = (k, v) => { try { v === null ? localStorage.removeItem('minga.' + k) : localStorage.setItem('minga.' + k, JSON.stringify(v)); } catch { /* sin espacio */ } };
export const leer = k => { try { return JSON.parse(localStorage.getItem('minga.' + k)); } catch { return null; } };
let sesion = leer('sesion');
export const haySesion = () => !!sesion;
export const miId = () => sesion?.id;
export class SinRed extends Error { constructor() { super('No hay internet en este momento.'); } }
const avisarSalida = () => dispatchEvent(new Event('minga:salida'));

async function pedir(ruta, op = {}) {
  try { return await fetch(API + ruta, op); } catch { throw new SinRed(); }
}
function poner(j) { sesion = { id: j.user.id, acceso: j.access_token, renovar: j.refresh_token, vence: Date.now() + (j.expires_in - 60) * 1000 }; guardar('sesion', sesion); }
let renovando = null;
async function ficha() {
  if (!sesion) return null;
  if (Date.now() < sesion.vence) return sesion.acceso;
  renovando ??= (async () => {
    const r = await pedir('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: LLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: sesion.renovar }) });
    if (r.ok) poner(await r.json());
    else if (r.status < 500) { olvidar(); avisarSalida(); throw new Error('Tu sesión terminó. Entra otra vez.'); }
    else throw new SinRed();
  })().finally(() => { renovando = null; });
  await renovando; return sesion.acceso;
}
// la llave pública va en "apikey"; "Authorization" solo se envía cuando hay una persona con sesión
const cab = (f, tipo = 'application/json') => ({ apikey: LLAVE, ...(tipo && { 'Content-Type': tipo }), ...(f && { Authorization: 'Bearer ' + f }) });
function olvidar() { sesion = null; for (const k of Object.keys(localStorage)) if (k.startsWith('minga.') && k !== 'minga.voz') localStorage.removeItem(k); }

const CON_COPIA = new Set(['inicio', 'buscar_empleos', 'buscar_cursos', 'empleos_para_mi', 'ver_empleo', 'ver_curso']);
export async function rpc(nombre, datos = {}) {
  const clave = 'copia.' + nombre + JSON.stringify(datos);
  try {
    const f = await ficha();
    const r = await pedir('/rest/v1/rpc/' + nombre, { method: 'POST', headers: cab(f), body: JSON.stringify(datos) });
    const t = await r.text(); const j = t ? JSON.parse(t) : null;
    if (!r.ok) {
      if (j?.hint === 'sesion' && sesion) { olvidar(); avisarSalida(); }
      throw new Error(j?.code === 'P0001' ? j.message : 'No se pudo completar. Intenta otra vez.');
    }
    if (CON_COPIA.has(nombre)) guardar(clave, j);
    return j;
  } catch (e) {
    if (e instanceof SinRed && CON_COPIA.has(nombre)) { const c = leer(clave); if (c) { dispatchEvent(new Event('minga:copia')); return c; } }
    throw e;
  }
}
export async function cuenta(datos) {
  const r = await pedir('/functions/v1/cuenta', { method: 'POST', headers: cab(await ficha()), body: JSON.stringify(datos) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo completar. Intenta otra vez.');
  if (datos.accion === 'eliminar') olvidar();
  return j;
}
export async function entrar(celular, clave) {
  const r = await pedir('/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: LLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `593${celular.slice(1)}@celular.invalid`, password: clave }) });
  if (r.status === 429) throw new Error('Muchos intentos seguidos. Espera unos minutos.');
  if (!r.ok) throw new Error('El celular o la clave no son correctos.');
  poner(await r.json());
}
export async function salir() {
  try { const f = await ficha(); await pedir('/auth/v1/logout?scope=local', { method: 'POST', headers: cab(f, null) }); } catch { /* igual se sale */ }
  olvidar();
}
const ruta = r => r.split('/').map(encodeURIComponent).join('/');
export async function subirDocumento(nombre, archivo) {
  const r = `${sesion.id}/${crypto.randomUUID()}.${{ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[archivo.type]}`;
  const x = await pedir('/storage/v1/object/documentos/' + ruta(r), { method: 'POST', headers: cab(await ficha(), archivo.type), body: archivo });
  if (!x.ok) throw new Error('No se pudo subir el documento.');
  try { await rpc('registrar_documento', { p_nombre: nombre, p_ruta: r, p_tamano: archivo.size }); } catch (e) { await borrarArchivo(r).catch(() => {}); throw e; }
}
export async function abrirDocumento(r) {
  const x = await pedir('/storage/v1/object/authenticated/documentos/' + ruta(r), { headers: cab(await ficha(), null) });
  if (!x.ok) throw new Error('No se pudo abrir el documento.'); return x.blob();
}
export async function borrarArchivo(r) {
  const x = await pedir('/storage/v1/object/documentos', { method: 'DELETE', headers: cab(await ficha()), body: JSON.stringify({ prefixes: [r] }) });
  if (!x.ok) throw new Error('No se pudo borrar.');
}
