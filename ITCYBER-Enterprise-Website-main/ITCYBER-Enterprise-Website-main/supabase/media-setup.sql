-- Run on the NEW dedicated enterprise project after supabase/setup.sql.
-- No existing production or client database changes.
begin;
alter table public.enterprise_catalog add column if not exists media jsonb not null default '[]'::jsonb;
alter table public.enterprise_catalog add constraint enterprise_media_array check (
 case when jsonb_typeof(media)='array' then jsonb_array_length(media)<=12 else false end
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('enterprise-media','enterprise-media',false,41943040,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);
create policy "Enterprise admins upload media" on storage.objects for insert to authenticated
with check(bucket_id='enterprise-media' and (select auth.jwt()->'app_metadata'->>'enterprise_role')='admin'
 and name ~ '^[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$');
create policy "Enterprise admins read media" on storage.objects for select to authenticated
using(bucket_id='enterprise-media' and (select auth.jwt()->'app_metadata'->>'enterprise_role')='admin');
create policy "Enterprise admins remove media" on storage.objects for delete to authenticated
using(bucket_id='enterprise-media' and (select auth.jwt()->'app_metadata'->>'enterprise_role')='admin');
create policy "Public can read published enterprise media" on storage.objects for select to anon,authenticated
using(bucket_id='enterprise-media' and exists(select 1 from public.enterprise_catalog c where c.published and c.media @> jsonb_build_array(jsonb_build_object('path',storage.objects.name))));
commit;
-- Signed download URLs already issued remain usable until expiry (one hour).
-- To clean up unattached files, use Storage API as an admin after checking all catalog references.
-- Never delete storage.objects rows directly using SQL.
