import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRepository,visibleItems} from '../src/repository.mjs';
const memory=()=>{const values=new Map();return {getItem:async k=>values.get(k)||null,setItem:async(k,v)=>values.set(k,v)};};
const item=()=>({id:randomUUID(),name:'Milk',quantity:2,unit:'팩',place:'냉장',date:'2020-01-01',verified:true});
const setup=async()=>{const storage=memory(),repo=createRepository({storage,newId:randomUUID});await repo.load();const data=await repo.save(item());await repo.remove(data.id);return {storage,repo,data};};
test('completed items survive restart and restore exact original data including past dates',async()=>{
 const {storage,data}=await setup(),repo=createRepository({storage,newId:randomUUID});await repo.load();const r=repo.getSnapshot().records[0];assert.equal(r.deleted,true);
 await repo.restoreDeleted(r.id,r.mutationId);assert.deepEqual(visibleItems(repo.getSnapshot().records),[data]);assert.ok(repo.getSnapshot().records[0].dirty);
 const again=createRepository({storage,newId:randomUUID});await again.load();assert.deepEqual(visibleItems(again.getSnapshot().records),[data]);
});
test('double restore succeeds only once and a stale removal cannot remove restored stock',async()=>{
 const {repo,data}=await setup(),r=repo.getSnapshot().records[0];
 const results=await Promise.allSettled([repo.restoreDeleted(r.id,r.mutationId),repo.restoreDeleted(r.id,r.mutationId)]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 const before=JSON.stringify(repo.getSnapshot());await assert.rejects(repo.remove(data.id,r.mutationId));assert.equal(JSON.stringify(repo.getSnapshot()),before);
});
test('restoration rejects missing, stale or conflicting records without mutation',async()=>{
 const {repo,data}=await setup(),r=repo.getSnapshot().records[0];
 await assert.rejects(repo.restoreDeleted(randomUUID(),r.mutationId));await assert.rejects(repo.restoreDeleted(r.id,randomUUID()));
 await repo.sync(async()=>({records:[{id:r.id,data,version:5,mutation_id:randomUUID(),deleted:false}],applied:[],conflicts:[{id:r.id}]}));
 const before=JSON.stringify(repo.getSnapshot());await assert.rejects(repo.restoreDeleted(r.id,r.mutationId));await assert.rejects(repo.remove(r.id));assert.equal(JSON.stringify(repo.getSnapshot()),before);
});
test('restore keeps completed record intact at capacity or on storage failure',async()=>{
 const {repo,storage}=await setup(),r=repo.getSnapshot().records[0];
 storage.setItem=async()=>{throw Error('disk full');};const before=JSON.stringify(repo.getSnapshot());await assert.rejects(repo.restoreDeleted(r.id,r.mutationId),/disk full/);assert.equal(JSON.stringify(repo.getSnapshot()),before);
 const other=await setup(),deleted=other.repo.getSnapshot().records[0];for(let i=0;i<100;i++)await other.repo.save(item());await assert.rejects(other.repo.restoreDeleted(deleted.id,deleted.mutationId),/100/);assert.equal(visibleItems(other.repo.getSnapshot().records).length,100);assert.equal(other.repo.getSnapshot().records.find(x=>x.id===deleted.id).deleted,true);
});
test('restore after acknowledged deletion uses server version; other account cannot restore it',async()=>{
 const {repo,storage}=await setup(),r=repo.getSnapshot().records[0];
 await repo.sync(async changes=>({records:changes.map(c=>({id:c.id,data:c.data,version:7,mutation_id:c.mutation_id,deleted:true})),applied:changes.map(c=>({id:c.id,mutation_id:c.mutation_id})),conflicts:[]}));
 const other=createRepository({owner:'other',storage,newId:randomUUID});await other.load();await assert.rejects(other.restoreDeleted(r.id,r.mutationId));
 await repo.restoreDeleted(r.id,r.mutationId);assert.equal(repo.getSnapshot().records[0].version,7);assert.equal(repo.getSnapshot().records[0].deleted,false);
});
