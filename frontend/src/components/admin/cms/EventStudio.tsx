"use client";
import {useState,useEffect} from "react";
import {channels,statuses,endpoint,readBoard,todayIST,schedule,type Notice} from "@/lib/eventBoard";
import {staffFetch} from "../staffFetch";

const empty:Notice={id:"",channel:"Football",date:"",time:"",status:statuses[0],title:"",details:""};
const field="block mt-1 p-3 w-full rounded-xl bg-[#102b22] text-white border border-white/25";
export default function EventStudio(){
  const [items,setItems]=useState<Notice[]>([]);
  const [form,setForm]=useState(empty);
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("Loading announcements…");
  useEffect(()=>{
    let alive=true;
    readBoard(staffFetch).then(rows=>{
      if(alive){setItems(rows);setReady(true);setMessage("")}
    }).catch(()=>{if(alive)setMessage("Unable to load announcements. Refresh to retry.")});
    return ()=>{alive=false};
  },[]);
  async function publish(next:Notice[]){
    setBusy(true);setMessage("Saving…");
    try{
      const res=await staffFetch(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({content_json:{items:next},is_visible:true})});
      if(!res.ok) throw Error();
      setItems(next);setForm(empty);setMessage("Event board updated.");
    }catch{setMessage("Could not save. Your changes are still here. Try again.")}
    finally{setBusy(false)}
  }
  return <div className="space-y-5 p-3 text-white">
    <p>Publish an event or change its status. Leave the date blank until confirmed. Dated events leave the public board after midnight in India.</p>
    <form onSubmit={e=>{
      e.preventDefault();
      if(!form.title.trim()||!form.details.trim()){setMessage("Enter a title and event details.");return}
      const row={...form,id:form.id||crypto.randomUUID(),title:form.title.trim(),details:form.details.trim()};
      void publish([row,...items.filter(n=>n.id!==row.id)]);
    }}>
      <fieldset disabled={!ready||busy} className="grid gap-4 sm:grid-cols-2">
        <label>Service or sport<select className={field} value={form.channel} onChange={e=>setForm({...form,channel:e.target.value})}>{channels.map(([name])=><option key={name}>{name}</option>)}</select></label>
        <label>Status<select className={field} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
        <label className="sm:col-span-2">Event title<input className={field} required maxLength={70} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
        <label>Date<input className={field} type="date" min={todayIST()} value={form.date} onChange={e=>setForm({...form,date:e.target.value,time:e.target.value?form.time:""})}/></label>
        <label>Start time (IST)<input className={field} disabled={!form.date} type="time" value={form.time} onChange={e=>setForm({...form,time:e.target.value})}/></label>
        <label className="sm:col-span-2">Details, entry fee and how to participate<textarea required maxLength={2000} rows={5} className={field} value={form.details} onChange={e=>setForm({...form,details:e.target.value})}/></label>
        <button className="rounded-full bg-[#f5c724] text-black font-bold p-3">{form.id?"Publish changes":"Publish announcement"}</button>
        {form.id&&<button type="button" onClick={()=>setForm(empty)}>Cancel edit</button>}
      </fieldset>
    </form>
    <p role="status">{message}</p>
    {items.map(n=><div className="rounded-2xl bg-black/20 p-4 wrap-anywhere" key={n.id}>
      <strong>{n.title}</strong><p>{n.channel} · {schedule(n)} · {n.date&&n.date<todayIST()?"Archived":n.status}</p>
      <button disabled={busy} className="py-3 mr-6 text-yellow-300" onClick={e=>{setForm(n);e.currentTarget.closest("div")?.parentElement?.querySelector("form")?.scrollIntoView({block:"center"})}}>Edit</button>
      <button disabled={busy} onClick={()=>{if(confirm("Remove "+n.title+" from the event board?"))void publish(items.filter(item=>item.id!==n.id))}}>Remove</button>
    </div>)}
  </div>
}
