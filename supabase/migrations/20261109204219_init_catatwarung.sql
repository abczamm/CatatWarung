-- =============================================
-- File: 0001_init_profiles.sql
-- =============================================

-- 0001_profiles.sql
-- Tabel profiles dan platform_admins

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_admins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Index
create index if not exists idx_profiles_email on public.profiles(email);
create index if not exists idx_profiles_status on public.profiles(status);


-- =============================================
-- File: 0002_businesses.sql
-- =============================================

-- 0002_businesses_and_limits.sql
-- Batas paket dan tabel businesses

create table if not exists public.plan_limits (
  plan text primary key check (plan in ('free', 'premium')),
  max_businesses int not null,
  max_members int not null
);

-- Seed plan_limits
insert into public.plan_limits (plan, max_businesses, max_members)
values
  ('free', 1, 2),
  ('premium', 3, 10)
on conflict (plan) do update set
  max_businesses = excluded.max_businesses,
  max_members = excluded.max_members;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('warung', 'kuliner', 'pasar', 'rumahan', 'lainnya')),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'archived')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_businesses_owner on public.businesses(owner_id);
create index if not exists idx_businesses_status on public.businesses(status) where deleted_at is null;


-- =============================================
-- File: 0003_members_invitations.sql
-- =============================================

-- 0003_members_invitations.sql
-- Anggota usaha dan sistem undangan

create table if not exists public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'manager', 'staff')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, user_id)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  email text not null,
  role text not null check (role in ('manager', 'staff')),
  token text not null unique default gen_random_uuid()::text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired')),
  invited_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_business_members_user on public.business_members(user_id);
create index if not exists idx_business_members_biz on public.business_members(business_id);
create index if not exists idx_invitations_token on public.invitations(token);
create index if not exists idx_invitations_email on public.invitations(email);


-- =============================================
-- File: 0004_categories_transactions.sql
-- =============================================

-- 0004_categories_transactions.sql
-- Kategori dan transaksi

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  type text not null check (type in ('income', 'expense', 'personal_withdrawal')),
  is_default boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  type text not null check (type in ('income', 'expense', 'personal_withdrawal')),
  amount bigint not null check (amount > 0),
  category_id uuid references public.categories(id) on delete set null,
  note text,
  transaction_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index utama query riwayat & rekap
create index if not exists idx_transactions_biz_date on public.transactions(business_id, transaction_at desc) where deleted_at is null;
create index if not exists idx_transactions_creator on public.transactions(created_by);
create index if not exists idx_categories_biz on public.categories(business_id) where deleted_at is null;


-- =============================================
-- File: 0005_debts.sql
-- =============================================

-- 0005_debts.sql
-- Buku Kasbon

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  customer_name text not null,
  customer_phone text,
  amount bigint not null check (amount > 0),
  due_date date,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid')),
  note text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_debts_biz_status on public.debts(business_id, status) where deleted_at is null;
create index if not exists idx_debts_due_date on public.debts(business_id, due_date) where status = 'unpaid' and deleted_at is null;


-- =============================================
-- File: 0006_plan_limits_audit.sql
-- =============================================

-- 0006_audit_logs.sql
-- Log audit aksi platform admin

create table if not exists public.audit_logs (
  id bigserial primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_actor on public.audit_logs(actor_id);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);


-- =============================================
-- File: 0007_rls_helpers.sql
-- =============================================

-- 0007_rls_helpers.sql
-- Helper functions untuk RLS (semua security definer, search_path = '')

create or replace function public.is_active_user()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.is_member(p_business_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_members bm
    join public.profiles p on p.id = bm.user_id
    where bm.business_id = p_business_id
      and bm.user_id = auth.uid()
      and p.status = 'active'
  );
$$;

create or replace function public.has_role(p_business_id uuid, p_roles text[])
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_members bm
    join public.profiles p on p.id = bm.user_id
    where bm.business_id = p_business_id
      and bm.user_id = auth.uid()
      and bm.role = any(p_roles)
      and p.status = 'active'
  );
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.platform_admins pa
    join public.profiles p on p.id = pa.user_id
    where pa.user_id = auth.uid()
      and p.status = 'active'
  );
$$;


-- =============================================
-- File: 0008_rls_policies.sql
-- =============================================

-- 0008_rls_policies.sql
-- Aktifkan RLS dan pasang policy di SEMUA tabel

-- 1. profiles
alter table public.profiles enable row level security;

create policy "profiles_select_own_or_admin"
on public.profiles for select
using (id = auth.uid() or public.is_platform_admin());

create policy "profiles_update_own"
on public.profiles for update
using (id = auth.uid())
with check (id = auth.uid() and status = (select status from public.profiles where id = auth.uid()));

-- 2. platform_admins
alter table public.platform_admins enable row level security;

create policy "platform_admins_select_self"
on public.platform_admins for select
using (user_id = auth.uid());

-- 3. plan_limits
alter table public.plan_limits enable row level security;

create policy "plan_limits_select_all_authenticated"
on public.plan_limits for select
to authenticated
using (true);

-- 4. businesses
alter table public.businesses enable row level security;

create policy "businesses_select_member"
on public.businesses for select
using (public.is_member(id) and deleted_at is null);

create policy "businesses_insert_authenticated"
on public.businesses for insert
to authenticated
with check (owner_id = auth.uid() and public.is_active_user());

create policy "businesses_update_owner_manager"
on public.businesses for update
using (public.has_role(id, array['owner', 'manager']))
with check (public.has_role(id, array['owner', 'manager']));

create policy "businesses_delete_owner"
on public.businesses for delete
using (public.has_role(id, array['owner']));

-- 5. business_members
alter table public.business_members enable row level security;

create policy "members_select_coworkers"
on public.business_members for select
using (public.is_member(business_id));

create policy "members_insert_owner_manager"
on public.business_members for insert
with check (
  (public.has_role(business_id, array['owner']) and role in ('manager', 'staff'))
  or
  (public.has_role(business_id, array['manager']) and role = 'staff')
  or
  -- Owner saat pertama kali buat usaha (diizinkan via trigger, atau auth.uid() = user_id)
  (role = 'owner' and user_id = auth.uid())
);

create policy "members_update_owner"
on public.business_members for update
using (public.has_role(business_id, array['owner']))
with check (public.has_role(business_id, array['owner']));

create policy "members_delete_owner"
on public.business_members for delete
using (
  public.has_role(business_id, array['owner'])
  or
  -- Member bisa keluar sendiri
  (user_id = auth.uid() and role != 'owner')
);

-- 6. invitations
alter table public.invitations enable row level security;

create policy "invitations_select_member_or_invitee"
on public.invitations for select
using (
  public.has_role(business_id, array['owner', 'manager'])
  or
  email = (select email from public.profiles where id = auth.uid())
);

create policy "invitations_insert_owner_manager"
on public.invitations for insert
with check (
  (public.has_role(business_id, array['owner']) and role in ('manager', 'staff'))
  or
  (public.has_role(business_id, array['manager']) and role = 'staff')
);

create policy "invitations_delete_owner_manager"
on public.invitations for delete
using (public.has_role(business_id, array['owner', 'manager']));

-- 7. categories
alter table public.categories enable row level security;

create policy "categories_select_member"
on public.categories for select
using (public.is_member(business_id) and deleted_at is null);

create policy "categories_insert_owner_manager"
on public.categories for insert
with check (public.has_role(business_id, array['owner', 'manager']));

create policy "categories_update_owner_manager"
on public.categories for update
using (public.has_role(business_id, array['owner', 'manager']))
with check (public.has_role(business_id, array['owner', 'manager']));

create policy "categories_delete_owner_manager"
on public.categories for delete
using (public.has_role(business_id, array['owner', 'manager']));

-- 8. transactions
-- PRIVASI: admin platform TIDAK bisa select tabel ini
alter table public.transactions enable row level security;

create policy "transactions_select_role_scoped"
on public.transactions for select
using (
  (public.has_role(business_id, array['owner', 'manager']) and deleted_at is null)
  or
  (public.has_role(business_id, array['staff']) and created_by = auth.uid() and deleted_at is null)
);

create policy "transactions_insert_member"
on public.transactions for insert
with check (
  public.is_member(business_id)
  and created_by = auth.uid()
  and public.is_active_user()
);

create policy "transactions_update_owner_manager"
on public.transactions for update
using (public.has_role(business_id, array['owner', 'manager']))
with check (public.has_role(business_id, array['owner', 'manager']));

create policy "transactions_delete_owner_manager"
on public.transactions for delete
using (public.has_role(business_id, array['owner', 'manager']));

-- 9. debts
-- PRIVASI: admin platform TIDAK bisa select tabel ini
alter table public.debts enable row level security;

create policy "debts_select_owner_manager"
on public.debts for select
using (public.has_role(business_id, array['owner', 'manager']) and deleted_at is null);

create policy "debts_insert_member"
on public.debts for insert
with check (
  public.is_member(business_id)
  and created_by = auth.uid()
  and public.is_active_user()
);

create policy "debts_update_owner_manager"
on public.debts for update
using (public.has_role(business_id, array['owner', 'manager']))
with check (public.has_role(business_id, array['owner', 'manager']));

create policy "debts_delete_owner_manager"
on public.debts for delete
using (public.has_role(business_id, array['owner', 'manager']));

-- 10. audit_logs
alter table public.audit_logs enable row level security;

create policy "audit_logs_select_admin_only"
on public.audit_logs for select
using (public.is_platform_admin());
-- Insert hanya via service role di Edge Function; tidak ada policy insert/update/delete untuk regular users


-- =============================================
-- File: 0009_triggers.sql
-- =============================================

-- 0009_triggers.sql
-- Triggers: handle_new_user, updated_at, limit checks, default categories

-- 1. Trigger updated_at otomatis
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tr_profiles_updated_at before update on public.profiles
for each row execute function public.handle_updated_at();

create trigger tr_businesses_updated_at before update on public.businesses
for each row execute function public.handle_updated_at();

create trigger tr_members_updated_at before update on public.business_members
for each row execute function public.handle_updated_at();

create trigger tr_categories_updated_at before update on public.categories
for each row execute function public.handle_updated_at();

create trigger tr_transactions_updated_at before update on public.transactions
for each row execute function public.handle_updated_at();

create trigger tr_debts_updated_at before update on public.debts
for each row execute function public.handle_updated_at();

create trigger tr_invitations_updated_at before update on public.invitations
for each row execute function public.handle_updated_at();

-- 2. Trigger auto create profile saat signup Supabase Auth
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
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Batas jumlah usaha per user berdasarkan plan
create or replace function public.check_business_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_max int;
  v_current int;
begin
  select plan into v_plan from public.profiles where id = new.owner_id;
  select max_businesses into v_max from public.plan_limits where plan = v_plan;
  
  select count(*) into v_current
  from public.businesses
  where owner_id = new.owner_id and deleted_at is null;

  if v_current >= v_max then
    raise exception 'Batas usaha untuk paket % sudah tercapai (maksimal % usaha)', v_plan, v_max;
  end if;

  return new;
end;
$$;

create trigger tr_check_business_limit
  before insert on public.businesses
  for each row execute function public.check_business_limit();

-- 4. Batas jumlah anggota per usaha
create or replace function public.check_member_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid;
  v_plan text;
  v_max int;
  v_current int;
begin
  select owner_id into v_owner_id from public.businesses where id = new.business_id;
  select plan into v_plan from public.profiles where id = v_owner_id;
  select max_members into v_max from public.plan_limits where plan = v_plan;

  select count(*) into v_current
  from public.business_members
  where business_id = new.business_id;

  if v_current >= v_max then
    raise exception 'Batas anggota untuk usaha ini sudah tercapai (maksimal % anggota)', v_max;
  end if;

  return new;
end;
$$;

create trigger tr_check_member_limit
  before insert on public.business_members
  for each row execute function public.check_member_limit();

-- 5. Auto insert owner ke business_members setelah buat usaha
create or replace function public.handle_new_business()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.business_members (business_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger tr_after_business_created
  after insert on public.businesses
  for each row execute function public.handle_new_business();

-- 6. Kategori default otomatis sesuai jenis usaha
create or replace function public.seed_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Kategori wajib untuk semua usaha
  insert into public.categories (business_id, name, type, is_default)
  values
    (new.id, 'Penjualan', 'income', true),
    (new.id, 'Ambil Pribadi', 'personal_withdrawal', true),
    (new.id, 'Operasional & Listrik', 'expense', true);

  -- Kategori spesifik per tipe
  if new.type in ('warung', 'pasar') then
    insert into public.categories (business_id, name, type, is_default)
    values
      (new.id, 'Belanja Stok Barang', 'expense', true),
      (new.id, 'Transport & Ongkir', 'expense', true);
  elsif new.type = 'kuliner' then
    insert into public.categories (business_id, name, type, is_default)
    values
      (new.id, 'Bahan Baku Makanan', 'expense', true),
      (new.id, 'Gas & Minyak', 'expense', true),
      (new.id, 'Kemasan & Plastik', 'expense', true);
  elsif new.type = 'rumahan' then
    insert into public.categories (business_id, name, type, is_default)
    values
      (new.id, 'Bahan Baku', 'expense', true),
      (new.id, 'Peralatan Usaha', 'expense', true);
  else
    insert into public.categories (business_id, name, type, is_default)
    values
      (new.id, 'Biaya Lainnya', 'expense', true);
  end if;

  return new;
end;
$$;

create trigger tr_seed_categories
  after insert on public.businesses
  for each row execute function public.seed_default_categories();


-- =============================================
-- File: 0010_demo_seed_rpc.sql
-- =============================================

-- 0010_demo_seed_rpc.sql
-- RPC untuk mengisi dan menghapus data contoh (hanya pemilik usaha)

create or replace function public.seed_demo_data(p_business_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cat_jual uuid;
  v_cat_stok uuid;
  v_cat_ops uuid;
  v_cat_pribadi uuid;
  v_owner uuid;
  v_i int;
begin
  -- Cek caller adalah owner usaha ini
  select owner_id into v_owner
  from public.businesses
  where id = p_business_id and deleted_at is null;

  if v_owner is null or v_owner != auth.uid() then
    raise exception 'Hanya pemilik usaha yang bisa mengisi data contoh';
  end if;

  -- Cek idempoten: jika sudah ada transaksi, jangan gandakan
  if exists (select 1 from public.transactions where business_id = p_business_id limit 1) then
    raise notice 'Data contoh sudah ada, melewati seed';
    return;
  end if;

  -- Ambil kategori default
  select id into v_cat_jual from public.categories where business_id = p_business_id and name = 'Penjualan' limit 1;
  select id into v_cat_stok from public.categories where business_id = p_business_id and name like '%Stok%' limit 1;
  select id into v_cat_ops from public.categories where business_id = p_business_id and name like '%Operasional%' limit 1;
  select id into v_cat_pribadi from public.categories where business_id = p_business_id and type = 'personal_withdrawal' limit 1;

  -- 30 Transaksi bervariasi selama 30 hari terakhir
  for v_i in 1..20 loop
    insert into public.transactions (business_id, created_by, type, amount, category_id, note, transaction_at)
    values (
      p_business_id,
      v_owner,
      'income',
      (25000 + (v_i * 7500)),
      v_cat_jual,
      'Penjualan harian demo #' || v_i,
      now() - (v_i || ' days')::interval
    );
  end loop;

  for v_i in 1..6 loop
    insert into public.transactions (business_id, created_by, type, amount, category_id, note, transaction_at)
    values (
      p_business_id,
      v_owner,
      'expense',
      (50000 + (v_i * 20000)),
      coalesce(v_cat_stok, v_cat_ops),
      'Belanja stok demo #' || v_i,
      now() - ((v_i * 4) || ' days')::interval
    );
  end loop;

  -- 2 Ambil pribadi
  for v_i in 1..2 loop
    insert into public.transactions (business_id, created_by, type, amount, category_id, note, transaction_at)
    values (
      p_business_id,
      v_owner,
      'personal_withdrawal',
      50000,
      v_cat_pribadi,
      'Keperluan rumah tangga',
      now() - ((v_i * 10) || ' days')::interval
    );
  end loop;

  -- 3 Kasbon contoh
  insert into public.debts (business_id, created_by, customer_name, customer_phone, amount, due_date, status, note)
  values
    (p_business_id, v_owner, 'Pak Joko', '081234567890', 35000, current_date + 3, 'unpaid', 'Beras 2 liter + telur'),
    (p_business_id, v_owner, 'Bu Linda', '082345678901', 50000, current_date + 7, 'unpaid', 'Minyak goreng 2L'),
    (p_business_id, v_owner, 'Mas Anton', '083456789012', 20000, current_date - 2, 'paid', 'Rokok & kopi (sudah lunas)');
end;
$$;

create or replace function public.clear_demo_data(p_business_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  select owner_id into v_owner
  from public.businesses
  where id = p_business_id;

  if v_owner != auth.uid() then
    raise exception 'Hanya pemilik usaha yang bisa menghapus data';
  end if;

  delete from public.transactions where business_id = p_business_id;
  delete from public.debts where business_id = p_business_id;
end;
$$;



