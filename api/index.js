import {customerShareStorage} from '../scripts/customer-share-storage.mjs';
import {customerBootstrap592} from '../scripts/customer-bootstrap-v592.mjs';
import {customerViewPage} from '../scripts/customer-view-page.mjs';
import {decodeRequest,encodeResponse} from '../scripts/wire-gzip-v244.mjs';
import {exchangeRatesResponse} from '../scripts/exchange-rates-v326.mjs';
import {weatherDashboard} from '../worker/dashboard.mjs';
import {validateCatalogWrite} from '../scripts/catalog-validation-v185.mjs';
import {crmLookup} from '../scripts/crm-api-v368.mjs';
import {crmWork} from '../scripts/crm-work-api.mjs';
import {layoutAgent} from '../scripts/layout-agent-api-v188.mjs';

const LEGACY_API_ORIGIN = "https://rafex-configurator.rafex-3908.chatgpt.site";

function validWriteSource(request) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return true;
  const expectedOrigin = new URL(request.url).origin;
  const origin = request.headers.get("origin");
  if (origin !== null) return origin === expectedOrigin;
  const referer = request.headers.get("referer");
  if (referer !== null) {
    try { return new URL(referer).origin === expectedOrigin; }
    catch { return false; }
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite === null || fetchSite === "same-origin";
}

function upstreamCookies(headers) {
  if (typeof headers.getSetCookie === "function") return headers.getSetCookie();
  const combined = headers.get("set-cookie");
  if (!combined) return [];
  return combined.split(/,(?=\s*[^;,\s]+=)/g);
}

function normalizedResponseHeaders(upstream) {
  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  const cacheControl = upstream.headers.get("cache-control");
  const location = upstream.headers.get("location");

  if (contentType) headers.set("content-type", contentType);
  if (cacheControl) headers.set("cache-control", cacheControl);
  if (location) headers.set("location", location);
  for(const key of ["content-disposition","x-content-type-options","content-security-policy"]){const value=upstream.headers.get(key);if(value)headers.set(key,value);}

  // Only the app session belongs on the Vercel host. Cloudflare cookies from
  // the legacy chatgpt.site origin have a different Domain and must not leak
  // through this reverse proxy.
  for (const cookie of upstreamCookies(upstream.headers)) {
    if (/^\s*rafex_session=/i.test(cookie)) {
      headers.append("set-cookie", cookie.trim());
    }
  }

  return headers;
}

async function proxyApi(request) {
  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, LEGACY_API_ORIGIN);
  const headers = new Headers(request.headers);
  // The incoming connection's framing cannot be forwarded to Node fetch.
  // In particular, Vercel supplies transfer-encoding for streamed PATCH bodies.
  const connectionHeaders = (headers.get("connection") || "").split(",");
  for (const name of [...connectionHeaders, "connection", "keep-alive",
    "proxy-authenticate", "proxy-authorization", "te", "trailer",
    "transfer-encoding", "upgrade", "content-length", "expect"]) {
    if (name.trim()) headers.delete(name.trim());
  }
  headers.set("host", target.host);
  headers.set("accept-encoding", "identity");

  // The legacy worker rejects state-changing requests when Origin does not
  // match its own origin. Requests arriving through Vercel naturally carry
  // the Vercel origin, so normalize browser security headers before proxying.
  if (headers.has("origin")) headers.set("origin", target.origin);
  if (headers.has("referer")) {
    try {
      const referer = new URL(headers.get("referer"));
      headers.set(
        "referer",
        new URL(referer.pathname + referer.search, LEGACY_API_ORIGIN).toString(),
      );
    } catch {
      headers.delete("referer");
    }
  }

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    redirect: "manual",
    duplex: request.body ? "half" : undefined,
  });

  // Node's fetch can transparently decode an upstream response while leaving
  // transport headers such as content-encoding/content-length behind. Passing
  // that Response through verbatim can make browsers reject an otherwise-200
  // API call as `TypeError: Failed to fetch`. Rebuild the small API response
  // body and forward only headers that are valid for the Vercel origin.
  const body = request.method === "HEAD" ? null : upstream.body;
  return new Response(body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: normalizedResponseHeaders(upstream),
  });
}

async function rackCatalog(request) {
  // Reads must use the same deployed stores as the existing save endpoints.
  const endpoints = ['/api/b2b-types', '/api/mekik2-types'];
  const responses = await Promise.all(endpoints.map(path => {
    const url = new URL(request.url); url.pathname = path; url.search = '';
    return proxyApi(new Request(url, {headers: request.headers}));
  }));
  const failed = responses.find(response => !response.ok);
  if (failed) return failed;
  const types = [];
  for (let i = 0; i < responses.length; i++) {
    const data = await responses[i].json();
    if (!Array.isArray(data.types)) return Response.json({error:'Kayıtlı raf listesi alınamadı.'},{status:502});
    for (const entry of data.types) {
      const drawing = entry.drawing || {};
      let system = String(entry.system || drawing.rafexSystem || drawing.systemType || '').toLowerCase();
      if (drawing.b2b?.mr || drawing.plan?.mr) system = 'mr';
      if (['konsol-kollu','cantilever'].includes(system)) system = 'konsol';
      if (['drive-in','drivein'].includes(system)) system = 'drive';
      if (!['b2b','mr','mekik2','drive','konsol'].includes(system)) system = i === 0 ? 'b2b' : 'mekik2';
      types.push({...entry,system,__rafexApi:endpoints[i]});
    }
  }
  return Response.json({types},{headers:{'cache-control':'no-store'}});
}


// Never expose previous-day or undated rates from the legacy backend.
function dailyRatesOnly(data, today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date())) {
  const raw = data.rates?.date;
  let date = typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  // Legacy ExchangeRate-API responses retain the provider's UTC calendar date.
  if (!date && typeof raw === 'string' && /^[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4}$/.test(raw)) {
    const parsed = new Date(raw + ' 00:00:00 GMT');
    if (Number.isFinite(parsed.getTime())) date = parsed.toISOString().slice(0, 10);
  }
  const valid = !data.stale && date === today && ['eurTry','usdTry','eurUsd'].every(key =>
    typeof data.rates?.[key] === 'number' && Number.isFinite(data.rates[key]) && data.rates[key] > 0);
  return {...data, rates: valid ? {...data.rates, date} : null};
}
async function dailyDashboard(request) {
  const response = await proxyApi(request);
  if (!response.ok) return response;
  const data = dailyRatesOnly(await response.json());
  return Response.json(data, {headers: {'cache-control': 'no-store'}});
}

const application = {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if(path==='/api/internal/approval-mail'){const {approvalMailRelay}=await import('../scripts/approval-mail-v451.mjs');return approvalMailRelay(request);}
    // Web Push subscription writes retain the browser origin check before proxy normalization.
    if((path==='/api/crm-work'||path==='/api/crm-work-state'||path.startsWith('/api/push/')||path.startsWith('/api/notifications')||path.startsWith('/api/engineering/')||/^\/api\/projects\/\d+\/viewers$/.test(path))&&request.method!=='GET'&&request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'Geçersiz istek.'},{status:403});
    if(path==='/api/push/dispatch'&&(!process.env.CRON_SECRET||request.headers.get('authorization')!=='Bearer '+process.env.CRON_SECRET))return Response.json({error:'Yetkisiz.'},{status:401});
    if(/^\/p\/[A-Za-z0-9_-]{16}$/.test(path))return customerViewPage(request,{proxyApi,version:process.env.VERCEL_GIT_COMMIT_SHA||'customer473'});
    if(request.method==='POST'&&/^\/api\/customer-view\/[A-Za-z0-9_-]+\/bootstrap$/.test(path))return customerBootstrap592(request,{proxyApi});
    if(path==='/api/customer-shares'||/^\/api\/customer-shares\/[a-f0-9]{48}\/images\/0$/.test(path))return customerShareStorage(request,{proxyApi});
    if(path==='/api/exchange-rates' && request.method==='GET') return exchangeRatesResponse();
    if(path==='/api/weather' && request.method==='GET') {
      const {weather}=await weatherDashboard();
      const fresh=weather&&!weather.cached;
      return Response.json({weather},{status:weather?200:503,headers:{'cache-control':fresh?'public, max-age=0, s-maxage=300':'no-store'}});
    }
    if(/^\/api\/crm\/[^/]+$/.test(path))return crmLookup(request,{proxyApi});
    if(path==='/api/crm-work-state')return Response.json({error:'Yetkisiz.'},{status:403});
    if(path==='/api/crm-work')return crmWork(request,{proxyApi});
    if(path==='/api/layout-agent') return layoutAgent(request,{proxyApi});
    if((request.method==='PUT'&&(/^\/api\/drawing-projects\/\d+\/types$/.test(path)||/^\/api\/projects\/\d+$/.test(path)))||(request.method==='POST'&&path==='/api/projects')){
      let body;try{body=await request.clone().json()}catch{return Response.json({error:'Kayıt verisi okunamadı; kayıt değiştirilmedi.'},{status:400});}
      const error=validateCatalogWrite(path,request.method,body);
      if(error)return Response.json({error},{status:400});
    }
    if (path === '/api/rack-types' && request.method === 'GET') return rackCatalog(request);
    if (path === '/api/dashboard' && request.method === 'GET') return dailyDashboard(request);
    if (path.startsWith("/api/")) return proxyApi(request);
    return new Response("Not found", {status:404});
  },
};

export default {async fetch(request){
 if(!new URL(request.url).pathname.startsWith('/api/'))return application.fetch(request);
 if(!validWriteSource(request))return Response.json({error:'Geçersiz istek.'},{status:403});
 const accepted=request.headers.get('x-rafex-accept-encoding')==='gzip';
 if(request.headers.get('x-rafex-body-encoding')==='gzip'){
  const headers=new Headers();
  const cookie=request.headers.get('cookie');
  if(!cookie||!/(?:^|;\s*)rafex_session=[^;\s]+/.test(cookie))return Response.json({error:'Oturum gerekli.'},{status:401});
  headers.set('cookie',cookie);
  try{
   const session=await proxyApi(new Request(new URL('/api/me',request.url),{headers}));
   if(session.status===401||session.status===403)return Response.json({error:'Oturum gerekli.'},{status:401});
   if(!session.ok)throw Error('Session check failed');
   if(!(await session.json()).user?.id)return Response.json({error:'Oturum gerekli.'},{status:401});
  }catch{return Response.json({error:'Oturum doğrulanamadı. Tekrar deneyin.'},{status:503});}
 }
 try{request=await decodeRequest(request);}catch(error){return Response.json({error:error.message},{status:error.status||400});}
 return encodeResponse(await application.fetch(request),accepted);
}};




