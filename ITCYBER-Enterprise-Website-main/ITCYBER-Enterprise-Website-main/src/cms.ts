import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { projects } from "./projects";
export type Kind = "research"|"project"|"product"|"service"|"case-study"|"opportunity"|"solution";
export type Stage = "planned"|"active"|"completed";
export type ContentBlock={heading:string;body:string};
export type MediaAsset = {path:string; kind:"image"|"video"; alt:string};
export type Entry = { id?: string; revision?:number; slug:string; name:string; kind:Kind; stage:Stage; category:string; status:string; color:string; summary:string; goal:string; work:string[]; next:string; partners:string; published:boolean; sort_order:number; media?:MediaAsset[]; featured?:boolean; demo_url?:string; github_url?:string; blocks?:ContentBlock[] };
export type Submission = {id:string; revision?:number; kind:"collaboration"|"idea"|"contact"|"partnership"; name:string; email:string; organization:string; project:string; role:string; title:string; message:string; status:string; notes:string; created_at:string; industry?:string; problem?:string; proposed_solution?:string; phone?:string; attachment_url?:string; follow_up?:string|null};
const env = import.meta.env;
export const db = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY) : null;
export const configured=!!db;
// Never show sample portfolio as published content on the canonical production domain.
const officialHost = ["itcyber.in","www.itcyber.in"].includes(window.location.hostname);
const previewAllowed = !officialHost && env.VITE_ALLOW_PREVIEW_CATALOG === "true";
export const previewEntries:Entry[] = [
 ...projects.map((p,i):Entry=>({...p,kind:p.slug==="saviora-health"?"project":["milvayo","leadhunter-ai","intentx-ai"].includes(p.slug)?"product":"research",stage:"active",published:true,featured:i<2,sort_order:i})),
 ...[["ai-engineering","Applied AI","AI assistants, evaluation systems and supervised automation."],["software-engineering","Software engineering","Custom platforms, integrations and data workflows."],["web-mobile","Web & mobile","Corporate websites and mobile-first applications."],["automation","Automation","Connected operations and approval workflows."]].map(([slug,name,summary],i):Entry=>({slug,name,summary,kind:"service",stage:"active",category:"Engineering",status:"Service offering",color:"#8ce8d7",goal:summary,work:[],next:"Discuss requirements with our team.",partners:"Enterprise clients",published:true,sort_order:i+20})),
 ...[
  {
    "slug": "hms",
    "name": "Hospital Management System",
    "category": "Healthcare",
    "summary": "Hospital workflow and management software; scope and deployment availability subject to discussion.",
    "kind": "product",
    "stage": "planned",
    "status": "Portfolio offering — scope to confirm",
    "color": "#8ce8d7",
    "goal": "Hospital workflow and management software; scope and deployment availability subject to discussion.",
    "work": [],
    "next": "Confirm requirements and demonstration availability.",
    "partners": "Industry partners",
    "published": true,
    "sort_order": 30
  },
  {
    "slug": "crm",
    "name": "ITCYBER CRM",
    "category": "Enterprise",
    "summary": "Customer relationship and business workflow management.",
    "kind": "product",
    "stage": "planned",
    "status": "Portfolio offering — scope to confirm",
    "color": "#8ce8d7",
    "goal": "Customer relationship and business workflow management.",
    "work": [],
    "next": "Confirm requirements and demonstration availability.",
    "partners": "Industry partners",
    "published": true,
    "sort_order": 31
  },
  {
    "slug": "real-estate",
    "name": "Real Estate Platform",
    "category": "Real estate",
    "summary": "Property discovery, listings and enquiry workflows.",
    "kind": "product",
    "stage": "planned",
    "status": "Portfolio offering — scope to confirm",
    "color": "#8ce8d7",
    "goal": "Property discovery, listings and enquiry workflows.",
    "work": [],
    "next": "Confirm requirements and demonstration availability.",
    "partners": "Industry partners",
    "published": true,
    "sort_order": 32
  },
  {
    "slug": "hotel-qr",
    "name": "Hotel & Café QR Ordering",
    "category": "Hospitality",
    "summary": "QR menu and table ordering, operational dashboard and order management.",
    "kind": "product",
    "stage": "planned",
    "status": "Portfolio offering — scope to confirm",
    "color": "#8ce8d7",
    "goal": "QR menu and table ordering, operational dashboard and order management.",
    "work": [],
    "next": "Confirm requirements and demonstration availability.",
    "partners": "Industry partners",
    "published": true,
    "sort_order": 33
  },
  {
    "slug": "hospital-solutions",
    "name": "Hospital solutions",
    "category": "Healthcare",
    "summary": "HMS, patient education and privacy-conscious sensing research; clinical use requires separate validation.",
    "kind": "solution",
    "stage": "active",
    "status": "Solution area",
    "color": "#8ce8d7",
    "goal": "HMS, patient education and privacy-conscious sensing research; clinical use requires separate validation.",
    "work": [],
    "next": "Discuss site requirements and feasibility.",
    "partners": "Institutional and industrial partners",
    "published": true,
    "sort_order": 40
  },
  {
    "slug": "industrial-solutions",
    "name": "Industrial solutions",
    "category": "Industrial",
    "summary": "Custom operational software, process automation and exploratory monitoring solutions.",
    "kind": "solution",
    "stage": "active",
    "status": "Solution area",
    "color": "#8ce8d7",
    "goal": "Custom operational software, process automation and exploratory monitoring solutions.",
    "work": [],
    "next": "Discuss site requirements and feasibility.",
    "partners": "Institutional and industrial partners",
    "published": true,
    "sort_order": 41
  },
  {
    "slug": "research-collaboration",
    "name": "Research collaboration",
    "category": "Research",
    "summary": "Expressions of interest from researchers and domain experts.",
    "kind": "opportunity",
    "stage": "active",
    "status": "Expression of interest — not a job vacancy",
    "color": "#9ac5ff",
    "goal": "Expressions of interest from researchers and domain experts.",
    "work": [],
    "next": "Review fit and agree on scope.",
    "partners": "Individuals and institutions",
    "published": true,
    "sort_order": 50
  },
  {
    "slug": "engineering-collaboration",
    "name": "Engineering collaboration",
    "category": "Engineering",
    "summary": "Expressions of interest from AI, software, IoT and data engineers.",
    "kind": "opportunity",
    "stage": "active",
    "status": "Expression of interest — not a job vacancy",
    "color": "#9ac5ff",
    "goal": "Expressions of interest from AI, software, IoT and data engineers.",
    "work": [],
    "next": "Review fit and agree on scope.",
    "partners": "Individuals and institutions",
    "published": true,
    "sort_order": 51
  }
] as Entry[]
];
export function useCatalog(){
 const [entries,setEntries]=useState<Entry[]>(db||!previewAllowed?[]:previewEntries);
 const [loading,setLoading]=useState(!!db); const [error,setError]=useState(!db&&!previewAllowed?"Portfolio is not configured. Please contact ITCYBER through verified channels.":"");
 useEffect(()=>{if(!db)return;let alive=true;db.from("enterprise_catalog").select("*").eq("published",true).order("sort_order").order("name").then(({data,error})=>{if(!alive)return;setLoading(false);if(error){setError("Portfolio unavailable. Please try again.");return;}setEntries((data??[]) as Entry[]);});return()=>{alive=false}},[]);
 return {entries,loading,error};
}
export async function sendSubmission(payload:Record<string,unknown>){
 const r=await fetch("/api/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
 let result: {error?:string; reference?:string}={};try{result=await r.json()}catch{}
 if(!r.ok||!result.reference)throw new Error(result.error??"Submission service unavailable. Nothing has been confirmed.");
 return result.reference;
}
