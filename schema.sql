-- BRAINBOX single-branch schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('admin','student')),
  full_name text,
  student_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  student_code text not null unique,
  full_name text not null,
  guardian_phone text,
  monthly_fee numeric(12,2) not null default 0 check (monthly_fee >= 0),
  batch_id uuid references public.batches(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.profiles
  drop constraint if exists profiles_student_id_fkey;
alter table public.profiles
  add constraint profiles_student_id_fkey foreign key(student_id) references public.students(id) on delete set null;

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  exam_name text not null,
  subject text not null,
  marks numeric(8,2) not null check (marks >= 0),
  full_marks numeric(8,2) not null check (full_marks > 0 and marks <= full_marks),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  month text not null,
  note text,
  paid_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  attendance_date date not null default current_date,
  status text not null check(status in ('present','absent','late')),
  created_at timestamptz not null default now(),
  unique(student_id,attendance_date)
);

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;

create or replace function public.current_student_id()
returns uuid language sql stable security definer set search_path=public
as $$ select student_id from public.profiles where id=auth.uid() and role='student'; $$;

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.batches enable row level security;
alter table public.results enable row level security;
alter table public.fee_payments enable row level security;
alter table public.attendance enable row level security;

-- Profiles: users can read own profile; admin can read/manage all profiles.
create policy "profile read own or admin" on public.profiles for select to authenticated
using (id=auth.uid() or public.current_user_is_admin());
create policy "admin manages profiles" on public.profiles for all to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());

-- Admin sees/manages all operational records. Students cannot read roster or finance.
create policy "admin manages students" on public.students for all to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy "admin manages batches" on public.batches for all to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());

-- Students can see only their own published results. Admin manages every result.
create policy "admin manages results" on public.results for all to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy "student reads own published results" on public.results for select to authenticated
using (is_published=true and student_id=public.current_student_id());

create policy "admin manages fee payments" on public.fee_payments for all to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy "admin manages attendance" on public.attendance for all to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());

-- Signup users receive a student profile by default. Admin role must be assigned manually.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 insert into public.profiles(id,role,full_name)
 values(new.id,'student',coalesce(new.raw_user_meta_data->>'full_name',''));
 return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- IMPORTANT SETUP:
-- 1) Create your own account using Supabase Authentication (email/password).
-- 2) Find its UUID in Authentication > Users and promote it:
--    update public.profiles set role='admin', full_name='BRAINBOX Admin'
--    where id='YOUR-AUTH-USER-UUID';
-- 3) Create student rows in the app as admin.
-- 4) Create each student's Auth user (email/password) in Authentication > Users.
--    Then link profile to that student's row:
--    update public.profiles set student_id='STUDENT-ROW-UUID', role='student'
--    where id='STUDENT-AUTH-USER-UUID';
-- Use a unique email for each login. Never expose service_role key in frontend.


-- Public online admission applications and manual payment verification.
create table if not exists public.admission_applications (
  id uuid primary key default gen_random_uuid(),
  application_no text not null unique default ('BB-APP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  full_name text not null,
  guardian_name text not null,
  phone text not null,
  email text,
  address text not null,
  class_name text not null,
  batch_preference text,
  monthly_fee numeric(12,2) not null default 0 check(monthly_fee >= 0),
  payment_method text not null check(payment_method in ('bkash','nagad','direct')),
  payment_number text,
  transaction_id text,
  payment_amount numeric(12,2) not null default 0 check(payment_amount >= 0),
  payment_status text not null default 'pending' check(payment_status in ('pending','submitted','verified','rejected')),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  student_code text,
  created_at timestamptz not null default now()
);
alter table public.admission_applications enable row level security;
drop policy if exists "public can submit admission application" on public.admission_applications;
create policy "public can submit admission application" on public.admission_applications
for insert to anon, authenticated with check (
  length(trim(full_name)) between 2 and 120 and
  length(trim(guardian_name)) between 2 and 120 and
  length(trim(phone)) between 8 and 20 and
  length(trim(address)) between 2 and 500 and
  length(trim(class_name)) between 1 and 40 and
  payment_method in ('bkash','nagad','direct') and payment_amount >= 0
);
drop policy if exists "admin manages admission applications" on public.admission_applications;
create policy "admin manages admission applications" on public.admission_applications
for all to authenticated using(public.current_user_is_admin()) with check(public.current_user_is_admin());


-- Public online admission applications and manual payment verification.
create table if not exists public.admission_applications (
 id uuid primary key default gen_random_uuid(),
 application_no text not null unique default ('BB-APP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
 full_name text not null, guardian_name text not null, phone text not null, email text, address text not null, class_name text not null, batch_preference text,
 monthly_fee numeric(12,2) not null default 0 check(monthly_fee >= 0),
 payment_method text not null check(payment_method in ('bkash','nagad','direct')),
 payment_number text, transaction_id text, payment_amount numeric(12,2) not null default 0 check(payment_amount >= 0),
 payment_status text not null default 'pending' check(payment_status in ('pending','submitted','verified','rejected')),
 status text not null default 'pending' check(status in ('pending','approved','rejected')), student_code text, created_at timestamptz not null default now()
);
alter table public.admission_applications enable row level security;
drop policy if exists "public can submit admission application" on public.admission_applications;
create policy "public can submit admission application" on public.admission_applications for insert to anon, authenticated with check (length(trim(full_name)) between 2 and 120 and length(trim(guardian_name)) between 2 and 120 and length(trim(phone)) between 8 and 20 and length(trim(address)) between 2 and 500 and length(trim(class_name)) between 1 and 40 and payment_method in ('bkash','nagad','direct') and payment_amount >= 0);
drop policy if exists "admin manages admission applications" on public.admission_applications;
create policy "admin manages admission applications" on public.admission_applications for all to authenticated using(public.current_user_is_admin()) with check(public.current_user_is_admin());
