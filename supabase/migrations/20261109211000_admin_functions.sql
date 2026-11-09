-- 20261109211000_admin_functions.sql
-- RPC fungsi untuk Platform Admin (Verifikasi is_platform_admin() & catat ke audit_logs)

-- 1. Metrik Agregat Platform (TIDAK membocorkan rincian transaksi)
create or replace function public.get_platform_metrics()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total_users int;
  v_active_users int;
  v_total_businesses int;
  v_total_transactions int;
  v_free_plans int;
  v_premium_plans int;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: Hanya platform admin yang diizinkan';
  end if;

  select count(*) into v_total_users from public.profiles;
  select count(*) into v_active_users from public.profiles where status = 'active';
  select count(*) into v_total_businesses from public.businesses where deleted_at is null;
  select count(*) into v_total_transactions from public.transactions;
  select count(*) into v_free_plans from public.profiles where plan = 'free';
  select count(*) into v_premium_plans from public.profiles where plan = 'premium';

  return jsonb_build_object(
    'total_users', v_total_users,
    'active_users', v_active_users,
    'total_businesses', v_total_businesses,
    'total_transactions', v_total_transactions,
    'free_plans', v_free_plans,
    'premium_plans', v_premium_plans
  );
end;
$$;

-- 2. Toggle Status User (Aktif / Suspend) + Catat Audit Log
create or replace function public.admin_toggle_user_status(p_target_user_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prev_status text;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: Hanya platform admin yang diizinkan';
  end if;

  if p_status not in ('active', 'suspended') then
    raise exception 'Status tidak valid';
  end if;

  select status into v_prev_status from public.profiles where id = p_target_user_id;

  update public.profiles
  set status = p_status, updated_at = now()
  where id = p_target_user_id;

  -- Catat ke audit log
  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(),
    case when p_status = 'suspended' then 'suspend_user' else 'activate_user' end,
    'user',
    p_target_user_id,
    jsonb_build_object('prev_status', v_prev_status, 'new_status', p_status)
  );
end;
$$;

-- 3. Ubah Paket User + Catat Audit Log
create or replace function public.admin_change_user_plan(p_target_user_id uuid, p_plan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prev_plan text;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: Hanya platform admin yang diizinkan';
  end if;

  if p_plan not in ('free', 'premium') then
    raise exception 'Paket tidak valid';
  end if;

  select plan into v_prev_plan from public.profiles where id = p_target_user_id;

  update public.profiles
  set plan = p_plan, updated_at = now()
  where id = p_target_user_id;

  -- Catat ke audit log
  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(),
    'change_user_plan',
    'user',
    p_target_user_id,
    jsonb_build_object('prev_plan', v_prev_plan, 'new_plan', p_plan)
  );
end;
$$;

-- 4. Ambil Daftar Usaha untuk Admin (Termasuk jumlah anggota per usaha)
create or replace function public.get_admin_businesses()
returns table (
  id uuid,
  name text,
  type text,
  owner_name text,
  owner_email text,
  member_count bigint,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: Hanya platform admin yang diizinkan';
  end if;

  return query
  select
    b.id,
    b.name,
    b.type,
    p.full_name as owner_name,
    p.email as owner_email,
    count(bm.id) as member_count,
    b.created_at
  from public.businesses b
  join public.profiles p on p.id = b.owner_id
  left join public.business_members bm on bm.business_id = b.id
  where b.deleted_at is null
  group by b.id, b.name, b.type, p.full_name, p.email, b.created_at
  order by b.created_at desc;
end;
$$;
