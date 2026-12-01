create extension if not exists pgcrypto;

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  address text,
  delivery_time text not null default '30–45 min',
  whatsapp text not null,
  cover_image text,
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint stores_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('master', 'store_admin')),
  store_id uuid references public.stores(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint profiles_role_store_check check (
    (role = 'master' and store_id is null) or
    (role = 'store_admin' and store_id is not null)
  )
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint categories_id_store_id_key unique (id, store_id)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text,
  price numeric(10,2) not null check (price > 0),
  image_url text,
  is_available boolean not null default true,
  available_weekdays smallint[] not null default array[1,2,3,4,5,6,7]::smallint[]
    check (cardinality(available_weekdays) > 0 and available_weekdays <@ array[1,2,3,4,5,6,7]::smallint[]),
  created_at timestamptz not null default now(),
  constraint products_id_store_id_key unique (id, store_id),
  constraint products_category_store_check foreign key (category_id, store_id)
    references public.categories(id, store_id) on delete set null (category_id)
);

create table if not exists public.product_option_groups (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null,
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  min_choices integer not null default 0 check (min_choices >= 0),
  max_choices integer not null default 1 check (max_choices >= 1 and min_choices <= max_choices),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint product_option_groups_id_store_id_key unique (id, store_id),
  constraint product_option_groups_product_store_fkey foreign key (product_id, store_id)
    references public.products(id, store_id) on delete cascade
);

create table if not exists public.product_options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  price_delta numeric(10,2) not null default 0 check (price_delta >= 0),
  is_available boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint product_options_group_store_fkey foreign key (group_id, store_id)
    references public.product_option_groups(id, store_id) on delete cascade
);

create index if not exists categories_store_position_idx on public.categories(store_id, position);
create index if not exists products_store_idx on public.products(store_id);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists product_option_groups_product_position_idx on public.product_option_groups(product_id, position);
create index if not exists product_options_group_position_idx on public.product_options(group_id, position);

create or replace function public.is_master()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role = 'master'
  );
$$;

create or replace function public.can_manage_store(target_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and (
        role = 'master'
        or (role = 'store_admin' and store_id = target_store_id)
      )
  );
$$;

alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_option_groups enable row level security;
alter table public.product_options enable row level security;

drop policy if exists "Public can read active stores" on public.stores;
create policy "Public can read active stores"
  on public.stores for select
  using (is_active or (select public.can_manage_store(id)));
drop policy if exists "Managers can insert stores" on public.stores;
create policy "Managers can insert stores"
  on public.stores for insert
  with check ((select public.is_master()));
drop policy if exists "Managers can update stores" on public.stores;
create policy "Managers can update stores"
  on public.stores for update
  using ((select public.can_manage_store(id)))
  with check ((select public.can_manage_store(id)));
drop policy if exists "Master can delete stores" on public.stores;
create policy "Master can delete stores"
  on public.stores for delete
  using ((select public.is_master()));

drop policy if exists "Users can read permitted profiles" on public.profiles;
create policy "Users can read permitted profiles"
  on public.profiles for select
  using (id = (select auth.uid()) or (select public.is_master()));
drop policy if exists "Master can create profiles" on public.profiles;
create policy "Master can create profiles"
  on public.profiles for insert
  with check ((select public.is_master()));
drop policy if exists "Master can update profiles" on public.profiles;
create policy "Master can update profiles"
  on public.profiles for update
  using ((select public.is_master()))
  with check ((select public.is_master()));
drop policy if exists "Master can delete profiles" on public.profiles;
create policy "Master can delete profiles"
  on public.profiles for delete
  using ((select public.is_master()));

drop policy if exists "Public can read active store categories" on public.categories;
create policy "Public can read active store categories"
  on public.categories for select
  using (
    (select public.can_manage_store(store_id))
    or exists (
      select 1 from public.stores
      where stores.id = categories.store_id and stores.is_active
    )
  );
drop policy if exists "Managers can insert categories" on public.categories;
create policy "Managers can insert categories"
  on public.categories for insert
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can update categories" on public.categories;
create policy "Managers can update categories"
  on public.categories for update
  using ((select public.can_manage_store(store_id)))
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can delete categories" on public.categories;
create policy "Managers can delete categories"
  on public.categories for delete
  using ((select public.can_manage_store(store_id)));

drop policy if exists "Public can read available products" on public.products;
create policy "Public can read available products"
  on public.products for select
  using (
    (is_available and exists (
      select 1 from public.stores
      where stores.id = products.store_id and stores.is_active
    ))
    or (select public.can_manage_store(store_id))
  );
drop policy if exists "Managers can insert products" on public.products;
create policy "Managers can insert products"
  on public.products for insert
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can update products" on public.products;
create policy "Managers can update products"
  on public.products for update
  using ((select public.can_manage_store(store_id)))
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can delete products" on public.products;
create policy "Managers can delete products"
  on public.products for delete
  using ((select public.can_manage_store(store_id)));

drop policy if exists "Public can read active product option groups" on public.product_option_groups;
create policy "Public can read active product option groups"
  on public.product_option_groups for select
  using (
    (select public.can_manage_store(store_id))
    or exists (
      select 1 from public.products
      join public.stores on stores.id = products.store_id
      where products.id = product_option_groups.product_id
        and stores.is_active
        and products.is_available
    )
  );
drop policy if exists "Managers can insert product option groups" on public.product_option_groups;
create policy "Managers can insert product option groups"
  on public.product_option_groups for insert
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can update product option groups" on public.product_option_groups;
create policy "Managers can update product option groups"
  on public.product_option_groups for update
  using ((select public.can_manage_store(store_id)))
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can delete product option groups" on public.product_option_groups;
create policy "Managers can delete product option groups"
  on public.product_option_groups for delete
  using ((select public.can_manage_store(store_id)));

drop policy if exists "Public can read available product options" on public.product_options;
create policy "Public can read available product options"
  on public.product_options for select
  using (
    (select public.can_manage_store(store_id))
    or (
      is_available
      and exists (
        select 1 from public.product_option_groups
        join public.products on products.id = product_option_groups.product_id
        join public.stores on stores.id = products.store_id
        where product_option_groups.id = product_options.group_id
          and stores.is_active
          and products.is_available
      )
    )
  );
drop policy if exists "Managers can insert product options" on public.product_options;
create policy "Managers can insert product options"
  on public.product_options for insert
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can update product options" on public.product_options;
create policy "Managers can update product options"
  on public.product_options for update
  using ((select public.can_manage_store(store_id)))
  with check ((select public.can_manage_store(store_id)));
drop policy if exists "Managers can delete product options" on public.product_options;
create policy "Managers can delete product options"
  on public.product_options for delete
  using ((select public.can_manage_store(store_id)));

grant usage on schema public to anon, authenticated;
grant select on public.stores, public.categories, public.products to anon, authenticated;
grant select on public.product_option_groups, public.product_options to anon, authenticated;
grant select, insert, update, delete on public.stores, public.categories, public.products, public.product_option_groups, public.product_options to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant execute on function public.is_master() to anon, authenticated;
grant execute on function public.can_manage_store(uuid) to anon, authenticated;
