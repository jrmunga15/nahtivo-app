-- Nahtivo: tablas de reservas y suscriptores
-- Pegar y correr en Supabase: SQL Editor > New query > Run

create table if not exists reservations (
  id uuid primary key default gen_random_uuid(),
  experience_slug text not null,
  locale text,
  reservation_date date not null,
  people integer not null,
  full_name text not null,
  email text not null,
  phone text not null,
  notes text,
  confirmation_code text not null,
  total_usd numeric not null,
  created_at timestamptz not null default now()
);

create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  interest text not null,
  created_at timestamptz not null default now()
);

alter table reservations enable row level security;
alter table subscribers enable row level security;

-- Postgres has no "create policy if not exists", so drop first to make this
-- whole file safe to run more than once.
drop policy if exists "Allow public inserts" on reservations;
drop policy if exists "Allow public inserts" on subscribers;
drop policy if exists "Allow authenticated read" on reservations;
drop policy if exists "Allow authenticated read" on subscribers;
drop policy if exists "Allow authenticated delete" on reservations;
drop policy if exists "Allow authenticated delete" on subscribers;

create policy "Allow public inserts" on reservations
  for insert to anon
  with check (true);

create policy "Allow public inserts" on subscribers
  for insert to anon
  with check (true);

-- Admin panel: only signed-in Supabase Auth users can read the data.
-- (Superseded further down once cuentas de turistas are added — kept here
-- so this top section still works if run on its own against a fresh DB.)
create policy "Allow authenticated read" on reservations
  for select to authenticated
  using (true);

create policy "Allow authenticated read" on subscribers
  for select to authenticated
  using (true);

create policy "Allow authenticated delete" on reservations
  for delete to authenticated
  using (true);

create policy "Allow authenticated delete" on subscribers
  for delete to authenticated
  using (true);

-- ============================================================
-- Cuentas de turistas (correr después de lo anterior)
-- ============================================================
-- IMPORTANTE: antes de esto, cualquier usuario autenticado (incluyendo
-- turistas que se registren) podía leer/borrar TODAS las reservas y
-- suscriptores por las políticas "Allow authenticated ..." de arriba.
-- Este bloque reemplaza esas políticas por unas que solo dejan pasar a
-- administradores (profiles.is_admin = true), y le da a cada turista
-- acceso únicamente a sus propias reservas.

create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

drop policy if exists "Users can view own profile" on profiles;
create policy "Users can view own profile" on profiles
  for select to authenticated
  using (auth.uid () = id);

drop policy if exists "Users can update own profile" on profiles;
create policy "Users can update own profile" on profiles
  for update to authenticated
  using (auth.uid () = id)
  with check (auth.uid () = id);

-- RLS decide qué filas se pueden editar, pero no qué columnas. Sin esto,
-- cualquier turista podría ponerse is_admin = true en su propio perfil.
-- Solo nombre y teléfono son editables; is_admin se cambia únicamente
-- desde el SQL Editor.
revoke insert, update, delete, truncate on profiles from anon, authenticated;
grant update (full_name, phone) on profiles to authenticated;

-- Crea automáticamente el perfil cuando alguien se registra.
create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users for each row
execute function public.handle_new_user ();

-- Vincula cada reserva nueva con la cuenta que la hizo.
alter table reservations
add column if not exists user_id uuid references auth.users (id) on delete set null;

drop policy if exists "Allow authenticated read" on reservations;
drop policy if exists "Allow authenticated delete" on reservations;
drop policy if exists "Allow authenticated read" on subscribers;
drop policy if exists "Allow authenticated delete" on subscribers;

drop policy if exists "Admins can read all reservations" on reservations;
create policy "Admins can read all reservations" on reservations
  for select to authenticated
  using (
    exists (
      select 1 from profiles where id = auth.uid () and is_admin = true
    )
  );

drop policy if exists "Admins can delete reservations" on reservations;
create policy "Admins can delete reservations" on reservations
  for delete to authenticated
  using (
    exists (
      select 1 from profiles where id = auth.uid () and is_admin = true
    )
  );

drop policy if exists "Users can read own reservations" on reservations;
create policy "Users can read own reservations" on reservations
  for select to authenticated
  using (auth.uid () = user_id);

-- Booking now requires an account, so reservations insert as the signed-in
-- user (not anon) — add the matching insert policy and retire the old
-- anonymous one (nothing should insert a reservation without an account).
drop policy if exists "Allow public inserts" on reservations;

drop policy if exists "Users can insert own reservations" on reservations;
create policy "Users can insert own reservations" on reservations
  for insert to authenticated
  with check (auth.uid () = user_id);

drop policy if exists "Admins can read subscribers" on subscribers;
create policy "Admins can read subscribers" on subscribers
  for select to authenticated
  using (
    exists (
      select 1 from profiles where id = auth.uid () and is_admin = true
    )
  );

drop policy if exists "Admins can delete subscribers" on subscribers;
create policy "Admins can delete subscribers" on subscribers
  for delete to authenticated
  using (
    exists (
      select 1 from profiles where id = auth.uid () and is_admin = true
    )
  );

-- ============================================================
-- Pagos con Wompi (correr después de lo anterior)
-- ============================================================
-- Cada reserva nace "pending" y solo pasa a "paid" cuando el webhook de
-- Wompi (verificado con firma HMAC) lo confirma. El webhook usa la
-- service role key, que se salta RLS: nadie desde el navegador puede
-- marcarse una reserva como pagada.

alter table reservations
add column if not exists payment_status text not null default 'pending',
add column if not exists payment_url text,
add column if not exists wompi_link_id bigint,
add column if not exists wompi_transaction_id text,
add column if not exists payment_is_real boolean,
add column if not exists paid_at timestamptz;

alter table reservations
drop constraint if exists reservations_payment_status_check;

alter table reservations
add constraint reservations_payment_status_check
check (payment_status in ('pending', 'paid'));

create unique index if not exists reservations_confirmation_code_key
on reservations (confirmation_code);

-- Un turista solo puede crear reservas pendientes: sin esto podría
-- insertar directamente una fila con payment_status = 'paid'.
drop policy if exists "Users can insert own reservations" on reservations;

create policy "Users can insert own reservations" on reservations
  for insert to authenticated
  with check (
    auth.uid () = user_id
    and payment_status = 'pending'
    and paid_at is null
    and wompi_transaction_id is null
  );

-- ============================================================
-- Catálogo: guías y experiencias (correr después de lo anterior)
-- ============================================================
-- El público solo ve lo que está 'published', y una experiencia solo se ve
-- si su guía también está publicado. Todo se edita desde /admin.

create or replace function public.is_admin ()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid () and is_admin = true
  );
$$;

create table if not exists guides (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  status text not null default 'draft' check (status in ('draft', 'published')),
  name text not null,
  town_slug text not null,
  photo_url text,
  years_experience integer check (years_experience >= 0),
  languages text[] not null default '{}',
  bio_es text,
  bio_en text,
  specialties_es text[] not null default '{}',
  specialties_en text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint guides_published_is_complete check (
    status = 'draft' or (photo_url is not null and bio_es is not null)
  )
);

-- Datos privados del guía, en su propia tabla: así ninguna consulta pública
-- a "guides" puede mostrar el teléfono por accidente.
create table if not exists guide_contacts (
  guide_id uuid primary key references guides (id) on delete cascade,
  phone text,
  notes text
);

create table if not exists experiences (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  status text not null default 'draft' check (status in ('draft', 'published')),
  guide_id uuid not null references guides (id) on delete restrict,
  category_slug text not null,
  town_slug text not null,
  title_es text not null,
  title_en text,
  short_description_es text,
  short_description_en text,
  description_es text,
  description_en text,
  meeting_point_es text,
  meeting_point_en text,
  highlights_es text[] not null default '{}',
  highlights_en text[] not null default '{}',
  includes_es text[] not null default '{}',
  includes_en text[] not null default '{}',
  photo_url text,
  price_usd numeric(8, 2) check (price_usd > 0),
  duration_hours numeric(4, 1) check (duration_hours > 0),
  group_size_max integer check (group_size_max > 0),
  difficulty text not null default 'easy'
    check (difficulty in ('easy', 'moderate', 'challenging')),
  created_at timestamptz not null default now(),
  constraint experiences_published_is_complete check (
    status = 'draft' or (
      photo_url is not null
      and short_description_es is not null
      and description_es is not null
      and meeting_point_es is not null
      and price_usd is not null
      and duration_hours is not null
      and group_size_max is not null
    )
  )
);

create index if not exists experiences_guide_id_idx on experiences (guide_id);

alter table guides enable row level security;
alter table guide_contacts enable row level security;
alter table experiences enable row level security;

revoke all on guides, guide_contacts, experiences from anon, authenticated;
grant select on guides, experiences to anon, authenticated;
grant insert, update, delete on guides, experiences to authenticated;
grant select, insert, update, delete on guide_contacts to authenticated;
grant all on guides, guide_contacts, experiences to service_role;

drop policy if exists "Anyone can read published guides" on guides;
create policy "Anyone can read published guides" on guides
  for select to anon, authenticated
  using (status = 'published');

drop policy if exists "Admins manage guides" on guides;
create policy "Admins manage guides" on guides
  for all to authenticated
  using (public.is_admin ())
  with check (public.is_admin ());

drop policy if exists "Admins manage guide contacts" on guide_contacts;
create policy "Admins manage guide contacts" on guide_contacts
  for all to authenticated
  using (public.is_admin ())
  with check (public.is_admin ());

drop policy if exists "Anyone can read published experiences" on experiences;
create policy "Anyone can read published experiences" on experiences
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from guides
      where guides.id = guide_id and guides.status = 'published'
    )
  );

drop policy if exists "Admins manage experiences" on experiences;
create policy "Admins manage experiences" on experiences
  for all to authenticated
  using (public.is_admin ())
  with check (public.is_admin ());

-- Fotos: cualquiera las ve, solo un admin las sube o las cambia.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins manage photos" on storage.objects;
create policy "Admins manage photos" on storage.objects
  for all to authenticated
  using (bucket_id = 'photos' and public.is_admin ())
  with check (bucket_id = 'photos' and public.is_admin ());

-- ============================================================
-- Calendario: fechas con lugares limitados (correr después de lo anterior)
-- ============================================================
-- Una "departure" es una salida: una experiencia, un día, una hora y cuántos
-- lugares tiene. Los lugares ocupados se cuentan siempre desde reservations,
-- así nunca hay dos números que se contradigan.

create table if not exists departures (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references experiences (id) on delete cascade,
  starts_on date not null,
  start_time time not null,
  capacity integer not null check (capacity between 1 and 100),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  unique (experience_id, starts_on, start_time)
);

alter table reservations
add column if not exists departure_id uuid references departures (id) on delete restrict,
add column if not exists start_time time,
-- Mientras no se paga, el lugar se guarda solo hasta esta hora.
add column if not exists expires_at timestamptz,
-- Las reglas de cada reserva se guardan al reservar, así cambiarlas después
-- no altera lo que ya se le prometió a un viajero o a un guía.
add column if not exists commission_usd numeric check (commission_usd >= 0),
add column if not exists free_cancel_until timestamptz,
add column if not exists cancelled_at timestamptz,
add column if not exists cancelled_by text check (cancelled_by in ('traveler', 'nahtivo')),
-- Cuánto hay que devolver; refunded_at queda vacío hasta que se devuelve.
add column if not exists refund_usd numeric check (refund_usd >= 0),
add column if not exists refunded_at timestamptz,
add column if not exists guide_paid_at timestamptz;

-- Una reserva con un pago real es un registro de dinero: se cancela, no se
-- borra. Las de prueba y las que nadie pagó sí se pueden borrar.
drop policy if exists "Admins can delete reservations" on reservations;
create policy "Admins can delete reservations" on reservations
  for delete to authenticated
  using (
    public.is_admin ()
    and (payment_status <> 'paid' or payment_is_real is not true)
  );

create index if not exists reservations_departure_id_idx
on reservations (departure_id);

alter table departures enable row level security;

-- El público no lee esta tabla: usa upcoming_departures(), más abajo.
revoke all on departures from anon, authenticated;
grant select, insert, update, delete on departures to authenticated;
grant all on departures to service_role;

drop policy if exists "Admins manage departures" on departures;
create policy "Admins manage departures" on departures
  for all to authenticated
  using (public.is_admin ())
  with check (public.is_admin ());

-- Ocupan lugar: las pagadas sin cancelar, y las pendientes que no vencen.
create or replace function public.spots_taken (p_departure_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(people), 0)::integer
  from public.reservations
  where departure_id = p_departure_id
    and cancelled_at is null
    and (payment_status = 'paid' or expires_at > now());
$$;

-- Lo único que ve el público: fechas abiertas desde mañana y cuántos lugares
-- quedan, sin nada sobre quién reservó.
create or replace function public.upcoming_departures (p_experience_id uuid)
returns table (id uuid, starts_on date, start_time time, spots_left integer)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.starts_on, d.start_time,
    greatest(d.capacity - public.spots_taken (d.id), 0)
  from public.departures d
  join public.experiences e on e.id = d.experience_id
  join public.guides g on g.id = e.guide_id
  where d.experience_id = p_experience_id
    and d.status = 'open'
    and d.starts_on > (now() at time zone 'America/El_Salvador')::date
    and e.status = 'published'
    and g.status = 'published'
  order by d.starts_on, d.start_time;
$$;

-- ============================================================
-- Reservar sin cuenta
-- ============================================================
-- Cada reserva tiene una llave larga y al azar: quien tiene el enlace con esa
-- llave puede ver su reserva sin contraseña. Solo el servidor busca por ella.
alter table reservations add column if not exists access_key text;

create unique index if not exists reservations_access_key_key
on reservations (access_key);

create index if not exists reservations_email_idx on reservations (email);

-- Cuenta intentos para frenar abusos (reservas falsas, adivinar correos).
-- "who" es una huella cifrada, nunca la dirección o el correo de alguien, y
-- se borra sola después de dos días.
create table if not exists attempts (
  id bigint generated always as identity primary key,
  kind text not null,
  who text not null,
  created_at timestamptz not null default now()
);

create index if not exists attempts_who_idx on attempts (kind, who, created_at);

alter table attempts enable row level security;
revoke all on attempts from anon, authenticated;

create or replace function public.allow_attempt (
  p_kind text,
  p_who text,
  p_max integer,
  p_minutes integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- En fila, para que varios intentos a la vez no pasen todos.
  perform pg_advisory_xact_lock(hashtextextended(p_kind || ':' || p_who, 0));

  delete from public.attempts where created_at < now() - interval '2 days';

  if (
    select count(*) from public.attempts
    where kind = p_kind
      and who = p_who
      and created_at > now() - make_interval(mins => p_minutes)
  ) >= p_max then
    return false;
  end if;

  insert into public.attempts (kind, who) values (p_kind, p_who);
  return true;
end;
$$;

revoke execute on function public.allow_attempt (text, text, integer, integer)
from public, anon, authenticated;
grant execute on function public.allow_attempt (text, text, integer, integer)
to service_role;

-- La versión anterior, sin llave. Se quita para que no queden dos.
drop function if exists public.book_departure (
  uuid, uuid, uuid, integer, text, text, text, text, text, text, numeric
);

-- Guarda lugares por 30 minutos mientras la persona paga. "for update" pone
-- en fila a quienes reservan la misma salida al mismo tiempo: el segundo
-- espera y ve los lugares que de verdad quedan.
create or replace function public.book_departure (
  p_departure_id uuid,
  p_experience_id uuid,
  p_user_id uuid,
  p_people integer,
  p_full_name text,
  p_email text,
  p_phone text,
  p_notes text,
  p_locale text,
  p_confirmation_code text,
  p_total_usd numeric,
  p_access_key text default null
)
returns table (reservation_id uuid, hold_expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  d public.departures;
  v_slug text;
  v_id uuid;
  v_expires timestamptz := now() + interval '30 minutes';
begin
  select * into d from public.departures
  where id = p_departure_id
    and experience_id = p_experience_id
  for update;

  if d.id is null
    or d.status <> 'open'
    or d.starts_on <= (now() at time zone 'America/El_Salvador')::date
  then
    raise exception 'departure_unavailable';
  end if;

  if p_people is null or p_people < 1 then
    raise exception 'invalid_people';
  end if;

  -- Si la misma persona vuelve a empezar, su intento anterior no le quita
  -- lugar al nuevo.
  update public.reservations set expires_at = now()
  where departure_id = d.id
    and (
      user_id = p_user_id
      or (p_user_id is null and user_id is null and email = p_email)
    )
    and payment_status = 'pending'
    and expires_at > now();

  if public.spots_taken (d.id) + p_people > d.capacity then
    raise exception 'not_enough_spots';
  end if;

  select slug into v_slug from public.experiences where id = d.experience_id;

  insert into public.reservations (
    departure_id, experience_slug, reservation_date, start_time, people,
    full_name, email, phone, notes, locale, confirmation_code, total_usd,
    user_id, expires_at, access_key
  ) values (
    d.id, v_slug, d.starts_on, d.start_time, p_people,
    p_full_name, p_email, p_phone, p_notes, p_locale, p_confirmation_code,
    p_total_usd, p_user_id, v_expires, p_access_key
  ) returning id into v_id;

  return query select v_id, v_expires;
end;
$$;

revoke execute on function public.spots_taken (uuid) from public, anon, authenticated;
revoke execute on function public.upcoming_departures (uuid) from public;
grant execute on function public.upcoming_departures (uuid) to anon, authenticated, service_role;
revoke execute on function public.book_departure (
  uuid, uuid, uuid, integer, text, text, text, text, text, text, numeric, text
) from public, anon, authenticated;
grant execute on function public.book_departure (
  uuid, uuid, uuid, integer, text, text, text, text, text, text, numeric, text
) to service_role;

-- Desde ahora solo el servidor crea reservas, con book_departure(). Así nadie
-- puede saltarse el límite de lugares ni poner su propio precio.
drop policy if exists "Users can insert own reservations" on reservations;
revoke insert, update, truncate on reservations from anon, authenticated;

-- Por último, marcá tu propia cuenta de admin (la que usás para entrar a
-- /admin) como administradora. Reemplazá el correo y corré esto una vez:
--
-- update profiles set is_admin = true
-- where id = (select id from auth.users where email = 'tu-correo@ejemplo.com');
