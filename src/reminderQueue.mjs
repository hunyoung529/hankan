import {reminderPlan} from './reminderPlan.mjs';
export const PERMISSION_NEEDED='휴대폰 설정에서 알림을 허용해 주세요.';
// Every refresh replaces the whole schedule, one at a time, so an older request can never overwrite a newer one.
export function createReminderQueue({cancelAll,isAllowed,prepare,schedule}){
 let queue=Promise.resolve();
 return (items,enabled,locale='ko')=>{
  const run=queue.then(async()=>{
   await cancelAll();
   if(!enabled)return 0;
   if(!await isAllowed())throw Error(PERMISSION_NEEDED);
   await prepare(locale);
   const plan=reminderPlan(items,new Date(),locale);
   for(const entry of plan)await schedule(entry);
   return plan.length;
  });
  queue=run.catch(()=>{});return run;
 };
}
