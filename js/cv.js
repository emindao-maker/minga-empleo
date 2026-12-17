// Hoja de vida: una pregunta corta por pantalla, se guarda en cada paso (tesis §6.3 y §7.9.3).
import { h, $, $$, ico, campo, lista, fichas, oficios, donde, leerForma, limpiarCel, celOk, mensaje, botonVoz, guardar, leer, crudo } from './ui.js';
import { rpc, miId, SinRed } from './api.js';
import { EDUCACION, LICENCIAS, IDIOMAS, HORARIOS, CATEGORIAS } from './datos.js';

const pares = a => Object.fromEntries(a.map(x => [x, x]));
const anios = Object.fromEntries(Array.from({ length: 60 }, (_, i) => new Date().getFullYear() - i).map(a => ['' + a, '' + a]));
const repetir = (clave, filas, pinta, otro) => h`<div class="repite" data-clave="${clave}">${(filas?.length ? filas : [{}]).map((f, i) => h`<div class="fila" data-fila>${pinta(f || {})}${filas?.length > 1 || i ? h`<button type="button" class="texto" data-a="quitar-fila">${ico('trash')}Quitar</button>` : ''}</div>`)}</div><button type="button" class="boton claro" data-a="otra-fila" data-clave="${clave}">${ico('plus')}${otro}</button>`;
const filaCert = f => h`${campo({ nombre: 'nombre', etiqueta: 'Nombre del curso', valor: f.nombre })}${campo({ nombre: 'lugar', etiqueta: '¿Dónde lo hiciste?', valor: f.lugar })}${lista({ nombre: 'anio', etiqueta: 'Año', opciones: anios, valor: f.anio, vacio: 'Elige el año' })}`;
const filaTrab = f => h`${campo({ nombre: 'puesto', etiqueta: '¿De qué trabajaste?', valor: f.puesto, ayuda: 'Ejemplo: ayudante de albañil. También cuenta el trabajo en casa o en el campo.' })}${campo({ nombre: 'lugar', etiqueta: '¿Con quién o en qué empresa?', valor: f.lugar })}<div class="dos">${lista({ nombre: 'desde', etiqueta: 'Desde', opciones: anios, valor: f.desde, vacio: 'Año' })}${lista({ nombre: 'hasta', etiqueta: 'Hasta', opciones: anios, valor: f.hasta, vacio: 'Hasta hoy' })}</div>${campo({ nombre: 'tareas', etiqueta: '¿Qué hacías?', valor: f.tareas, tipo: 'area', largo: 400 })}`;
const filaRef = f => h`${campo({ nombre: 'nombre', etiqueta: 'Nombre y apellido', valor: f.nombre })}${campo({ nombre: 'celular', etiqueta: 'Celular', valor: f.celular, tipo: 'tel', largo: 16 })}${fichas({ nombre: 'relacion' + Math.random().toString(36).slice(2, 7), etiqueta: '¿Quién es?', opciones: pares(['Antiguo jefe', 'Profesor', 'Dirigente', 'Vecino', 'Otro']), valor: f.relacion })}`;
const FILAS = { certificados: filaCert, trabajos: filaTrab, referencias: filaRef };
const leerFilas = (f, clave) => $$(`.repite[data-clave=${clave}] [data-fila]`, f).map(x => { const d = {}; for (const e of $$('input,select,textarea', x)) { const k = e.name.startsWith('relacion') ? 'relacion' : e.name; if (e.type === 'radio') { if (e.checked) d[k] = e.value; } else if (e.value.trim()) d[k] = e.value.trim(); } if (d.celular) d.celular = limpiarCel(d.celular); return d; }).filter(d => Object.keys(d).length);

export const PASOS = [
  { t: '¿Cómo te llamas?', v: c => campo({ nombre: 'nombre', etiqueta: 'Nombre y apellido', valor: c.nombre, pide: true, largo: 80, extra: 'minlength="3" autocomplete="name"' }), listo: c => c.nombre },
  { t: '¿Dónde vives?', v: c => h`${donde(c.provincia, c.canton)}${campo({ nombre: 'sector', etiqueta: 'Barrio, parroquia o comunidad', valor: c.sector, ayuda: 'No pongas la dirección exacta. Con el barrio basta.' })}`, listo: c => c.provincia },
  { t: '¿Cómo te contactan?', v: c => h`${campo({ nombre: 'celular', etiqueta: 'Tu celular', valor: c.celular, tipo: 'tel', pide: true, largo: 16 })}${campo({ nombre: 'otro_celular', etiqueta: 'Otro número, por si pierdes el tuyo', valor: c.otro_celular, tipo: 'tel', largo: 16 })}${campo({ nombre: 'otro_de', etiqueta: '¿De quién es ese otro número?', valor: c.otro_de, ayuda: 'Ejemplo: mi hermana Rosa', largo: 50 })}${campo({ nombre: 'correo', etiqueta: 'Correo, si tienes', valor: c.correo, tipo: 'email' })}`, listo: c => c.celular,
    revisa: d => { d.celular = limpiarCel(d.celular); d.otro_celular = limpiarCel(d.otro_celular); if (!celOk(d.celular)) return 'Tu celular debe tener 10 números y empezar con 09.'; if (d.otro_celular && d.otro_celular.length < 9) return 'Revisa el otro número: le faltan dígitos.'; } },
  { t: '¿En qué quieres trabajar?', v: c => oficios(c.categorias, { etiqueta: 'Toca tus oficios' }), listo: c => c.categorias?.length, revisa: d => { if (!d.categorias.length) return 'Marca al menos un oficio.'; if (d.categorias.length > 6) return 'Marca solo 6 oficios.'; } },
  { t: '¿Hasta dónde estudiaste?', v: c => h`${fichas({ nombre: 'educacion', etiqueta: 'Marca una opción', opciones: EDUCACION, valor: c.educacion })}${campo({ nombre: 'institucion', etiqueta: '¿En qué escuela, colegio o instituto?', valor: c.institucion })}${campo({ nombre: 'titulo_estudio', etiqueta: 'Título o especialidad, si tienes', valor: c.titulo_estudio })}`, listo: c => c.educacion },
  { t: '¿Qué cursos has hecho?', opc: true, v: c => repetir('certificados', c.certificados, filaCert, 'Poner otro curso'), listo: c => c.certificados?.length },
  { t: '¿En qué has trabajado?', opc: true, v: c => repetir('trabajos', c.trabajos, filaTrab, 'Poner otro trabajo'), listo: c => c.trabajos?.length },
  { t: '¿Qué sabes hacer?', v: c => { const sug = [...new Set([...(c.categorias || []).flatMap(k => CATEGORIAS[k]?.[2] || []), ...CATEGORIAS.otros[2]])], mias = (c.habilidades || []).filter(x => !sug.includes(x)); return h`${fichas({ nombre: 'habilidades', etiqueta: 'Marca todo lo que sabes', opciones: pares([...sug, ...mias]), valor: c.habilidades, varias: true })}${campo({ nombre: 'otra_habilidad', etiqueta: 'Algo más que sabes hacer', ayuda: 'Si son varias cosas, sepáralas con comas.', largo: 200 })}`; }, listo: c => c.habilidades?.length,
    revisa: d => { d.habilidades = [...new Set([...d.habilidades, ...(d.otra_habilidad || '').split(',').map(x => x.trim().slice(0, 60)).filter(Boolean)])].slice(0, 25); delete d.otra_habilidad; } },
  { t: 'Licencia, idiomas y horario', v: c => h`${lista({ nombre: 'licencia', etiqueta: 'Licencia de conducir', opciones: LICENCIAS, valor: c.licencia })}${fichas({ nombre: 'idiomas', etiqueta: 'Idiomas que hablas', opciones: pares(IDIOMAS), valor: c.idiomas || ['Español'], varias: true })}${fichas({ nombre: 'horarios', etiqueta: '¿Cuándo puedes trabajar?', opciones: pares(HORARIOS), valor: c.horarios, varias: true })}`, listo: c => c.horarios?.length },
  { t: '¿Quién puede hablar bien de ti?', opc: true, nota: 'Pide permiso a esa persona antes de poner su número.', v: c => repetir('referencias', c.referencias, filaRef, 'Poner otra persona'), listo: c => c.referencias?.length },
  { t: '¿Por qué deberían contratarte?', v: c => h`${campo({ nombre: 'sobre', etiqueta: 'Cuéntalo con tus palabras', valor: c.sobre, tipo: 'area', largo: 600, ayuda: 'Puedes tocar una frase para empezar y luego completarla.' })}<div class="frases">${['Soy una persona responsable y puntual.', 'Tengo experiencia en ', 'Aprendo rápido y me gusta ', 'Trabajo bien en equipo.'].map(f => h`<button type="button" data-a="frase" data-t="${f}">${f.trim()}…</button>`)}</div>`, listo: c => c.sobre },
];
export const avance = c => c ? Math.round(PASOS.filter(p => p.listo(c)).length / PASOS.length * 100) : 0;
export const primerVacio = c => Math.max(0, PASOS.findIndex(p => !p.listo(c || {})));

// copia de trabajo en el teléfono: nada se pierde si se va el internet
const abiertas = {};
export async function traerCv(persona) {
  const pend = leer('cv.' + persona); if (pend) { abiertas[persona] = pend; await enviarPendientes(); return abiertas[persona]; }
  return (abiertas[persona] = (await rpc('ver_cv', { p_persona: persona })).datos);
}
export async function enviarPendientes() {
  for (const k of Object.keys(localStorage).filter(k => k.startsWith('minga.cv.'))) { const p = k.slice(9); try { await rpc('guardar_cv', { p_persona: p, p_datos: leer('cv.' + p) }); guardar('cv.' + p, null); } catch (e) { if (!(e instanceof SinRed)) console.warn(e); return false; } } return true;
}
export function pantallaPaso(cv, i, persona) {
  const p = PASOS[i], base = persona === miId() ? '#/cv/' : `#/persona/${persona}/cv/`;
  return h`<div class="paso"><nav class="avance" aria-label="Paso ${i + 1} de ${PASOS.length}">${PASOS.map((q, n) => h`<a href="${base}${n + 1}" class="${n === i ? 'aqui' : q.listo(cv) ? 'listo' : ''}" aria-label="Paso ${n + 1}: ${q.t}" ${n === i ? crudo('aria-current="step"') : ''}></a>`)}</nav><p class="cuenta">Pregunta ${i + 1} de ${PASOS.length}</p><header class="titulo"><h1>${p.t}</h1>${botonVoz}</header>${p.nota ? h`<p>${p.nota}</p>` : ''}
  <form data-forma="cv" data-persona="${persona}" data-paso="${i}" novalidate>${p.v(cv)}<div class="pie">${i ? h`<a class="boton claro" href="${base}${i}">${ico('arrow-left')}Atrás</a>` : ''}<button class="boton" type="submit">${i === PASOS.length - 1 ? 'Guardar y terminar' : 'Guardar y seguir'}${ico('arrow-right')}</button></div>${p.opc ? h`<p class="centro"><a href="${base}${i + 2}">No tengo, saltar esta pregunta</a></p>` : ''}</form></div>`;
}
export const filaNueva = clave => h`<div class="fila" data-fila>${FILAS[clave]({})}<button type="button" class="texto" data-a="quitar-fila">${ico('trash')}Quitar</button></div>`;
export async function guardarPaso(f) {
  const i = +f.dataset.paso, persona = f.dataset.persona, p = PASOS[i], mal = $$('input,select,textarea', f).find(x => !x.checkValidity());
  if (mal) { mal.focus(); mensaje(mal.validity.valueMissing ? 'Falta llenar: ' + mal.labels[0].textContent : 'Revisa: ' + mal.labels[0].textContent, true); return false; }
  const clave = $('.repite', f)?.dataset.clave; let d = clave ? { [clave]: leerFilas(f, clave).slice(0, 8) } : leerForma(f);
  const e = p.revisa?.(d); if (e) { mensaje(e, true); return false; }
  const cv = abiertas[persona] = { ...(abiertas[persona] || {}), ...d }; guardar('cv.' + persona, cv);
  try { await rpc('guardar_cv', { p_persona: persona, p_datos: cv }); guardar('cv.' + persona, null); mensaje('Guardado'); }
  catch (x) { if (!(x instanceof SinRed)) { guardar('cv.' + persona, null); throw x; } mensaje('Sin internet: quedó guardado en tu celular y se enviará solo.'); }
  return true;
}
export function verHoja(cv) {
  const s = (t, c) => h`<section><h2>${t}</h2>${c}</section>`, ts = (cv.trabajos || []).filter(t => t.puesto), cs = (cv.certificados || []).filter(t => t.nombre), rs = (cv.referencias || []).filter(t => t.nombre);
  return h`<article class="papel"><h1>${cv.nombre}</h1><p class="sub">${(cv.categorias || []).map(c => CATEGORIAS[c]?.[0]).filter(Boolean).join(' · ')}</p><dl>${[['Celular', cv.celular], ['Otro número', cv.otro_celular && `${cv.otro_celular}${cv.otro_de ? ` (${cv.otro_de})` : ''}`], ['Correo', cv.correo], ['Vive en', [cv.sector, cv.canton, cv.provincia].filter(Boolean).join(', ')]].filter(x => x[1]).map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
  ${cv.sobre ? s('Sobre mí', h`<p>${cv.sobre}</p>`) : ''}${ts.length ? s('Experiencia', ts.map(t => h`<p><b>${t.puesto}</b><br><small>${[t.lugar, t.desde && `${t.desde} – ${t.hasta || 'hasta hoy'}`].filter(Boolean).join(' · ')}</small>${t.tareas ? h`<br>${t.tareas}` : ''}</p>`)) : ''}
  ${cv.educacion || cs.length ? s('Estudios y cursos', h`${cv.educacion ? h`<p><b>${[EDUCACION[cv.educacion], cv.titulo_estudio].filter(Boolean).join(' · ')}</b>${cv.institucion ? h`<br><small>${cv.institucion}</small>` : ''}</p>` : ''}${cs.map(t => h`<p><b>${t.nombre}</b><br><small>${[t.lugar, t.anio].filter(Boolean).join(' · ')}</small></p>`)}`) : ''}
  ${cv.habilidades?.length ? s('Lo que sé hacer', h`<p>${cv.habilidades.join(' · ')}</p>`) : ''}${cv.licencia || cv.idiomas?.length || cv.horarios?.length ? s('Más datos', h`${cv.licencia ? h`<p>Licencia tipo ${LICENCIAS[cv.licencia]}</p>` : ''}${cv.idiomas?.length ? h`<p>Idiomas: ${cv.idiomas.join(', ')}</p>` : ''}${cv.horarios?.length ? h`<p>Disponibilidad: ${cv.horarios.join(', ').toLowerCase()}</p>` : ''}`) : ''}${rs.length ? s('Referencias', rs.map(r => h`<p>${r.nombre}${r.relacion ? ` (${r.relacion})` : ''}${r.celular ? ` · ${r.celular}` : ''}</p>`)) : ''}</article>`;
}
