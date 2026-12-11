import {NextResponse} from 'next/server';
import {supabaseServer} from '@/lib/supabase-server';
import {authConfig, safeAuthReturn} from '@/lib/auth-config';
import {linkPreviousAccount, verifiedIdentity} from '@/lib/studyflow-auth';

export async function GET(request: Request) {
  const config = authConfig();
  if (!config) return new Response('Sign-in is temporarily unavailable.',{status:503,headers:{'Cache-Control':'no-store'}});
  const url = new URL(request.url), code = url.searchParams.get('code');
  const next = safeAuthReturn(url.searchParams.get('next'));
  // Legacy implicit email responses arrive in a URL fragment, unavailable to the server.
  if(!code&&!url.searchParams.has('error')){
    const target=new URL('/auth/confirm',config.siteOrigin);
    for(const key of ['token_hash','type']){const value=url.searchParams.get(key);if(value)target.searchParams.set(key,value);}
    target.searchParams.set('next',next);
    const result=NextResponse.redirect(target,303);result.headers.set('Cache-Control','private, no-store');result.headers.set('Referrer-Policy','no-referrer');return result;
  }
  try {
    if (code && code.length < 4096) {
      const client = await supabaseServer(true);
      const {data,error} = await client.auth.exchangeCodeForSession(code);
      if (!error && verifiedIdentity(data.user)) {
        await linkPreviousAccount(data.user);
        const result = NextResponse.redirect(new URL(next,config.siteOrigin),303);
        result.headers.set('Cache-Control','private, no-store');result.headers.set('Referrer-Policy','no-referrer');
        return result;
      }
      console.warn('Studyflow email confirmation failed',{reason:error?.code??'unverified_identity'});
    }
  } catch { /* Invalid/expired codes never create an app session. */ }
  const result = NextResponse.redirect(new URL('/login?message=confirmation&next='+encodeURIComponent(next),config.siteOrigin),303);
  result.headers.set('Cache-Control','private, no-store');result.headers.set('Referrer-Policy','no-referrer');
  return result;
}
