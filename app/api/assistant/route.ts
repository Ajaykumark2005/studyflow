import {getStudyflowUser} from '@/lib/studyflow-auth';
import {database} from '@/db/raw';
import {body,HttpError,json} from '@/lib/api';
import {chatInput,readLearningContext,readThread,reserveChatUsage,type ChatMessage} from '@/lib/assistant';
import {generateStudyReply} from '@/lib/study-helper';
import {z} from 'zod';

function fail(error:unknown){
 if(error instanceof HttpError)return json({error:error.message},error.status);
 if(error instanceof z.ZodError)return json({error:error.issues[0]?.message??'Check your question.'},400);
 console.warn('Studyflow helper request unavailable');
 return json({error:'The assistant is temporarily unavailable. Your question has been kept. Please retry.'},503);
}
export async function GET(){
 try{const user=await getStudyflowUser();if(!user)throw new HttpError(401,'Log in to use the study helper.');return json({...await readThread(user.userId),enabled:true});}catch(e){return fail(e);}
}
export async function POST(request:Request){
 let lock:{userId:string;id:string}|null=null;
 try{
  const user=await getStudyflowUser();if(!user)throw new HttpError(401,'Log in to use the study helper.');
  const input=chatInput.parse(await body(request)),db=database();
  const current=await readThread(user.userId);
  if(current.messages.some(item=>item.requestId===input.requestId&&item.role==='assistant'))return json({...current,enabled:true});
  if(current.revision!==input.revision)throw new HttpError(409,'Your chat changed in another tab. Reload the chat before sending.');
  await db.prepare('INSERT OR IGNORE INTO assistant_threads(userId,messages,revision,leaseUntil,leaseId) VALUES(?, ?,0,0,?)').bind(user.userId,'[]','').run();
  const leaseId=crypto.randomUUID(),now=Date.now();
  const claimed=await db.prepare('UPDATE assistant_threads SET leaseUntil=?,leaseId=? WHERE userId=? AND revision=? AND leaseUntil<=?').bind(now+60000,leaseId,user.userId,input.revision,now).run();
  if(!claimed.meta.changes)throw new HttpError(409,'A reply is already being prepared, or your chat changed. Reload the chat in a moment.');
  lock={userId:user.userId,id:leaseId};
  await reserveChatUsage(user.userId);
  const question:ChatMessage={id:crypto.randomUUID(),role:'user',content:input.message,requestId:input.requestId};
  const answer=generateStudyReply(input.message,current.messages,await readLearningContext(user.userId));
  const messages=[...current.messages,question,{id:crypto.randomUUID(),role:'assistant' as const,...answer,requestId:input.requestId}].slice(-40);
  const saved=await db.prepare('UPDATE assistant_threads SET messages=?,revision=revision+1,leaseUntil=0,leaseId=? WHERE userId=? AND revision=? AND leaseId=?').bind(JSON.stringify(messages),'',user.userId,input.revision,leaseId).run();
  if(!saved.meta.changes)throw new HttpError(409,'Your chat changed before this reply could be saved. Reload it and try again.');
  lock=null;
  return json({messages,revision:input.revision+1,enabled:true});
 }catch(e){return fail(e);}finally{
  if(lock)try{await database().prepare('UPDATE assistant_threads SET leaseUntil=0,leaseId=? WHERE userId=? AND leaseId=?').bind('',lock.userId,lock.id).run();}catch{console.warn('Studyflow helper lock cleanup deferred');}
 }
}
export async function DELETE(request:Request){
 try{
  const user=await getStudyflowUser();if(!user)throw new HttpError(401,'Log in to manage your chat.');
  const input=z.object({revision:z.number().int().nonnegative()}).strict().parse(await body(request));
  const current=await readThread(user.userId);if(!current.messages.length&&current.revision===input.revision)return json({...current,enabled:true});
  const result=await database().prepare('UPDATE assistant_threads SET messages=?,revision=revision+1 WHERE userId=? AND revision=? AND leaseUntil<=?').bind('[]',user.userId,input.revision,Date.now()).run();
  if(!result.meta.changes)throw new HttpError(409,'A reply is being prepared, or this chat changed. Reload it before clearing.');
  return json({messages:[],revision:input.revision+1,enabled:true});
 }catch(e){return fail(e);}
}
