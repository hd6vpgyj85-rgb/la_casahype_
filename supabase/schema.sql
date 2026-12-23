-- La Casa Hype — esquema de productos
-- Ejecutar completo en: Supabase > SQL Editor > New query > Run

create extension if not exists pgcrypto;

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table categories enable row level security;

create policy "Lectura pública de categorías"
  on categories for select
  using (true);

create policy "Escritura solo administradores (categorías)"
  on categories for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

insert into categories (name, slug, sort_order) values
  ('Tenis', 'tenis', 1),
  ('Shorts', 'shorts', 2),
  ('Gorras', 'gorras', 3)
on conflict (slug) do nothing;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  brand text not null,
  category text not null,
  price integer not null check (price >= 0),
  badge text,
  sizes text[] not null default '{}',
  description text not null default '',
  image_url text,
  images text[] not null default '{}',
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

create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type text not null check (type in ('percent','fixed')),
  value integer not null check (value > 0),
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table coupons enable row level security;

create policy "Lectura pública de cupones"
  on coupons for select
  using (true);

create policy "Escritura solo administradores (cupones)"
  on coupons for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table reviews enable row level security;

create policy "Lectura pública de reseñas aprobadas"
  on reviews for select
  using (approved = true);

create policy "Cualquiera puede enviar una reseña pendiente"
  on reviews for insert
  with check (approved = false);

create policy "Administradores gestionan todas las reseñas"
  on reviews for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  comment text not null,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table testimonials enable row level security;

create policy "Lectura pública de testimonios"
  on testimonials for select
  using (true);

create policy "Escritura solo administradores (testimonios)"
  on testimonials for all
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

-- Permisos base de Postgres (RLS no sustituye estos GRANT, solo los restringe más).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.categories to anon, authenticated;
grant select, insert, update, delete on public.products to anon, authenticated;
grant select, insert, update, delete on public.coupons to anon, authenticated;
grant select, insert, update, delete on public.reviews to anon, authenticated;
grant select, insert, update, delete on public.testimonials to anon, authenticated;
