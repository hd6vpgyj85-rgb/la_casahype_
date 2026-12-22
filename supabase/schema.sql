-- La Casa Hype — esquema de productos
-- Ejecutar completo en: Supabase > SQL Editor > New query > Run

create extension if not exists pgcrypto;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  brand text not null,
  category text not null check (category in ('tenis','polos','shorts','gorras')),
  price integer not null check (price >= 0),
  badge text,
  sizes text[] not null default '{}',
  description text not null default '',
  image_url text,
  stock integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table products enable row level security;

create policy "Lectura pública de productos"
  on products for select
  using (true);

create policy "Escritura solo administradores"
  on products for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Bucket de almacenamiento para fotos de productos
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Lectura pública de imágenes de productos"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Subida de imágenes solo administradores"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

create policy "Borrado de imágenes solo administradores"
  on storage.objects for delete
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');
