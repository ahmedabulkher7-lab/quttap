-- المرحلة 2: الحسابات والأدوار والدعوات وروابط المحفظ/الطالب/ولي الأمر.
-- قرارات المرحلة (اتوافق عليها 2026-12-10):
--   الأدمن بيتعمل بسكربت بس، والتجربة 14 يوم، والدعوة 7 أيام ولمرة واحدة،
--   والقاصر بيتعلّم من الدعوة، والمحفظ بيشوف الطالب اللي شاله للقراءة بس.

create schema if not exists private;
grant usage on schema private to authenticated, service_role;

create type public.user_role as enum ('teacher', 'student', 'parent', 'admin');
create type public.teacher_status as enum ('trial', 'active', 'expired');
create type public.link_status as enum ('active', 'removed');
create type public.invite_kind as enum ('student', 'parent');

-- ───────────── الجداول ─────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  preferred_reciter_id text references quran.reciters (id),
  -- القاصر ميقدرش يرفع تسجيل غير بعد موافقة ولي الأمر (بيتطبق في RLS التسجيلات، المرحلة 3)
  is_minor boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.teacher_accounts (
  teacher_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null default 'trial',
  status public.teacher_status not null default 'trial',
  active_until timestamptz not null,
  updated_at timestamptz not null default now()
);

create table public.teacher_students (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  status public.link_status not null default 'active',
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  primary key (teacher_id, student_id),
  check (teacher_id <> student_id),
  check ((status = 'removed') = (removed_at is not null))
);
create index teacher_students_student_idx on public.teacher_students (student_id);

create table public.parent_links (
  parent_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  consent_at timestamptz not null,
  primary key (parent_id, student_id),
  check (parent_id <> student_id)
);
create index parent_links_student_idx on public.parent_links (student_id);

-- كود من 10 حروف من غير الحروف اللي بتتلخبط (0/O و1/I/L)
create function private.new_invite_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 31), 1), '' order by i)
  from (select extensions.gen_random_bytes(10) as b) r, generate_series(0, 9) as i
$$;

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default private.new_invite_code(),
  teacher_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind public.invite_kind not null,
  -- دعوة ولي الأمر مربوطة بطالب واحد
  student_id uuid references public.profiles (id) on delete cascade,
  student_is_minor boolean not null default false,
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'parent') = (student_id is not null)),
  check (kind = 'student' or not student_is_minor),
  check (used_by is null or used_at is not null)
);
create index invites_teacher_idx on public.invites (teacher_id);

-- ───────────── دوال مساعدة للصلاحيات ─────────────
-- security definer عشان سياسات RLS متلفّش على بعضها، وكلها بتسأل عن المستخدم الحالي بس.

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

create function private.current_role_is(r public.user_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = r)
$$;

-- المحفظ الحالي كان أو لسه مربوط بالطالب ده (الطالب المشال بيفضل ظاهر للقراءة)
create function private.teaches(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teacher_students where teacher_id = auth.uid() and student_id = student)
$$;

create function private.teaches_actively(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teacher_students
    where teacher_id = auth.uid() and student_id = student and status = 'active'
  )
$$;

create function private.is_parent_of(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.parent_links where parent_id = auth.uid() and student_id = student)
$$;

-- البروفايل ده يخص حد مربوط بالمستخدم الحالي (محفظ/طالب/ولي أمر)
create function private.can_see_profile(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select
    -- المحفظ: طلابه، وأولياء أمور طلابه
    exists (select 1 from public.teacher_students ts where ts.teacher_id = auth.uid() and ts.student_id = target)
    or exists (
      select 1 from public.teacher_students ts join public.parent_links pl on pl.student_id = ts.student_id
      where ts.teacher_id = auth.uid() and pl.parent_id = target)
    -- الطالب: محفظينه وأولياء أمره
    or exists (select 1 from public.teacher_students ts where ts.student_id = auth.uid() and ts.teacher_id = target)
    or exists (select 1 from public.parent_links pl where pl.student_id = auth.uid() and pl.parent_id = target)
    -- ولي الأمر: أولاده ومحفظينهم
    or exists (select 1 from public.parent_links pl where pl.parent_id = auth.uid() and pl.student_id = target)
    or exists (
      select 1 from public.parent_links pl join public.teacher_students ts on ts.student_id = pl.student_id
      where pl.parent_id = auth.uid() and ts.teacher_id = target)
$$;

-- المحفظ يقدر يدّي واجبات جديدة (بتتستخدم من المرحلة 3)
create function public.teacher_is_active(teacher uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teacher_accounts
    where teacher_id = teacher and status in ('trial', 'active') and active_until > now()
  )
$$;

revoke all on function private.new_invite_code(), private.is_admin(), private.current_role_is(public.user_role),
  private.teaches(uuid), private.teaches_actively(uuid), private.is_parent_of(uuid), private.can_see_profile(uuid)
  from public;
grant execute on function private.new_invite_code(), private.is_admin(), private.current_role_is(public.user_role),
  private.teaches(uuid), private.teaches_actively(uuid), private.is_parent_of(uuid), private.can_see_profile(uuid)
  to authenticated, service_role;
revoke all on function public.teacher_is_active(uuid) from public, anon;
grant execute on function public.teacher_is_active(uuid) to authenticated, service_role;

-- ───────────── إنشاء البروفايل مع الحساب ─────────────
-- الدور ميتاخدش من المستخدم: محفظ لو سجّل من صفحة المحفظ، أو نوع الدعوة لو جاي بكود صالح.
-- غير كده التسجيل بيترفض. الأدمن مبيتعملش من هنا خالص.

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text := btrim(coalesce(meta ->> 'full_name', ''));
  v_code text := upper(btrim(coalesce(meta ->> 'invite_code', '')));
  v_kind public.invite_kind;
  v_role public.user_role;
begin
  if v_code <> '' then
    select kind into v_kind from public.invites
    where code = v_code and used_at is null and revoked_at is null and expires_at > now();
    if v_kind is null then
      raise exception 'invalid_invite' using errcode = 'P0001';
    end if;
    v_role := v_kind::text::public.user_role;
  elsif meta ->> 'signup_as' = 'teacher' then
    v_role := 'teacher';
  else
    raise exception 'signup_requires_invite' using errcode = 'P0001';
  end if;

  insert into public.profiles (id, role, full_name) values (new.id, v_role, v_name);
  if v_role = 'teacher' then
    insert into public.teacher_accounts (teacher_id, active_until) values (new.id, now() + interval '14 days');
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ───────────── الدعوات ─────────────

-- معلومات الدعوة لصفحة /join قبل الدخول: صالحة ولا لأ، ونوعها، واسم المحفظ (والطالب لدعوة ولي الأمر).
create function public.invite_preview(p_code text)
returns table (kind public.invite_kind, teacher_name text, student_name text, valid boolean)
language sql stable security definer set search_path = '' as $$
  select i.kind, t.full_name, s.full_name,
         (i.used_at is null and i.revoked_at is null and i.expires_at > now())
  from public.invites i
  join public.profiles t on t.id = i.teacher_id
  left join public.profiles s on s.id = i.student_id
  where i.code = upper(btrim(p_code))
$$;
revoke all on function public.invite_preview(text) from public;
grant execute on function public.invite_preview(text) to anon, authenticated;

-- استخدام الدعوة: بيعمل الرابط ويعلّم الكود إنه اتستخدم، في عملية واحدة.
create function public.redeem_invite(p_code text, p_parent_consent boolean default false)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.invites%rowtype;
  v_role public.user_role;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into v_inv from public.invites where code = upper(btrim(p_code)) for update;
  if not found or v_inv.revoked_at is not null or v_inv.expires_at <= now() then
    raise exception 'invalid_invite' using errcode = 'P0001';
  end if;
  if v_inv.used_at is not null then
    raise exception 'invite_used' using errcode = 'P0001';
  end if;

  select role into v_role from public.profiles where id = v_uid;
  if v_role is distinct from v_inv.kind::text::public.user_role then
    raise exception 'wrong_role' using errcode = 'P0001';
  end if;

  if v_inv.kind = 'student' then
    insert into public.teacher_students (teacher_id, student_id)
    values (v_inv.teacher_id, v_uid)
    on conflict (teacher_id, student_id)
      do update set status = 'active', removed_at = null, joined_at = now();
    if v_inv.student_is_minor then
      update public.profiles set is_minor = true where id = v_uid;
    end if;
  else
    if not coalesce(p_parent_consent, false) then
      raise exception 'consent_required' using errcode = 'P0001';
    end if;
    insert into public.parent_links (parent_id, student_id, consent_at)
    values (v_uid, v_inv.student_id, now())
    on conflict (parent_id, student_id) do update set consent_at = now();
  end if;

  update public.invites set used_by = v_uid, used_at = now() where id = v_inv.id;
  return jsonb_build_object('kind', v_inv.kind, 'teacher_id', v_inv.teacher_id, 'student_id', v_inv.student_id);
end;
$$;
revoke all on function public.redeem_invite(text, boolean) from public, anon;
grant execute on function public.redeem_invite(text, boolean) to authenticated;

-- ───────────── RLS ─────────────

alter table public.profiles enable row level security;
alter table public.teacher_accounts enable row level security;
alter table public.teacher_students enable row level security;
alter table public.parent_links enable row level security;
alter table public.invites enable row level security;

revoke all on public.profiles, public.teacher_accounts, public.teacher_students, public.parent_links, public.invites
  from anon, authenticated;
grant all on public.profiles, public.teacher_accounts, public.teacher_students, public.parent_links, public.invites
  to service_role;

-- profiles: كل واحد بيعدّل اسمه وقارئه بس، والدور ميتغيرش من التطبيق
grant select on public.profiles to authenticated;
grant update (full_name, preferred_reciter_id) on public.profiles to authenticated;

create policy "profiles: read own, linked, or as admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.can_see_profile(id) or private.is_admin());
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- teacher_accounts: المحفظ يقرا حسابه، والأدمن بس اللي يفعّل
grant select on public.teacher_accounts to authenticated;
grant update (plan, status, active_until, updated_at) on public.teacher_accounts to authenticated;

create policy "teacher_accounts: read own or as admin" on public.teacher_accounts for select to authenticated
  using (teacher_id = (select auth.uid()) or private.is_admin());
create policy "teacher_accounts: admin updates" on public.teacher_accounts for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- teacher_students: الروابط بتتعمل بالدعوة بس، والمحفظ يقدر يشيل الطالب ومينفعش يرجّعه من غير دعوة
grant select on public.teacher_students to authenticated;
grant update (status, removed_at) on public.teacher_students to authenticated;

create policy "teacher_students: read own links" on public.teacher_students for select to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()) or private.is_parent_of(student_id));
create policy "teacher_students: teacher removes student" on public.teacher_students for update to authenticated
  using (teacher_id = (select auth.uid()) and status = 'active')
  with check (teacher_id = (select auth.uid()) and status = 'removed' and removed_at is not null);

-- parent_links: بتتعمل بالدعوة بس
grant select on public.parent_links to authenticated;

create policy "parent_links: read own or own students" on public.parent_links for select to authenticated
  using (parent_id = (select auth.uid()) or student_id = (select auth.uid()) or private.teaches(student_id));

-- invites: المحفظ يعمل ويلغي دعواته، والأدمن يقرا بس
grant select on public.invites to authenticated;
grant insert (kind, student_id, student_is_minor) on public.invites to authenticated;
grant update (revoked_at) on public.invites to authenticated;

create policy "invites: teacher reads own, admin reads all" on public.invites for select to authenticated
  using (teacher_id = (select auth.uid()) or private.is_admin());
create policy "invites: teacher creates" on public.invites for insert to authenticated
  with check (
    teacher_id = (select auth.uid())
    and private.current_role_is('teacher')
    and (kind = 'student' or private.teaches_actively(student_id))
  );
create policy "invites: teacher revokes unused" on public.invites for update to authenticated
  using (teacher_id = (select auth.uid()) and used_at is null and revoked_at is null)
  with check (teacher_id = (select auth.uid()) and revoked_at is not null);
