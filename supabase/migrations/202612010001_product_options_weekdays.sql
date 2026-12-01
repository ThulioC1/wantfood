alter table public.products
  add column if not exists available_weekdays smallint[] not null default array[1,2,3,4,5,6,7]::smallint[];

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_available_weekdays_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_available_weekdays_check
      check (
        cardinality(available_weekdays) > 0
        and available_weekdays <@ array[1,2,3,4,5,6,7]::smallint[]
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_id_store_id_key'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_id_store_id_key unique (id, store_id);
  end if;
end
$$;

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

create index if not exists product_option_groups_product_position_idx
  on public.product_option_groups(product_id, position);
create index if not exists product_options_group_position_idx
  on public.product_options(group_id, position);

alter table public.product_option_groups enable row level security;
alter table public.product_options enable row level security;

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

grant select on public.product_option_groups, public.product_options to anon, authenticated;
grant select, insert, update, delete on public.product_option_groups, public.product_options to authenticated;
