-- 이음진학 회원·개인 데이터 스키마
-- Supabase SQL Editor에서 실행. service_role key는 클라이언트에 절대 노출하지 마세요.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{4,20}$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profile select self" on public.profiles;
create policy "profile select self" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "profile update self" on public.profiles;
create policy "profile update self" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.ieum_create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,username)
  values(new.id, lower(new.raw_user_meta_data->>'username'));
  return new;
end; $$;
drop trigger if exists ieum_auth_user_profile on auth.users;
create trigger ieum_auth_user_profile after insert on auth.users
for each row execute procedure public.ieum_create_profile();

-- 아이디 중복 확인용. 이메일은 반환하지 않습니다.
create or replace function public.ieum_username_available(p_username text)
returns boolean language sql security definer set search_path = '' as $$
  select not exists(select 1 from public.profiles where username=lower(p_username));
$$;
grant execute on function public.ieum_username_available(text) to anon, authenticated;

-- 로그인 과정에서 아이디로 이메일을 찾는 RPC. 인증되지 않은 요청에 이메일을 반환하므로
-- 아이디의 무작위 열거 위험이 있습니다. 가입 시 아이디를 공개 식별자로 취급하고,
-- Supabase Auth rate limit/CAPTCHA를 활성화한 뒤 운영하세요.
create or replace function public.ieum_email_for_username(p_username text)
returns text language sql stable security definer set search_path = '' as $$
  select u.email from auth.users u join public.profiles p on p.id=u.id
  where p.username=lower(p_username) and u.email_confirmed_at is not null limit 1;
$$;
grant execute on function public.ieum_email_for_username(text) to anon, authenticated;

create table if not exists public.student_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.student_data enable row level security;
drop policy if exists "student data select self" on public.student_data;
create policy "student data select self" on public.student_data for select to authenticated using (auth.uid()=user_id);
drop policy if exists "student data insert self" on public.student_data;
create policy "student data insert self" on public.student_data for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "student data update self" on public.student_data;
create policy "student data update self" on public.student_data for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);

-- API 역할 권한 (RLS와 함께 필요)
grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.student_data to authenticated;
grant all on table public.profiles to service_role;
grant all on table public.student_data to service_role;
revoke all on table public.profiles from anon;
revoke all on table public.student_data from anon;
