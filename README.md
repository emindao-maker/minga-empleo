# Minga Empleo

Aplicación web para que cualquier persona en Ecuador haga su hoja de vida, busque trabajo y encuentre cursos desde el celular. Es gratis y no lleva publicidad.

**Abrir la aplicación:** https://emindao-maker.github.io/minga-empleo/

Adapta al país las ideas de *Ummeli*, descritas en la tesis doctoral de Shikoh Gitau (Universidad de Ciudad del Cabo, 2012).

## Qué hace

| Función de la tesis (tabla 3, p. 137) | En Minga Empleo |
|---|---|
| Crear y editar la hoja de vida | 11 pantallas con preguntas cortas, opciones para marcar, lectura en voz alta y dictado. Se guarda en cada paso, también sin internet |
| Enviar la hoja en PDF | PDF generado en el celular, para compartir por WhatsApp o descargar |
| Buscar empleo | Búsqueda por texto, provincia, oficio y tipo de trabajo |
| Postular por correo, fax o SMS | Postulación dentro de la aplicación, WhatsApp, correo o llamada |
| Buscar cursos e inscribirse | Catálogo con cursos oficiales y de instituciones registradas |
| Subir documentos de respaldo | Fotos o PDF en un almacén privado |
| Publicar un empleo que uno conoce | «Yo contrato» o «Me enteré y quiero compartirlo» |
| Recomendar a un amigo | Compartir por WhatsApp u otra aplicación |
| Recibir alertas | Avisos cuando sale un trabajo o curso del oficio y la provincia de la persona |
| Mediador: ver, filtrar y editar hojas, emparejar y avisar | Sección «Ayudar a otras personas», con permiso por código de un solo uso |
| Plataforma para instituciones | Perfil de la institución y publicación de cursos |

## Qué cambió para Ecuador

- El `ubuntu` y el `siyazenzela` de Khayelitsha pasan a ser la **minga**: la gente publica los trabajos de los que se entera.
- El fax y el SMS se reemplazan por WhatsApp.
- No hay filtros por edad ni sexo, y la hoja de vida no lleva foto, edad, estado civil ni cédula. El Acuerdo Ministerial MDT-2017-0082 prohíbe pedir esos datos en una selección.
- Al publicar, se revisa que el anuncio no discrimine, no cobre a la persona y no ofrezca menos del salario básico por jornada completa.
- Incluye las 24 provincias con sus cantones, los tipos de licencia del país, kichwa y shuar.

## Cómo está hecho

- **Página:** HTML, CSS y JavaScript sin librerías ni pasos de compilación. Se publica tal cual en GitHub Pages. Pesa menos de 200 KB, incluidas las letras.
- **Base de datos:** Supabase (PostgreSQL). Las tablas están en un esquema que no se expone; la página solo puede llamar a funciones que revisan el permiso de quien las usa.
- **Cuentas:** celular y clave. La función de servidor `cuenta` registra, recupera con un código de 8 números y elimina.

```
index.html            página única
css/  js/  img/  fonts/
sw.js                 funcionamiento sin internet
supabase/migrations/  tablas, funciones y permisos
supabase/functions/   función de servidor de cuentas
pruebas/              servidor local y pruebas automáticas
```

## Probar en una computadora

Necesitas PostgreSQL 15 o superior, Node 22 y Python con Playwright.

```bash
npm install pg
./pruebas/preparar.sh                                          # crea la base local
node --experimental-strip-types pruebas/servidor.mjs           # abre http://localhost:8123
node pruebas/api.mjs                                           # reglas y permisos
python3 pruebas/recorrido.py                                   # recorrido completo en pantalla de celular
```

## Nombrar un administrador

La persona crea su cuenta y luego, en el editor SQL de Supabase:

```sql
update minga.perfiles set es_admin = true where celular = '09XXXXXXXX';
```

Le aparecerá «Administración» en el menú Más, con las denuncias y las instituciones por verificar.

## Límites conocidos

- El celular no se verifica por SMS, porque ese servicio tiene costo.
- Los avisos llegan dentro de la aplicación, no como notificación del teléfono.
- No copia ofertas de otros portales. Enlaza a [Encuentra Empleo](https://encuentraempleo.trabajo.gob.ec), del Ministerio del Trabajo.
- El plan gratuito de Supabase pausa la base si pasa una semana sin uso; se reactiva desde su panel.

## Créditos

Gitau, S. (2012). *Designing Ummeli: A case for Mediated Design, a participatory approach to designing interactive systems for semi-literate users* [Tesis doctoral, University of Cape Town]. [OpenUCT](https://open.uct.ac.za/bitstream/handle/11427/6399/thesis_sci_2013_gitau_s.pdf?sequence=1)

Proyecto independiente y sin fines de lucro, sin relación con la autora ni con la universidad. El código y los textos son propios; no reproduce el texto, el logotipo ni las pantallas de Ummeli.

Letras: Lilita One y Atkinson Hyperlegible (SIL Open Font License). Iconos: Tabler Icons (MIT).
