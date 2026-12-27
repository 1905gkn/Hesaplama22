import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {gzipSync} from 'node:zlib';
import {validateCatalogWrite} from './catalog-validation-v185.mjs';

const received=[];
let failCatalog=false;
const server=http.createServer(async(req,res)=>{
  let body='';for await(const chunk of req)body+=chunk;
  received.push({url:req.url,method:req.method,headers:req.headers,body});
  if(req.url==='/api/me'){
    const authenticated=req.headers.cookie==='rafex_session=test-only';
    res.writeHead(authenticated?200:401,{'content-type':'application/json'});
    res.end(JSON.stringify(authenticated?{user:{id:1}}:{error:'Oturum gerekli.'}));
    return;
  }
  if(req.url==='/api/b2b-types'||req.url==='/api/mekik2-types'){
    if(failCatalog&&req.url==='/api/mekik2-types'){res.writeHead(503);res.end('offline');return;}
    const types=req.url==='/api/b2b-types'?[{id:1,drawing:{b2b:{}}},{id:2,drawing:{plan:{mr:true}}}]:[{id:1,drawing:{rafexSystem:'konsol'}}];
    res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({types}));return;
  }
  res.writeHead(200,{'content-type':'application/json'});res.end('{"ok":true}');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try{
  const origin=`http://127.0.0.1:${server.address().port}`;
  const source=fs.readFileSync(new URL('../api/index.js',import.meta.url),'utf8')
    .replace("'../worker/dashboard.mjs'",JSON.stringify(new URL('../worker/dashboard.mjs',import.meta.url).href))
    .replace("'../scripts/customer-share-storage.mjs'",JSON.stringify(new URL('./customer-share-storage.mjs',import.meta.url).href))
    .replace("'../scripts/customer-bootstrap-v592.mjs'",JSON.stringify(new URL('./customer-bootstrap-v592.mjs',import.meta.url).href))
    .replace("'../scripts/customer-view-page.mjs'",JSON.stringify(new URL('./customer-view-page.mjs',import.meta.url).href))
    .replace("'../scripts/wire-gzip-v244.mjs'",JSON.stringify(new URL('./wire-gzip-v244.mjs',import.meta.url).href))
    .replace("'../scripts/exchange-rates-v326.mjs'",JSON.stringify(new URL('./exchange-rates-v326.mjs',import.meta.url).href))
    .replace("'../scripts/crm-api-v368.mjs'",JSON.stringify(new URL('./crm-api-v368.mjs',import.meta.url).href))
    .replace("'../scripts/crm-work-api.mjs'",JSON.stringify(new URL('./crm-work-api.mjs',import.meta.url).href))
    .replace("'../scripts/layout-agent-api-v188.mjs'",JSON.stringify(new URL('./layout-agent-api-v188.mjs',import.meta.url).href))
    .replace("import {validateCatalogWrite} from '../scripts/catalog-validation-v185.mjs';",validateCatalogWrite.toString())
    .replace('https://rafex-configurator.rafex-3908.chatgpt.site',origin);
  const proxy=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
  assert.equal((await proxy.fetch(new Request('https://example.test/not-a-rafex-route'))).status,404);
  assert.equal(received.length,0,'Unknown page requests must not reach the data backend');
  const realFetch=globalThis.fetch;
  const weatherSources=[];
  try {
    globalThis.fetch=async url=>{
      const host=new URL(url).hostname;
      weatherSources.push(host);
      if(host==='api.open-meteo.com')return new Response(null,{status:503});
      assert.equal(host,'api.met.no');
      return Response.json({properties:{timeseries:[{
        time:'2026-12-15T09:00:00Z',
        data:{instant:{details:{air_temperature:9,wind_speed:2}},next_1_hours:{summary:{symbol_code:'rain'}}}
      }]}});
    };
    const response=await proxy.fetch(new Request('https://example.test/api/weather'));
    assert.equal(response.status,200);
    assert.equal(response.headers.get('cache-control'),'public, max-age=0, s-maxage=300');
    const {weather}=await response.json();
    assert.equal(weather.location,'Gebze, Kocaeli');
    assert.equal(weather.windSpeed,7.2);
    assert.equal(weather.weatherCode,61);
    assert.equal(weather.temperature,9);
    assert.deepEqual(weatherSources.sort(),['api.met.no','api.open-meteo.com']);
    await proxy.fetch(new Request('https://example.test/api/weather'));
    assert.equal(weatherSources.length,2,'Repeated weather reads share the cached result');
  } finally { globalThis.fetch=realFetch; }
  for(const method of ['PATCH','POST','DELETE']){
    const body=JSON.stringify({allowedModules:['b2b']});
    const request=new Request('https://example.test/api/users/2',{method,body,headers:{
      'content-type':'application/json','transfer-encoding':'chunked','content-length':'999',
      'connection':'keep-alive, x-hop','x-hop':'remove','cookie':'rafex_session=test-only',
      'origin':'https://example.test'
    }});
    const response=await proxy.fetch(request);
    assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
    const sent=received.at(-1);
    assert.equal(sent.method,method);assert.equal(sent.body,body);
    assert.equal(sent.headers['x-hop'],undefined);assert.equal(sent.headers.origin,origin);
    assert.equal(sent.headers.cookie,'rafex_session=test-only');
    assert.notEqual(sent.headers['content-length'],'999');
  }
  console.log('PASS: PATCH, POST and DELETE reach upstream with intact JSON/session and valid transport headers.');
  for(const headers of [
    {origin:'https://different.test'},
    {referer:'https://different.test/'},
    {'sec-fetch-site':'cross-site'},
  ]){
    const before=received.length;
    const request=new Request('https://example.test/api/projects',{method:'POST',headers,body:'{}'});
    assert.equal((await proxy.fetch(request)).status,403);
    assert.equal(received.length,before);
  }
  const gzipHeaders={origin:'https://example.test','x-rafex-body-encoding':'gzip'};
  const compressed=gzipSync(JSON.stringify({drawing:{}}));
  const compressedRequest=(headers,body=compressed)=>new Request('https://example.test/api/b2b-types',{method:'POST',headers:{...gzipHeaders,...headers},body});
  const before=received.length;
  assert.equal((await proxy.fetch(compressedRequest({}))).status,401);
  assert.equal(received.length,before);
  assert.equal((await proxy.fetch(compressedRequest({cookie:'rafex_session=expired'}))).status,401);
  assert.deepEqual(received.slice(before).map(request=>request.url),['/api/me']);
  const session={cookie:'rafex_session=test-only'};
  assert.equal((await proxy.fetch(compressedRequest(session))).status,200);
  assert.deepEqual(JSON.parse(received.at(-1).body),{drawing:{}});
  const oversized=new Uint8Array(4*1024*1024+1);
  assert.equal((await proxy.fetch(compressedRequest(session,oversized))).status,413);
  assert.equal(received.at(-1).url,'/api/me','Oversized writes never reach storage');
  console.log('PASS: rejected untrusted browser origins and verified the session before accepting bounded gzip writes.');
  const products=await proxy.fetch(new Request('https://example.test/api/projects/by-number/1234/products',{headers:{cookie:'rafex_session=test-only'}}));
  assert.equal(products.status,200);assert.equal(received.at(-1).url,'/api/projects/by-number/1234/products');assert.equal(received.at(-1).method,'GET');assert.equal(received.at(-1).headers.cookie,'rafex_session=test-only');
  const revisionPath='/api/projects/42?serial=176&revision=3';
  const revision=await proxy.fetch(new Request('https://example.test'+revisionPath,{method:'PUT',body:JSON.stringify({projectName:'Test',payload:{layout:{},rackTypes:[]}}),headers:{'content-type':'application/json'}}));
  assert.equal(revision.status,200);
  assert.equal(received.at(-1).url,revisionPath);
  assert.equal(received.at(-1).method,'PUT');
  for(const [path,method,body]of [
    [revisionPath,'PUT',{payload:{rackTypes:[{id:1,system:'b2b'},{id:1,system:'b2b'}]}}],
    ['/api/drawing-projects/48/types','PUT',{revision:0,rackTypes:[{id:1,system:'b2b'},{id:1,system:'b2b'}]}],
    ['/api/projects','POST',{payload:{rackTypes:[{id:1,system:'b2b'},{id:'1',system:'b2b'}]}}],
    ['/api/drawing-projects/48/types','PUT',{rackTypes:[]}]
  ]){
    const before=received.length;
    assert.equal((await proxy.fetch(new Request('https://example.test'+path,{method,body:JSON.stringify(body),headers:{'content-type':'application/json'}}))).status,400);
    assert.equal(received.length,before,'Invalid catalogs never reach persistent storage');
  }
  const valid={revision:0,rackTypes:[{id:1,system:'b2b'},{id:1,system:'mr'}]};
  assert.equal((await proxy.fetch(new Request('https://example.test/api/drawing-projects/48/types',{method:'PUT',body:JSON.stringify(valid)}))).status,200);
  assert.deepEqual(JSON.parse(received.at(-1).body),valid);
  console.log('PASS: ambiguous catalogs rejected before upstream; cross-system keys and complete valid bodies preserved.');
  const catalog=await proxy.fetch(new Request('https://example.test/api/rack-types',{headers:{cookie:'rafex_session=test-only'}}));
  const data=await catalog.json();assert.deepEqual(data.types.map(e=>e.system),['b2b','mr','konsol']);
  assert.deepEqual(data.types.map(e=>e.__rafexApi),['/api/b2b-types','/api/b2b-types','/api/mekik2-types']);
  assert.equal(catalog.headers.get('cache-control'),'no-store');
  const crm=await proxy.fetch(new Request('https://example.test/api/crm/208'));assert.equal(crm.status,401,'CRM requires the existing portal session before ERP access');
  failCatalog=true;
  assert.equal((await proxy.fetch(new Request('https://example.test/api/rack-types'))).status,503,'Do not present a partial catalog as complete');
  console.log('PASS: unified catalog reads deployed save stores, preserves system/deletion routes and rejects partial failure.');
}finally{await new Promise(resolve=>server.close(resolve));}

