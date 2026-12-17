-- Minga Empleo · base de datos
-- Las tablas viven en el esquema "minga", que NO se expone por la API.
-- La aplicación solo puede usar las funciones públicas de 002_funciones.sql,
-- y cada una revisa quién llama antes de leer o escribir.

create schema if not exists minga;
revoke all on schema minga from public, anon, authenticated;
create extension if not exists pgcrypto with schema extensions;

create table minga.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 3 and 80),
  celular text not null unique check (celular ~ '^09[0-9]{8}$'),
  provincia text, canton text,
  categorias text[] not null default '{}',
  es_admin boolean not null default false,
  bloqueado boolean not null default false,
  token_cv text not null unique default encode(extensions.gen_random_bytes(12),'hex'),
  cv_visible boolean not null default true,
  hash_recuperacion text,
  hash_ayuda text, ayuda_vence timestamptz,
  acepto_datos timestamptz not null default now(),
  creado timestamptz not null default now()
);
create index on minga.perfiles using gin (categorias);
create index on minga.perfiles (provincia);

create table minga.cv (
  id uuid primary key references minga.perfiles(id) on delete cascade,
  datos jsonb not null default '{}' check (pg_column_size(datos) < 40000),
  actualizado timestamptz not null default now(),
  actualizado_por uuid references minga.perfiles(id) on delete set null
);

create table minga.empleos (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references minga.perfiles(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 90),
  empresa text check (char_length(empresa) <= 90),
  descripcion text not null check (char_length(descripcion) between 10 and 1500),
  categoria text not null,
  provincia text not null, canton text check (char_length(canton) <= 60),
  tipo text not null check (tipo in ('fijo','medio','temporal','cachuelo')),
  pago numeric(8,2) check (pago is null or pago >= 0),
  pago_unidad text not null default 'convenir' check (pago_unidad in ('mes','quincena','semana','dia','hora','obra','convenir')),
  whatsapp text check (whatsapp is null or whatsapp ~ '^09[0-9]{8}$'),
  telefono text check (char_length(telefono) <= 20),
  correo text check (correo is null or correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  enlace text check (enlace is null or enlace ~ '^https?://[^\s]+$'),
  origen text not null default 'contrato' check (origen in ('contrato','dato')),
  cierra date not null default (current_date + 30),
  estado text not null default 'activo' check (estado in ('activo','cerrado','oculto')),
  creado timestamptz not null default now()
);
create index on minga.empleos (estado, creado desc);
create index on minga.empleos (provincia, categoria);
create index on minga.empleos (autor);

create table minga.postulaciones (
  id uuid primary key default gen_random_uuid(),
  empleo uuid not null references minga.empleos(id) on delete cascade,
  persona uuid not null references minga.perfiles(id) on delete cascade,
  mensaje text check (char_length(mensaje) <= 600),
  via text not null default 'app' check (via in ('app','whatsapp','correo','telefono','enlace')),
  estado text not null default 'enviada' check (estado in ('enviada','vista','llamar','no')),
  creado timestamptz not null default now(),
  unique (empleo, persona)
);
create index on minga.postulaciones (persona);

create table minga.organizaciones (
  id uuid primary key default gen_random_uuid(),
  dueno uuid not null unique references minga.perfiles(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 3 and 90),
  tipo text not null check (tipo in ('fundacion','instituto','publica','comunidad','empresa')),
  descripcion text check (char_length(descripcion) <= 800),
  provincia text, canton text,
  whatsapp text check (whatsapp is null or whatsapp ~ '^09[0-9]{8}$'),
  web text check (web is null or web ~ '^https?://[^\s]+$'),
  verificada boolean not null default false,
  creado timestamptz not null default now()
);

create table minga.cursos (
  id uuid primary key default gen_random_uuid(),
  organizacion uuid references minga.organizaciones(id) on delete cascade,
  institucion text,              -- solo para cursos oficiales cargados por el proyecto
  titulo text not null check (char_length(titulo) between 3 and 90),
  descripcion text not null check (char_length(descripcion) between 10 and 1500),
  categoria text not null,
  modalidad text not null check (modalidad in ('presencial','en_linea','mixta')),
  provincia text, canton text,
  costo numeric(8,2) not null default 0 check (costo >= 0),
  enlace text check (enlace is null or enlace ~ '^https?://[^\s]+$'),
  cierra date,
  estado text not null default 'activo' check (estado in ('activo','cerrado','oculto')),
  creado timestamptz not null default now(),
  check (organizacion is not null or institucion is not null)
);
create index on minga.cursos (organizacion);

create table minga.inscripciones (
  curso uuid not null references minga.cursos(id) on delete cascade,
  persona uuid not null references minga.perfiles(id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (curso, persona)
);
create index on minga.inscripciones (persona);

create table minga.ayudas (
  ayudante uuid not null references minga.perfiles(id) on delete cascade,
  persona uuid not null references minga.perfiles(id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (ayudante, persona),
  check (ayudante <> persona)
);
create index on minga.ayudas (persona);

create table minga.avisos (
  id bigint generated always as identity primary key,
  persona uuid not null references minga.perfiles(id) on delete cascade,
  tipo text not null, titulo text not null, texto text, ruta text,
  leido boolean not null default false,
  creado timestamptz not null default now()
);
create index on minga.avisos (persona, leido, creado desc);

create table minga.muro (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references minga.perfiles(id) on delete cascade,
  padre uuid references minga.muro(id) on delete cascade,
  texto text not null check (char_length(texto) between 3 and 600),
  provincia text,
  estado text not null default 'activo' check (estado in ('activo','oculto')),
  creado timestamptz not null default now()
);
create index on minga.muro (padre, creado desc);
create index on minga.muro (autor);

create table minga.reportes (
  id bigint generated always as identity primary key,
  quien uuid not null references minga.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('empleo','curso','muro')),
  objeto uuid not null,
  motivo text not null check (char_length(motivo) between 2 and 200),
  atendido boolean not null default false,
  creado timestamptz not null default now(),
  unique (quien, tipo, objeto)
);
create index on minga.reportes (tipo, objeto);

create table minga.documentos (
  id uuid primary key default gen_random_uuid(),
  persona uuid not null references minga.perfiles(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 80),
  ruta text not null unique,
  tamano int not null,
  creado timestamptz not null default now()
);
create index on minga.documentos (persona);

create table minga.intentos (
  clave text not null, creado timestamptz not null default now()
);
create index on minga.intentos (clave, creado);

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='minga' loop
    execute format('alter table minga.%I enable row level security', t);
    execute format('revoke all on minga.%I from public, anon, authenticated', t);
  end loop;
end $$;
