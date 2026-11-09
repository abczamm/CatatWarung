-- tests/rls/rls.test.sql
-- Verifikasi skenario isolasi RLS:
-- 1. Pengguna usaha A TIDAK bisa melihat data usaha B
-- 2. Staff hanya bisa melihat transaksi buatannya sendiri
-- 3. Staff tidak bisa menghapus transaksi
-- 4. Admin platform TIDAK bisa membaca transaksi/kasbon langsung

begin;

-- Mock users
insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'owner_a@test.com'),
  ('22222222-2222-2222-2222-222222222222', 'staff_a@test.com'),
  ('33333333-3333-3333-3333-333333333333', 'owner_b@test.com'),
  ('44444444-4444-4444-4444-444444444444', 'admin@test.com')
on conflict (id) do nothing;

-- Profiles dibuat via trigger handle_new_user otomatis

-- Setup platform admin
insert into public.platform_admins (user_id)
values ('44444444-4444-4444-4444-444444444444')
on conflict do nothing;

-- Skenario 1: Buat usaha A oleh owner_a
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

insert into public.businesses (id, name, type, owner_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Usaha A', 'warung', '11111111-1111-1111-1111-111111111111');

-- Tambah staff_a ke usaha A
insert into public.business_members (business_id, user_id, role)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'staff');

-- Owner A catat transaksi #1
insert into public.transactions (id, business_id, created_by, type, amount)
values ('t1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'income', 10000);

-- Skenario 2: Usaha B oleh owner_b
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

insert into public.businesses (id, name, type, owner_id)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Usaha B', 'warung', '33333333-3333-3333-3333-333333333333');

-- TEST 1: Owner B coba intip transaksi Usaha A (harus 0 hasil)
do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.transactions where business_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  assert v_count = 0, 'FAIL: Owner B bisa melihat transaksi Usaha A!';
  raise notice 'PASS: Isolasi lintas usaha berfungsi.';
end;
$$;

-- TEST 2: Staff A hanya melihat transaksinya sendiri
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

-- Staff A catat transaksi #2
insert into public.transactions (id, business_id, created_by, type, amount)
values ('t2222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'income', 20000);

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.transactions where business_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  assert v_count = 1, 'FAIL: Staff melihat transaksi orang lain!';
  raise notice 'PASS: Staff hanya melihat transaksinya sendiri.';
end;
$$;

-- TEST 3: Staff A coba hapus transaksi (harus ditolak RLS)
delete from public.transactions where id = 't2222222-2222-2222-2222-222222222222';

do $$
declare
  v_exists boolean;
begin
  -- Masih ada karena delete ditolak silently oleh RLS
  select exists (select 1 from public.transactions where id = 't2222222-2222-2222-2222-222222222222') into v_exists;
  assert v_exists = true, 'FAIL: Staff berhasil menghapus transaksi!';
  raise notice 'PASS: Staff dilarang menghapus transaksi oleh RLS.';
end;
$$;

-- TEST 4: Admin platform TIDAK bisa melihat transaksi
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.transactions;
  assert v_count = 0, 'FAIL: Admin platform bisa membaca isi transaksi!';
  raise notice 'PASS: Admin platform diblokir dari data transaksi.';
end;
$$;

rollback;
