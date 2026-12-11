import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),ts=require('typescript');
const root=path.resolve(import.meta.dirname,'..'),cache=new Map();
function load(name){
 const file=path.resolve(root,name);if(cache.has(file))return cache.get(file);
 const module={exports:{}};
 const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('require','module','exports',source)(id=>id.startsWith('.')?load(path.relative(root,path.resolve(path.dirname(file),id+'.ts'))):require(id),module,module.exports);
 cache.set(file,module.exports);return module.exports;
}
const {generateStudyReply:reply}=load('lib/study-helper.ts');
const {lessons,paths}=load('lib/curriculum.ts');
for(const lesson of lessons){
 const result=reply(`Explain ${lesson.title}`);
 assert.equal(result.lessonId,lesson.id,`Exact curriculum question must find ${lesson.id}`);
 const url=new URL(result.links[0].href,'https://studyflow.test');
 assert.equal(url.searchParams.get('lesson'),lesson.id);
 assert.ok(paths.find(path=>path.id===url.searchParams.get('path')).lessons.includes(lesson.id));
}
for(const [query,id] of [['Explain recursion with a simple real-life example.','recursion'],['Help me understand Python loops with a short example.','loops'],['Show SQL videos','sql'],['Explain Docker','containers'],['Explain SQL joins','joins'],['What is a neural network?','neurons'],['What is a discovery call?','sales-discovery']])assert.equal(reply(query).lessonId,id,query);
for(const career of paths){
 const result=reply(`Plan my ${career.title} studies`);
 assert.equal(result.pathId,career.id);
 assert.match(result.content,/Beginner:/);assert.match(result.content,/Advanced:/);
}
const initial=reply('Explain recursion');
const history=[{role:'user',content:'Explain recursion'},{role:'assistant',...initial}];
for(const prompt of initial.suggestions)assert.equal(reply(prompt,history).lessonId,'recursion',prompt);
assert.match(reply('Find a video',history).content,/freeCodeCamp/);
assert.match(reply('Show an example',history).content,/factorial/);
assert.match(reply('Give me practice',history).content,/factorial\(4\)/);
for(const query of ['What is the weather today in Chennai?','What is Java?','xqz unknown','Show an example','Python snake venom treatment'])assert.match(reply(query).content,/don’t have a prepared answer/,query);
assert.equal(reply('How do I upload a video?').links[0].href,'/my-videos');
assert.equal(reply('Show all career paths').links.length,12);
assert.match(reply('What can you do?').content,/built-in study helper/);
const first=paths.find(path=>path.id==='ml').lessons[0];
const personalized=reply('Plan my machine learning studies',[],{path:'ml',completed:[first]});
assert.match(personalized.content,/passed 1 of/);
assert.ok(!personalized.links.slice(1).some(link=>new URL(link.href,'https://studyflow.test').searchParams.get('lesson')===first));
assert.match(reply('Plan my DevOps studies for 10 minutes').content,/Return for the practice/);
console.log(`PASS: ${lessons.length} exact topics and valid lesson links, all 12 path plans, natural questions, contextual examples/videos/practice, honest unknown answers, private progress input and short-session guidance.`);
