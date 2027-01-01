import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { database } from '@/lib/atlas/database'
import { createHash } from 'node:crypto'
import { actorFromToken, SESSION_COOKIE, isActive } from '@/lib/atlas/auth'
import { isPublicRoute, requiredRole, roleHome } from '@/lib/auth/routing'

export async function proxy(request: NextRequest) {
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') {
    const path=request.nextUrl.pathname
    const api=path.startsWith('/api/')
    const go=(p:string)=>NextResponse.redirect(new URL(p,request.url))
    const denied=(status:number)=>NextResponse.json({error:status===401?'Unauthorized':'Forbidden'},{status})
    const actor=await actorFromToken(request.cookies.get(SESSION_COOKIE)?.value)
    if(isPublicRoute(path,request.method)){
      if(actor&&isActive(actor)&&(path==='/login'||path==='/register'))return go(roleHome(actor.profile.role))
      return NextResponse.next()
    }
    if(!actor)return api?denied(401):go('/login')
    if(!isActive(actor))return api?denied(403):go('/suspended')
    if(api&&!['GET','HEAD','OPTIONS'].includes(request.method)){
      const origin=request.headers.get('origin')
      if(origin&&origin!==request.nextUrl.origin)return denied(403)
      const bucket=Math.floor(Date.now()/60000)
      const key=createHash('sha256').update(actor.user.id+':api:'+bucket).digest('hex')
      const rate=await (await database()).collection('_rate_limits').findOneAndUpdate({key},{$inc:{count:1},$setOnInsert:{expiresAt:new Date((bucket+2)*60000)}},{upsert:true,returnDocument:'after'})
      if((rate?.count??100)>60)return NextResponse.json({error:'Too many requests'},{status:429,headers:{'Retry-After':'60'}})
    }
    const role=requiredRole(path)
    if(role&&role!==actor.profile.role)return api?denied(403):go(roleHome(actor.profile.role))
    return NextResponse.next()
  }
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname
  const api = pathname.startsWith('/api/')
  function withCookies(next: NextResponse) {
    response.cookies.getAll().forEach(cookie => next.cookies.set(cookie))
    return next
  }
  function redirect(path: string) {
    const url = request.nextUrl.clone()
    url.pathname = path
    url.search = ''
    return withCookies(NextResponse.redirect(url))
  }
  function denied(status: number) {
    return withCookies(NextResponse.json({ error: status === 401 ? 'Unauthorized' : 'Forbidden' }, { status }))
  }
  if (isPublicRoute(pathname, request.method)) {
    if (user && (pathname === '/login' || pathname === '/register')) return redirect('/dashboard')
    return response
  }
  if (!user) return api ? denied(401) : redirect('/login')
  const { data: profile } = await supabase.from('user_profiles')
    .select('role, is_active, is_suspended, deleted_at').eq('id', user.id).single()
  if (!profile || profile.is_active !== true || profile.is_suspended || profile.deleted_at) {
    return api ? denied(403) : redirect('/suspended')
  }
  const role = requiredRole(pathname)
  if (role && profile.role !== role) {
    return api ? denied(403) : redirect(roleHome(profile.role))
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
