-- Apply after setup.sql, media-setup.sql and enterprise-extensions.sql.
-- Dedicated enterprise staging database only. Run access and concurrency tests before production.
begin;
alter table public.enterprise_catalog add column revision bigint not null default 1 check (revision > 0);
alter table public.enterprise_submissions add column revision bigint not null default 1 check (revision > 0);

create schema if not exists enterprise_internal;
revoke all on schema enterprise_internal from public, anon, authenticated;

create table public.enterprise_audit (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid,
 entity text not null check (entity in ('catalog','submission')),
 record_id uuid not null,
 operation text not null check(operation in ('INSERT','UPDATE','DELETE')),
 occurred_at timestamptz not null default now()
);
create index enterprise_audit_time on public.enterprise_audit(occurred_at desc);
alter table public.enterprise_audit enable row level security;
revoke all on public.enterprise_audit from public, anon, authenticated, service_role;
grant select on public.enterprise_audit to authenticated;
create policy "Administrators read audit metadata" on public.enterprise_audit for select to authenticated
 using((select auth.jwt()->'app_metadata'->>'enterprise_role')='admin');

create function enterprise_internal.increment_revision() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 new.revision := old.revision + 1;
 return new;
end;
$$;
revoke all on function enterprise_internal.increment_revision() from public, anon, authenticated;
create trigger enterprise_catalog_revision before update on public.enterprise_catalog
 for each row execute function enterprise_internal.increment_revision();
create trigger enterprise_submission_revision before update on public.enterprise_submissions
 for each row execute function enterprise_internal.increment_revision();

-- This private-schema trigger is not an RPC. Only its owner can append audit rows.
-- Store metadata only, not contact details, private notes or proposal contents.
create function enterprise_internal.record_audit() returns trigger
language plpgsql security definer set search_path='' as $$
declare rid uuid; entity_name text;
begin
 if tg_table_schema <> 'public' or tg_table_name not in ('enterprise_catalog','enterprise_submissions') then
   raise exception 'Unsupported audit source';
 end if;
 if tg_op='DELETE' then rid:=old.id; else rid:=new.id; end if;
 entity_name:=case when tg_table_name='enterprise_catalog' then 'catalog' else 'submission' end;
 insert into public.enterprise_audit(actor_id,entity,record_id,operation) values(auth.uid(),entity_name,rid,tg_op);
 if tg_op='DELETE' then return old; else return new; end if;
end;
$$;
revoke all on function enterprise_internal.record_audit() from public, anon, authenticated;
create trigger enterprise_catalog_audit after insert or update or delete on public.enterprise_catalog
 for each row execute function enterprise_internal.record_audit();
create trigger enterprise_submission_audit after insert or update or delete on public.enterprise_submissions
 for each row execute function enterprise_internal.record_audit();
commit;
