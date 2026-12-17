-- Funciones que usa la aplicación. Todas son SECURITY DEFINER con search_path vacío.

-- ───────── utilidades internas ─────────
create function minga.yo() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Entra a tu cuenta para continuar' using errcode='P0001', hint='sesion'; end if;
  if not exists (select 1 from minga.perfiles where id=u and not bloqueado) then
    raise exception 'Tu cuenta no está activa' using errcode='P0001', hint='sesion'; end if;
  return u;
end $$;

create function minga.es_admin() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from minga.perfiles where id=auth.uid() and es_admin and not bloqueado) $$;

create function minga.ayuda_a(p uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from minga.ayudas where ayudante=auth.uid() and persona=p) $$;

create function minga.limite(c text, maximo int, lapso interval) returns void language plpgsql security definer set search_path='' as $$
begin
  if (select count(*) from minga.intentos where clave=c and creado > now()-lapso) >= maximo then
    raise exception 'Hiciste esto muchas veces seguidas. Espera un rato y vuelve a intentar.' using errcode='P0001'; end if;
  insert into minga.intentos(clave) values (c);
  if random() < 0.02 then delete from minga.intentos where creado < now() - interval '2 days'; end if;
end $$;

create function minga.avisar(p uuid, t text, ti text, tx text, r text) returns void language sql security definer set search_path='' as
$$ insert into minga.avisos(persona,tipo,titulo,texto,ruta) values (p,t,ti,left(tx,300),r) $$;

create function minga.vacio(t text) returns text language sql immutable set search_path='' as
$$ select nullif(btrim(t),'') $$;

create function minga.sin_tildes(t text) returns text language sql immutable set search_path='' as
$$ select translate(lower(coalesce(t,'')),'áéíóúüñ','aeiouun') $$;

-- primer nombre e inicial, para mostrar en la comunidad sin revelar el nombre completo
create function minga.corto(n text) returns text language sql immutable set search_path='' as
$$ select split_part(btrim(n),' ',1) || case when split_part(btrim(n),' ',2)<>'' then ' '||left(split_part(btrim(n),' ',2),1)||'.' else '' end $$;

create function minga.empleo_json(e minga.empleos) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',e.id,'titulo',e.titulo,'empresa',e.empresa,'descripcion',e.descripcion,'categoria',e.categoria,
   'provincia',e.provincia,'canton',e.canton,'tipo',e.tipo,'pago',e.pago,'pago_unidad',e.pago_unidad,'whatsapp',e.whatsapp,
   'telefono',e.telefono,'correo',e.correo,'enlace',e.enlace,'origen',e.origen,'cierra',e.cierra,'creado',e.creado,
   'estado',case when e.estado='activo' and e.cierra<current_date then 'cerrado' else e.estado end,
   'mio',coalesce(e.autor=auth.uid(),false),
   'autor',(select minga.corto(nombre) from minga.perfiles where id=e.autor),
   'postule',(select via from minga.postulaciones where empleo=e.id and persona=auth.uid())) $$;

create function minga.curso_json(c minga.cursos) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',c.id,'titulo',c.titulo,'descripcion',c.descripcion,'categoria',c.categoria,'modalidad',c.modalidad,
   'provincia',c.provincia,'canton',c.canton,'costo',c.costo,'enlace',c.enlace,'cierra',c.cierra,'estado',c.estado,'creado',c.creado,
   'institucion',coalesce(o.nombre,c.institucion),'verificada',coalesce(o.verificada,true),'org_whatsapp',o.whatsapp,'org_web',o.web,
   'mio',coalesce(o.dueno=auth.uid(),false),'externo',o.id is null,
   'inscrito',exists(select 1 from minga.inscripciones where curso=c.id and persona=auth.uid()))
  from (select 1) x left join minga.organizaciones o on o.id=c.organizacion $$;

-- ───────── cuentas (solo las llama la función de servidor "cuenta") ─────────
create function public.srv_limite(p_clave text, p_maximo int, p_minutos int) returns void language sql security definer set search_path='' as
$$ select minga.limite(p_clave,p_maximo,make_interval(mins=>p_minutos)) $$;

create function public.srv_existe(p_celular text) returns boolean language sql security definer set search_path='' as
$$ select exists(select 1 from minga.perfiles where celular=p_celular) $$;

create function public.srv_crear_perfil(p_id uuid, p_nombre text, p_celular text, p_codigo text) returns void language plpgsql security definer set search_path='' as $$
begin
  insert into minga.perfiles(id,nombre,celular,hash_recuperacion)
  values (p_id,btrim(p_nombre),p_celular,extensions.crypt(p_codigo,extensions.gen_salt('bf',8)));
  insert into minga.cv(id,datos) values (p_id,jsonb_build_object('nombre',btrim(p_nombre),'celular',p_celular));
end $$;

create function public.srv_verificar_codigo(p_celular text, p_codigo text) returns uuid language sql security definer set search_path='' as
$$ select id from minga.perfiles where celular=p_celular and hash_recuperacion=extensions.crypt(p_codigo,hash_recuperacion) $$;

create function public.srv_nuevo_codigo(p_id uuid, p_codigo text) returns void language sql security definer set search_path='' as
$$ update minga.perfiles set hash_recuperacion=extensions.crypt(p_codigo,extensions.gen_salt('bf',8)) where id=p_id $$;

create function public.srv_rutas_documentos(p_id uuid) returns text[] language sql security definer set search_path='' as
$$ select coalesce(array_agg(ruta),'{}') from minga.documentos where persona=p_id $$;

-- ───────── mi cuenta ─────────
create function public.inicio() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo(); p minga.perfiles;
begin
  select * into p from minga.perfiles where id=u;
  return jsonb_build_object('id',p.id,'nombre',p.nombre,'celular',p.celular,'provincia',p.provincia,'canton',p.canton,
    'categorias',p.categorias,'es_admin',p.es_admin,'token_cv',p.token_cv,'cv_visible',p.cv_visible,
    'cv',(select datos from minga.cv where id=u),
    'avisos',(select count(*) from minga.avisos where persona=u and not leido),
    'postulaciones',(select count(*) from minga.postulaciones where persona=u),
    'ayudo_a',(select count(*) from minga.ayudas where ayudante=u),
    'mis_empleos',(select count(*) from minga.empleos where autor=u));
end $$;

create function public.guardar_perfil(p_provincia text, p_canton text, p_categorias text[], p_cv_visible boolean) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin
  update minga.perfiles set provincia=minga.vacio(p_provincia), canton=left(minga.vacio(p_canton),60),
    categorias=coalesce(p_categorias[1:6],'{}'), cv_visible=coalesce(p_cv_visible,cv_visible) where id=u;
end $$;

create function public.nuevo_enlace_cv() returns text language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); t text;
begin
  update minga.perfiles set token_cv=encode(extensions.gen_random_bytes(12),'hex') where id=u returning token_cv into t; return t;
end $$;

create function public.mis_datos() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin
  return jsonb_build_object(
   'perfil',(select to_jsonb(p)-'hash_recuperacion'-'hash_ayuda' from minga.perfiles p where id=u),
   'hoja_de_vida',(select datos from minga.cv where id=u),
   'empleos_publicados',(select coalesce(jsonb_agg(to_jsonb(e)),'[]') from minga.empleos e where autor=u),
   'postulaciones',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from minga.postulaciones x where persona=u),
   'cursos',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from minga.inscripciones x where persona=u),
   'organizacion',(select to_jsonb(o) from minga.organizaciones o where dueno=u),
   'ayudantes',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from minga.ayudas x where persona=u or ayudante=u),
   'comunidad',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from minga.muro x where autor=u),
   'documentos',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from minga.documentos x where persona=u),
   'avisos',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from minga.avisos x where persona=u));
end $$;

-- ───────── hoja de vida ─────────
create function public.ver_cv(p_persona uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin
  if p_persona<>u and not minga.ayuda_a(p_persona) and not exists(
     select 1 from minga.postulaciones x join minga.empleos e on e.id=x.empleo where x.persona=p_persona and x.via='app' and e.autor=u and e.origen='contrato')
  then raise exception 'No tienes permiso para ver esta hoja de vida' using errcode='P0001'; end if;
  return (select jsonb_build_object('id',p.id,'nombre',p.nombre,'provincia',p.provincia,'canton',p.canton,'categorias',p.categorias,
     'datos',c.datos,'actualizado',c.actualizado,'edito',minga.ayuda_a(p.id) or p.id=u)
     from minga.perfiles p join minga.cv c on c.id=p.id where p.id=p_persona);
end $$;

create function public.guardar_cv(p_persona uuid, p_datos jsonb) returns timestamptz language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); n text; t timestamptz;
begin
  if p_persona<>u and not minga.ayuda_a(p_persona) then
    raise exception 'No tienes permiso para cambiar esta hoja de vida' using errcode='P0001'; end if;
  if jsonb_typeof(p_datos) is distinct from 'object' then raise exception 'Datos no válidos' using errcode='P0001'; end if;
  update minga.cv set datos=p_datos, actualizado=now(), actualizado_por=u where id=p_persona returning actualizado into t;
  n := minga.vacio(p_datos->>'nombre');
  update minga.perfiles set
    nombre=case when char_length(n) between 3 and 80 then n else nombre end,
    provincia=coalesce(minga.vacio(p_datos->>'provincia'),provincia),
    canton=coalesce(left(minga.vacio(p_datos->>'canton'),60),canton),
    categorias=case when jsonb_typeof(p_datos->'categorias')='array'
      then (select coalesce(array_agg(x),'{}') from (select x from jsonb_array_elements_text(p_datos->'categorias') x limit 6) y) else categorias end
   where id=p_persona;
  if p_persona<>u and not exists(select 1 from minga.avisos where persona=p_persona and tipo='ayuda' and creado>now()-interval '1 hour') then
    perform minga.avisar(p_persona,'ayuda','Cambiaron tu hoja de vida',
      (select minga.corto(nombre) from minga.perfiles where id=u)||' te ayudó con tu hoja de vida. Revísala.','#/cv');
  end if;
  return t;
end $$;

create function public.cv_publico(p_token text) returns jsonb language sql stable security definer set search_path='' as $$
  -- los celulares de las referencias no salen en el enlace público: son datos de otras personas
  select jsonb_build_object('nombre',p.nombre,'provincia',p.provincia,'canton',p.canton,'categorias',p.categorias,'actualizado',c.actualizado,
    'datos',c.datos||case when jsonb_typeof(c.datos->'referencias')='array'
      then jsonb_build_object('referencias',(select coalesce(jsonb_agg(r-'celular'),'[]') from jsonb_array_elements(c.datos->'referencias') r where jsonb_typeof(r)='object')) else '{}' end)
  from minga.perfiles p join minga.cv c on c.id=p.id where p.token_cv=p_token and p.cv_visible and not p.bloqueado $$;

-- ───────── empleos ─────────
create function public.buscar_empleos(p_texto text default null, p_provincia text default null, p_categoria text default null, p_tipo text default null, p_desde int default 0)
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(minga.empleo_json(e.*) order by e.creado desc),'[]') from (
    select * from minga.empleos where estado='activo' and cierra>=current_date
      and (minga.vacio(p_provincia) is null or provincia=p_provincia)
      and (minga.vacio(p_categoria) is null or categoria=p_categoria)
      and (minga.vacio(p_tipo) is null or tipo=p_tipo)
      and (minga.vacio(p_texto) is null or minga.sin_tildes(titulo||' '||coalesce(empresa,'')||' '||descripcion||' '||coalesce(canton,''))
           like '%'||replace(replace(minga.sin_tildes(btrim(p_texto)),'%',''),'_','')||'%')
    order by creado desc limit 20 offset greatest(p_desde,0)) e $$;

create function public.empleos_para_mi() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo(); p minga.perfiles;
begin
  select * into p from minga.perfiles where id=u;
  return (select coalesce(jsonb_agg(minga.empleo_json(x.e) order by x.puntos desc,(x.e).creado desc),'[]') from (
    select e, (case when e.categoria=any(p.categorias) then 3 else 0 end)+(case when e.provincia=p.provincia then 2 else 0 end)
       +(case when minga.sin_tildes(e.canton)=minga.sin_tildes(p.canton) and p.canton is not null then 1 else 0 end) puntos
    from minga.empleos e where e.estado='activo' and e.cierra>=current_date and e.autor<>u and e.categoria=any(p.categorias)
    order by 2 desc, e.creado desc limit 10) x);
end $$;

create function public.ver_empleo(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select minga.empleo_json(e.*) || jsonb_build_object('postulantes',case when e.autor=auth.uid() then (select count(*) from minga.postulaciones where empleo=e.id and via='app') end)
  from minga.empleos e where id=p_id and (estado<>'oculto' or autor=auth.uid() or minga.es_admin()) $$;

create function public.publicar_empleo(p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); n uuid; c date;
begin
  if coalesce(minga.vacio(p->>'whatsapp'),minga.vacio(p->>'telefono'),minga.vacio(p->>'correo'),minga.vacio(p->>'enlace')) is null and coalesce(p->>'origen','')<>'contrato' then
    raise exception 'Pon al menos una forma de contacto' using errcode='P0001'; end if;
  perform minga.limite('empleo:'||u,10,interval '1 day');
  c := coalesce((minga.vacio(p->>'cierra'))::date,current_date+30);
  if c<current_date or c>current_date+90 then raise exception 'La fecha límite debe estar entre hoy y 90 días' using errcode='P0001'; end if;
  insert into minga.empleos(autor,titulo,empresa,descripcion,categoria,provincia,canton,tipo,pago,pago_unidad,whatsapp,telefono,correo,enlace,origen,cierra)
  values (u,btrim(p->>'titulo'),minga.vacio(p->>'empresa'),btrim(p->>'descripcion'),p->>'categoria',p->>'provincia',minga.vacio(p->>'canton'),p->>'tipo',
    (minga.vacio(p->>'pago'))::numeric,coalesce(minga.vacio(p->>'pago_unidad'),'convenir'),minga.vacio(p->>'whatsapp'),minga.vacio(p->>'telefono'),
    lower(minga.vacio(p->>'correo')),minga.vacio(p->>'enlace'),coalesce(p->>'origen','contrato'),c) returning id into n;
  -- alerta a quienes buscan ese oficio en esa provincia
  insert into minga.avisos(persona,tipo,titulo,texto,ruta)
  select id,'empleo','Hay un trabajo para ti',btrim(p->>'titulo')||' en '||coalesce(minga.vacio(p->>'canton')||', ','')||(p->>'provincia'),'#/empleo/'||n
  from minga.perfiles where id<>u and not bloqueado and provincia=p->>'provincia' and (p->>'categoria')=any(categorias) limit 1000;
  return n;
exception when check_violation or not_null_violation or invalid_text_representation or invalid_datetime_format or numeric_value_out_of_range then
  raise exception 'Revisa los datos: falta algo o está mal escrito' using errcode='P0001';
end $$;

create function public.cerrar_empleo(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin update minga.empleos set estado='cerrado' where id=p_id and autor=u and estado='activo'; end $$;

create function public.mis_empleos() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin return (select coalesce(jsonb_agg(minga.empleo_json(e.*)||jsonb_build_object('postulantes',(select count(*) from minga.postulaciones where empleo=e.id and via='app')) order by e.creado desc),'[]')
  from minga.empleos e where autor=u); end $$;

create function public.postular(p_empleo uuid, p_mensaje text, p_via text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); e minga.empleos; nueva boolean;
begin
  select * into e from minga.empleos where id=p_empleo and estado='activo' and cierra>=current_date;
  if e.id is null then raise exception 'Este trabajo ya se cerró' using errcode='P0001'; end if;
  if e.autor=u then raise exception 'Este anuncio es tuyo' using errcode='P0001'; end if;
  perform minga.limite('postular:'||u,40,interval '1 day');
  insert into minga.postulaciones(empleo,persona,mensaje,via) values (p_empleo,u,left(minga.vacio(p_mensaje),600),p_via)
    on conflict (empleo,persona) do update set via='app',mensaje=excluded.mensaje,creado=now() where excluded.via='app' and postulaciones.via<>'app';
  get diagnostics nueva = row_count;
  if nueva and p_via='app' and e.origen='contrato' then
    perform minga.avisar(e.autor,'postulante','Alguien quiere trabajar contigo',
      (select minga.corto(nombre) from minga.perfiles where id=u)||' postuló a: '||e.titulo,'#/postulantes/'||e.id); end if;
end $$;

create function public.mis_postulaciones() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin return (select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'via',x.via,'estado',x.estado,'creado',x.creado,'empleo',minga.empleo_json(e.*)) order by x.creado desc),'[]')
  from minga.postulaciones x join minga.empleos e on e.id=x.empleo where x.persona=u); end $$;

create function public.postulantes(p_empleo uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin
  if not exists(select 1 from minga.empleos where id=p_empleo and autor=u and origen='contrato') then
    raise exception 'Solo quien contrata puede ver a los postulantes' using errcode='P0001'; end if;
  update minga.postulaciones set estado='vista' where empleo=p_empleo and estado='enviada';
  return (select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'persona',x.persona,'nombre',p.nombre,'celular',p.celular,'canton',p.canton,'provincia',p.provincia,
     'mensaje',x.mensaje,'estado',x.estado,'creado',x.creado) order by x.creado desc),'[]')
   from minga.postulaciones x join minga.perfiles p on p.id=x.persona where x.empleo=p_empleo and x.via='app');
end $$;

create function public.responder_postulante(p_id uuid, p_estado text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); r record;
begin
  if p_estado not in ('llamar','no') then raise exception 'Opción no válida' using errcode='P0001'; end if;
  update minga.postulaciones x set estado=p_estado from minga.empleos e
   where x.id=p_id and e.id=x.empleo and e.autor=u and e.origen='contrato' and x.estado<>p_estado
   returning x.persona,e.titulo,e.id as empleo into r;
  if r.persona is null then return; end if;
  perform minga.avisar(r.persona,'respuesta',case when p_estado='llamar' then '¡Buenas noticias!' else 'Respuesta a tu postulación' end,
   case when p_estado='llamar' then 'Te van a contactar por: '||r.titulo||'. Ten tu celular cerca.' else 'Esta vez no fue para: '||r.titulo||'. Sigue buscando, hay más trabajos.' end,
   case when p_estado='llamar' then '#/empleo/'||r.empleo else '#/empleos' end);
end $$;

-- ───────── cursos e instituciones ─────────
create function public.buscar_cursos(p_texto text default null, p_provincia text default null, p_categoria text default null, p_gratis boolean default false)
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(minga.curso_json(c.*) order by c.creado desc),'[]') from (
    select * from minga.cursos where estado='activo' and (cierra is null or cierra>=current_date)
      and (minga.vacio(p_provincia) is null or provincia is null or provincia=p_provincia or modalidad='en_linea')
      and (minga.vacio(p_categoria) is null or categoria=p_categoria)
      and (not coalesce(p_gratis,false) or costo=0)
      and (minga.vacio(p_texto) is null or minga.sin_tildes(titulo||' '||descripcion||' '||coalesce(institucion,'')) like '%'||replace(replace(minga.sin_tildes(btrim(p_texto)),'%',''),'_','')||'%')
    order by creado desc limit 60) c $$;

create function public.ver_curso(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select minga.curso_json(c.*) from minga.cursos c where id=p_id and (estado<>'oculto' or minga.es_admin()) $$;

create function public.mi_organizacion() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin return (select to_jsonb(o)||jsonb_build_object('cursos',(select coalesce(jsonb_agg(minga.curso_json(c.*)||jsonb_build_object('inscritos',(select count(*) from minga.inscripciones where curso=c.id)) order by c.creado desc),'[]') from minga.cursos c where c.organizacion=o.id))
  from minga.organizaciones o where dueno=u); end $$;

create function public.guardar_organizacion(p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); n uuid;
begin
  insert into minga.organizaciones(dueno,nombre,tipo,descripcion,provincia,canton,whatsapp,web)
  values (u,btrim(p->>'nombre'),p->>'tipo',minga.vacio(p->>'descripcion'),minga.vacio(p->>'provincia'),minga.vacio(p->>'canton'),minga.vacio(p->>'whatsapp'),minga.vacio(p->>'web'))
  on conflict (dueno) do update set verificada=minga.organizaciones.verificada and minga.organizaciones.nombre=excluded.nombre,
    nombre=excluded.nombre,tipo=excluded.tipo,descripcion=excluded.descripcion,provincia=excluded.provincia,canton=excluded.canton,whatsapp=excluded.whatsapp,web=excluded.web
  returning id into n;
  return n;
exception when check_violation or not_null_violation then raise exception 'Revisa los datos: falta algo o está mal escrito' using errcode='P0001';
end $$;

create function public.publicar_curso(p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); o uuid; n uuid;
begin
  select id into o from minga.organizaciones where dueno=u;
  if o is null then raise exception 'Primero registra tu institución' using errcode='P0001'; end if;
  perform minga.limite('curso:'||u,15,interval '1 day');
  insert into minga.cursos(organizacion,titulo,descripcion,categoria,modalidad,provincia,canton,costo,enlace,cierra)
  values (o,btrim(p->>'titulo'),btrim(p->>'descripcion'),p->>'categoria',p->>'modalidad',minga.vacio(p->>'provincia'),minga.vacio(p->>'canton'),
    coalesce((minga.vacio(p->>'costo'))::numeric,0),minga.vacio(p->>'enlace'),(minga.vacio(p->>'cierra'))::date) returning id into n;
  insert into minga.avisos(persona,tipo,titulo,texto,ruta)
  select id,'curso','Curso nuevo para ti',btrim(p->>'titulo'),'#/curso/'||n from minga.perfiles
   where id<>u and not bloqueado and (p->>'categoria')=any(categorias) and (p->>'modalidad'='en_linea' or provincia=p->>'provincia') limit 1000;
  return n;
exception when check_violation or not_null_violation or invalid_text_representation or invalid_datetime_format or numeric_value_out_of_range then
  raise exception 'Revisa los datos: falta algo o está mal escrito' using errcode='P0001';
end $$;

create function public.cerrar_curso(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin update minga.cursos c set estado='cerrado' from minga.organizaciones o where c.id=p_id and o.id=c.organizacion and o.dueno=u and c.estado='activo'; end $$;

create function public.inscribirme(p_curso uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); c record; nueva boolean;
begin
  select k.titulo,o.dueno into c from minga.cursos k left join minga.organizaciones o on o.id=k.organizacion
   where k.id=p_curso and k.estado='activo' and (k.cierra is null or k.cierra>=current_date);
  if c.titulo is null then raise exception 'Este curso ya se cerró' using errcode='P0001'; end if;
  insert into minga.inscripciones(curso,persona) values (p_curso,u) on conflict do nothing;
  get diagnostics nueva = row_count;
  if nueva and c.dueno is not null and c.dueno<>u then
    perform minga.avisar(c.dueno,'inscrito','Alguien quiere tu curso',(select minga.corto(nombre) from minga.perfiles where id=u)||': '||c.titulo,'#/inscritos/'||p_curso); end if;
end $$;

create function public.inscritos(p_curso uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin
  if not exists(select 1 from minga.cursos c join minga.organizaciones o on o.id=c.organizacion where c.id=p_curso and o.dueno=u) then
    raise exception 'No tienes permiso' using errcode='P0001'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('nombre',p.nombre,'celular',p.celular,'provincia',p.provincia,'canton',p.canton,'creado',i.creado) order by i.creado desc),'[]')
   from minga.inscripciones i join minga.perfiles p on p.id=i.persona where i.curso=p_curso);
end $$;

-- ───────── ayudantes (el "mediador" de la tesis) ─────────
create function public.crear_codigo_ayuda() returns text language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); c text;
begin
  c := lpad(((('x'||encode(extensions.gen_random_bytes(4),'hex'))::bit(32)::bigint) % 1000000)::text,6,'0');
  update minga.perfiles set hash_ayuda=extensions.crypt(c,extensions.gen_salt('bf',6)), ayuda_vence=now()+interval '1 day' where id=u;
  return c;
end $$;

-- devuelve texto de error en vez de lanzar excepción, para que el intento fallido sí quede contado
create function public.vincular_persona(p_celular text, p_codigo text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); p minga.perfiles;
begin
  perform minga.limite('vincular:'||u,10,interval '1 hour');
  if (select count(*) from minga.intentos where clave='vinculado:'||p_celular and creado>now()-interval '1 day')>=10 then
    return jsonb_build_object('error','Muchos intentos con ese celular. Prueba mañana.'); end if;
  select * into p from minga.perfiles where celular=p_celular and ayuda_vence>now() and hash_ayuda=extensions.crypt(p_codigo,hash_ayuda);
  if p.id is null then
    insert into minga.intentos(clave) values ('vinculado:'||p_celular);
    return jsonb_build_object('error','El celular o el código no coinciden, o el código ya venció.'); end if;
  if p.id=u then return jsonb_build_object('error','Ese es tu propio celular.'); end if;
  insert into minga.ayudas(ayudante,persona) values (u,p.id) on conflict do nothing;
  update minga.perfiles set hash_ayuda=null,ayuda_vence=null where id=p.id;
  perform minga.avisar(p.id,'ayuda','Tienes un ayudante',(select nombre from minga.perfiles where id=u)||' ahora puede ver y corregir tu hoja de vida. Puedes quitarle el permiso cuando quieras.','#/cuenta');
  return jsonb_build_object('id',p.id,'nombre',p.nombre);
end $$;

create function public.mis_ayudantes() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin return (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'nombre',p.nombre,'creado',a.creado)),'[]') from minga.ayudas a join minga.perfiles p on p.id=a.ayudante where a.persona=u); end $$;

create function public.quitar_ayuda(p_otro uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin delete from minga.ayudas where (persona=u and ayudante=p_otro) or (ayudante=u and persona=p_otro); end $$;

create function public.mis_personas(p_texto text default null, p_provincia text default null, p_categoria text default null, p_educacion text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin return (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'nombre',p.nombre,'celular',p.celular,'provincia',p.provincia,'canton',p.canton,
     'categorias',p.categorias,'cv',c.datos,'actualizado',c.actualizado,'postulaciones',(select count(*) from minga.postulaciones where persona=p.id)) order by p.nombre),'[]')
  from minga.ayudas a join minga.perfiles p on p.id=a.persona join minga.cv c on c.id=p.id
  where a.ayudante=u and (minga.vacio(p_texto) is null or minga.sin_tildes(p.nombre||' '||c.datos::text) like '%'||minga.sin_tildes(btrim(p_texto))||'%')
    and (minga.vacio(p_provincia) is null or p.provincia=p_provincia)
    and (minga.vacio(p_categoria) is null or p_categoria=any(p.categorias))
    and (minga.vacio(p_educacion) is null or c.datos->>'educacion'=p_educacion)); end $$;

create function public.empleos_para(p_persona uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo(); p minga.perfiles;
begin
  if not minga.ayuda_a(p_persona) then raise exception 'No tienes permiso' using errcode='P0001'; end if;
  select * into p from minga.perfiles where id=p_persona;
  return jsonb_build_object(
   'empleos',(select coalesce(jsonb_agg(minga.empleo_json(x.e) order by x.puntos desc,(x.e).creado desc),'[]') from (
      select e,(case when e.categoria=any(p.categorias) then 3 else 0 end)+(case when e.provincia=p.provincia then 2 else 0 end) puntos from minga.empleos e
      where e.estado='activo' and e.cierra>=current_date and e.autor<>p_persona and (e.categoria=any(p.categorias) or e.provincia=p.provincia) order by 2 desc,e.creado desc limit 15) x),
   'cursos',(select coalesce(jsonb_agg(minga.curso_json(c.*)),'[]') from (select * from minga.cursos k where k.estado='activo' and (k.cierra is null or k.cierra>=current_date)
      and k.categoria=any(p.categorias) order by creado desc limit 10) c));
end $$;

create function public.recomendar(p_tipo text, p_objeto uuid, p_personas uuid[], p_nota text) returns int language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); t text; n int;
begin
  perform minga.limite('recomendar:'||u,60,interval '1 day');
  if p_tipo='empleo' then select titulo into t from minga.empleos where id=p_objeto and estado='activo';
  elsif p_tipo='curso' then select titulo into t from minga.cursos where id=p_objeto and estado='activo'; end if;
  if t is null then raise exception 'Ya no está disponible' using errcode='P0001'; end if;
  insert into minga.avisos(persona,tipo,titulo,texto,ruta)
  select a.persona,'recomendado',(select minga.corto(nombre) from minga.perfiles where id=u)||' te recomienda',
    left(t||coalesce('. '||minga.vacio(p_nota),''),300),case when p_tipo='empleo' then '#/empleo/' else '#/curso/' end||p_objeto
  from minga.ayudas a where a.ayudante=u and a.persona=any(p_personas);
  get diagnostics n = row_count; return n;
end $$;

-- ───────── avisos ─────────
create function public.mis_avisos() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); r jsonb;
begin
  select coalesce(jsonb_agg(to_jsonb(x)-'persona'),'[]') into r from (select * from minga.avisos where persona=u order by creado desc limit 50) x;
  update minga.avisos set leido=true where persona=u and not leido;
  return r;
end $$;

-- ───────── comunidad ─────────
create function public.ver_muro(p_provincia text default null, p_desde int default 0) returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'texto',m.texto,'provincia',m.provincia,'creado',m.creado,'mio',coalesce(m.autor=auth.uid(),false),
    'autor',(select minga.corto(nombre) from minga.perfiles where id=m.autor),
    'respuestas',(select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'texto',r.texto,'creado',r.creado,'mio',coalesce(r.autor=auth.uid(),false),
       'autor',(select minga.corto(nombre) from minga.perfiles where id=r.autor)) order by r.creado),'[]') from minga.muro r where r.padre=m.id and r.estado='activo')) order by m.creado desc),'[]')
  from (select * from minga.muro where padre is null and estado='activo' and (minga.vacio(p_provincia) is null or provincia=p_provincia)
        order by creado desc limit 20 offset greatest(p_desde,0)) m $$;

create function public.escribir_muro(p_texto text, p_padre uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); n uuid; a uuid;
begin
  perform minga.limite('muro:'||u,20,interval '1 day');
  if p_padre is not null then
    select autor into a from minga.muro where id=p_padre and padre is null and estado='activo';
    if a is null then raise exception 'Ese mensaje ya no está' using errcode='P0001'; end if; end if;
  insert into minga.muro(autor,padre,texto,provincia) values (u,p_padre,btrim(p_texto),(select provincia from minga.perfiles where id=u)) returning id into n;
  if a is not null and a<>u then perform minga.avisar(a,'muro','Te respondieron',(select minga.corto(nombre) from minga.perfiles where id=u)||': '||btrim(p_texto),'#/comunidad'); end if;
  return n;
exception when check_violation then raise exception 'Escribe entre 3 y 600 letras' using errcode='P0001';
end $$;

create function public.borrar_muro(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin delete from minga.muro where id=p_id and autor=u; end $$;

-- ───────── reportes y administración ─────────
create function public.reportar(p_tipo text, p_objeto uuid, p_motivo text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin
  perform minga.limite('reportar:'||u,15,interval '1 day');
  insert into minga.reportes(quien,tipo,objeto,motivo) values (u,p_tipo,p_objeto,btrim(p_motivo)) on conflict do nothing;
  -- con tres denuncias distintas sin atender se oculta solo, hasta que un administrador lo revise
  if (select count(*) from minga.reportes where tipo=p_tipo and objeto=p_objeto and not atendido)>=3 then
    if p_tipo='empleo' then update minga.empleos set estado='oculto' where id=p_objeto and estado='activo';
    elsif p_tipo='curso' then update minga.cursos set estado='oculto' where id=p_objeto and estado='activo';
    else update minga.muro set estado='oculto' where id=p_objeto; end if; end if;
end $$;

create function public.admin_panel() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform minga.yo();
  if not minga.es_admin() then raise exception 'Solo para administradores' using errcode='P0001'; end if;
  return jsonb_build_object(
   'cifras',jsonb_build_object('personas',(select count(*) from minga.perfiles),'empleos',(select count(*) from minga.empleos where estado='activo' and cierra>=current_date),
      'postulaciones',(select count(*) from minga.postulaciones),'cursos',(select count(*) from minga.cursos where estado='activo'),
      'contactados',(select count(*) from minga.postulaciones where estado='llamar')),
   'reportes',(select coalesce(jsonb_agg(x),'[]') from (select r.tipo,r.objeto,count(*) veces,array_agg(r.motivo) motivos,max(r.creado) ultimo,
       coalesce((select titulo||' · '||estado from minga.empleos where id=r.objeto),(select titulo||' · '||estado from minga.cursos where id=r.objeto),(select texto||' · '||estado from minga.muro where id=r.objeto)) contenido
       from minga.reportes r where not atendido group by r.tipo,r.objeto order by count(*) desc limit 50) x),
   'organizaciones',(select coalesce(jsonb_agg(to_jsonb(o)),'[]') from (select id,nombre,tipo,descripcion,provincia,web,whatsapp from minga.organizaciones where not verificada order by creado limit 50) o));
end $$;

create function public.admin_decidir(p_tipo text, p_objeto uuid, p_accion text) returns void language plpgsql security definer set search_path='' as $$
declare e text;
begin
  perform minga.yo();
  if not minga.es_admin() then raise exception 'Solo para administradores' using errcode='P0001'; end if;
  if p_tipo='organizacion' then update minga.organizaciones set verificada=(p_accion='aprobar') where id=p_objeto; return; end if;
  e := case p_accion when 'ocultar' then 'oculto' when 'dejar' then 'activo' end;
  if e is null then raise exception 'Acción no válida' using errcode='P0001'; end if;
  if p_tipo='empleo' then update minga.empleos set estado=e where id=p_objeto;
  elsif p_tipo='curso' then update minga.cursos set estado=e where id=p_objeto;
  else update minga.muro set estado=e where id=p_objeto; end if;
  update minga.reportes set atendido=true where tipo=p_tipo and objeto=p_objeto;
end $$;

-- ───────── documentos (los archivos van al almacén privado "documentos") ─────────
create function public.mis_documentos(p_persona uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := minga.yo();
begin
  if p_persona<>u and not minga.ayuda_a(p_persona) then raise exception 'No tienes permiso' using errcode='P0001'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'nombre',nombre,'ruta',ruta,'tamano',tamano,'creado',creado) order by creado desc),'[]') from minga.documentos where persona=p_persona);
end $$;

create function public.registrar_documento(p_nombre text, p_ruta text, p_tamano int) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo(); n uuid;
begin
  if split_part(p_ruta,'/',1)<>u::text then raise exception 'Ruta no válida' using errcode='P0001'; end if;
  if (select count(*) from minga.documentos where persona=u)>=10 then raise exception 'Puedes guardar hasta 10 documentos' using errcode='P0001'; end if;
  insert into minga.documentos(persona,nombre,ruta,tamano) values (u,btrim(p_nombre),p_ruta,p_tamano) returning id into n; return n;
end $$;

create function public.olvidar_documento(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := minga.yo();
begin delete from minga.documentos where id=p_id and persona=u; end $$;

-- ───────── permisos de ejecución ─────────
do $$ declare f record; anon_ok text[] := array['cv_publico','buscar_empleos','ver_empleo','buscar_cursos','ver_curso','ver_muro']; begin
  for f in select p.oid::regprocedure sig, p.proname, n.nspname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='minga' or (n.nspname='public' and not exists(select 1 from pg_depend d where d.objid=p.oid and d.deptype='e')) loop
    execute format('revoke all on function %s from public, anon, authenticated',f.sig);
    if f.nspname='public' and f.proname not like 'srv\_%' and f.proname<>'rls_auto_enable' then
      execute format('grant execute on function %s to authenticated',f.sig);
      if f.proname=any(anon_ok) then execute format('grant execute on function %s to anon',f.sig); end if;
    elsif f.nspname='public' and f.proname like 'srv\_%' then
      execute format('grant execute on function %s to service_role',f.sig);
    end if;
  end loop;
end $$;
