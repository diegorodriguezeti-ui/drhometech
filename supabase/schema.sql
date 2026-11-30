-- Esquema SQL para Dr Home Tech en Supabase
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.

-- 1. Tabla de productos
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2) not null check (price >= 0),
  category text not null,
  description text default '',
  image_url text,
  images text[] default '{}',
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Seguridad RLS en products
alter table public.products enable row level security;

create policy "Lectura publica de productos"
  on public.products
  for select
  using (true);

create policy "Admin autenticado puede crear productos"
  on public.products
  for insert
  to authenticated
  with check (true);

create policy "Admin autenticado puede actualizar productos"
  on public.products
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Admin autenticado puede eliminar productos"
  on public.products
  for delete
  to authenticated
  using (true);

-- 3. Bucket público 'productos' para imágenes WebP
insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do update set public = true;

create policy "Lectura publica de imagenes productos"
  on storage.objects
  for select
  using (bucket_id = 'productos');

create policy "Admin autenticado sube imagenes productos"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'productos');

create policy "Admin autenticado actualiza imagenes productos"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'productos');

create policy "Admin autenticado elimina imagenes productos"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'productos');
