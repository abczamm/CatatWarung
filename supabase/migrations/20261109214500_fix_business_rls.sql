-- 20261109214500_fix_business_rls.sql
-- Perbaiki policy SELECT pada businesses agar owner bisa membaca usahanya sendiri saat baru dibuat

-- 1. Pastikan profil selalu ada untuk user aktif
create or replace function public.is_active_user()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select coalesce(
    (select status = 'active' from public.profiles where id = auth.uid()),
    true
  );
$$;

-- 2. Perbaiki businesses_select_member: owner_id = auth.uid() ATAU is_member
drop policy if exists "businesses_select_member" on public.businesses;
create policy "businesses_select_member"
on public.businesses for select
using (
  (owner_id = auth.uid() or public.is_member(id))
  and deleted_at is null
);

-- 3. Perbaiki businesses_insert_authenticated:
drop policy if exists "businesses_insert_authenticated" on public.businesses;
create policy "businesses_insert_authenticated"
on public.businesses for insert
to authenticated
with check (
  owner_id = auth.uid()
);

-- 4. Pastikan trigger auto create profile menangani insert yang aman
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
