alter table public.stores
  add column if not exists logo_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'delyfood-images',
  'delyfood-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_manage_store_image_path(object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  path_parts text[];
  target_store_id uuid;
begin
  path_parts := string_to_array(object_name, '/');
  if cardinality(path_parts) < 4
    or path_parts[1] <> 'stores'
    or path_parts[3] not in ('products', 'branding')
  then
    return false;
  end if;

  begin
    target_store_id := path_parts[2]::uuid;
  exception when invalid_text_representation then
    return false;
  end;

  return public.can_manage_store(target_store_id);
end;
$$;

drop policy if exists "Public can read Delyfood images" on storage.objects;
create policy "Public can read Delyfood images"
  on storage.objects for select
  using (bucket_id = 'delyfood-images');

drop policy if exists "Store managers can upload Delyfood images" on storage.objects;
create policy "Store managers can upload Delyfood images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'delyfood-images'
    and (select public.can_manage_store_image_path(name))
  );

drop policy if exists "Store managers can update Delyfood images" on storage.objects;
create policy "Store managers can update Delyfood images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'delyfood-images'
    and (select public.can_manage_store_image_path(name))
  )
  with check (
    bucket_id = 'delyfood-images'
    and (select public.can_manage_store_image_path(name))
  );

drop policy if exists "Store managers can delete Delyfood images" on storage.objects;
create policy "Store managers can delete Delyfood images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'delyfood-images'
    and (select public.can_manage_store_image_path(name))
  );

grant execute on function public.can_manage_store_image_path(text) to authenticated;
