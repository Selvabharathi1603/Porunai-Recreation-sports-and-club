"use client";
import React,{createContext,useContext,useEffect,useState,useCallback,useRef} from "react";
import {motion} from "framer-motion";
import NextImage,{ImageProps} from "next/image";
import {API_BASE_URL} from "@/lib/api";
type Entry={source:string;url:string;alt_text:string;enabled:boolean};
const Context=createContext<Map<string,Entry>>(new Map());
function key(src:string){try{if(API_BASE_URL&&src.startsWith(API_BASE_URL+"/"))src=src.slice(API_BASE_URL.length);return decodeURI(src)}catch{return src}}
export function ManagedMediaProvider({children}:{children:React.ReactNode}){
 const snapshot=useRef("");
 const [entries,setEntries]=useState<Map<string,Entry>>(new Map());
 useEffect(()=>{let live=true;const controller=new AbortController();const refresh=()=>{if(document.hidden)return;fetch(API_BASE_URL+"/api/managed-images",{cache:"no-store",signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{if(live){const next=JSON.stringify(j.items);if(snapshot.current!==next){snapshot.current=next;setEntries(new Map(j.items.map((item:Entry)=>[key(item.source),item])))}}}).catch(()=>{});};refresh();window.addEventListener("focus",refresh);window.addEventListener("porunai-media-updated",refresh);const timer=window.setInterval(refresh,60000);const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("porunai-media"):null;if(channel)channel.onmessage=refresh;return()=>{live=false;controller.abort();window.clearInterval(timer);window.removeEventListener("focus",refresh);window.removeEventListener("porunai-media-updated",refresh);channel?.close()}},[]);
 return <Context.Provider value={entries}>{children}</Context.Provider>
}
export function useManagedMedia(){
 const entries=useContext(Context);
 return useCallback((src:string)=>{const entry=entries.get(key(src));const url=entry?(entry.enabled?entry.url:""):src;return {url:url.startsWith("/uploads/")?API_BASE_URL+url:url,alt:entry?.alt_text}},[entries]);
}
export function ManagedImage({src,alt,loading,decoding,...props}:React.ComponentProps<"img">){
 const resolve=useManagedMedia();const m=typeof src==="string"?resolve(src):{url:src,alt:undefined};if(!m.url)return null;
 // eslint-disable-next-line @next/next/no-img-element
 return <img {...props} src={m.url} alt={m.alt||alt||""} loading={loading||"lazy"} decoding={decoding||"async"}/>
}
export default function ManagedNextImage({src,alt,...props}:ImageProps & {ref?:React.Ref<HTMLImageElement>}){
 const resolve=useManagedMedia();const m=typeof src==="string"?resolve(src):{url:src,alt:undefined};if(!m.url)return null;
 return <NextImage {...props} src={m.url} alt={m.alt||alt} unoptimized/>
}
export function ManagedSvgImage({href,...props}:React.ComponentProps<"image">){
 const resolve=useManagedMedia();const m=href?resolve(href):null;if(!m?.url)return null;return <image {...props} href={m.url}/>;
}
export function ManagedSurface<T extends "div"|"section"|"span"|"article"|"aside"|"main"|"header">({as,style,...props}:React.ComponentProps<T>&{as:T}){
 const resolve=useManagedMedia();const next={...style} as Record<string,unknown>;
 for(const [name,value] of Object.entries(next))if(typeof value==="string"&&value.includes("url(")){
 next[name]=value.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/g,(full,quote,url)=>{if(url.startsWith("#")||url.startsWith("data:"))return full;const m=resolve(url.trim());return m.url?"url("+JSON.stringify(m.url)+")":"none"});
 }
 return React.createElement(as,{...props,style:next});
}

export function ManagedVideo({poster,...props}:React.ComponentProps<"video">){
 const resolve=useManagedMedia();return <video {...props} poster={poster?resolve(poster).url||undefined:undefined}/>;
}
export const ManagedMotionImage=motion.create(ManagedImage);
export const ManagedMotionVideo=motion.create(ManagedVideo);