"use client";

import {useEffect} from "react";
import {usePathname} from "next/navigation";
import {API_BASE_URL} from "@/lib/api";

/** Touch feedback and scroll orientation without adding or splitting page content. */
export default function MobileInteractions(){
 const pathname=usePathname();
 useEffect(()=>{
  const root=document.querySelector<HTMLElement>(".club-public");
  if(!root)return;
  const phone=window.matchMedia("(max-width: 1023px), (hover: none) and (pointer: coarse)");
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const controller=new AbortController();
  let allowed=true;
  let intensity=1;
  let flags:Record<string,unknown>={};
  let dispose=()=>{};

  const configure=()=>{
   dispose();
   if(!phone.matches||reduced.matches||!allowed||!Element.prototype.animate)return;
   let live=true;
   const observed=new WeakSet<HTMLElement>();
   const cards=new WeakSet<HTMLElement>();
   const running=new Set<Animation>();
   const presses=new Map<HTMLElement,Animation>();
   const frame=(element:HTMLElement,keyframes:Keyframe[],duration:number,delay=0)=>{
    const animation=element.animate(keyframes,{duration,delay,easing:"cubic-bezier(.22,1,.36,1)",fill:"none"});
    running.add(animation);
    animation.finished.then(()=>{running.delete(animation);animation.cancel()},()=>running.delete(animation));
    return animation;
   };
   const excluded=(element:HTMLElement)=>!!element.closest('[role="dialog"],[aria-modal="true"],nav,[data-mobile-motion="off"]');
   const sectionAllowed=(element:HTMLElement)=>{
    if(pathname!=="/")return true;
    const rules=[["#services","servicesMotion"],["#membership","membershipMotion"],["#founder","founderMotion"],["#testimonials","testimonialsMotion"]];
    for(const [selector,setting] of rules)if(flags[setting]===false&&element.closest(selector))return false;
    return !element.matches("h1")||flags.heroMotion!==false;
   };
   const observer:IntersectionObserver|null=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{
    const visible=entries.filter(entry=>entry.isIntersecting);
    visible.forEach((entry,index)=>{
     const element=entry.target as HTMLElement;
     observer?.unobserve(element);
     if(!live||excluded(element)||!sectionAllowed(element))return;
     const style=getComputedStyle(element);
     if(style.display==="none"||style.visibility==="hidden"||Number(style.opacity)<.1)return;
     // Keep existing page timelines and sticky/pinned scenes in control of their elements.
     if(element.getAnimations().some(animation=>animation.playState==="running")||
       style.position==="sticky"||style.position==="fixed"||
       (style.translate!=="none"&&style.translate!=="0px"))return;
     const heading=/^H[123]$/.test(element.tagName);
     const opacity=Number(style.opacity);
     const from:Keyframe={translate:"0 "+((heading?9:12)*intensity)+"px"};
     const to:Keyframe={translate:"0 0"};
     if(opacity>=.98){from.opacity=heading ? 0.72 : 0.84;to.opacity=1}
     frame(element,[from,to],heading?420:360,Math.min(index,3)*45);
    });
   },{threshold:.12,rootMargin:"0px 0px -6% 0px"});

   const candidates='h1,h2,h3,article,a[class*="card"],a[class*="Card"],button[class*="card"],button[class*="Card"],div[class*="card"],div[class*="Card"],div[class*="tile"],div[class*="Tile"]';
   const observe=(element:HTMLElement)=>{
    if(observed.has(element)||excluded(element)||!element.matches(candidates))return;
    // A card body moves with its enclosing card rather than receiving another offset.
    if(!/^H[123]$/.test(element.tagName)){
     let parent=element.parentElement;
     while(parent && parent!==root){
      if(parent.tagName==="ARTICLE" || cards.has(parent))return;
      parent=parent.parentElement;
     }
     cards.add(element);
    }
    observed.add(element);
    observer?.observe(element);
   };
   const scan=(element:HTMLElement)=>{observe(element);element.querySelectorAll<HTMLElement>(candidates).forEach(observe)};
   const main=root.querySelector<HTMLElement>("main")||root;
   scan(main);
   const mutations=new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes)if(node instanceof HTMLElement)scan(node);
   });
   mutations.observe(main,{childList:true,subtree:true});

   const release=()=>{
    for(const [element,animation] of presses){
     animation.cancel();
     if(element.isConnected)frame(element,[{scale:".975"},{scale:"1"}],180);
    }
    presses.clear();
   };
   const down=(event:PointerEvent)=>{
    if(event.pointerType==="mouse"||!event.isPrimary||!(event.target instanceof Element))return;
    const element=event.target.closest<HTMLElement>('button,a[href],[role="button"]');
    if(!element||!root.contains(element)||excluded(element)||element.matches(":disabled,[aria-disabled=true]"))return;
    release();
    const animation=element.animate([{scale:"1"},{scale:".975"}],{duration:90,easing:"ease-out",fill:"forwards"});
    presses.set(element,animation);
   };
   root.addEventListener("pointerdown",down,{passive:true});
   window.addEventListener("pointerup",release,{passive:true});
   window.addEventListener("pointercancel",release,{passive:true});
   const visibility=()=>{if(document.hidden){for(const animation of running)animation.cancel();for(const animation of presses.values())animation.cancel();presses.clear()}};
   document.addEventListener("visibilitychange",visibility);
   dispose=()=>{
    live=false;observer?.disconnect();mutations.disconnect();
    root.removeEventListener("pointerdown",down);
    window.removeEventListener("pointerup",release);
    window.removeEventListener("pointercancel",release);
    document.removeEventListener("visibilitychange",visibility);
    for(const animation of running)animation.cancel();
    for(const animation of presses.values())animation.cancel();

   };
  };
  configure();
  phone.addEventListener("change",configure);
  reduced.addEventListener("change",configure);
  if(pathname==="/")fetch(API_BASE_URL+"/api/cms/global",{cache:"no-store",signal:controller.signal})
   .then(response=>response.ok?response.json():null)
   .then(data=>{
    if(controller.signal.aborted||!data?.sections?.motion_settings)return;
    flags=data.sections.motion_settings;
    allowed=flags.intensity!=="off";
    intensity=flags.intensity==="subtle" ? 0.7 : 1;
    configure();
   }).catch(()=>{});
  return()=>{
   controller.abort();dispose();
   phone.removeEventListener("change",configure);
   reduced.removeEventListener("change",configure);
  };
 },[pathname]);
 return null;
}
