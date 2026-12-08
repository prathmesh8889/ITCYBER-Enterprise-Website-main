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
4. Configure .env.example variables. Browser receives only the publishable key. SUPABASE_SERVICE_ROLE_KEY and SUBMISSION_RATE_SECRET must stay in the hosting provider's server environment. Use a strong random rate secret. SITE_ORIGIN must match the exact preview or production origin.
5. Node 22: npm install, npm run build. Generate and commit package-lock.json, then use npm ci. Both Netlify and Vercel require the serverless function, not only Vite. Check /api/submit on the preview.
6. Sign into admin and import starter content as unpublished drafts. Review every item, confirm client approval for public naming and publish appropriate items. Add products, completed projects and other services as needed.
7. Verify anonymous readers cannot access drafts, submission inboxes or modify records; verify non-admin auth access is denied; verify authorized CRUD, published display and successful submission with returned reference. Test invalid forms, origin rejection, rate limit and missing config. Verify logout.
8. Schedule deletion of old rate buckets and approve retention/privacy policy for submissions. Configure backup, monitoring and recovery before go-live.

## Release blockers
No live dedicated Supabase project is configured yet. Do not merge or cut over the production domain until CI, dependency audit, browser/mobile/WebGL, backend and privacy checks pass. Existing production website and other repositories are not altered.

## Media gallery
Run `supabase/media-setup.sql` after the base setup on the dedicated project. The private `enterprise-media` bucket permits admin uploads and signed reads of files referenced by published records. Upload JPG/PNG/WebP (5 MB client limit) or MP4/WebM (40 MB), up to 12 per record, reorder to set the first photo as cover, add captions and save. Removing media detaches it; clean up unreferenced objects periodically via Storage API after confirming no catalog references. Signed URLs expire after one hour, so unpublishing prevents new public URLs but does not revoke previously issued URLs immediately. Test anonymous/draft access, admin upload, preview, save, publish, removal and mobile video playback before launch. Check project storage quotas and global upload limits. No confidential or patient data in galleries.

## Vercel deployment (test first)

- Root Directory: `ITCYBER-Enterprise-Website-main/ITCYBER-Enterprise-Website-main`; Framework: Vite; Node.js: 22.x; Build Command: npm run build; Output Directory: dist. Use npm install until a reviewed package-lock.json is committed, then npm ci.
- `vercel.json` preserves all existing route rewrites, keeps assets/API paths separate, and sets security headers. The API adapter at `api/submit.mjs` reuses the existing validated Netlify handler and Vercel's trusted IP header.
- Configure the variables in .env.example directly in the Vercel Preview environment with a dedicated test Supabase project and exact preview origin. Do not use production credentials or run SQL on the current live database. Use a separate production environment with the approved canonical origin only after validation.
- Run npm test (mocked API tests, no real writes), npm run build and npm audit --omit=dev. The GitHub workflow runs these checks. Generate and review a lockfile before release.
- Verify each route by direct URL, refresh and navigation; check desktop/mobile, project details, asset responses, headers, admin authorization, media and all three enquiry forms using synthetic data. Confirm the API returns a reference and the test admin inbox contains the matching submission. Keep existing live hosting and DNS unchanged until sign-off, backup and rollback readiness.
- The minimal CSP protects framing, base URI and plugins without restricting existing Supabase connections or inline visual styles. Evaluate a stricter CSP in preview before enforcing it.
