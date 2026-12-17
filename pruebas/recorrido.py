# Recorre la aplicación como lo haría la gente, en pantalla de celular. Uso: python3 pruebas/recorrido.py
import random, re, subprocess, sys
from playwright.sync_api import sync_playwright
B='http://localhost:8123/'; OUT='/tmp/fotos/'; subprocess.run(['mkdir','-p',OUT])
cel=lambda:'09'+str(random.randint(10000000,99999999)); ca,cb,cc=cel(),cel(),cel(); errores=[]
def foto(p,n,full=True): p.wait_for_timeout(250); p.screenshot(path=f'{OUT}{n}.png',full_page=full)
def desborde(p,n):
    d=p.evaluate("document.documentElement.scrollWidth-innerWidth")
    if d>0: errores.append(f'{n}: se desborda {d}px')
def nuevo(b,w=390,h=844):
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,locale='es-EC',accept_downloads=True,bypass_csp=True); p=c.new_page()
    p.on('console',lambda m:errores.append('consola: '+m.text) if m.type=='error' and '400' not in m.text else None); p.on('pageerror',lambda e:errores.append('js: '+str(e))); return p
def registrar(p,n,c):
    p.goto(B+'#/crear'); p.fill('[name=nombre]',n); p.fill('[name=celular]',c); p.fill('[name=clave]','mango77'); p.check('[name=mayor]'); p.check('[name=acepto]'); p.click('form button.boton'); p.wait_for_selector('.codigo'); return p.inner_text('.codigo').replace(' ','')
def h1(p,t): p.wait_for_function("t=>document.querySelector('h1')?.textContent.includes(t)",arg=t)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); a=nuevo(b)
    a.goto(B); a.wait_for_selector('.letrero'); foto(a,'01-inicio'); desborde(a,'inicio')
    a.click('text=Hacer mi hoja de vida'); h1(a,'Crear mi cuenta'); foto(a,'02-crear'); a.fill('[name=nombre]','Ana Lucía Quishpe'); a.fill('[name=celular]',ca); a.fill('[name=clave]','123456'); a.check('[name=mayor]'); a.check('[name=acepto]'); a.click('form button.boton'); a.wait_for_selector('#mensaje.malo'); assert 'fácil' in a.inner_text('#mensaje')
    a.fill('[name=clave]','mango77'); a.click('form button.boton'); a.wait_for_selector('.codigo'); foto(a,'03-codigo'); cod=a.inner_text('.codigo').replace(' ','')
    a.click('text=Ya lo guardé'); h1(a,'¿Dónde vives?'); a.select_option('[name=provincia]','Imbabura'); assert a.locator('#cantones option').count()==6; a.fill('[name=canton]','Ibarra'); a.fill('[name=sector]','Priorato'); foto(a,'04-donde'); a.click('text=Guardar y seguir')
    h1(a,'¿Cómo te contactan?'); a.fill('[name=otro_celular]','062955123'); a.fill('[name=otro_de]','mi hermana Rosa'); a.click('text=Guardar y seguir')
    h1(a,'¿En qué quieres trabajar?'); a.click('.oficios label:has-text("Cocina")'); a.click('.oficios label:has-text("Limpieza")'); foto(a,'05-oficios'); desborde(a,'oficios'); a.click('text=Guardar y seguir')
    h1(a,'¿Hasta dónde'); a.click('label:has-text("Bachiller")'); a.fill('[name=institucion]','Colegio Yahuarcocha'); a.click('text=Guardar y seguir')
    h1(a,'¿Qué cursos'); a.click('text=saltar esta pregunta'); h1(a,'¿En qué has trabajado?'); a.fill('[name=puesto]','Ayudante de cocina'); a.fill('[name=lugar]','Comedor Doña Mary'); a.select_option('[name=desde]','2021'); a.select_option('[name=hasta]','2024'); a.fill('[name=tareas]','Preparaba 60 almuerzos diarios y limpiaba la cocina.'); a.click('text=Poner otro trabajo'); a.locator('[name=puesto]').nth(1).fill('Limpieza de casas'); foto(a,'06-trabajos'); a.click('text=Guardar y seguir')
    h1(a,'¿Qué sabes hacer?'); a.click('label:has-text("Cocinar almuerzos")'); a.click('label:has-text("Puntualidad")'); a.fill('[name=otra_habilidad]','Hacer tortas, Decorar mesas'); foto(a,'07-habilidades'); a.click('text=Guardar y seguir')
    h1(a,'Licencia'); a.click('label:has-text("Kichwa")'); a.click('label:has-text("Tiempo completo")'); a.click('text=Guardar y seguir')
    h1(a,'¿Quién puede'); a.fill('[name=nombre]','María Andrango'); a.fill('[name=celular]','0998877665'); a.click('label:has-text("Antiguo jefe")'); a.click('text=Guardar y seguir')
    h1(a,'¿Por qué'); a.click('text=Soy una persona'); foto(a,'08-sobre'); a.click('text=Guardar y terminar'); h1(a,'Mi hoja de vida'); a.wait_for_selector('.papel'); t=a.inner_text('.papel'); assert all(x in t for x in ['Comedor Doña Mary','Limpieza de casas','Hacer tortas','Kichwa','María Andrango (Antiguo jefe)','Priorato, Ibarra, Imbabura']),t; foto(a,'09-hoja'); desborde(a,'hoja')
    with a.expect_download() as d: a.click('text=Descargar')
    d.value.save_as(OUT+'hoja.pdf')
    # empleador
    e=nuevo(b); registrar(e,'Beto Chalá',cb); e.goto(B+'#/publicar'); h1(e,'Publicar un trabajo'); e.fill('[name=titulo]','Ayudante de cocina'); e.click('.oficios label:has-text("Cocina")'); e.select_option('[name=provincia]','Imbabura'); e.fill('[name=canton]','Ibarra'); e.fill('[name=pago]','300'); e.fill('[name=descripcion]','Señorita de 18 a 25 años para cocina.'); e.fill('[name=whatsapp]',cb); foto(e,'10-publicar'); e.click('form button.boton.ancho'); e.wait_for_selector('#revision .alerta'); foto(e,'11-revision',False); assert e.locator('#revision .alerta').count()==2
    e.fill('[name=pago]','482'); e.fill('[name=descripcion]','Preparar almuerzos de lunes a sábado, de 7:00 a 15:00. Enseñamos lo que haga falta.'); e.fill('[name=empresa]','Comedor El Priorato'); e.click('form button.boton.ancho'); h1(e,'Ayudante de cocina'); url=e.url
    for tt,c,tp,pg,u in [('Pintor para tres casas','Construcción','Cachuelo','45','dia'),('Clasificadora de rosas, finca en Tabacundo','Campo','Por temporada','','convenir'),('Cajera de medio tiempo','Oficina','Medio tiempo','260','mes')]:
        e.goto(B+'#/publicar'); h1(e,'Publicar un trabajo'); e.fill('[name=titulo]',tt); e.click(f'.oficios label:has-text("{c}")'); e.select_option('[name=provincia]','Pichincha'); e.click(f'.fichas label:has-text("{tp}")'); e.fill('[name=pago]',pg); e.select_option('[name=pago_unidad]',u); e.fill('[name=descripcion]','Trabajo de prueba con horario por acordar.'); e.click('form button.boton.ancho'); h1(e,tt)
    a.goto(B+'#/'); h1(a,'Hola, Ana'); a.wait_for_selector('.cartulina'); assert a.inner_text('#globo')=='1'; foto(a,'12-inicio-ana'); a.goto(B+'#/empleos'); a.wait_for_selector('.cartulina'); assert a.locator('.cartulina').count()>=4; foto(a,'13-empleos'); desborde(a,'empleos'); a.fill('[name=p_texto]','ALMUERZOS sabado'); a.click('.buscador .boton'); a.wait_for_selector('.vacia'); a.fill('[name=p_texto]','sabado'); a.click('.buscador .boton'); a.wait_for_selector('.cartulina')
    a.goto(url); h1(a,'Ayudante de cocina'); foto(a,'14-empleo'); w=a.get_attribute('[data-registra=whatsapp]','href'); assert 'wa.me/593'+cb[1:] in w and '%23%2Fh%2F' in w,w
    a.click('text=Enviar mi hoja de vida'); h1(a,'Enviar mi hoja'); foto(a,'15-postular'); a.click('form button.boton'); h1(a,'Mis postulaciones'); foto(a,'16-postulaciones')
    e.goto(B+'#/avisos'); e.wait_for_selector('.estado'); e.click('.estado'); h1(e,'Personas que postularon'); foto(e,'17-postulantes'); e.click('text=Ver hoja de vida'); e.wait_for_selector('.papel'); e.click('text=Volver'); h1(e,'Personas que'); e.click('text=Avisar que'); e.wait_for_selector('.hecho'); a.goto(B+'#/avisos'); a.wait_for_selector('.estado'); assert 'Buenas noticias' in a.inner_text('main'); foto(a,'18-avisos')
    # enlace público, sin cuenta
    tk=re.search(r'%2Fh%2F([0-9a-f]{24})',w).group(1); v=nuevo(b); v.goto(B+'#/h/'+tk); v.wait_for_selector('.papel'); assert 'Ana Lucía' in v.inner_text('.papel'); v.goto(url); h1(v,'Ayudante'); v.click('text=Escribir por WhatsApp'); h1(v,'Crear mi cuenta')
    # ayudante
    a.goto(B+'#/cuenta'); a.click('text=Pedir ayuda a alguien >> nth=-1'); a.wait_for_selector('#ayuda .codigo'); k=a.inner_text('#ayuda .codigo').replace(' ',''); foto(a,'19-cuenta'); m=nuevo(b,1200,850); registrar(m,'Carolina Mora',cc); m.goto(B+'#/ayudar'); m.fill('[name=celular]',ca); m.fill('[name=codigo]',k); m.click('form[data-forma=vincular] button'); h1(m,'Ana Lucía'); foto(m,'20-persona'); m.click('.elige:has-text("Ayudante de cocina")'); m.fill('[name=nota]','Te queda cerca'); m.click('text=Enviar aviso'); m.wait_for_function("document.querySelector('#mensaje').textContent=='Aviso enviado'"); m.goto(m.url+'/cv/11'); h1(m,'¿Por qué'); m.fill('[name=sobre]','Soy puntual y tengo tres años de experiencia en cocina.'); m.click('text=Guardar y terminar'); h1(m,'Ana Lucía'); m.goto(B+'#/ayudar'); m.wait_for_selector('.estado'); foto(m,'21-ayudar'); m.goto(B+'#/empleos'); m.wait_for_selector('.cartulina'); foto(m,'22-escritorio')
    # institución y curso
    m.goto(B+'#/institucion'); h1(m,'Mi institución'); m.fill('[name=nombre]','Fundación Manos de Prueba'); m.select_option('[name=tipo]','fundacion'); m.select_option('[name=provincia]','Imbabura'); m.click('form button.boton'); h1(m,'Fundación'); m.click('text=Publicar un curso'); h1(m,'Publicar un curso'); m.fill('[name=titulo]','Manipulación de alimentos'); m.click('.oficios label:has-text("Cocina")'); m.select_option('[name=provincia]','Imbabura'); m.fill('[name=descripcion]','Cinco sábados por la mañana. Entregamos certificado.'); m.click('form button.boton'); h1(m,'Manipulación'); cu=m.url; a.goto(cu); h1(a,'Manipulación'); foto(a,'23-curso'); a.click('text=Pedir un cupo'); a.wait_for_selector('.hecho'); m.goto(cu.replace('/curso/','/inscritos/')); m.wait_for_selector('.estado'); assert 'Ana Lucía' in m.inner_text('main'); a.goto(B+'#/cursos'); a.wait_for_selector('.hoja'); foto(a,'24-cursos')
    # comunidad, documentos, sin internet
    a.goto(B+'#/comunidad'); a.fill('[name=texto]','¿Alguien conoce florícolas que estén contratando en Cayambe? <b>x</b>'); a.click('form button.boton'); a.wait_for_selector('.mensaje'); assert '<b>x</b>' in a.inner_text('.mensaje'); e.goto(B+'#/comunidad'); e.click('text=Responder >> nth=0'); e.fill('.mensaje form [name=texto]','Pregunta en la vía a Tabacundo.'); e.click('.mensaje form button.boton'); e.wait_for_selector('.respuesta'); foto(e,'25-comunidad')
    a.goto(B+'#/documentos'); h1(a,'Mis documentos'); a.fill('[name=nombre]','Licencia tipo B'); a.set_input_files('[type=file]',OUT+'01-inicio.png'); a.click('form button.boton'); a.wait_for_selector('.docs li'); foto(a,'26-documentos')
    with a.context.expect_page() as n: a.click('.docs button >> nth=0')
    n.value.wait_for_timeout(600); assert n.value.url.startswith('blob:'); n.value.close()
    antes=len(errores); a.goto(B+'#/cv/2'); h1(a,'¿Dónde vives?'); a.route('**/rest/v1/**',lambda r:r.abort()); a.fill('[name=sector]','Yacucalle'); a.click('text=Guardar y seguir'); h1(a,'¿Cómo te contactan?'); assert 'Sin internet' in a.inner_text('#mensaje'); a.unroute('**/rest/v1/**'); a.evaluate("dispatchEvent(new Event('online'))"); a.wait_for_timeout(600); del errores[antes:]; a.reload(); a.goto(B+'#/cv'); a.wait_for_selector('.papel'); assert 'Yacucalle' in a.inner_text('.papel')
    for r in ['consejos','privacidad','acerca','mas','reportar/empleo/'+url.split('/')[-1]]: a.goto(B+'#/'+r); a.wait_for_selector('h1'); a.wait_for_timeout(200); foto(a,'30-'+r.split('/')[0]); desborde(a,r)
    s=nuevo(b,320,640); 
    for r in ['','empleos','empleo/'+url.split('/')[-1],'crear','cursos','comunidad']: s.goto(B+'#/'+r); s.wait_for_timeout(500); desborde(s,'320 '+r)
    foto(s,'31-320')
    # salir, recuperar, eliminar
    a.goto(B+'#/cuenta'); h1(a,'Mi cuenta'); a.click('text=Salir de mi cuenta'); a.wait_for_selector('.letrero'); a.goto(B+'#/recuperar'); a.fill('[name=celular]',ca); a.fill('[name=codigo]',cod); a.fill('[name=clave]','papaya88'); a.click('form button.boton'); h1(a,'Guarda este código')
    for p in (a,e,m): p.goto(B+'#/cuenta'); h1(p,'Mi cuenta'); p.click('text=Eliminar mi cuenta'); p.click('text=Sí, borrar todo'); p.wait_for_selector('.letrero')
    b.close()
print('ERRORES' if errores else 'TODO BIEN', *errores, sep='\n'); sys.exit(bool(errores))
