import { createHmac } from "node:crypto";
const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"}});
export async function submit(req,ip){
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,secret=process.env.SUBMISSION_RATE_SECRET;
 const origin=process.env.SITE_ORIGIN;
 if(!url||!key||!secret||!origin)return json(503,{error:"Submission service not configured."});
 if(req.headers.get("origin")!==origin)return json(403,{error:"Origin not allowed."});
 if(req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return json(415,{error:"Expected JSON."});
 const maxBytes=24000;
 if(Number(req.headers.get("content-length"))>maxBytes)return json(413,{error:"Submission too large."});
 let body;try{
   const reader=req.body?.getReader();if(!reader)return json(400,{error:"Invalid request."});
   const bytes=new Uint8Array(maxBytes);let count=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;if(count+value.byteLength>maxBytes){void reader.cancel().catch(()=>{});return json(413,{error:"Submission too large."});}bytes.set(value,count);count+=value.byteLength;}}
   finally{reader.releaseLock();}
   body=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,count)));
 }catch{return json(400,{error:"Invalid request."});}
 if(!body||typeof body!=="object"||Array.isArray(body))return json(400,{error:"Invalid request."});
 if(body.website||body.consent!==true)return json(400,{error:"Please complete the form and confirm consent."});
 const fields={name:120,email:160,organization:200,project:140,role:100,title:180,message:5000,industry:120,problem:2000,proposed_solution:3000,phone:30,attachment_url:1000};
 const row={kind:body.kind};
 if(!["collaboration","idea","contact","partnership"].includes(row.kind))return json(400,{error:"Invalid submission type."});
 for(const [field,max] of Object.entries(fields)){const val=body[field]??"";if(typeof val!=="string"||val.trim().length>max)return json(400,{error:"Invalid "+field+"."});row[field]=val.trim();}
 if(!row.name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)||row.message.length<10||(["idea","collaboration"].includes(row.kind)&&(!row.title||!row.problem||!row.proposed_solution)))return json(400,{error:"Please complete the required fields."});
 if(row.attachment_url){try{const u=new URL(row.attachment_url);if(u.protocol!=="https:"||u.username||u.password)throw new Error();}catch{return json(400,{error:"Supporting link must be HTTPS."});}}
 if(typeof ip!=="string"||!ip.trim()||ip.length>128)return json(503,{error:"Submission service unavailable."});
 const hash=value=>createHmac("sha256",secret).update(value).digest("hex");
 const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json"};
 try{
 for(const fingerprint of [hash("ip:"+ip),hash("email:"+row.email.toLowerCase())]){
 const res=await fetch(url+"/rest/v1/rpc/enterprise_take_rate_slot",{method:"POST",headers,signal:AbortSignal.timeout(5000),body:JSON.stringify({p_fingerprint:fingerprint})});
 if(!res.ok)return json(503,{error:"Submission service unavailable."});
 if(await res.json()!==true)return json(429,{error:"Too many requests. Try again later."});
 }
 const save=await fetch(url+"/rest/v1/enterprise_submissions?select=id",{method:"POST",headers:{...headers,prefer:"return=representation"},signal:AbortSignal.timeout(5000),body:JSON.stringify(row)});
 if(!save.ok)return json(503,{error:"Could not save submission."});
 const saved=await save.json();if(!saved?.[0]?.id)return json(503,{error:"Submission could not be confirmed."});
 return json(201,{reference:saved[0].id});
 }catch{return json(503,{error:"Submission service unavailable."});}
}

