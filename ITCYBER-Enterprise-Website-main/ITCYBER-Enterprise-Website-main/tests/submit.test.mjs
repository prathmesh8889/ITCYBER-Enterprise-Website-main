import test from "node:test";
import assert from "node:assert/strict";
import { submit } from "../server/submit.mjs";

const origin="https://preview.example.test";
const config={SUPABASE_URL:"https://database.example.test",SUPABASE_SERVICE_ROLE_KEY:"test-only-key",SUBMISSION_RATE_SECRET:"test-only-secret",SITE_ORIGIN:origin};
const payload={kind:"contact",name:"Test User",email:"test@example.test",message:"Fictional test enquiry",consent:true};
const request=(body=payload,opts={})=>new Request(origin+"/api/submit",{method:"POST",headers:{origin,"content-type":"application/json",...opts.headers},body:typeof body==="string"?body:JSON.stringify(body),...Object.fromEntries(Object.entries(opts).filter(([k])=>k!=="headers"))});
async function scenario(t,{body=payload,options={},status=400,ip="192.0.2.1",responses=[],missing=false}={}){
 const before={...process.env};Object.assign(process.env,config);if(missing)delete process.env.SUPABASE_URL;
 const calls=[];t.mock.method(globalThis,"fetch",async(url,init)=>{calls.push({url,init});const next=responses.shift();if(next instanceof Error)throw next;if(!next)throw Error("Unexpected upstream request");return Response.json(next.body,{status:next.status??200});});
 try{const res=await submit(options.method==="GET"?new Request(origin+"/api/submit"):request(body,options),ip);assert.equal(res.status,status);assert.equal(res.headers.get("cache-control"),"no-store");return {json:await res.json(),calls};}
 finally{for(const k of Object.keys(config)){if(before[k]===undefined)delete process.env[k];else process.env[k]=before[k];}}
}
const cases=[
 ["method not allowed",{options:{method:"GET"},status:405}],
 ["missing configuration",{missing:true,status:503}],
 ["foreign origin",{options:{headers:{origin:"https://untrusted.example.test"}},status:403}],
 ["incorrect media type",{options:{headers:{"content-type":"application/json-bad"}},status:415}],
 ["malformed JSON",{body:"{"}],
 ["invalid UTF-8 JSON structure",{body:"[]"}],
 ["oversize body",{body:"x".repeat(24001),status:413}],
 ["missing consent",{body:{...payload,consent:false}}],
 ["honeypot",{body:{...payload,website:"bot"}}],
 ["invalid email",{body:{...payload,email:"bad"}}],
 ["unknown type",{body:{...payload,kind:"other"}}],
 ["idea needs problem and solution",{body:{...payload,kind:"idea"}}],
 ["unsafe supporting link",{body:{...payload,attachment_url:"javascript:alert(1)"}}],
 ["missing IP",{ip:"",status:503}],
];
for(const [name,args] of cases)test(name,async t=>{const {calls}=await scenario(t,args);assert.equal(calls.length,0);});
test("rate limit rejection does not save",async t=>{const {calls}=await scenario(t,{status:429,responses:[{body:false}]});assert.equal(calls.length,1);});
test("database error does not claim success",async t=>{const {json,calls}=await scenario(t,{status:503,responses:[{body:true},{body:true},{body:{error:"db error"},status:500}]});assert.equal(calls.length,3);assert.equal(json.reference,undefined);});
test("network failure does not claim success",async t=>{const {json}=await scenario(t,{status:503,responses:[new Error("network")]});assert.equal(json.reference,undefined);});
test("success returns stored reference and omits consent and honeypot fields from row",async t=>{const id="00000000-0000-4000-8000-000000000001";const {json,calls}=await scenario(t,{status:201,responses:[{body:true},{body:true},{body:[{id}]}]});assert.equal(json.reference,id);assert.equal(calls.length,3);assert.match(JSON.parse(calls[0].init.body).p_fingerprint,/^[0-9a-f]{64}$/);const row=JSON.parse(calls[2].init.body);assert.equal(row.email,payload.email);assert.equal(row.consent,undefined);assert.equal(row.website,undefined);});

for(const kind of ["collaboration","idea","partnership"])test(`${kind} saves its fields and reference`,async t=>{const id="00000000-0000-4000-8000-000000000002";const body={...payload,kind,title:"Fictional proposal",problem:"Example problem",proposed_solution:"Example solution",industry:"Engineering",phone:"",attachment_url:"https://example.test/proposal"};const {json,calls}=await scenario(t,{body,status:201,responses:[{body:true},{body:true},{body:[{id}]}]});assert.equal(json.reference,id);const row=JSON.parse(calls[2].init.body);for(const k of ["kind","title","problem","proposed_solution","industry","attachment_url"])assert.equal(row[k],body[k]);});
