// Genera la hoja de vida en PDF sin librerías externas (así la página pesa poco y gasta pocos datos).
import { EDUCACION, LICENCIAS, CATEGORIAS } from './datos.js';
// Anchos oficiales de Helvetica y Helvetica-Bold (codificación WinAnsi, desde el carácter 32).
const N=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const B=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
const CP = { '€': 128, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '…': 133 };
const aCp = t => [...String(t ?? '').normalize('NFC')].map(c => { const n = c.charCodeAt(0); if (n === 10) return ' '; if (CP[c]) return String.fromCharCode(CP[c]); return n >= 32 && n < 127 || n > 127 && n < 256 ? c : ''; }).join('');
const ancho = (t, s, b) => { let a = 0; for (const c of t) a += (b ? B : N)[c.charCodeAt(0) - 32] || 0; return a * s / 1000; };
const partir = (t, s, b, max) => { const r = []; let l = ''; for (let p of aCp(t).split(/\s+/)) { while (ancho(p, s, b) > max) { let i = p.length; while (ancho(p.slice(0, i), s, b) > max) i--; if (l) { r.push(l); l = ''; } r.push(p.slice(0, i)); p = p.slice(i); } const q = l ? l + ' ' + p : p; if (ancho(q, s, b) > max) { r.push(l); l = p; } else l = q; } if (l) r.push(l); return r; };

export function pdfHoja(cv) {
  const W = 595, H = 842, M = 54, X2 = W - M, AZUL = '0.086 0.2 0.478', TINTA = '0.08 0.1 0.18', GRIS = '0.33 0.37 0.47';
  const paginas = []; let o = '', y = 0;
  const nueva = () => { if (o) paginas.push(o); o = ''; y = H - M; };
  const hueco = n => { if (y - n < M) nueva(); };
  const texto = (t, x, s, { b = false, c = TINTA, yy = y } = {}) => { o += `BT /F${b ? 2 : 1} ${s} Tf ${c} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (${aCp(t).replace(/[\\()]/g, '\\$&')}) Tj ET\n`; };
  const parrafo = (t, s = 10.5, op = {}) => { const x = M + (op.sangria || 0); for (const l of partir(t, s, op.b, X2 - x)) { hueco(s + 4); y -= s + 3.5; texto(l, x, s, op); } };
  const seccion = t => { hueco(58); y -= 30; texto(t, M, 12.5, { b: true, c: AZUL }); y -= 6; o += `${AZUL} RG 1 w ${M} ${y.toFixed(1)} m ${X2} ${y.toFixed(1)} l S\n`; y -= 2; };
  nueva();

  for (const l of partir(cv.nombre || 'Hoja de vida', 25, true, X2 - M)) { y -= 26; texto(l, M, 25, { b: true, c: AZUL }); }
  const oficio = (cv.categorias || []).map(c => CATEGORIAS[c]?.[0]).filter(Boolean).slice(0, 4).join(' · ');
  if (oficio) { y -= 3; parrafo(oficio, 11.5, { c: GRIS }); }
  // datos de contacto resaltados, como pidieron los empleadores en la tesis (§7.9.4)
  const datos = [['Celular', cv.celular], [cv.otro_de ? `Otro número (${cv.otro_de})` : 'Otro número', cv.otro_celular], ['Correo', cv.correo], ['Vive en', [cv.sector, cv.canton, cv.provincia].filter(Boolean).join(', ')]].filter(d => d[1]);
  const filas = datos.map(([k, v]) => [k, partir(v, 10.5, true, X2 - M - 180)]), alto = filas.reduce((a, f) => a + f[1].length * 15, 0) + 14;
  if (datos.length) { y -= 14; o += `0.9 0.94 0.97 rg ${M} ${(y - alto).toFixed(1)} ${X2 - M} ${alto} re f\n`; let yy = y - 18; for (const [k, v] of filas) { texto(k, M + 12, 10.5, { c: GRIS, yy }); for (const l of v) { texto(l, M + 168, 10.5, { b: true, yy }); yy -= 15; } } y -= alto; }

  if (cv.sobre) { seccion('Sobre mí'); parrafo(cv.sobre); }
  const ts = (cv.trabajos || []).filter(t => t.puesto);
  if (ts.length) { seccion('Experiencia'); for (const t of ts) { hueco(34); y -= 4; parrafo(t.puesto, 11, { b: true }); parrafo([t.lugar, t.desde && `${t.desde} – ${t.hasta || 'hasta hoy'}`].filter(Boolean).join(' · ') || ' ', 10, { c: GRIS }); if (t.tareas) parrafo(t.tareas); } }
  const es = cv.educacion || cv.institucion, cs = (cv.certificados || []).filter(c => c.nombre);
  if (es || cs.length) { seccion('Estudios y cursos'); if (es) { y -= 4; parrafo([EDUCACION[cv.educacion], cv.titulo_estudio].filter(Boolean).join(' · '), 11, { b: true }); if (cv.institucion) parrafo(cv.institucion, 10, { c: GRIS }); } for (const c of cs) { y -= 4; parrafo(c.nombre, 11, { b: true }); const l = [c.lugar, c.anio].filter(Boolean).join(' · '); if (l) parrafo(l, 10, { c: GRIS }); } }
  if (cv.habilidades?.length) { seccion('Lo que sé hacer'); parrafo(cv.habilidades.join(' · ')); }
  const mas = [cv.licencia && `Licencia de conducir tipo ${LICENCIAS[cv.licencia]}`, cv.idiomas?.length && `Idiomas: ${cv.idiomas.join(', ')}`, cv.horarios?.length && `Disponibilidad: ${cv.horarios.join(', ').toLowerCase()}`].filter(Boolean);
  if (mas.length) { seccion('Más datos'); mas.forEach(m => parrafo(m)); }
  const rs = (cv.referencias || []).filter(r => r.nombre);
  if (rs.length) { seccion('Referencias'); for (const r of rs) { y -= 2; parrafo(`${r.nombre}${r.relacion ? ` (${r.relacion})` : ''}${r.celular ? ` · ${r.celular}` : ''}`); } }
  paginas.push(o);

  const ob = ['<</Type/Catalog/Pages 2 0 R/Lang(es-EC)>>', `<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}]>>`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>', `<</Title(${aCp('Hoja de vida de ' + (cv.nombre || '')).replace(/[\\()]/g, '\\$&')})/Creator(Minga Empleo)>>`];
  for (const [i, p] of paginas.entries()) ob.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${7 + i * 2} 0 R>>`, `<</Length ${p.length}>>stream\n${p}endstream`);
  let d = '%PDF-1.4\n'; const pos = ob.map((x, i) => { const a = d.length; d += `${i + 1} 0 obj\n${x}\nendobj\n`; return a; }), ini = d.length;
  d += `xref\n0 ${ob.length + 1}\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${ob.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${ini}\n%%EOF`;
  return new File([Uint8Array.from(d, c => c.charCodeAt(0))], `Hoja de vida ${aCp(cv.nombre || '').replace(/[^\p{L} ]/gu, '')}.pdf`, { type: 'application/pdf' });
}
