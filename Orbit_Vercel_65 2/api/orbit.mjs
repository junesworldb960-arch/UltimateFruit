import backend from '../lib/backend.mjs';
import {makeDB} from '../lib/db.mjs';
const db=process.env.DATABASE_URL?makeDB(process.env.DATABASE_URL):undefined;
export default {async fetch(request){const u=new URL(request.url);if(u.pathname==='/api/orbit'){const path=u.searchParams.get('__orbit_path');if(!path)return new Response('Not found',{status:404});u.pathname='/api/'+path;u.searchParams.delete('__orbit_path');request=new Request(u,request);}return backend.fetch(request,{...process.env,NEXUS_DB:db});}};
