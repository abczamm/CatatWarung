-- 20261109215500_fix_member_select_rls.sql
-- Perbaiki policy SELECT pada business_members agar user selalu bisa melihat keanggotaannya sendiri

-- 1. Perbaiki policy select di business_members
drop policy if exists "members_select_coworkers" on public.business_members;
create policy "members_select_coworkers"
on public.business_members for select
using (
  user_id = auth.uid()
  or
  public.is_member(business_id)
);

-- 2. Pastikan owner selalu terdaftar di business_members bila ada data businesses yang belum terdaftar
insert into public.business_members (business_id, user_id, role)
select b.id, b.owner_id, 'owner'
from public.businesses b
where not exists (
  select 1 from public.business_members bm
  where bm.business_id = b.id and bm.user_id = b.owner_id
)
on conflict do nothing;
