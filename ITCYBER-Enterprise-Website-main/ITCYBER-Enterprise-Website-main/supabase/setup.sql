-- Run once in a NEW dedicated ITCYBER Enterprise Supabase project.
-- Do not run against a client or existing production database.
begin;
create table public.enterprise_catalog (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=100),
 name text not null check(length(trim(name)) between 1 and 140),
 kind text not null check(kind in ('research','project','product','service')),
 stage text not null default 'active' check(stage in ('planned','active','completed')),
 category text not null default 'Engineering' check(length(category)<=100),
 status text not null default 'Development' check(length(status)<=100),
 color text not null default '#8ce8d7' check(color ~ '^#[0-9a-fA-F]{6}$'),
 summary text not null check(length(summary) between 1 and 1200),
 goal text not null default '' check(length(goal)<=5000),
 work text[] not null default '{}' check(cardinality(work)<=30),
 next text not null default '' check(length(next)<=5000),
 partners text not null default '' check(length(partners)<=2000),
 published boolean not null default false,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table public.enterprise_submissions (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('collaboration','idea','contact')),
 name text not null check(length(name) between 1 and 120),
 email text not null check(length(email) between 3 and 160),
 organization text not null default '' check(length(organization)<=200),
 project text not null default '' check(length(project)<=140),
 role text not null default '' check(length(role)<=100),
 title text not null default '' check(length(title)<=180),
 message text not null check(length(message) between 10 and 5000),
 status text not null default 'new' check(status in ('new','reviewing','shortlisted','accepted','declined','closed')),
 notes text not null default '' check(length(notes)<=5000),
 created_at timestamptz not null default now()
);
create table public.enterprise_rate_limits (
 fingerprint text not null, bucket timestamptz not null, hits integer not null default 1,
 primary key(fingerprint,bucket)
);
alter table public.enterprise_catalog enable row level security;
alter table public.enterprise_submissions enable row level security;
alter table public.enterprise_rate_limits enable row level security;
revoke all on public.enterprise_catalog,public.enterprise_submissions,public.enterprise_rate_limits from anon,authenticated;
grant select on public.enterprise_catalog to anon,authenticated;
grant insert,update,delete on public.enterprise_catalog to authenticated;
grant select,delete on public.enterprise_submissions to authenticated;
grant update(status,notes) on public.enterprise_submissions to authenticated;
grant all on public.enterprise_catalog,public.enterprise_submissions,public.enterprise_rate_limits to service_role;
create policy "Public published catalogue" on public.enterprise_catalog for select to anon,authenticated using(published);
create policy "Administrators manage catalogue" on public.enterprise_catalog for all to authenticated
 using((select auth.jwt()->'app_metadata'->>'enterprise_role')='admin')
 with check((select auth.jwt()->'app_metadata'->>'enterprise_role')='admin');
create policy "Administrators review submissions" on public.enterprise_submissions for select to authenticated using((select auth.jwt()->'app_metadata'->>'enterprise_role')='admin');
create policy "Administrators update submissions" on public.enterprise_submissions for update to authenticated using((select auth.jwt()->'app_metadata'->>'enterprise_role')='admin') with check((select auth.jwt()->'app_metadata'->>'enterprise_role')='admin');
create policy "Administrators delete submissions" on public.enterprise_submissions for delete to authenticated using((select auth.jwt()->'app_metadata'->>'enterprise_role')='admin');
create function public.enterprise_take_rate_slot(p_fingerprint text) returns boolean language plpgsql security invoker set search_path='' as $$
declare n int;
begin
 insert into public.enterprise_rate_limits(fingerprint,bucket) values(p_fingerprint,date_trunc('hour',now()))
 on conflict(fingerprint,bucket) do update set hits=public.enterprise_rate_limits.hits+1 returning hits into n;
 return n<=5;
end $$;
revoke all on function public.enterprise_take_rate_slot(text) from public,anon,authenticated;
grant execute on function public.enterprise_take_rate_slot(text) to service_role;
commit;
-- Create admin user in Supabase Auth (disable public signup).
-- Assign app_metadata via trusted Admin API or SQL editor, replacing the UUID:
-- update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"enterprise_role":"admin"}'::jsonb where id = 'ADMIN-UUID';
-- Admin must sign out/in after role change.
-- Retention task: delete from public.enterprise_rate_limits where bucket < now()-interval '48 hours';
