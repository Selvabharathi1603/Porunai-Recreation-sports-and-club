"use client";
import React,{useEffect,useState} from "react";
import {API_BASE_URL} from "@/lib/api";
import {staffFetch} from "../staffFetch";
import styles from "./WebsiteImages.module.css";
type Item={source:string;url:string;label:string;alt_text:string;enabled:boolean;usages:string[]};
const mediaUrl=(url:string)=>url.startsWith("/uploads/")?API_BASE_URL+url:url;
export default function WebsiteImages(){
 const [items,setItems]=useState<Item[]>([]),[search,setSearch]=useState(""),[group,setGroup]=useState("All"),[limit,setLimit]=useState(24),[editing,setEditing]=useState<Item|null>(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){const r=await staffFetch(API_BASE_URL+"/api/admin/managed-images");const j=await r.json();if(!r.ok)throw Error(j.error||"Images could not load");setItems(j.items)}
 useEffect(()=>{let live=true;staffFetch(API_BASE_URL+"/api/admin/managed-images").then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.error||"Images could not load");if(live)setItems(j.items)}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[]);
 async function save(item:Item){
 setBusy(true);setError("");setNotice("");
 try{const r=await staffFetch(API_BASE_URL+"/api/admin/managed-images",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(item)});const j=await r.json();if(!r.ok)throw Error(j.error||"Save failed");await load();setEditing(null);setNotice("Saved. Open pages refresh images within a minute, or when brought back into focus.");window.dispatchEvent(new Event("porunai-media-updated"));if(typeof BroadcastChannel!=="undefined"){const channel=new BroadcastChannel("porunai-media");channel.postMessage("updated");channel.close()}}
 catch(e){setError(e instanceof Error?e.message:"Could not save image")}finally{setBusy(false)}
 }
 async function upload(file:File){
 if(!editing)return;if(!/\.(png|jpe?g|webp|avif|svg)$/i.test(file.name)||file.size>20*1024*1024){setError("Choose an image up to 20 MB.");return}
 setBusy(true);setError("");
 try{const dataBase64=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error("Could not read the file"));reader.readAsDataURL(file)});
 const r=await staffFetch(API_BASE_URL+"/api/admin/upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({filename:file.name,dataBase64,sectionTag:"website-images",altText:editing.alt_text})});const j=await r.json();if(!r.ok||!j.url)throw Error(j.error||"Upload failed");setEditing({...editing,url:j.url,enabled:true});setNotice("Image uploaded. Save changes to publish it.");}
 catch(e){setError(e instanceof Error?e.message:"Upload failed")}finally{setBusy(false)}
 }
 const groups=["All","Homepage","Turf","Pool","Co-working","Banquet","Café","About","Book Now","Shared","Other"];
 function category(item:Item){const text=(item.usages.join(" ")+" "+item.source).toLowerCase();if(text.includes("/home/"))return "Homepage";if(text.includes("/layout/")||text.includes("logo"))return "Shared";if(text.includes("/turf/"))return "Turf";if(text.includes("/pool/"))return "Pool";if(text.includes("cowork"))return "Co-working";if(text.includes("banquet"))return "Banquet";if(text.includes("cafe"))return "Café";if(text.includes("/about/"))return "About";if(text.includes("book-now"))return "Book Now";return "Other"}
 const filtered=items.filter(item=>(group==="All"||category(item)===group)&&(item.label+" "+item.source+" "+item.usages.join(" ")).toLowerCase().includes(search.toLowerCase()));
 return <section className={styles.panel}><header><div><h2>Website Images</h2><p>Replace images across the website without editing code.</p></div><button disabled={busy} onClick={()=>{setError("");void load().catch(e=>setError(e.message))}}>Refresh</button></header>
 <p>Each entry controls a shared image. Its usage list shows the components referencing it. Page-specific CMS images can also be edited in their page editor. Removing an image hides its managed uses and keeps the file available in Media Library.</p>
 {error&&<p role="alert" className={styles.error}>{error}</p>}{notice&&<p role="status">{notice}</p>}
 <div className={styles.filters}><input aria-label="Search website images" placeholder="Find an image, section or filename" value={search} onChange={e=>{setSearch(e.target.value);setLimit(24)}}/><select aria-label="Filter page" value={group} onChange={e=>{setGroup(e.target.value);setLimit(24)}}>{groups.map(g=><option key={g}>{g}</option>)}</select><span>{filtered.length} images</span></div>
 {loading?<p>Loading images…</p>:<div className={styles.grid}>{filtered.slice(0,limit).map(item=><article key={item.source}>
 {/* eslint-disable-next-line @next/next/no-img-element */}
 <img src={mediaUrl(item.url)} alt={item.alt_text||item.label} loading="lazy" onError={e=>{e.currentTarget.style.opacity=".25";e.currentTarget.alt="File unavailable — replace this image"}}/>
 <div><small>{category(item)} · {item.enabled?"Visible":"Removed"}</small><h3>{item.label}</h3><p className={styles.path}>{item.source}</p><details><summary>Where it is used</summary>{item.usages.length?item.usages.map(u=><p className={styles.path} key={u}>{u}</p>):<p>Asset inventory. Page CMS may reference this file dynamically.</p>}</details><button onClick={()=>{setError("");setNotice("");setEditing({...item})}}>Edit image</button></div></article>)}</div>}
 {!loading&&!filtered.length&&<p>No matching images.</p>}{filtered.length>limit&&<button onClick={()=>setLimit(n=>n+24)}>Show more images</button>}
 {editing&&<div className={styles.overlay}><div role="dialog" aria-modal="true" aria-labelledby="image-dialog-title"><h3 id="image-dialog-title">{editing.label}</h3><p>Changes apply to every managed use of this source.</p>
 {/* eslint-disable-next-line @next/next/no-img-element */}
 <img className={styles.preview} src={mediaUrl(editing.url)} alt={editing.alt_text||editing.label}/>
 <label>Display label<input value={editing.label} onChange={e=>setEditing({...editing,label:e.target.value})} maxLength={200}/></label><label>Image description<input value={editing.alt_text} onChange={e=>setEditing({...editing,alt_text:e.target.value})} maxLength={500}/></label><label>Upload replacement<input type="file" accept=".png,.jpg,.jpeg,.webp,.avif,.svg" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value=""}}/></label>
 <label>Or image URL<input value={editing.url} onChange={e=>setEditing({...editing,url:e.target.value})}/></label>
 <label className={styles.check}><input type="checkbox" checked={editing.enabled} onChange={e=>setEditing({...editing,enabled:e.target.checked})}/>Show image</label>
 {error&&<p role="alert" className={styles.error}>{error}</p>}{notice&&<p role="status">{notice}</p>}
 <footer><button disabled={busy} onClick={()=>setEditing(null)}>Cancel</button><button disabled={busy} onClick={()=>setEditing({...editing,enabled:false})}>Remove from website</button><button disabled={busy||!editing.label.trim()} onClick={()=>void save(editing)}>{busy?"Working…":"Save changes"}</button></footer></div></div>}
 </section>;
}
