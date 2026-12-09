// Read-only HTTP smoke check. Does not submit forms or use credentials.
// npm run smoke:deployment -- https://your-deployment.vercel.app
import assert from "node:assert/strict";
const input=process.argv[2];
if(!input){console.error("Pass the approved deployed HTTPS origin");process.exit(2);}
const u=new URL(input);
if(u.protocol!=="https:"||u.username||u.password||u.pathname!=="/"||u.search||u.hash)throw Error("Use an HTTPS origin without path, credentials, query or hash");
const origin=u.origin;
const preview=u.hostname.endsWith(".vercel.app");
const paths=["/","/research","/products","/services","/projects","/work","/industries","/solutions","/case-studies","/opportunities","/ideas","/partnerships","/about","/collaborate","/careers","/contact","/privacy","/admin","/admin/login"];
let failures=0;
async function check(name,fn){try{await fn();console.log("PASS",name)}catch(e){failures++;console.error("FAIL",name,e.message)}}
for(const path of paths)await check(path,async()=>{
 const r=await fetch(origin+path,{redirect:"manual",signal:AbortSignal.timeout(10000)});
 assert.equal(r.status,200);
 assert.match(r.headers.get("content-type")??"",/text\/html/i);
 assert.match(await r.text(),/ITCYBER/i);
 assert.equal(r.headers.get("x-content-type-options"),"nosniff");
 if(preview||path.startsWith("/admin"))assert.match(r.headers.get("x-robots-tag")??"",/noindex/i);
});
await check("robots.txt",async()=>{const r=await fetch(origin+"/robots.txt",{signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);assert.match(await r.text(),/Disallow:\s*\/admin/);});
await check("sitemap.xml",async()=>{const r=await fetch(origin+"/sitemap.xml",{signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);assert.match(await r.text(),/<urlset/);});
await check("submission endpoint rejects GET",async()=>{const r=await fetch(origin+"/api/submit",{signal:AbortSignal.timeout(10000),redirect:"manual"});assert.equal(r.status,405);assert.match(r.headers.get("content-type")??"",/application\/json/i);assert.equal(r.headers.get("cache-control"),"no-store");});
await check("foreign origin rejected without writing",async()=>{const r=await fetch(origin+"/api/submit",{method:"POST",headers:{origin:"https://untrusted.example.test","content-type":"application/json"},body:"{}",signal:AbortSignal.timeout(10000),redirect:"manual"});assert.equal(r.status,403);assert.match(r.headers.get("content-type")??"",new RegExp("application/json","i"));});
await check("same-origin invalid form rejected without writing",async()=>{const r=await fetch(origin+"/api/submit",{method:"POST",headers:{origin,"content-type":"application/json"},body:"{}",signal:AbortSignal.timeout(10000),redirect:"manual"});assert.equal(r.status,400);assert.match(r.headers.get("content-type")??"",new RegExp("application/json","i"));});
console.log(`${paths.length+5-failures}/${paths.length+5} HTTP checks passed. Browser, database and auth tests are separate.`);
if(failures)process.exitCode=1;
