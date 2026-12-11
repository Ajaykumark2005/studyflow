import {getStudyflowUser} from '@/lib/studyflow-auth';
// Dedicated worker CSP prevents Python's JS bridge from accessing this app's APIs.
export async function GET() { if(!await getStudyflowUser()) return new Response('Sign in to access practice.',{status:401,headers:{'Cache-Control':'no-store'}}); return new Response(`
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.7/full/pyodide.mjs";
let runtime;
try { runtime = await loadPyodide(); postMessage({type:'ready'}); }
catch(e) { postMessage({type:'error',text:'Python could not load. Check your connection and try again.'}); }
onmessage = async ({data}) => {
 if(!runtime) return;
 let output='';
 const append = text => { if(output.length<12000) output += text+'\\n'; };
 runtime.setStdout({batched:append}); runtime.setStderr({batched:append});
 let globals;
 try { globals=runtime.globals.get('dict')(); await runtime.runPythonAsync(data.code,{globals}); postMessage({type:'result',text:output||'Finished without printed output.'}); }
 catch(e) { postMessage({type:'error',text:(output+String(e)).slice(0,14000)}); }
 finally { globals?.destroy(); }
};
`, {headers:{'Content-Type':'text/javascript','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src https://cdn.jsdelivr.net 'wasm-unsafe-eval' 'unsafe-eval'; connect-src https://cdn.jsdelivr.net;"}}); }
