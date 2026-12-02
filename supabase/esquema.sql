-- =====================================================================
-- reportes-lab · Esquema de la base de datos en Supabase
-- App web para reportar incidencias en los laboratorios de cómputo
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
-- Ejecútenlo UNA sola vez en un proyecto nuevo.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABLAS
-- ---------------------------------------------------------------------

-- Perfil de cada usuario (se crea solo al dar de alta un usuario).
create table public.perfiles (
  id     uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  rol    text not null default 'docente'
         check (rol in ('docente', 'encargado'))
);

-- Laboratorios de cómputo.
create table public.laboratorios (
  id     bigint generated always as identity primary key,
  nombre text not null unique
);

-- Incidencias reportadas por los docentes.
create table public.incidencias (
  id             bigint generated always as identity primary key,
  laboratorio_id bigint not null references public.laboratorios (id),
  docente_id     uuid   not null default auth.uid() references public.perfiles (id),
  etiquetas      text[] not null
                 check (cardinality(etiquetas) >= 1
                        and etiquetas <@ array['equipo_computo', 'mobiliario',
                                               'instalaciones', 'limpieza', 'otro']::text[]),
  observacion    text check (observacion is null or char_length(observacion) <= 300),
  estado         text not null default 'pendiente'
                 check (estado in ('pendiente', 'atendida')),
  creada_en      timestamptz not null default now(),
  atendida_en    timestamptz,
  atendida_por   uuid references public.perfiles (id)
);

-- NOTA para el código (Paso 8): incidencias tiene DOS relaciones con perfiles
-- (docente_id y atendida_por). Al pedir el nombre del docente con supabase-js
-- usen:  perfiles!incidencias_docente_id_fkey(nombre)

-- Fotografías de cada incidencia (el archivo vive en Storage; aquí va su ruta).
create table public.fotos (
  id            bigint generated always as identity primary key,
  incidencia_id bigint not null references public.incidencias (id) on delete cascade,
  ruta          text   not null unique
);

-- Índices para que el panel y los filtros respondan rápido.
create index incidencias_laboratorio_idx on public.incidencias (laboratorio_id);
create index incidencias_estado_idx      on public.incidencias (estado);
create index incidencias_creada_idx      on public.incidencias (creada_en desc);
create index incidencias_docente_idx     on public.incidencias (docente_id);
create index fotos_incidencia_idx        on public.fotos (incidencia_id);


-- ---------------------------------------------------------------------
-- 2. PERFIL AUTOMÁTICO AL CREAR UN USUARIO
-- Todo usuario nuevo nace como 'docente'. El nombre se toma del dato
-- "nombre" si existe o, si no, de la parte del correo antes de la @.
-- ---------------------------------------------------------------------
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id,
          coalesce(new.raw_user_meta_data ->> 'nombre', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();


-- ---------------------------------------------------------------------
-- 3. ¿EL USUARIO ACTUAL ES ENCARGADO?
-- Se usa dentro de los permisos. SECURITY DEFINER evita que los permisos
-- de la tabla perfiles se consulten a sí mismos en bucle.
-- ---------------------------------------------------------------------
create or replace function public.es_encargado()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'encargado'
  );
$$;


-- ---------------------------------------------------------------------
-- 4. PRIVILEGIOS BÁSICOS
-- Solo usuarios con sesión iniciada (authenticated) usan las tablas.
-- Los usuarios sin sesión (anon) no tienen acceso a nada.
-- ---------------------------------------------------------------------
revoke all on public.perfiles, public.laboratorios, public.incidencias, public.fotos
  from anon, authenticated;

grant select                 on public.perfiles     to authenticated;
grant select                 on public.laboratorios to authenticated;
grant select, insert, delete on public.incidencias  to authenticated;
grant update (estado, atendida_en, atendida_por)
                             on public.incidencias  to authenticated;  -- solo esas columnas
grant select, insert         on public.fotos        to authenticated;

revoke execute on function public.es_encargado() from public, anon;
grant  execute on function public.es_encargado() to authenticated;
revoke execute on function public.crear_perfil() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 5. PERMISOS POR ROL (RLS)
-- ---------------------------------------------------------------------
alter table public.perfiles     enable row level security;
alter table public.laboratorios enable row level security;
alter table public.incidencias  enable row level security;
alter table public.fotos        enable row level security;

-- perfiles: cada quien ve el suyo; el encargado ve todos.
-- (No hay permiso de UPDATE: nadie puede cambiarse el rol desde la app.)
create policy "perfiles: leer el propio o todos si es encargado"
  on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or public.es_encargado());

-- laboratorios: cualquier usuario con sesión los puede leer.
create policy "laboratorios: leer"
  on public.laboratorios for select to authenticated
  using (true);

-- incidencias: el usuario crea incidencias a su nombre, siempre como pendientes.
create policy "incidencias: crear las propias"
  on public.incidencias for insert to authenticated
  with check (docente_id = (select auth.uid())
              and estado = 'pendiente'
              and atendida_en is null
              and atendida_por is null);

-- incidencias: el docente ve las suyas; el encargado ve todas.
create policy "incidencias: leer las propias o todas si es encargado"
  on public.incidencias for select to authenticated
  using (docente_id = (select auth.uid()) or public.es_encargado());

-- incidencias: solo el encargado cambia el estado.
create policy "incidencias: el encargado cambia el estado"
  on public.incidencias for update to authenticated
  using (public.es_encargado())
  with check (public.es_encargado());

-- incidencias: el docente solo puede borrar una incidencia suya creada hace
-- menos de 10 minutos. Sirve para deshacer un reporte cuya subida de fotos falló.
create policy "incidencias: deshacer un envío fallido"
  on public.incidencias for delete to authenticated
  using (docente_id = (select auth.uid())
         and creada_en > now() - interval '10 minutes');

-- fotos: solo se agregan fotos a incidencias propias.
create policy "fotos: agregar a incidencias propias"
  on public.fotos for insert to authenticated
  with check (exists (select 1 from public.incidencias i
                      where i.id = incidencia_id
                        and i.docente_id = (select auth.uid())));

-- fotos: se ven las de incidencias propias; el encargado ve todas.
create policy "fotos: leer las propias o todas si es encargado"
  on public.fotos for select to authenticated
  using (public.es_encargado()
         or exists (select 1 from public.incidencias i
                    where i.id = incidencia_id
                      and i.docente_id = (select auth.uid())));


-- ---------------------------------------------------------------------
-- 6. ALMACENAMIENTO DE FOTOS (Storage)
-- Bucket privado 'evidencias'. Cada docente guarda sus fotos en una
-- carpeta con su id:  {docente_id}/{incidencia_id}/{numero}.jpg
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidencias', 'evidencias', false, 2097152, array['image/jpeg', 'image/png']);

create policy "evidencias: subir a la carpeta propia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'evidencias'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "evidencias: ver las propias o todas si es encargado"
  on storage.objects for select to authenticated
  using (bucket_id = 'evidencias'
         and ((storage.foldername(name))[1] = (select auth.uid())::text
              or public.es_encargado()));

create policy "evidencias: borrar las propias"
  on storage.objects for delete to authenticated
  using (bucket_id = 'evidencias'
         and (storage.foldername(name))[1] = (select auth.uid())::text);


-- ---------------------------------------------------------------------
-- 7. DATOS INICIALES
-- ---------------------------------------------------------------------
insert into public.laboratorios (nombre)
values ('CC1'), ('CC2'), ('CC3'), ('CC4');
