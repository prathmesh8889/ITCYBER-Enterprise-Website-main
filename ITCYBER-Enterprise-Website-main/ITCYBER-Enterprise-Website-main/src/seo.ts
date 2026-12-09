import type { Entry } from "./cms";
const canonicalOrigin="https://www.itcyber.in";
const pages:Record<string,[string,string]> = {
 "/":["Research & Enterprise Engineering","ITCYBER Technologies develops applied AI, healthcare technology and enterprise software."],
 "/research":["Research and development","Explore ITCYBER research initiatives and their validation milestones."],
 "/projects":["Projects","Explore active, planned and completed ITCYBER projects."],
 "/products":["Products","Explore ITCYBER's software product portfolio and current development stages."],
 "/services":["Enterprise services","Applied AI, custom software engineering, web and mobile development, and automation."],
 "/industries":["Industry solutions","Explore ITCYBER's healthcare and industrial technology solution areas."],
 "/case-studies":["Case studies","Explore approved ITCYBER project case studies."],
 "/opportunities":["Collaboration opportunities","Explore research and engineering collaboration opportunities."],
 "/partnerships":["Partnerships","Discuss institutional and enterprise partnerships with ITCYBER."],
 "/about":["About ITCYBER","Learn about ITCYBER Technologies Private Limited and its engineering approach."],
 "/collaborate":["Collaborate","Discuss joint research, technical contributions and controlled pilot opportunities."],
 "/ideas":["Submit an idea","Share a non-confidential technology idea or research proposal for review."],
 "/contact":["Contact","Discuss enterprise technology requirements with ITCYBER Technologies."],
 "/careers":["Careers","Explore engineering and research collaboration opportunities."],
 "/privacy":["Privacy notice","Learn how ITCYBER handles enquiry and proposal information."],
};
export const isDetailPath=(p:string)=>/^\/research\/[a-z0-9-]+$/.test(p);
export function applySeo(path:string,entries:Entry[],pending:boolean){
 const normalized=path==="/work"?"/projects":path==="/solutions"?"/industries":path;
 const entry=isDetailPath(path)?entries.find(p=>p.slug===path.split("/")[2]&&p.published):undefined;
 const info=entry?[entry.name,entry.summary]:pages[normalized];
 const publicPage=!!info&&!path.startsWith("/admin")&&(!isDetailPath(path)||!!entry&&!pending);
 const official=["www.itcyber.in","itcyber.in"].includes(location.hostname);
 const title=(info?.[0]??(path.startsWith("/admin")?"Administration":"Page not found"))+" | ITCYBER Technologies";
 const description=info?.[1]??"ITCYBER Technologies Private Limited";
 function meta(name:string,value:string,property=false){
   const attr=property?"property":"name";
   let node=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
   if(!node){node=document.createElement("meta");node.setAttribute(attr,name);document.head.append(node);}node.content=value;
 }
 document.title=title;meta("description",description);meta("robots",official&&publicPage?"index, follow":"noindex, nofollow");
 meta("og:title",title,true);meta("og:description",description,true);meta("og:type","website",true);
 const existing=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
 if(publicPage){const url=canonicalOrigin+normalized;const link=existing??document.createElement("link");link.rel="canonical";link.href=url;if(!existing)document.head.append(link);meta("og:url",url,true);}
 else{existing?.remove();document.head.querySelector('meta[property="og:url"]')?.remove();}
}
