import {Router} from "express";
import {query} from "../db";
import inventory from "../config/managedImages.json";
import {requireStaffPermission} from "../middleware/staffAuth";
export const managedImagesRouter=Router();
let ready:Promise<unknown>|undefined;
export function ensureManagedImages(){return ready ||= (async()=>{
 await query("CREATE TABLE IF NOT EXISTS managed_images(source text PRIMARY KEY,label text NOT NULL,url text NOT NULL,alt_text text NOT NULL DEFAULT '',enabled boolean NOT NULL DEFAULT true,usages jsonb NOT NULL DEFAULT '[]',updated_at timestamptz NOT NULL DEFAULT now())");
 await query(`INSERT INTO managed_images(source,label,url,usages)
 SELECT source,label,source,usages FROM jsonb_to_recordset($1::jsonb) AS x(source text,label text,usages jsonb)
 ON CONFLICT(source) DO UPDATE SET usages=EXCLUDED.usages`,[JSON.stringify(inventory)]);
})().catch(e=>{ready=undefined;throw e})}
async function discoverCmsImages(){
 const discovered=new Map<string,{source:string;label:string;usages:string[]}>();
 function visit(value:unknown,location:string){
  if(typeof value==="string"&&/^(\/(?!\/)|https?:\/\/)/.test(value)&&/\.(png|jpe?g|webp|avif|gif|svg|ico)(?:[?#].*)?$/i.test(value)){
   let source;try{source=decodeURI(value)}catch{return}
   const item=discovered.get(source)||{source,label:source.split("/").pop()!.split("?")[0].slice(0,200),usages:[]};
   if(!item.usages.includes(location))item.usages.push(location);discovered.set(source,item);
  }else if(Array.isArray(value))value.forEach((v,i)=>visit(v,location+"."+i));
  else if(value&&typeof value==="object")Object.entries(value).forEach(([k,v])=>visit(v,location+"."+k));
 }
 const cms=await query("SELECT page_key,section_key,content_json FROM cms_sections");
 cms.rows.forEach(r=>visit(r.content_json,"CMS/"+r.page_key+"/"+r.section_key));
 const facilities=await query("SELECT facility_key,meta_json FROM facility_items");
 facilities.rows.forEach(r=>visit(r.meta_json,"CMS/"+r.facility_key+"/facilities"));
 for(const table of ["cafe_categories","cafe_items","cafe_favourites","cafe_gallery_items"]){
  const rows=await query("SELECT to_jsonb(t) AS data FROM "+table+" t").catch((error)=>{if(error.code==="42P01")return {rows:[]};throw error});
  rows.rows.forEach(r=>visit(r.data,"CMS/Café/"+table));
 }
 const avatars=await query("SELECT author_avatar_url FROM testimonials WHERE author_avatar_url IS NOT NULL");
 avatars.rows.forEach(r=>visit(r.author_avatar_url,"CMS/Homepage/testimonials"));
 if(discovered.size)await query(`INSERT INTO managed_images(source,label,url,usages)
 SELECT source,label,source,usages FROM jsonb_to_recordset($1::jsonb) AS x(source text,label text,usages jsonb)
 ON CONFLICT(source) DO UPDATE SET usages=(SELECT jsonb_agg(DISTINCT v) FROM jsonb_array_elements(managed_images.usages || EXCLUDED.usages) AS x(v))`,[JSON.stringify([...discovered.values()])]);
}
managedImagesRouter.get("/managed-images",async(_req,res,next)=>{try{
 await ensureManagedImages();const {rows}=await query("SELECT source,url,alt_text,enabled FROM managed_images ORDER BY source");
 res.set("Cache-Control","no-store");res.json({items:rows});
}catch(e){next(e)}});
managedImagesRouter.use("/admin/managed-images",requireStaffPermission("cms"));
managedImagesRouter.get("/admin/managed-images",async(_req,res,next)=>{try{
 await ensureManagedImages();await discoverCmsImages();const {rows}=await query("SELECT * FROM managed_images ORDER BY source");res.set("Cache-Control","private,no-store");res.json({items:rows});
}catch(e){next(e)}});
managedImagesRouter.patch("/admin/managed-images",async(req,res,next)=>{try{
 const {source,url,label,alt_text,enabled}=req.body||{};
 if(typeof source!=="string"||source.length>2048||typeof url!=="string"||url.length>2048||typeof label!=="string"||!label.trim()||label.length>200||typeof alt_text!=="string"||alt_text.length>500||typeof enabled!=="boolean"){
 res.status(400).json({error:"Enter an image, label and valid visibility setting."});return}
 if(!/^(\/(?!\/)|https:\/\/)/.test(url)||/[\\\x00-\x1f]/.test(url)||! /\.(png|jpe?g|webp|avif|gif|svg|ico)(?:[?#].*)?$/i.test(url)){res.status(400).json({error:"Choose an uploaded image or HTTPS image URL."});return}
 await ensureManagedImages();const r=await query("UPDATE managed_images SET url=$2,label=$3,alt_text=$4,enabled=$5,updated_at=now() WHERE source=$1 RETURNING *",[source,url,label.trim(),alt_text,enabled]);
 if(!r.rows.length){res.status(404).json({error:"Image not found."});return}res.json({item:r.rows[0]});
}catch(e){next(e)}});
