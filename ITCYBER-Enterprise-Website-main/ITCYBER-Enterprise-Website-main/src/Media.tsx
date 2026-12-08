import { useEffect,useState } from "react";
import { db,type MediaAsset } from "./cms";
const bucket="enterprise-media";
const types:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm"};
const isPath=(path:string)=>/^[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(path);
function useMediaUrl(asset:MediaAsset){
 const [url,setUrl]=useState("");const [failed,setFailed]=useState(false);
 useEffect(()=>{let active=true;setUrl("");setFailed(false);const client=db;if(!client||!isPath(asset.path)){setFailed(true);return;}const load=async()=>{try{const r=await client.storage.from(bucket).createSignedUrl(asset.path,3600);if(active){if(r.error||!r.data?.signedUrl){setFailed(true);setUrl("");}else{setUrl(r.data.signedUrl);setFailed(false);}}}catch{if(active){setFailed(true);setUrl("");}}};void load();const timer=window.setInterval(load,50*60*1000);return()=>{active=false;window.clearInterval(timer)}},[asset.path]);return {url,failed};
}
export function AssetView({asset,cover=false}:{asset:MediaAsset;cover?:boolean}){
 const {url,failed}=useMediaUrl(asset);
 if(failed)return <div className="media-placeholder" role="status">Media unavailable</div>;
 if(!url)return <div className="media-placeholder">Loading media…</div>;
 return asset.kind==="image"?<img className={cover?"media-cover":"media-image"} src={url} alt={asset.alt||"Project image"} loading="lazy" decoding="async"/>:<video className="media-video" controls playsInline preload="metadata" src={url} aria-label={asset.alt||"Project demonstration"}/>;
}
export function Gallery({media}:{media:MediaAsset[]}){
 if(!media.length)return null;
 return <section className="media-section"><h2>Photos & demonstrations</h2><div className="media-grid">{media.map(a=><figure key={a.path}><AssetView asset={a}/>{a.alt&&<figcaption>{a.alt}</figcaption>}</figure>)}</div></section>;
}
export function MediaEditor({media,onChange,onBusy,disabled=false}:{media:MediaAsset[];onChange:(assets:MediaAsset[])=>void;onBusy:(busy:boolean)=>void;disabled?:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function upload(files:File[]){
  const client=db;if(!client||busy||disabled)return;setError("");if(files.length+media.length>12){setError("Maximum 12 media files per record.");return;}
  for(const file of files){if(!types[file.type]||file.size===0||file.size>(file.type.startsWith("image/")?5:40)*1024*1024){setError("Use JPG, PNG, WebP (up to 5 MB) or MP4, WebM (up to 40 MB).");return;}}
  setBusy(true);onBusy(true);const added:MediaAsset[]=[];
  try{for(const file of files){const path=crypto.randomUUID()+"."+types[file.type];const {error}=await client.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false,cacheControl:"300"});if(error)throw new Error(error.message);added.push({path,kind:file.type.startsWith("image/")?"image":"video",alt:file.name.replace(/\.[^.]+$/,"").slice(0,180)});}}catch(e){setError(e instanceof Error?e.message:"Upload failed.");}finally{if(added.length)onChange([...media,...added]);setBusy(false);onBusy(false);}
 }
 function move(i:number,delta:number){const next=[...media];const j=i+delta;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];onChange(next)}
 const cover=media.find(a=>a.kind==="image")?.path;
 return <fieldset className="media-editor" disabled={disabled||busy}><legend>Photos & videos</legend><p>Upload up to 12 files. The first photo is the cover image. Save the record to apply changes. Only upload media approved for public release; never include patient data or confidential client material.</p><label className="media-upload">Choose photos or videos<input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";void upload(files)}}/></label><small>JPG, PNG, WebP: 5 MB each · MP4, WebM: 40 MB each</small>{busy&&<p role="status">Uploading files…</p>}{error&&<p role="alert">{error}</p>}<div className="media-grid">{media.map((a,i)=><div key={a.path} className="media-edit-card"><AssetView asset={a}/><label>Caption / alternative text<input maxLength={180} value={a.alt} onChange={e=>onChange(media.map(x=>x.path===a.path?{...x,alt:e.target.value}:x))}/></label>{a.path===cover&&<small>Cover photo</small>}<div className="media-actions"><button type="button" disabled={i===0} onClick={()=>move(i,-1)}>Move up</button><button type="button" disabled={i===media.length-1} onClick={()=>move(i,1)}>Move down</button><button type="button" onClick={()=>onChange(media.filter(x=>x.path!==a.path))}>Remove</button></div></div>)}</div><small>Removing a file detaches it when you save; unattached storage files require periodic administrator cleanup.</small></fieldset>;
}
