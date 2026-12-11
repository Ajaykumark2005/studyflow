import { getStudyflowUser } from '@/lib/studyflow-auth';
import { database } from '@/db/raw';
import { body, daySchema, failure, HttpError, json } from '@/lib/api';
import { emptyLearningState, lessons, paths, type LearningState } from '@/lib/curriculum';
import { answers } from '@/lib/lesson-answers';
import { scheduleLessons } from '@/lib/learning-plan';
import { z } from 'zod';
async function read(userId:string) { const row=await database().prepare('SELECT data,revision FROM learner_state WHERE userId=?').bind(userId).first<{data:string;revision:number}>(); return {state:row?JSON.parse(row.data) as LearningState:emptyLearningState(), revision:row?.revision??0}; }
export async function GET() { try { const user=await getStudyflowUser(); if(!user) throw new HttpError(401,'Sign in to access your learning workspace.'); return json({...await read(user.userId), user:{name:user.fullName??'Student'}}); } catch(e) {return failure(e);} }
const lessonId=z.string().refine(id=>lessons.some(l=>l.id===id),'Choose an available lesson.');
const inputSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('plan'),path:z.string().refine(id=>paths.some(p=>p.id===id)),day:daySchema,budget:z.number().int().min(25).max(300),days:z.number().int().min(1).max(7),revision:z.number().int()}),
 z.object({action:z.literal('schedule'),lessonId,day:daySchema,revision:z.number().int()}),
 z.object({action:z.literal('remove'),lessonId,revision:z.number().int()}),
 z.object({action:z.literal('submit'),lessonId,answer:z.string().trim().min(1).max(1000),revision:z.number().int()}),
 z.object({action:z.literal('note'),lessonId,note:z.string().max(10000),revision:z.number().int()}),
]);
export async function POST(request:Request) { try {
 const user=await getStudyflowUser(); if(!user) throw new HttpError(401,'Sign in to save your schedule, answers, and notes.');
 const input=inputSchema.parse(await body(request));
 await database().prepare('INSERT OR IGNORE INTO learner_state(userId,data,revision) VALUES (?,?,0)').bind(user.userId,JSON.stringify(emptyLearningState())).run();
 const {state,revision}=await read(user.userId); if(input.revision!==revision) throw new HttpError(409,'Your workspace changed in another tab. Reload before saving again.');
 let feedback: {passed:boolean;message:string}|undefined;
 if(input.action==='plan') {state.path=input.path;state.schedule=scheduleLessons(state,input.path,input.day,input.budget,input.days);}
 if(input.action==='schedule') {state.schedule=state.schedule.filter(s=>s.lessonId!==input.lessonId);state.schedule.push({lessonId:input.lessonId,day:input.day});state.schedule.sort((a,b)=>a.day.localeCompare(b.day));}
 if(input.action==='remove') state.schedule=state.schedule.filter(s=>s.lessonId!==input.lessonId);
 if(input.action==='note') state.notes[input.lessonId]=input.note;
 if(input.action==='submit') {const key=answers[input.lessonId];const normalize=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');const passed=normalize(input.answer)===normalize(key.answer); const previous=state.progress[input.lessonId];state.progress[input.lessonId]={completedAt:passed?new Date().toISOString():(previous?.completedAt??''),attempts:(previous?.attempts??0)+1};feedback={passed,message:passed?'Correct. '+key.feedback:'Not quite. '+key.feedback+' Review the lesson and try again.'};}
 const result=await database().prepare('UPDATE learner_state SET data=?,revision=revision+1 WHERE userId=? AND revision=?').bind(JSON.stringify(state),user.userId,revision).run();
 if(!result.meta.changes) throw new HttpError(409,'Your workspace changed in another tab. Reload before saving again.');
 return json({state,revision:revision+1,feedback});
 }catch(e){return failure(e);} }
