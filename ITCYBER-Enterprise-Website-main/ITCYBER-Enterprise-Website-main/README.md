# ITCYBER Enterprise Website

Independent corporate website with Three.js, React and Supabase CMS. This is an unreleased development branch.

## Implemented in source
- Public catalog: research, active and completed projects, products and services.
- Admin: /admin and /admin/login, Supabase Auth, role-checked CRUD, publication and ordering, import starter records as unpublished drafts.
- Separate public idea, R&D collaboration and business enquiry forms; server-only validated write and rate limits. Admin review status, private notes and deletion.
- Public readers cannot read private submissions or unpublished records. Admin privileges derive from trusted app_metadata, not user-editable metadata.

## Setup (new dedicated Supabase project only)
1. Obtain approval for a new project and any associated cost. Do not reuse a client database or apply this schema to the live website.
2. Review and run supabase/setup.sql on the new project's SQL editor. This is a bootstrap SQL script, not a generated migration. Verify RLS and grants with test accounts and run database security advisors.
3. Disable public signups. Create the authorized admin in Supabase Auth and assign the enterprise_role=admin app_metadata as described in SQL. Sign out and in again.
4. Configure .env.example variables. Browser receives only the publishable key. SUPABASE_SERVICE_ROLE_KEY and SUBMISSION_RATE_SECRET must stay in Netlify server environment. Use a strong random rate secret. SITE_ORIGIN must match the exact preview or production origin.
5. Node 22: npm install, npm run build. Generate and commit package-lock.json, then use npm ci. Netlify preview requires the serverless function, not only Vite. Check /api/submit on the preview.
6. Sign into admin and import starter content as unpublished drafts. Review every item, confirm client approval for public naming and publish appropriate items. Add products, completed projects and other services as needed.
7. Verify anonymous readers cannot access drafts, submission inboxes or modify records; verify non-admin auth access is denied; verify authorized CRUD, published display and successful submission with returned reference. Test invalid forms, origin rejection, rate limit and missing config. Verify logout.
8. Schedule deletion of old rate buckets and approve retention/privacy policy for submissions. Configure backup, monitoring and recovery before go-live.

## Release blockers
The dedicated Supabase project has been configured and the four schema migrations applied as of 2026-12-09. Verify the actual deployment and environment before release. Do not merge or cut over the production domain until CI, dependency audit, browser/mobile/WebGL, backend and privacy checks pass. Existing production website and other repositories are not altered.

## Media gallery
Run `supabase/media-setup.sql` after the base setup on the dedicated project. The private `enterprise-media` bucket permits admin uploads and signed reads of files referenced by published records. Upload JPG/PNG/WebP (5 MB client limit) or MP4/WebM (40 MB), up to 12 per record, reorder to set the first photo as cover, add captions and save. Removing media detaches it; clean up unreferenced objects periodically via Storage API after confirming no catalog references. Signed URLs expire after one hour, so unpublishing prevents new public URLs but does not revoke previously issued URLs immediately. Test anonymous/draft access, admin upload, preview, save, publish, removal and mobile video playback before launch. Check project storage quotas and global upload limits. No confidential or patient data in galleries.

## Expanded enterprise scope
Apply `supabase/enterprise-extensions.sql` after base and media setup. Admin supports case studies, opportunities, solutions, featured records, public HTTPS demo/GitHub links, reusable heading/body blocks, search and follow-up dates. Public portfolio has category/search and up to three selected comparison cards; public proposals accept non-confidential supporting HTTPS links only (no public file uploads). Review all starter entries as drafts before publishing; no invented completed work, patient data or unverified clinical claims. Case studies remain empty until genuine approved records are entered. Confirm availability of HMS, CRM, real estate and QR ordering offerings before publication.

## Vercel deployment
Use Vite framework, Node 22, npm run build, dist. `vercel.json` explicitly rewrites all supported UI routes to index.html while preserving static assets and /api/submit. Vercel and Netlify wrappers share server/submit.mjs. Set the same environment variables from .env.example in Vercel Project Settings; SITE_ORIGIN must equal the exact approved website origin (for testing: use the exact approved test origin, not a different Vercel alias). Never expose service role keys to VITE_ variables. Redeploy after env changes. Verify deep links, browser refresh, assets and API JSON errors. A working route does not imply database connectivity.

## Launch hardening (release candidate)
- Run `npm test` before dependencies are installed: built-in Node submission API tests mock all upstream database calls. Then install dependencies, build, and audit. The mocked tests do not validate the real database.
- Use `VITE_ALLOW_PREVIEW_CATALOG=true` only for an explicitly marked nonproduction preview; the main domain never serves sample catalog records without a configured database. Set the variable false for release.
- Load trusted production variables and run `npm run check:release`; this checks configuration shape only. Production canonical is https://www.itcyber.in; verify apex redirection and exact form origin before cutover.
- Vercel preview URLs are noindex; verify actual response headers and rendered SEO, sitemap publication scope, touch controls, keyboard access and mobile layout before release.
- Block production cutover until dedicated Supabase project, schema, signed-in admin, RLS negative tests, form delivery, approved content, MFA/recovery, audit/retention/backup checks, CI and rollback evidence pass. No live infrastructure has been changed by these source edits.

### Additional database release step
After the base, media and enterprise extension SQL, apply `supabase/launch-hardening.sql` in the dedicated staging project. It adds optimistic record revisions and admin-only metadata audit history. The updated admin requires this schema. Test with two sessions, prove stale edits and deletes fail, verify unauthorized audit reads/writes fail, and check INSERT/UPDATE/DELETE metadata. The dedicated database migration has been applied; still verify two-session concurrency, authorization and recovery before release. Audit history is not full content revision restore or a substitute for backups.
Run `npm run smoke:deployment -- https://your-deployment.vercel.app` to check public routes, headers, robots, sitemap and read-only API rejection. It does not prove live form delivery, admin login, or rendered browser behavior.

## Final release notes
- Canonical production host is https://www.itcyber.in. Configure it in Vercel and redirect the apex to www; use SITE_ORIGIN=https://www.itcyber.in for production. Test deployment origins separately. Do not disable origin validation.
- Import missing starter content from Overview; existing records are preserved and newly imported records are drafts. Review and publish approved content manually. Sitemap lists static canonical routes; add approved published detail URLs through a reviewed sitemap generation step.
- No automatic email notifications are configured. Admin inbox is the delivery channel; assign an owner to review it.
- Run npm run smoke:deployment -- https://www.itcyber.in and test all four forms, admin edit/media, mobile and recovery. Smoke tests send only invalid requests that must not create records.
