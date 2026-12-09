-- Apply after setup.sql and media-setup.sql in the dedicated new project only.
begin;
alter table public.enterprise_catalog drop constraint enterprise_catalog_kind_check;
alter table public.enterprise_catalog add constraint enterprise_catalog_kind_check check(kind in ('research','project','product','service','case-study','opportunity','solution'));
alter table public.enterprise_catalog add column featured boolean not null default false,
 add column demo_url text not null default '' check(length(demo_url)<=1000 and (demo_url='' or demo_url like 'https://%')),
 add column github_url text not null default '' check(length(github_url)<=1000 and (github_url='' or github_url like 'https://github.com/%')),
 add column blocks jsonb not null default '[]'::jsonb check(case when jsonb_typeof(blocks)='array' then jsonb_array_length(blocks)<=10 else false end);
alter table public.enterprise_submissions drop constraint enterprise_submissions_kind_check;
alter table public.enterprise_submissions add constraint enterprise_submissions_kind_check check(kind in ('collaboration','idea','contact','partnership'));
alter table public.enterprise_submissions add column industry text not null default '' check(length(industry)<=120),
 add column problem text not null default '' check(length(problem)<=2000),
 add column proposed_solution text not null default '' check(length(proposed_solution)<=3000),
 add column phone text not null default '' check(length(phone)<=30),
 add column attachment_url text not null default '' check(length(attachment_url)<=1000 and (attachment_url='' or attachment_url like 'https://%')),
 add column follow_up date;
grant update(follow_up) on public.enterprise_submissions to authenticated;
create index enterprise_catalog_public_order on public.enterprise_catalog(sort_order,name) where published;
create index enterprise_submissions_follow_up on public.enterprise_submissions(follow_up) where follow_up is not null;
commit;
