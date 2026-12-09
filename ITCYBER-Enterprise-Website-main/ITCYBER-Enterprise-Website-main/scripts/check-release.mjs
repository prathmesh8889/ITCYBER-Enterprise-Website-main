// Run with actual production variables loaded in a trusted local shell/CI; never print secret values.
const required=["VITE_SUPABASE_URL","VITE_SUPABASE_PUBLISHABLE_KEY","SUPABASE_URL","SUPABASE_SERVICE_ROLE_KEY","SUBMISSION_RATE_SECRET","SITE_ORIGIN"];
const errors=required.filter(k=>!process.env[k]?.trim()).map(k=>"Missing "+k);
const e=process.env;
if(e.VITE_SUPABASE_URL&&e.SUPABASE_URL&&e.VITE_SUPABASE_URL!==e.SUPABASE_URL)errors.push("Frontend and server database URLs differ");
if(e.VITE_SUPABASE_PUBLISHABLE_KEY&&e.VITE_SUPABASE_PUBLISHABLE_KEY===e.SUPABASE_SERVICE_ROLE_KEY)errors.push("Server key must not be used in browser");
if(e.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_secret_"))errors.push("Server secret must not be used in browser");
if(e.SUBMISSION_RATE_SECRET&&e.SUBMISSION_RATE_SECRET.length<32)errors.push("Use a random rate secret of at least 32 characters");
if(e.VITE_ALLOW_PREVIEW_CATALOG==="true")errors.push("Preview catalog must be disabled for release");
if(e.SITE_ORIGIN&&e.SITE_ORIGIN!=="https://www.itcyber.in")errors.push("Production origin must match the canonical www domain; redirect apex to www");
if(errors.length){console.error(errors.join("\n"));process.exitCode=1;}else console.log("Configuration shape passed. This does not verify deployed database, credentials, access policies, DNS or runtime.");
