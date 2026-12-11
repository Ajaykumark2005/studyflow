import {createServerClient, type CookieOptions} from '@supabase/ssr';
import {NextResponse, type NextRequest} from 'next/server';
import {authConfig, AUTH_COOKIE} from '@/lib/auth-config';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({request: {headers: request.headers}});
  const config = authConfig();
  if (config && request.cookies.getAll().some(cookie => cookie.name.startsWith(AUTH_COOKIE))) {
    const pending = new Map<string, {value:string; options:CookieOptions}>();
    const client = createServerClient(config.url,config.key,{
      cookieOptions: {name:AUTH_COOKIE,path:'/',sameSite:'lax',httpOnly:true,secure:config.secure},
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (values) => {
          for (const {name,value,options} of values) {request.cookies.set(name,value);pending.set(name,{value,options});}
          response = NextResponse.next({request: {headers: request.headers}});
          for (const [name,{value,options}] of pending) response.cookies.set(name,value,options);
        },
      },
      global: {fetch:(input,options)=>fetch(input,{...options,signal:AbortSignal.timeout(10000)})},
    });
    // Refresh before rendering, then validate against the provider. Route and
    // page authorization still independently checks the confirmed user.
    try { await client.auth.getUser(); } catch { /* Protected routes fail closed. */ }
  }
  response.headers.set('Cache-Control','private, no-store');
  response.headers.set('Referrer-Policy',request.nextUrl.pathname.startsWith('/auth/')?'no-referrer':'strict-origin-when-cross-origin');
  return response;
}
export const config = {matcher: ['/((?!assets/|_next/static|_next/image|favicon.svg|.*\\.(?:png|jpg|jpeg|gif|webp|css|js|woff2)$).*)']};
