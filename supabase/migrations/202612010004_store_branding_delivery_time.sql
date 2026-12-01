alter table public.stores
  add column if not exists delivery_time text not null default '30–45 min';
