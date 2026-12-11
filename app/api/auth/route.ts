import {body, failure, HttpError, json} from '@/lib/api';
import {authInput, providerAuthError} from '@/lib/auth-input';
import {authConfig, safeAuthReturn} from '@/lib/auth-config';
import {supabaseServer} from '@/lib/supabase-server';
import {linkPreviousAccount, verifiedIdentity} from '@/lib/studyflow-auth';
import {createClient} from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const input = authInput.parse(await body(request));
    const config = authConfig();
    if (!config) throw new HttpError(503,'Sign-in is temporarily unavailable. Please try again later.');
    if ((input.action === 'phone' || input.action === 'verify-phone') && !config.phoneEnabled) throw new HttpError(503,'Mobile verification is not available yet. Please use email.');
    const client = await supabaseServer(true);
    const next = safeAuthReturn('next' in input ? input.next : undefined);
    const callback = `${config.siteOrigin}/auth/callback?next=${encodeURIComponent(next)}`;
    function check(error: {code?:string;status?:number;message?:string} | null) {
      if (error) {const mapped = providerAuthError(error);throw new HttpError(mapped.status,mapped.message);}
    }
    switch (input.action) {
      case 'verify-email-link': {
        const {data,error}=await client.auth.verifyOtp({token_hash:input.tokenHash,type:input.type});check(error);
        if(!verifiedIdentity(data.user)?.email)throw new HttpError(401,'We could not verify this email. Request a new link.');
        await linkPreviousAccount(data.user);
        return json({redirect:input.type==='recovery'?'/reset-password':next});
      }
      case 'complete-email-link': {
        // Never trust decoded URL claims. Validate with Supabase before setting cookies.
        const verified=await client.auth.getUser(input.accessToken);check(verified.error);
        if(!verifiedIdentity(verified.data.user)?.email)throw new HttpError(401,'This email link is not valid. Request a new one.');
        const verifier=createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(url,options)=>fetch(url,{...options,signal:AbortSignal.timeout(10000)})}});
        const refreshed=await verifier.auth.refreshSession({refresh_token:input.refreshToken});check(refreshed.error);
        if(!refreshed.data.session||refreshed.data.user?.id!==verified.data.user?.id||!verifiedIdentity(refreshed.data.user)?.email)throw new HttpError(401,'This email link is not valid. Request a new one.');
        const {data,error}=await client.auth.setSession(refreshed.data.session);check(error);
        await linkPreviousAccount(data.user);
        return json({redirect:next});
      }
      case 'signup': {
        const {data,error} = await client.auth.signUp({email:input.email,password:input.password,options:{data:{full_name:input.name},emailRedirectTo:callback}});
        check(error);
        if (data.session && verifiedIdentity(data.user)) {await linkPreviousAccount(data.user);return json({redirect:next});}
        return json({confirmation:true,message:'Check your inbox for a confirmation link. Already have an account? Log in instead.'});
      }
      case 'login': {
        const {data,error} = await client.auth.signInWithPassword({email:input.email,password:input.password});
        check(error);
        if (!verifiedIdentity(data.user)) throw new HttpError(401,'Confirm your email before logging in.');
        await linkPreviousAccount(data.user);
        return json({redirect:next});
      }
      case 'resend': {
        const {error} = await client.auth.resend({type:'signup',email:input.email,options:{emailRedirectTo:callback}});check(error);
        return json({message:'If this account needs confirmation, a new link has been sent. Check your inbox and spam folder.'});
      }
      case 'recover': {
        const {error} = await client.auth.resetPasswordForEmail(input.email,{redirectTo:`${config.siteOrigin}/auth/callback?next=%2Freset-password`});check(error);
        return json({message:'If an account exists for this email, you will receive a password reset link.'});
      }
      case 'reset': {
        const current = await client.auth.getUser();
        if (current.error || !verifiedIdentity(current.data.user)) throw new HttpError(401,'Open a valid password reset link or log in first.');
        const {error} = await client.auth.updateUser({password:input.password});check(error);
        return json({message:'Your password has been updated.',redirect:'/learn'});
      }
      case 'phone': {
        const {error} = await client.auth.signInWithOtp({phone:input.phone,options:{shouldCreateUser:input.signup,channel:'sms'}});check(error);
        return json({phone:input.phone,message:'Enter the six-digit code sent to your phone.'});
      }
      case 'verify-phone': {
        const {data,error} = await client.auth.verifyOtp({phone:input.phone,token:input.token,type:'sms'});check(error);
        if (!verifiedIdentity(data.user)) throw new HttpError(401,'We could not verify this phone number. Request a new code.');
        return json({redirect:next});
      }
      case 'logout': {
        const {error} = await client.auth.signOut({scope:'local'});check(error);
        return json({redirect:'/login'});
      }
    }
  } catch (error) {
    if (error instanceof HttpError) return failure(error);
    // Do not log auth bodies, provider objects, tokens, or credentials.
    if (error instanceof Error && error.name === 'ZodError') return failure(error);
    return json({error:'Sign-in is temporarily unavailable. Please try again.'},503);
  }
}
