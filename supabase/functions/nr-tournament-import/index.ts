const origins = new Set(["https://t9a.tmt-pairing.com", "https://f2rs57.github.io"]);
const base = Deno.env.get("SUPABASE_URL");
const apiKey = Deno.env.get("SUPABASE_ANON_KEY");

Deno.serve(async (request) => {
 const origin = request.headers.get("Origin") ?? "";
 const headers = {
  "Access-Control-Allow-Origin": origins.has(origin) ? origin : "null",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Cache-Control": "no-store",
  Vary: "Origin",
 };
 const send = (body: unknown, status = 200) => Response.json(body, { status, headers });
 if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
 if (request.method !== "POST") return send({ code: "method_not_allowed" }, 405);
 const authorization = request.headers.get("Authorization");
 if (!base || !apiKey || !authorization?.startsWith("Bearer ")) return send({ code: "admin_required" }, 401);
 try {
  const role = await fetch(base + "/rest/v1/rpc/t9a_is_admin", {
   method: "POST",
   headers: { authorization, apikey: apiKey, "Content-Type": "application/json" },
   body: "{}",
   signal: AbortSignal.timeout(7000),
  });
  if (!role.ok || await role.json() !== true) return send({ code: "admin_required" }, 403);

  const params = await request.json().catch(() => null);
  const login = Deno.env.get("NR_API_LOGIN"), password = Deno.env.get("NR_API_PASSWORD");
  if (!login || !password) return send({ code: "nr_not_configured" }, 503);
  async function nr(path: string, body: Record<string, unknown> = {}) {
   const response = await fetch("https://www.newrecruit.eu/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "NR-Login": login!, "NR-Password": password! },
    body: JSON.stringify(body), redirect: "error", signal: AbortSignal.timeout(8000),
   });
   const result = await response.json().catch(() => null);
   if (!response.ok || result?.error || result?.message || !result) throw new Error("nr_unavailable");
   return result;
  }

  if (params?.action === "list") {
   const { year = null, month = null, today, status, country = "", page = 1 } = params;
   const date = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
    Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x;
   if (!date(today) || (year!==null&&(!Number.isInteger(year)||year<1900||year>2099)) ||
    (month!==null&&(!Number.isInteger(month)||month<1||month>12)) ||
    !["upcoming","ongoing","past"].includes(status) || typeof country !== "string" || country.length>80 ||
    !Number.isSafeInteger(page) || page<1) return send({ code: "invalid_filters" },400);
   const fromMonth=month??1,toMonth=month??12;
   const two=(n:number)=>String(n).padStart(2,"0");
   const dayCount=year===null?31:new Date(Date.UTC(year,toMonth,0)).getUTCDate();
   const start=year===null?(status==="upcoming"?today:"1900-01-01"):year+"-"+two(fromMonth)+"-01";
   const end=year===null?(status==="past"?today:"2099-12-31"):year+"-"+two(toMonth)+"-"+two(dayCount);

   const configured = Deno.env.get("NR_GAME_SYSTEM_IDS") ?? Deno.env.get("NR_GAME_SYSTEM_ID");
   const catalog = configured ? null : await nr("systems");
   const ids: number[] = configured ? configured.split(",").map(Number) :
    (Array.isArray(catalog) ? catalog.filter((system: { name?: unknown }) => typeof system.name === "string" &&
     /(?:\b9th age\b|\bninth age\b|\bt9a\b|neuvi[eè]me [âa]ge)/i.test(system.name)).map((system: {id:number})=>system.id) : []);
   const systems = [...new Set(ids.filter(id=>Number.isSafeInteger(id)&&id>0))];
   if (!systems.length) return send({code:"nr_not_configured"},503);

   type Tournament = {_id?: string; name?: string; start?: string; end?: string; country?: unknown;
    country_code?: unknown; countryCode?: unknown; location?: {country?: unknown;countryCode?: unknown}};
   const countryOf=(event:Tournament)=>{
    const value=[event.country_code,event.countryCode,event.country,event.location?.countryCode,event.location?.country]
     .find(v=>typeof v==="string"&&v.trim());
    if(typeof value!=="string")return null;
    const label=value.trim().slice(0,80);
    return /^[a-z]{2}$/i.test(label)?label.toUpperCase():label;
   };
   const maxPages=8, pageSize=50;
   async function loadSystem(id:number){
    const query=(page:number)=>nr("tournaments",{start,end,id_game_system:id,page});
    const first=await query(1);
    if(!Array.isArray(first.tournaments))throw new Error("nr_unavailable");
    const count=Number.isSafeInteger(first.total)?Math.ceil(first.total/pageSize):null;
    const pages=[first];
    if(count!==null){
     pages.push(...await Promise.all(Array.from({length:Math.max(0,Math.min(count,maxPages)-1)},(_,i)=>query(i+2))));
    }else{
     while(pages.length<maxPages&&pages.at(-1)?.tournaments?.length===pageSize)pages.push(await query(pages.length+1));
    }
    if(pages.some(p=>!Array.isArray(p.tournaments)))throw new Error("nr_unavailable");
    return {events:pages.flatMap(p=>p.tournaments as Tournament[]),
     partial:count!==null?count>maxPages:pages.length===maxPages&&pages.at(-1)?.tournaments.length===pageSize};
   }
   const catalogs=await Promise.all(systems.map(loadSystem));
   const candidates=new Map<string,{id:string;name:string;start:string;country:string|null}>();
   for(const event of catalogs.flatMap(c=>c.events)){
    const first=event.start?.slice(0,10),last=event.end?.slice(0,10)||first;
    if(typeof event._id!=="string"||typeof event.name!=="string"||!first||!last||!date(first)||!date(last))continue;
    const phase=last<today?"past":first>today?"upcoming":"ongoing";
    if(phase===status&&(year===null||Number(first.slice(0,4))===year)&&
     (month===null||Number(first.slice(5,7))===month))candidates.set(event._id,{id:event._id,name:event.name,start:first,country:countryOf(event)});
   }
   const events=[...candidates.values()];
   const countries=[...new Set(events.flatMap(e=>e.country?[e.country]:[]))];
   const tournaments=events.filter(e=>!country||(country==="unknown"?e.country===null:e.country===country))
    .sort((a,b)=>(status==="past"?b.start.localeCompare(a.start):a.start.localeCompare(b.start))||a.name.localeCompare(b.name));
   return send({tournaments:tournaments.slice((page-1)*pageSize,page*pageSize),total:tournaments.length,countries,partial:catalogs.some(c=>c.partial)});
  }

  if(params?.action!=="detail"||typeof params.id!=="string"||!/^[-\w]{1,100}$/.test(params.id)){
   return send({code:"invalid_request"},400);
  }
  const result=await nr("tournament",{id:params.id});
  if (typeof result.name !== "string" || !Array.isArray(result.teams)) return send({ code: "nr_unavailable" }, 502);
  type NrList = string | { exported_list?: unknown };
  type NrPlayer = { name?: unknown; lists?: NrList[] };
  type NrTeam = { name?: unknown; players?: NrPlayer[] };
  return send({ name: result.name, teams: result.teams.map((team: NrTeam) => ({
   name: typeof team?.name === "string" ? team.name : "",
   players: Array.isArray(team?.players) ? team.players.map((player) => ({
    name: typeof player?.name === "string" ? player.name : "",
    lists: Array.isArray(player?.lists) ? player.lists.map((list) =>
     typeof list === "string" ? list : typeof list?.exported_list === "string" ? list.exported_list : null).filter(Boolean) : [],
   })) : [],
  })) });
 } catch {
  return send({ code: "nr_unavailable" }, 502);
 }
});
