import { apiUrl } from "./api";

export const channels = [
  ["Football", "turf", "/images/football.webp"],
  ["Box cricket", "turf", "/images/cricket ball.webp"],
  ["Volleyball", "turf", "/images/volley ball.webp"],
  ["Swimming", "pool", "/images/weekend-surge.jpg"],
  ["Co-working", "coworking", "/coworking/7-meeting.png"],
  ["Banquet", "banquet", "/banquet/02-occasions/birthday-hall.png"],
  ["Café", "cafe", "/uploads/cafe/favourites/01-cappuccino-croissant-2c47e8b1.png"],
] as const;
export const statuses = ["Announced", "Registration open", "Registration closed", "Postponed", "Cancelled"];
export type Notice = { id:string; channel:string; title:string; date:string; time:string; status:string; details:string };
export const endpoint = apiUrl("/api/cms/events/announcements");

export async function readBoard(request: typeof fetch = fetch): Promise<Notice[]> {
  const res = await request(endpoint, { cache:"no-store" });
  if (res.status === 404) {
    const body = await res.json();
    if (body.error === "CMS section not found") return [];
  }
  if (!res.ok) throw Error("Cannot load events");
  const {data} = await res.json();
  if (!Array.isArray(data?.items) || !data.items.every((item:Notice) =>
    item && channels.some(([name])=>name===item.channel) && statuses.includes(item.status) &&
    ["id","title","date","time","details"].every(key=>typeof item[key as keyof Notice] === "string")
  )) throw Error("Invalid event board");
  return data.items;
}
export function todayIST() {
  return new Date(Date.now()+330*60000).toISOString().slice(0,10);
}
export function schedule(n:Notice) {
  if (!n.date) return "Date to be announced";
  const day = new Date(n.date+"T00:00:00+05:30").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"});
  if (!n.time) return day;
  const [h,m]=n.time.split(":");
  return day+" · "+(+h%12||12)+":"+m+(+h>=12?" PM":" AM")+" IST";
}
