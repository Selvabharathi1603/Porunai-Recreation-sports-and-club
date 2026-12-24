export const DEFAULT_POOL_HOURS={open_hour:6,close_hour:18,slot_duration_mins:60,peak_start_hour:17,peak_end_hour:18};
export function poolHoursLabel(schedule:{open_hour?:unknown;close_hour?:unknown}|null){
 const clock=(hour:number)=>String(hour%12||12).padStart(2,"0")+":00 "+(hour>=12?"PM":"AM");
 return clock(Number(schedule?.open_hour??6))+" – "+clock(Number(schedule?.close_hour??18));
}
export function poolWindowError(schedule:{open_hour?:unknown;close_hour?:unknown;slot_duration_mins?:unknown}|null,start:string,end?:string,duration?:number):string|null{
 const parse=(value:string)=>{if(!/^\d{2}:[0-5]\d(?::00)?$/.test(value))return NaN;return Number(value.slice(0,2))*60+Number(value.slice(3,5))};
 const from=parse(start),to=end?parse(end):from+Number(duration||schedule?.slot_duration_mins||60);
 if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from)return "Choose a valid swimming session.";
 if(duration&&end&&to-from!==duration)return "Swimming session duration does not match the selected time.";
 if(from<Number(schedule?.open_hour??6)*60||to>Number(schedule?.close_hour??18)*60)return "Swimming sessions must start and finish within "+poolHoursLabel(schedule)+".";
 return null;
}
export function cleanPoolWording(value:unknown):unknown{
 if(typeof value==="string"){
  if(/^(\/|https?:\/\/|data:|blob:)/i.test(value))return value;
  return value.replace(/\bsalt[- ]?water\s+pool\b/gi,m=>/^[A-Z]/.test(m)?"Swimming Pool":"swimming pool").replace(/\bsalt[- ]?water\b[ \t]*/gi,"").replace(/[ \t]{2,}/g," ");
 }
 if(Array.isArray(value))return value.map(cleanPoolWording);
 if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,cleanPoolWording(v)]));
 return value;
}
export function poolContentHours(value:unknown,schedule:{open_hour?:unknown;close_hour?:unknown}|null):unknown{
 if(Array.isArray(value))return value.map(v=>poolContentHours(v,schedule));
 if(value&&typeof value==="object"){
 const item=value as Record<string,unknown>;
 const result=Object.fromEntries(Object.entries(item).map(([key,v])=>[key,poolContentHours(v,schedule)]));
 if(item.id==="hours"&&"value" in item)result.value=poolHoursLabel(schedule);
 if("operatingHours" in item)result.operatingHours=poolHoursLabel(schedule);
 return result;
 }return value;
}
