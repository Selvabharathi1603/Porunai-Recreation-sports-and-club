import assert from 'node:assert/strict';
import {poolWindowError} from '../src/services/poolHours';
import {pool} from '../src/db';
import express from 'express';
import {poolRouter} from '../src/routes/pool';
async function main(){
const schedule=(await pool.query("SELECT * FROM facility_schedules WHERE service_slug='pool'")).rows[0];assert.equal(schedule.open_hour,6);assert.equal(schedule.close_hour,18);
for(const [start,end,valid] of [['06:00','07:00',true],['17:00','18:00',true],['05:00','06:00',false],['17:30','18:30',false],['18:00','19:00',false]] as const)assert.equal(poolWindowError(schedule,start,end)===null,valid);
const app=express();app.use(express.json());app.use('/api',poolRouter);const server=app.listen(0);await new Promise<void>(r=>server.once('listening',r));try{const port=(server.address() as {port:number}).port;const response=await fetch(`http://127.0.0.1:${port}/api/pool/cms`);assert.equal(response.status,200);const cms=await response.json();assert.equal(cms.schedule.close_hour,18);assert.equal(/salt[- ]?water/i.test(JSON.stringify(cms.sections)),false);const headers={"x-admin-key":process.env.SUPER_ADMIN_KEY||"","Content-Type":"application/json"};
const admin=await fetch(`http://127.0.0.1:${port}/api/admin/pool/hours`,{headers});assert.equal(admin.status,200);assert.equal((await admin.json()).schedule.close_hour,18);
const invalid=await fetch(`http://127.0.0.1:${port}/api/admin/pool/hours`,{method:"PUT",headers,body:JSON.stringify({open_hour:18,close_hour:6})});assert.equal(invalid.status,400);
const saved=await fetch(`http://127.0.0.1:${port}/api/admin/pool/hours`,{method:"PUT",headers,body:JSON.stringify({open_hour:6,close_hour:18})});assert.equal(saved.status,200);assert.equal((await saved.json()).schedule.close_hour,18);
console.log('PASS: DB hours, first/last session boundaries, after-hours rejection, public CMS and authenticated admin read/save/validation');}finally{server.close();await pool.end();}}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
