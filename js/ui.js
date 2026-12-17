import { guardar, leer } from './api.js';
import { CATEGORIAS, UNIDADES, TIPOS, PROVINCIAS, CANTONES } from './datos.js';
class Crudo { constructor(t) { this.t = t; } toString() { return this.t; } }
export const crudo = t => new Crudo(t);
const esc = v => v instanceof Crudo ? v.t : Array.isArray(v) ? v.map(esc).join('') : v === null || v === undefined || v === false || v === true ? '' : String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const h = (s, ...v) => new Crudo(s.reduce((a, x, i) => a + x + (i < v.length ? esc(v[i]) : ''), ''));
export const $ = (s, r = document) => r.querySelector(s); export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const ico = (n, c = '') => h`<svg class="ico ${c}" aria-hidden="true"><use href="img/iconos.svg#${n}"/></svg>`;

let reloj; export function mensaje(t, malo) { const m = $('#mensaje'); m.textContent = t; m.className = 'visible' + (malo ? ' malo' : ''); clearTimeout(reloj); reloj = setTimeout(() => { m.className = ''; }, malo ? 6000 : 3500); }

export function hace(f) { const s = (Date.now() - new Date(f)) / 1000; if (s < 3600) return s < 120 ? 'recién' : `hace ${Math.round(s / 60)} min`; if (s < 86400) { const n = Math.round(s / 3600); return `hace ${n} ${n === 1 ? 'hora' : 'horas'}`; } const d = Math.floor(s / 86400); return d < 2 ? 'ayer' : d < 30 ? `hace ${d} días` : fecha(f); }
export const fecha = f => new Date(/^\d{4}-\d\d-\d\d$/.test(f) ? f + 'T12:00' : f).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
export const dinero = n => '$' + Number(n).toLocaleString('es-EC', { minimumFractionDigits: n % 1 ? 2 : 0 });
export const pago = e => e.pago && e.pago_unidad !== 'convenir' ? `${dinero(e.pago)} ${UNIDADES[e.pago_unidad]}` : 'Pago a convenir';
export const lugar = e => [e.canton, e.provincia].filter(Boolean).join(', ');
export const cat = c => (CATEGORIAS[c] || CATEGORIAS.otros);
export const limpiarCel = v => String(v || '').replace(/\D/g, '').replace(/^593/, '0');
export const celOk = c => /^09\d{8}$/.test(c);
export const wa = (cel, t) => `https://wa.me/${cel ? '593' + cel.slice(1) : ''}?text=${encodeURIComponent(t)}`;

// ── voz: leer en alto y dictar ──
export const puedeHablar = 'speechSynthesis' in window;
export function hablar(t) {
  if (!puedeHablar) return; const s = speechSynthesis; if (s.speaking) { s.cancel(); return; }
  const u = new SpeechSynthesisUtterance(t), v = s.getVoices().filter(x => x.lang.startsWith('es')); u.lang = 'es-EC'; u.voice = v.find(x => /EC|CO|MX|US|419/.test(x.lang)) || v[0] || null; u.rate = .92; s.speak(u);
}
export const botonVoz = h`${puedeHablar ? h`<button type="button" class="voz" data-a="escuchar" aria-label="Escuchar esta página">${ico('volume')}<span>Escuchar</span></button>` : ''}`;
const Oido = window.SpeechRecognition || window.webkitSpeechRecognition;
export const puedeDictar = !!Oido;
export function dictar(campo, boton) {
  const r = new Oido(); r.lang = 'es-EC'; boton.classList.add('oyendo'); r.onresult = e => { const t = e.results[0][0].transcript; campo.value = campo.tagName === 'TEXTAREA' && campo.value ? campo.value.trim() + ' ' + t : t[0].toUpperCase() + t.slice(1); campo.dispatchEvent(new Event('input', { bubbles: true })); };
  r.onerror = e => { if (e.error === 'not-allowed') mensaje('Permite el micrófono para poder dictar.', true); }; r.onend = () => boton.classList.remove('oyendo'); r.start();
}

// ── piezas de formulario ──
let n = 0;
export function campo({ nombre, etiqueta, valor = '', tipo = 'text', ayuda, pide, largo, extra = '', dicta = true }) {
  const id = 'c' + (++n), v = dicta && puedeDictar && ['text', 'area'].includes(tipo);
  return h`<div class="campo"><label for="${id}">${etiqueta}</label>${ayuda ? h`<p class="ayuda" id="${id}a">${ayuda}</p>` : ''}<div class="caja ${v ? 'con-voz' : ''}">${tipo === 'area'
    ? h`<textarea id="${id}" name="${nombre}" rows="5" maxlength="${largo || 600}" ${pide ? 'required' : ''} ${ayuda ? h`aria-describedby="${id}a"` : ''} ${crudo(extra)}>${valor}</textarea>`
    : h`<input id="${id}" name="${nombre}" type="${tipo}" value="${valor}" maxlength="${largo || 90}" ${pide ? 'required' : ''} ${ayuda ? h`aria-describedby="${id}a"` : ''} ${tipo === 'tel' ? crudo('inputmode="numeric" autocomplete="tel"') : ''} ${crudo(extra)}>`}${v ? h`<button type="button" class="dictar" data-a="dictar" data-para="${id}" aria-label="Dictar ${etiqueta}">${ico('microphone')}</button>` : ''}</div></div>`;
}
export function lista({ nombre, etiqueta, opciones, valor = '', vacio, pide }) { const id = 'c' + (++n); return h`<div class="campo"><label for="${id}">${etiqueta}</label><select id="${id}" name="${nombre}" ${pide ? 'required' : ''}>${vacio !== undefined ? h`<option value="">${vacio}</option>` : ''}${Object.entries(opciones).map(([k, t]) => h`<option value="${k}" ${k === String(valor ?? '') ? 'selected' : ''}>${t}</option>`)}</select></div>`; }
export function fichas({ nombre, etiqueta, opciones, valor, varias, ayuda }) { const s = [].concat(valor ?? []); return h`<fieldset class="campo fichas"><legend>${etiqueta}</legend>${ayuda ? h`<p class="ayuda">${ayuda}</p>` : ''}<div>${Object.entries(opciones).map(([k, t]) => h`<label><input type="${varias ? 'checkbox' : 'radio'}" name="${nombre}" value="${k}" ${s.includes(k) ? 'checked' : ''}><span>${t}</span></label>`)}</div></fieldset>`; }
export const oficios = (valor, { varias = true, etiqueta = '¿En qué quieres trabajar?', ayuda = 'Marca hasta 6. Te avisaremos cuando salga algo.' } = {}) => h`<fieldset class="campo oficios"><legend>${etiqueta}</legend>${ayuda ? h`<p class="ayuda">${ayuda}</p>` : ''}<div>${Object.entries(CATEGORIAS).map(([k, c]) => h`<label><input type="${varias ? 'checkbox' : 'radio'}" name="${varias ? 'categorias' : 'categoria'}" value="${k}" ${[].concat(valor || []).includes(k) ? 'checked' : ''} ${varias ? '' : 'required'}><span>${ico(c[1])}${c[0]}</span></label>`)}</div></fieldset>`;
export const opcProvincias = Object.fromEntries(PROVINCIAS.map(p => [p, p]));
export const donde = (p, c, pide = true) => h`${lista({ nombre: 'provincia', etiqueta: 'Provincia', opciones: opcProvincias, valor: p, vacio: 'Elige tu provincia', pide })}${campo({ nombre: 'canton', etiqueta: 'Cantón', valor: c, largo: 60, extra: 'list="cantones" autocomplete="off"' })}<datalist id="cantones">${(CANTONES[p] || []).map(x => h`<option value="${x}">`)}</datalist>`;
export function leerForma(f) { const d = {}; for (const [k, v] of new FormData(f)) { const t = typeof v === 'string' ? v.trim() : v; if ($$(`[name="${k}"][type=checkbox]`, f).length) (d[k] ??= []).push(t); else d[k] = t; } for (const i of $$('[type=checkbox]', f)) d[i.name] ??= []; return d; }

export const cartulina = e => h`<a class="cartulina ${TIPOS[e.tipo][1]}" href="#/empleo/${e.id}"><span class="cinta">${ico(cat(e.categoria)[1])}${TIPOS[e.tipo][0]}</span><strong>${e.titulo}</strong><span class="pago">${pago(e)}</span><span class="dato">${ico('map-pin')}${lugar(e)}</span><span class="dato">${e.empresa ? h`${e.empresa} · ` : ''}${hace(e.creado)}${e.postule ? h` · <b>${e.postule === 'app' ? 'Ya postulaste' : 'Ya escribiste'}</b>` : ''}${e.estado === 'cerrado' ? h` · <b>Cerrado</b>` : ''}${e.estado === 'oculto' ? h` · <b>En revisión</b>` : ''}</span></a>`;
export const hojaCurso = c => h`<a class="hoja" href="#/curso/${c.id}"><span class="cinta">${ico(cat(c.categoria)[1])}${c.costo > 0 ? dinero(c.costo) : 'Gratis'} · ${{ presencial: 'Presencial', en_linea: 'En línea', mixta: 'Mixto' }[c.modalidad]}</span><strong>${c.titulo}</strong><span class="dato">${c.institucion}${c.verificada ? '' : ' · sin verificar'}</span></a>`;
export const vacia = (t, x, boton = '') => h`<div class="vacia"><strong>${t}</strong><p>${x}</p>${boton}</div>`;

export async function compartir(titulo, texto, url, archivo) {
  const d = { title: titulo, text: texto + (url ? '\n' + url : '') };
  if (archivo && navigator.canShare?.({ files: [archivo] })) d.files = [archivo];
  if (navigator.share && (!archivo || d.files)) { try { await navigator.share(d); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  if (!archivo) { open(wa('', d.text), '_blank', 'noopener'); return true; }
  return null;
}
export const direccion = r => location.origin + location.pathname + r;
export { guardar, leer };
