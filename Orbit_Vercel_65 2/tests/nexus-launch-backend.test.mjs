import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
const file=await readFile(new URL('../lib/backend.mjs',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(file).toString('base64'));
const sqlite=new DatabaseSync(':memory:');sqlite.function('GREATEST',{varargs:true},(...args)=>Math.max(...args));
class Statement {
 constructor(sql,args=[]){this.sql=sql;this.args=args}
 bind(...args){return new Statement(this.sql,args)}
 async first(){return sqlite.prepare(this.sql).get(...this.args)||null}
 async all(){return {results:sqlite.prepare(this.sql).all(...this.args)}}
 async run(){return {meta:{changes:Number(sqlite.prepare(this.sql).run(...this.args).changes)}}}
}
const db={prepare:sql=>new Statement(sql),async batch(stmts){
 sqlite.exec('BEGIN');try{const items=[];for(const s of stmts)items.push(await s.run());sqlite.exec('COMMIT');return items}catch(e){sqlite.exec('ROLLBACK');throw e}
}};
const cfg=JSON.parse(await readFile(new URL('../public/google-config.json',import.meta.url),'utf8'));
const cid=cfg.googleClientId;
assert.match(cid,/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/);
const assets={fetch:async req=>new Response(JSON.stringify(cfg),{headers:{'Content-Type':'application/json'}})};
const env={NEXUS_DB:db,ASSETS:assets};
const origin='https://orbit.example.pages.dev';
const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',keys.publicKey),kid:'test-key',alg:'RS256'};
globalThis.fetch=async url=>{assert.equal(url,'https://www.googleapis.com/oauth2/v3/certs');return new Response(JSON.stringify({keys:[jwk]}),{headers:{'Cache-Control':'public, max-age=3600'}})};
const call=(path,{method='GET',body,cookie='',id,originHeader=origin,environment=env}={})=>worker.fetch(new Request(origin+'/api/nexus/'+path,{method,headers:{...(originHeader?{Origin:originHeader}:{}),...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...(id?{'X-Nexus-Account':id}:{}),'CF-Connecting-IP':'192.0.2.33'},body:body?JSON.stringify(body):undefined}),environment);
const asCookie=r=>r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
const part=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
async function jwt(nonce,claims={},tamper=false){
 const now=Math.floor(Date.now()/1000);
 const p={iss:'https://accounts.google.com',aud:cid,iat:now,exp:now+3600,nonce,email_verified:true,sub:'111111111111111111111',email:'alex@gmail.com',name:'Alex',...claims};
 const str=part({alg:'RS256',kid:'test-key'})+'.'+part(p);
 const signature=Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(str))).toString('base64url');
 return (tamper?part({alg:'RS256',kid:'test-key'})+'.'+part({...p,sub:'123123123'}):str)+'.'+signature;
}
async function config(environment=env){
 const r=await call('google/config',{environment});assert.equal(r.status,200);
 const data=await r.json();assert.equal(data.configured,true);assert.equal(data.build,'64-pages');assert.equal(data.clientId,cid);assert.match(data.nonce,/^[a-f0-9]{64}$/);return {nonce:data.nonce,cookie:asCookie(r)};
}
async function signin(claims={},oldCookie=''){
 const c=await config(),credential=await jwt(c.nonce,claims);
 const r=await call('google/login',{method:'POST',body:{credential},cookie:c.cookie+(oldCookie?'; '+oldCookie:'')});assert.equal(r.status,200,await r.clone().text());
 const d=await r.json();assert.equal(d.provider,'google');const cookie=asCookie(r).split('; ')[0];assert.match(cookie,/^__Host-nexus-session=[a-f0-9]{64}$/);
 assert.deepEqual((await (await call('status',{cookie})).json()).user,d);
 return {d,cookie}
}
let r=await call('google/config',{environment:{ASSETS:assets}});assert.equal((await r.json()).configured,false);
const pinned=await config({NEXUS_DB:db,GOOGLE_CLIENT_ID:'stale.apps.googleusercontent.com',ASSETS:{fetch(){throw Error('The owner ID must not depend on asset lookup')}}});
r=await call('google/health',{environment:{NEXUS_DB:db,GOOGLE_CLIENT_ID:'stale.apps.googleusercontent.com'}});let health=await r.json();assert.equal(health.configured,true);assert.equal(health.environmentIdMismatch,true);assert.equal(health.clientId,cid);assert.equal(health.build,'64-pages');
r=await call('google/config',{environment:{NEXUS_DB:{prepare(){throw Error('D1 unavailable')},batch(){throw Error('D1 unavailable')}}}});assert.equal((await r.json()).code,'D1_UNAVAILABLE');
r=await call('google/check',{method:'POST',body:{nonce:pinned.nonce},cookie:pinned.cookie});assert.equal(r.status,200);
r=await call('google/check',{method:'POST',body:{nonce:pinned.nonce}});assert.equal(r.status,401);assert.equal((await r.json()).code,'COOKIE_BLOCKED');
const tab1=await config(),tab2=await config();assert.notEqual(tab1.nonce,tab2.nonce);
const tabs=tab1.cookie+'; '+tab2.cookie;
for(const x of [tab1,tab2]){r=await call('google/login',{method:'POST',cookie:tabs,body:{nonce:x.nonce,credential:await jwt(x.nonce)}});assert.equal(r.status,200,await r.clone().text())}
r=await call('google/login',{method:'POST',cookie:tabs,body:{nonce:tab1.nonce,credential:await jwt(tab1.nonce)}});assert.equal(r.status,401);assert.equal((await r.json()).code,'CHALLENGE_USED');
r=await call('google/login',{method:'POST',cookie:tab2.cookie,body:{nonce:tab1.nonce,credential:await jwt(tab1.nonce)}});assert.equal(r.status,401);

await config({NEXUS_DB:db,GOOGLE_CLIENT_ID:cid,ASSETS:{fetch(){throw Error('Must use env first')}}});
const a=await signin();assert.equal(a.d.id,'google-111111111111111111111');assert.equal(a.d.email,'alex@gmail.com');
const b=await signin({sub:'222222222222222222222',email:'alex@example.net',name:'Alex'});assert.notEqual(a.d.id,b.d.id);
const d=await signin({sub:'333333333333333333333',email:'alex@gmail.com'});assert.notEqual(a.d.id,d.d.id);
const a2=await signin({email:'new-address@example.org',name:'Renamed Alex'},a.cookie);assert.equal(a2.d.id,a.d.id);assert.equal(a2.d.email,'new-address@example.org');assert.equal((await (await call('status',{cookie:a.cookie})).json()).user,null);
r=await call('scores',{method:'POST',cookie:a2.cookie,id:a2.d.id,body:{game:'four_run',points:200}});assert.equal(r.status,200);
r=await call('scores',{cookie:b.cookie,id:a2.d.id});assert.equal(r.status,401);
r=await call('scores',{cookie:b.cookie,id:b.d.id});assert.deepEqual((await r.json()).scores,{});
r=await call('scores',{cookie:a2.cookie,id:a2.d.id});assert.deepEqual((await r.json()).scores,{four_run:200});
r=await call('scores',{method:'POST',cookie:a2.cookie,id:a2.d.id,body:{game:'expedition_run',points:3200}});assert.equal(r.status,200);
r=await call('scores',{cookie:a2.cookie,id:a2.d.id});assert.equal((await r.json()).scores.expedition_run,3200);
r=await call('scores',{cookie:b.cookie,id:b.d.id});assert.equal((await r.json()).scores.expedition_run,undefined);
r=await call('scores',{method:'POST',cookie:a2.cookie,id:a2.d.id,body:{game:'frontier_run',points:4100}});assert.equal(r.status,200);
r=await call('scores',{cookie:a2.cookie,id:a2.d.id});assert.equal((await r.json()).scores.frontier_run,4100);
r=await call('scores',{cookie:b.cookie,id:b.d.id});assert.equal((await r.json()).scores.frontier_run,undefined);
for(const game of ['deadsignal_run','riftbound_run']){
 r=await call('scores',{method:'POST',cookie:a2.cookie,id:a2.d.id,body:{game,points:9123}});assert.equal(r.status,200);
 r=await call('scores',{cookie:a2.cookie,id:a2.d.id});assert.equal((await r.json()).scores[game],9123);
 r=await call('scores',{cookie:b.cookie,id:b.d.id});assert.equal((await r.json()).scores[game],undefined);
}

const snap={version:1,favorites:['four','four','invalid','dead-signal'],counts:{four:3,unknown:999},history:[{id:'four',t:Date.now()},{id:'bad',t:0}],days:{'2026-12-22':['four','invalid']},notes:'MUST NOT STORE',password:'MUST NOT STORE'};
let lib=await call('library',{cookie:a2.cookie,id:a2.d.id});assert.equal(lib.status,200);assert.equal((await lib.json()).snapshot,null);
lib=await call('library',{cookie:a2.cookie,id:a2.d.id,method:'POST',body:{snapshot:snap,revision:0}});assert.equal(lib.status,200,await lib.clone().text());
lib=await call('library',{cookie:a2.cookie,id:a2.d.id});let saved=await lib.json();assert.deepEqual(saved.snapshot.favorites,['four','dead-signal']);assert.equal(saved.snapshot.counts.four,3);assert.equal(saved.snapshot.notes,undefined);assert.equal(saved.snapshot.password,undefined);assert.equal(saved.snapshot.history.length,1);assert.equal(saved.revision,1);
lib=await call('library',{cookie:b.cookie,id:b.d.id});assert.equal((await lib.json()).snapshot,null);
lib=await call('library',{cookie:b.cookie,id:a2.d.id});assert.equal(lib.status,401);
lib=await call('library',{cookie:a2.cookie,id:a2.d.id,method:'POST',body:{snapshot:snap,revision:0}});assert.equal(lib.status,409);
lib=await call('library',{cookie:a2.cookie,id:a2.d.id,method:'POST',body:{snapshot:snap,revision:1}});assert.equal(lib.status,200);
lib=await call('library',{cookie:a2.cookie,id:a2.d.id,method:'DELETE',body:{revision:1}});assert.equal(lib.status,409);
lib=await call('library',{cookie:a2.cookie,id:a2.d.id,method:'DELETE',body:{revision:2}});assert.equal(lib.status,200);
lib=await call('library',{cookie:a2.cookie,id:a2.d.id});assert.equal((await lib.json()).snapshot,null);
lib=await call('library',{cookie:a2.cookie,id:a2.d.id,method:'POST',body:{snapshot:snap,revision:0},originHeader:'https://evil.example'});assert.equal(lib.status,403);
console.log('PASS: private library backup, account isolation, input allowlist, revision conflicts, deletion and cross-origin rejection.');
r=await call('password',{method:'POST',cookie:a2.cookie,id:a2.d.id,body:{current:'anything',next:'another-password'}});assert.equal(r.status,403);
const c=await config();
for(const [claims,tamper] of [[{aud:'wrong.apps.googleusercontent.com'},false],[{iss:'https://evil.test'},false],[{exp:Math.floor(Date.now()/1000)-1},false],[{nonce:'wrong'},false],[{},true],[{sub:'foo/../bar'},false]]){
 r=await call('google/login',{method:'POST',cookie:c.cookie,body:{credential:await jwt(c.nonce,claims,tamper)}});assert.equal(r.status,401,await r.clone().text());
}
r=await call('google/login',{method:'POST',body:{credential:await jwt(c.nonce)}});assert.equal(r.status,401);
r=await call('google/login',{method:'POST',cookie:c.cookie,originHeader:'https://evil.test',body:{credential:await jwt(c.nonce)}});assert.equal(r.status,403);
r=await call('logout',{method:'POST',cookie:a2.cookie,body:{}});assert.equal(r.status,200);assert.equal((await (await call('status',{cookie:a2.cookie})).json()).user,null);
r=await call('register',{method:'POST',body:{username:'legacyuser',password:'legacy-password-123'}});assert.equal(r.status,200,await r.clone().text());const pw=await r.json();assert.match(pw.id,/^cloud-/);
r=await call('login',{method:'POST',body:{username:'legacyuser',password:'legacy-password-123'}});assert.equal(r.status,200);assert.equal((await r.json()).id,pw.id);
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM google_accounts').get().n,3);
console.log('PASS: pinned owner ID even without assets, stale env override ignored, D1 health and failure, missing/blocked cookie, simultaneous tabs, one-time challenge, missing setup, Gmail/custom domain, distinct Google subjects, email changes, session rotation, score isolation, forged/expired/wrong audience/issuer/nonce rejection, password restrictions, cross-origin rejection, logout, original password accounts.');

const htmlAsset=await worker.fetch(new Request(origin+'/'),{ASSETS:{fetch:async()=>new Response('<html>new</html>',{headers:{'Content-Type':'text/html'}})}});assert.match(htmlAsset.headers.get('Cache-Control'),/no-cache/);assert.equal(htmlAsset.headers.get('Cross-Origin-Opener-Policy'),'same-origin-allow-popups');
const swAsset=await worker.fetch(new Request(origin+'/sw.js'),{ASSETS:{fetch:async()=>new Response('worker',{headers:{'Content-Type':'application/javascript'}})}});assert.match(swAsset.headers.get('Cache-Control'),/no-cache/);assert.equal(swAsset.headers.get('Service-Worker-Allowed'),'/');

// Owner settings are public only after a verified owner has published them.
let pub=await call('portal');assert.equal(pub.status,200);assert.deepEqual(await pub.json(),{featured:'drift',announcement:'',revision:0,updated:null,available:true});
assert.equal((await call('portal',{environment:{ASSETS:assets}})).status,200);
assert.equal((await call('owner/dashboard')).status,401);
assert.equal((await call('owner/dashboard',{cookie:b.cookie,id:b.d.id})).status,403);
assert.deepEqual(await (await call('owner/access',{cookie:b.cookie,id:b.d.id})).json(),{owner:false});
const unverified=await signin({sub:'444444444444444444444',email:'junesworldb960@gmail.com',email_verified:false});
assert.equal(unverified.d.email,'');assert.equal((await call('owner/dashboard',{cookie:unverified.cookie,id:unverified.d.id})).status,403);
const owner=await signin({sub:'555555555555555555555',email:'junesworldb960@gmail.com',email_verified:true,name:'Nexus Owner'});
assert.deepEqual(await (await call('owner/access',{cookie:owner.cookie,id:owner.d.id})).json(),{owner:true});
assert.equal((await call('owner/dashboard',{cookie:b.cookie,id:owner.d.id})).status,401);
let panel=await call('owner/dashboard',{cookie:owner.cookie,id:owner.d.id});assert.equal(panel.status,200);const dashboard=await panel.json();assert.equal(dashboard.portal.revision,0);assert.equal(typeof dashboard.stats.accounts,'number');assert.equal(typeof dashboard.stats.scoreRecords,'number');
const settings={featured:'christmas',announcement:'Happy holidays from Nexus!',revision:0};
const publish=(body,extra={})=>call('owner/dashboard',{method:'POST',body,cookie:owner.cookie,id:owner.d.id,...extra});
assert.equal((await publish(settings,{cookie:b.cookie,id:b.d.id})).status,403);
assert.equal((await publish(settings,{originHeader:'https://evil.example'})).status,403);
assert.equal((await publish(settings,{originHeader:''})).status,403);
assert.equal((await publish({...settings,featured:'https://evil.example'})).status,400);
assert.equal((await publish({...settings,announcement:'x'.repeat(181)})).status,400);
assert.equal((await publish(settings)).status,200);
assert.equal((await publish(settings)).status,409);
const live=await (await call('portal')).json();assert.equal(live.announcement,settings.announcement);assert.equal(live.featured,'christmas');assert.equal(live.revision,1);assert.equal(live.stats,undefined);
assert.equal((await publish({featured:'drift',announcement:'',revision:1})).status,200);
assert.equal((await (await call('portal')).json()).announcement,'');
assert.equal((await call('owner/dashboard',{cookie:owner.cookie,id:owner.d.id,method:'DELETE'})).status,405);
console.log('PASS: owner authorization, unverified email and spoof protection, public read, input validation, same-origin publishing and revision conflict.');
// New quest season: challenge answers are never returned; wrong/replayed or cross-account claims cannot inflate totals.
const qo=(route,body,cookie=owner.cookie,id=owner.d.id)=>call('quest/'+route,{cookie,id,method:body?'POST':'GET',body});
let q=await qo('status');assert.equal(q.status,200);assert.equal((await q.json()).completed,0);
assert.equal((await call('quest/status')).status,401);
let roll=await qo('roll',{difficulty:'hard'});assert.equal(roll.status,200,await roll.clone().text());
let qd=await roll.json();assert.ok(qd.challenge.id);assert.ok(qd.challenge.question);assert.equal(qd.challenge.answer,undefined);
const actual=sqlite.prepare('SELECT answer FROM nexus_quest_v2 WHERE user_id=?').get(owner.d.id).answer;
let rejected=await qo('answer',{id:qd.challenge.id,answer:String(BigInt(actual)+1n)});assert.equal((await rejected.json()).correct,false);
let cross=await qo('answer',{id:qd.challenge.id,answer:actual},b.cookie,b.d.id);assert.equal((await cross.json()).completed,0);
let solved=await qo('answer',{id:qd.challenge.id,answer:actual});let solvedData=await solved.json();assert.equal(solvedData.correct,true);assert.equal(solvedData.completed,1);
let replay=await qo('answer',{id:qd.challenge.id,answer:actual});assert.equal((await replay.json()).completed,1);
let count=await qo('status');assert.equal((await count.json()).completed,1);
let ownerStats=await call('owner/dashboard',{cookie:owner.cookie,id:owner.d.id});assert.equal((await ownerStats.json()).stats.verifiedQuests,1);
console.log('PASS: server quest verification, season reset, wrong answer rejection, replay prevention, cross-account isolation, private owner statistics.');
for(const route of ['owner/settings','owner/stats']){
 assert.equal((await call(route)).status,401);
 assert.equal((await call(route,{cookie:b.cookie,id:b.d.id})).status,403);
 assert.equal((await call(route,{cookie:unverified.cookie,id:unverified.d.id})).status,403);
 assert.equal((await call(route,{cookie:b.cookie,id:owner.d.id})).status,401);
 assert.equal((await call(route,{cookie:owner.cookie,id:owner.d.id,method:'POST',body:{}})).status,405);
}
const fast=await (await call('owner/settings',{cookie:owner.cookie,id:owner.d.id})).json();
assert.equal(fast.portal.revision,2);assert.equal(fast.stats,undefined);
const metrics=await (await call('owner/stats',{cookie:owner.cookie,id:owner.d.id})).json();
assert.equal(metrics.portal,undefined);assert.equal(metrics.stats.verifiedQuests,1);
assert.equal(metrics.stats.questPlayers,1);assert.ok(metrics.stats.newAccounts7d>0);assert.ok(metrics.stats.scoredEvents>0);
assert.equal(metrics.stats.accounts,metrics.stats.newAccounts30d);
console.log('PASS: independent settings and analytics, 10 aggregate metrics, no privilege bypass.');
