import pg from 'pg';
const {Pool}=pg;
export function makeDB(url){
 const pool=new Pool({connectionString:url,max:3});
 function prepare(sql){let i=0;const query=sql.replace(/\?/g,()=>'$'+(++i));
 function statement(args=[]){const execute=async(client=pool)=>{const r=await client.query(query,args);return {results:r.rows,meta:{changes:r.rowCount}}};return {bind:(...a)=>statement(a),execute,run:()=>execute(),all:()=>execute(),first:async()=> (await execute()).results[0]??null};}return statement();}
 return {prepare,async batch(stmts){const c=await pool.connect();try{await c.query('BEGIN');const out=[];for(const s of stmts)out.push(await s.execute(c));await c.query('COMMIT');return out;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}};
}
