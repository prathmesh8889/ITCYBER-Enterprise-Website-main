import { createHmac } from "node:crypto";
const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"}});
export default async (req,context)=>{
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,secret=process.env.SUBMISSION_RATE_SECRET;
 const origin=process.env.SITE_ORIGIN;
 if(!url||!key||!secret||!origin)return json(503,{error:"Submission service not configured."});
 if(req.headers.get("origin")!==origin)return json(403,{error:"Origin not allowed."});
 if(!req.headers.get("content-type")?.startsWith("application/json"))return json(415,{error:"Expected JSON."});
 let body;try{const bytes=await req.arrayBuffer();if(bytes.byteLength>24000)return json(413,{error:"Submission too large."});body=JSON.parse(new TextDecoder().decode(bytes));}catch{return json(400,{error:"Invalid request."});}
 if(!body||typeof body!=="object"||Array.isArray(body))return json(400,{error:"Invalid request."});
 if(body.website||body.consent!==true)return json(400,{error:"Please complete the form and confirm consent."});
 const fields={name:120,email:160,organization:200,project:140,role:100,title:180,message:5000};
 const row={kind:body.kind};
 if(!["collaboration","idea","contact"].includes(row.kind))return json(400,{error:"Invalid submission type."});
 for(const [field,max] of Object.entries(fields)){const val=body[field]??"";if(typeof val!=="string"||val.trim().length>max)return json(400,{error:"Invalid "+field+"."});row[field]=val.trim();}
 if(!row.name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)||row.message.length<10||(row.kind==="idea"&&!row.title))return json(400,{error:"Please complete the required fields."});
 const ip=context?.ip;if(!ip)return json(503,{error:"Submission service unavailable."});
 const hash=value=>createHmac("sha256",secret).update(value).digest("hex");
 const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json"};
 try{
 for(const fingerprint of [hash("ip:"+ip),hash("email:"+row.email.toLowerCase())]){
 const res=await fetch(url+"/rest/v1/rpc/enterprise_take_rate_slot",{method:"POST",headers,body:JSON.stringify({p_fingerprint:fingerprint})});
 if(!res.ok)return json(503,{error:"Submission service unavailable."});
 if(await res.json()!==true)return json(429,{error:"Too many requests. Try again later."});
 }
 const save=await fetch(url+"/rest/v1/enterprise_submissions?select=id",{method:"POST",headers:{...headers,prefer:"return=representation"},body:JSON.stringify(row)});
 if(!save.ok)return json(503,{error:"Could not save submission."});
 const saved=await save.json();if(!saved?.[0]?.id)return json(503,{error:"Submission could not be confirmed."});
 return json(201,{reference:saved[0].id});
 }catch{return json(503,{error:"Submission service unavailable."});}
};
export const config={path:"/api/submit"};
