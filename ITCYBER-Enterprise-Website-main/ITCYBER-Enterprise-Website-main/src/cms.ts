import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { projects } from "./projects";
export type Kind = "research"|"project"|"product"|"service";
export type Stage = "planned"|"active"|"completed";
export type MediaAsset = {path:string; kind:"image"|"video"; alt:string};
export type Entry = { id?: string; slug:string; name:string; kind:Kind; stage:Stage; category:string; status:string; color:string; summary:string; goal:string; work:string[]; next:string; partners:string; published:boolean; sort_order:number; media?:MediaAsset[] };
export type Submission = {id:string; kind:"collaboration"|"idea"|"contact"; name:string; email:string; organization:string; project:string; role:string; title:string; message:string; status:string; notes:string; created_at:string};
const env = import.meta.env;
export const db = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY) : null;
export const configured=!!db;
export const previewEntries:Entry[] = [
 ...projects.map((p,i):Entry=>({...p,kind:p.slug==="saviora-health"?"project":["milvayo","leadhunter-ai","intentx-ai"].includes(p.slug)?"product":"research",stage:"active",published:true,sort_order:i})),
 ...[["ai-engineering","Applied AI","AI assistants, evaluation systems and supervised automation."],["software-engineering","Software engineering","Custom platforms, integrations and data workflows."],["web-mobile","Web & mobile","Corporate websites and mobile-first applications."],["automation","Automation","Connected operations and approval workflows."]].map(([slug,name,summary],i):Entry=>({slug,name,summary,kind:"service",stage:"active",category:"Engineering",status:"Service offering",color:"#8ce8d7",goal:summary,work:[],next:"Discuss requirements with our team.",partners:"Enterprise clients",published:true,sort_order:i+20}))
];
export function useCatalog(){
 const [entries,setEntries]=useState<Entry[]>(db?[]:previewEntries);
 const [loading,setLoading]=useState(!!db); const [error,setError]=useState("");
 useEffect(()=>{if(!db)return;let alive=true;db.from("enterprise_catalog").select("*").eq("published",true).order("sort_order").order("name").then(({data,error})=>{if(!alive)return;setLoading(false);if(error){setError("Portfolio unavailable. Please try again.");return;}setEntries((data??[]) as Entry[]);});return()=>{alive=false}},[]);
 return {entries,loading,error};
}
export async function sendSubmission(payload:Record<string,unknown>){
 const r=await fetch("/api/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
 let result: {error?:string; reference?:string}={};try{result=await r.json()}catch{}
 if(!r.ok||!result.reference)throw new Error(result.error??"Submission service unavailable. Nothing has been confirmed.");
 return result.reference;
}
