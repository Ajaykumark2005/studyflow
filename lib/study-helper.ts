import {lessons, paths, videos, type Lesson} from './curriculum';

export type HelperLink = {title:string;href:string;detail?:string};
export type HelperReply = {content:string;links?:HelperLink[];suggestions?:string[];lessonId?:string;pathId?:string};
export type HelperContext = {path:string;completed:string[]};
type History = Array<{role:'user'|'assistant';content:string;lessonId?:string;pathId?:string}>;
type Career = typeof paths[number];

// All replies are assembled from this project's curriculum. No model, credentials,
// remote inference, arbitrary URL retrieval or student notes are used here.
const aliases:Record<string,string[]> = {
 python:['python functions','function','functions','return value'],
 arrays:['array','array indexing','list indexing'], loops:['python loops','for loop','while loop','loop'],
 variables:['variable','variables','data types'], conditions:['if else','if statement','conditional'],
 strings:['string','dictionary','dictionaries'], oop:['oop','object oriented programming','classes','objects'],
 complexity:['big o','time complexity','space complexity'], binary:['binary search'],
 stacks:['stack','queue','fifo','lifo'], linked:['linked list','linked lists'],
 hashing:['hash map','hash table','hashmap'], recursion:['recursive','recursion','factorial'],
 dp:['dynamic programming','memoization'], trees:['binary tree','tree traversal'], graphs:['graph','bfs','dfs'],
 'js-basics':['javascript','js','dom'], 'react-state':['react','react hooks','useState'],
 css:['css','flexbox','css grid'], html:['html','html tags'], typescript:['typescript','ts'],
 async:['async await','promise','promises'], http:['api','apis','rest api','http'],
 sql:['sql','select','where clause'], joins:['sql join','sql joins'], indexes:['database index','indexing'],
 containers:['docker','container','containers'], kubernetes:['k8s','kubernetes'],
 iac:['terraform','infrastructure as code'], ci:['ci cd','cicd','continuous integration'],
 'linux-shell':['linux','bash','shell'], 'cloud-iam':['iam','aws iam'],
 supervised:['supervised learning'], splits:['train test split','training data'],
 overfit:['overfitting','overfit'], neurons:['neural network','neural networks','neuron'],
 gradient:['gradient descent'], classification:['logistic regression','classification'],
 'rag-pipeline':['rag','retrieval augmented generation'], 'llm-eval':['llm','prompt injection'],
 'sales-discovery':['discovery call','discovery questions'], icp:['ideal customer profile','icp'],
 demos:['product demo','sales demo'], 'sales-role':['sales role','b2b sales'],
 'mobile-ui':['flutter','mobile widgets'], authz:['authentication','authorization'],
};
const careerAliases:Record<string,string[]> = {
 software:['software','software engineering','software engineer','programming'],
 frontend:['frontend','front end','web development','frontend developer'],
 backend:['backend','back end','backend developer'], ai:['ai','artificial intelligence','ai engineering'],
 ml:['ml','machine learning','ml engineering'], devops:['devops','dev ops'],
 data:['data engineering','data engineer'], security:['cybersecurity','cyber security'],
 cloud:['cloud','sre','cloud engineering'], qa:['qa','quality assurance','test automation'],
 mobile:['mobile development','mobile engineering','android','ios'], sales:['sales','tech sales','technology sales'],
};
const overview:Record<string,string> = {
 software:'Software engineering combines programming, testing, data structures and design to build and maintain useful applications.',
 frontend:'Frontend engineering builds the parts of a website people interact with: structure, layout, behavior and accessibility.',
 backend:'Backend engineering handles requests, data storage, access control and the reliability of services behind an application.',
 ai:'AI engineering connects models, data and evaluation to build useful systems. It includes retrieval, safe inputs and checking outputs.',
 ml:'Machine learning learns patterns from examples. You prepare data, train a model and evaluate it on data it has not seen.',
 devops:'DevOps brings development and operations together through repeatable builds, automated delivery and reliable infrastructure.',
 data:'Data engineering builds pipelines that collect, transform and store trustworthy data for applications and analysis.',
 security:'Cybersecurity focuses on understanding threats, limiting access and designing systems that protect information.',
 cloud:'Cloud and site reliability engineering focus on hosted infrastructure, availability, monitoring and recovery.',
 qa:'Quality engineering uses carefully designed tests and automation to check behavior and prevent regressions.',
 mobile:'Mobile engineering builds applications that work across device sizes, changing connectivity and mobile release processes.',
 sales:'Technology sales starts with understanding a customer’s problem, demonstrating a useful solution and agreeing on measurable outcomes.',
};
const normalize=(text:string)=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const contains=(text:string,phrase:string)=>` ${text} `.includes(` ${normalize(phrase)} `);
const stop=new Set('a an the is are was were be being to of in on at for and or with as by about me my your it its this that these those i we you they what why how when where which please explain tell show give help understand learn learning study topic concept simple simply example examples real life code video videos resource resources practice exercise exercises question questions can could would should do does did need want from start beginner advanced tutorial course find difference between versus vs compare another more'.split(' '));
const stem=(word:string)=>word.length>4&&word.endsWith('s')?word.slice(0,-1):word;
const tokens=(text:string)=>[...new Set(normalize(text).split(' ').filter(word=>word&&!stop.has(word)).map(stem))];

function careerFor(lesson:Lesson,preferred?:string):Career {
 return paths.find(path=>path.id===preferred&&path.lessons.includes(lesson.id))??paths.find(path=>path.lessons.includes(lesson.id))!;
}
function lessonLink(lesson:Lesson,preferred?:string):HelperLink {
 const career=careerFor(lesson,preferred);
 return {title:lesson.title,href:`/learn?path=${career.id}&lesson=${lesson.id}`,detail:`${lesson.level} · ${lesson.minutes} min practice · ${videos[lesson.video].provider}`};
}
function findCareer(query:string):Career|undefined {
 const best=paths.map(path=>({path,score:Math.max(0,...[path.title,...careerAliases[path.id]].filter(alias=>contains(query,alias)).map(alias=>alias.length))})).sort((a,b)=>b.score-a.score)[0];
 return best?.score?best.path:undefined;
}
function findLessons(query:string):Lesson[] {
 const words=tokens(query);
 if(!words.length)return [];
 return lessons.map(lesson=>{
  const names=[lesson.title,lesson.id.replaceAll('-',' '),...(aliases[lesson.id]??[])];
  const indexed=tokens(names.join(' '));
  const hits=words.filter(word=>indexed.includes(word)).length;
  const exact=names.filter(name=>contains(query,name)).reduce((score,name)=>Math.max(score,normalize(name).split(' ').length*12),0);
  return {lesson,score:exact+hits*5+(hits/words.length)*10,coverage:hits/words.length};
 }).filter(item=>item.coverage>=0.5&&item.score>=14).sort((a,b)=>b.score-a.score).map(item=>item.lesson);
}
function curriculumReply(lesson:Lesson,query:string,pathId?:string):HelperReply {
 const links=[lessonLink(lesson,pathId)];
 const heading=`${lesson.title}\n${lesson.level} · ${lesson.area}`;
 const suggestions=['Show an example','Find a video','Give me practice'];
 if(/\b(video|videos|watch|resource|resources|lecture)\b/.test(query)){
  const resources=[...new Set([lesson.video,...lesson.alternatives])].map(id=>videos[id]);
  return {content:`Videos for ${lesson.title}\n\n${resources.map(video=>`• ${video.title} — ${video.provider}`).join('\n')}\n\nOpen the lesson below to watch its video in Studyflow. These are companion resources; a full course may cover more than this one topic.`,links,suggestions:['Explain this topic','Give me practice'],lessonId:lesson.id,pathId};
 }
 if(/\b(practice|exercise|quiz|test me)\b/.test(query)){
  return {content:`Practice: ${lesson.title}\n\n${lesson.prompt}${lesson.code?`\n\nTrace this code before running it:\n\n\`\`\`\n${lesson.code}\n\`\`\``:''}\n\nApply it:\n${lesson.practice}\n\nOpen the lesson to submit your answer and get the checked result. This chat does not grade free-text answers.`,links,suggestions:['Show an example','Find a video'],lessonId:lesson.id,pathId};
 }
 const example=/\n|^(SELECT |def |<|\.)/.test(lesson.example)?`\`\`\`\n${lesson.example}\n\`\`\``:lesson.example;
 if(/\b(code|example)\b/.test(query)&&!/\b(explain|understand|what)\b/.test(query)){
  return {content:`${heading}\n\nFrom this lesson’s example:\n${example}${lesson.code?`\n\nTry it in the lesson’s code runner:\n\`\`\`\n${lesson.code}\n\`\`\``:''}\n\n${lesson.practice}`,links,suggestions:['Explain this topic','Find a video','Give me practice'],lessonId:lesson.id,pathId};
 }
 const prerequisites=lesson.prerequisites.map(id=>lessons.find(item=>item.id===id)!.title);
 return {content:`${heading}\n\n${lesson.body}\n\nExample\n${example}${prerequisites.length?`\n\nHelpful first: ${prerequisites.join(', ')}.`:''}\n\nTry this: ${lesson.practice}`,links,suggestions,lessonId:lesson.id,pathId};
}
function pathReply(career:Career,context:HelperContext,query:string):HelperReply {
 const all=career.lessons.map(id=>lessons.find(lesson=>lesson.id===id)!);
 const done=new Set(context.completed),remaining=all.filter(lesson=>!done.has(lesson.id));
 const next=remaining.slice(0,3);
 const stages=['Beginner','Intermediate','Advanced'].map(level=>{
  const group=all.filter(lesson=>lesson.level===level);
  return `${level}: ${group.slice(0,3).map(lesson=>lesson.title).join(' → ')} (${group.length} lessons)`;
 });
 const time=query.match(/\b(\d{1,3})\s*(minutes?|mins?|hours?|hrs?)\b/);
 const minutes=time?Number(time[1])*(/^h/.test(time[2])?60:1):50;
 const guidance=minutes<25?'Start by reading a lesson and making a few notes. Return for the practice exercise when you have 25 minutes.':`For a ${Math.min(minutes,300)}-minute session, work through up to ${Math.min(next.length,Math.floor(Math.min(minutes,300)/25))||1} of the next lessons below. The estimate covers practice; allow extra time for watching videos.`;
 return {content:`${career.title}\n\n${overview[career.id]}\n\nYour route from beginner to advanced\n${stages.join('\n\n')}\n\nYou have passed ${all.length-remaining.length} of ${all.length} course exercises.${remaining.length?`\n\n${guidance}`:' You’ve passed all the exercises in this path. Revisit a difficult topic and build a project that combines the skills.'}\n\nTo save a plan, open your path, select My schedule, choose the date and time budget, and create your schedule. This is a suggestion; no schedule has been changed.`,links:[{title:`Open ${career.title}`,href:`/learn?path=${career.id}`,detail:`${all.length} lessons · Beginner to advanced`},...next.map(lesson=>lessonLink(lesson,career.id))],suggestions:next.slice(0,2).map(lesson=>`Explain ${lesson.title}`),pathId:career.id};
}
const welcome:HelperReply={
 content:'Hi! I’m Studyflow’s built-in study helper. I can explain topics from the course library, find their videos and practice, suggest a career path, or help you use the website.\n\nTry “Explain recursion”, “Show SQL videos”, or “Plan my DevOps learning”. I use prepared course material, so I can’t answer every question or review arbitrary code.',
 suggestions:['Explain recursion','Plan my machine learning studies','How do I upload a video?'],
};

export function generateStudyReply(message:string,history:History=[],context:HelperContext={path:'software',completed:[]}):HelperReply {
 const query=normalize(message),previous=[...history].reverse().find(item=>item.role==='assistant');
 if(/^(hi|hello|hey|hi there|hello there|good morning|good evening|help)$/.test(query)||/\b(what can you do|how do you work|are you ai|who are you)\b/.test(query))return {...welcome};
 if(/^(thanks|thank you|thank you so much|ok|okay|great|bye)$/.test(query))return {content:'You’re welcome. Pick a topic when you’re ready to keep learning.',suggestions:['What should I study next?','Show all career paths']};
 if(/\b(upload|my videos|own video|add a video|add videos)\b/.test(query))return {
  content:'Add your own learning video\n\n1. Open My videos.\n2. Choose an MP4/WebM file or add a YouTube link.\n3. Give it a title and topic, then save it.\n4. Open it to watch, take notes and choose a study date.\n\nThe free library allows 250 MB total and up to 100 items per account. Upload only material you have the right to store. I can help you find the library, but I can’t watch or summarize your uploads.',
  links:[{title:'Open My videos',href:'/my-videos'}],suggestions:['How do I schedule lessons?','Show all career paths'],
 };
 if(/\b(how do i|how to|where|help)\b/.test(query)&&/\b(schedule|scheduling|notes|progress|complete|completion)\b/.test(query))return {
  content:'In your learning workspace\n\n• Schedule: open My schedule, choose a start date and daily time budget, then create the plan. You can also schedule a lesson from its workspace.\n• Notes: open a lesson, write your notes and select Save notes.\n• Progress: complete the checked exercise in the lesson. Watching a video alone does not pass the exercise.\n\nYour saved progress and notes belong to your account. I can suggest steps here; use the workspace controls to save changes.',
  links:[{title:'Open learning workspace',href:`/learn?path=${paths.some(path=>path.id===context.path)?context.path:'software'}`}],suggestions:['What should I study next?','How do I upload a video?'],
 };
 if(/\b(all|available|list|which)\b/.test(query)&&/\b(paths|courses|careers)\b/.test(query))return {
  content:`Choose a career path\n\nStudyflow has ${paths.length} paths and ${lessons.length} shared lessons. Each path includes beginner, intermediate and advanced material. Select a path below, or ask for a plan by name.`,
  links:paths.map(path=>({title:path.title,href:`/learn?path=${path.id}`,detail:path.description})),suggestions:['Plan my software engineering studies','Plan my technology sales studies'],
 };
 const career=findCareer(query);
 const requestedPlan=/\b(plan|roadmap|become|career|start|beginner|next|progress)\b/.test(query)||/^(?:i want to )?(?:learn|study) /.test(query);
 const broadCareer=career&&[career.title,...careerAliases[career.id]].some(alias=>query===normalize(alias)||query===`what is ${normalize(alias)}`||query===`explain ${normalize(alias)}`);
 if((career&&requestedPlan)||broadCareer)return pathReply(career!,context,query);
 if(/\b(what should i study next|my progress|plan my learning|plan my studies|study plan|plan my day|next lesson|plan for tomorrow|plan for today)\b/.test(query)){
  return pathReply(paths.find(path=>path.id===(previous?.pathId??context.path))??paths[0],context,query);
 }
 if(/\b(dsa|data structures and algorithms|system design)\b/.test(query)){
  const area=contains(query,'system design')?'System design':'DSA';
  const group=lessons.filter(lesson=>lesson.area===area);
  // Specific questions such as "binary search in DSA" still receive the lesson.
  const specific=findLessons(query.replace(/data structures and algorithms|system design|dsa/g,''));
  if(specific.length)return curriculumReply(specific[0],query,context.path);
  return {content:`${area}\n\n${area==='DSA'?'Study how data is organized and how algorithms solve problems. Start with arrays and searching, then move to stacks, recursion, trees, graphs and dynamic programming.':'Study how services handle requests, store data and remain reliable as they grow. Begin with HTTP and databases, then explore load balancing, caching, queues and concurrency.'}\n\nChoose a lesson below, or ask about one by name.`,links:group.slice(0,8).map(lesson=>lessonLink(lesson,context.path)),suggestions:area==='DSA'?['Explain arrays','Explain recursion']:['Explain load balancing','Explain caching']};
 }
 const matches=findLessons(query);
 if(matches.length){
  if(/\b(compare|versus|vs|difference between)\b/.test(query)&&matches.length>1){
   return {content:matches.slice(0,2).map(lesson=>`${lesson.title}\n${lesson.body}`).join('\n\n'),links:matches.slice(0,2).map(lesson=>lessonLink(lesson,context.path)),suggestions:matches.slice(0,2).map(lesson=>`Explain ${lesson.title}`)};
  }
  return curriculumReply(matches[0],query,career?.id??context.path);
 }
 const followup=/^(?:(?:please |and )?(?:show |give |find |explain |try )?(?:me |an? |the |another |more )?){0,4}(?:example|examples|code|video|videos|practice|exercise|a quiz|this topic|it)(?: please)?$/.test(query);
 if(followup&&previous?.lessonId){
  const lesson=lessons.find(item=>item.id===previous.lessonId);
  if(lesson)return curriculumReply(lesson,query,previous.pathId??context.path);
 }
 return {content:'I don’t have a prepared answer for that question. I can help with Studyflow’s course topics and website features, but I can’t answer general questions, browse current information or debug custom code.\n\nTry a specific topic, such as “Python loops”, “SQL joins”, “Docker”, “neural networks” or “sales discovery”. For a practice answer, open the lesson and submit it there.',suggestions:['Show all career paths','Explain Python loops','How do I upload a video?']};
}
