import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/vendors',
  '/categories',
]

const CUSTOMER_ROUTES = ['/dashboard', '/events', '/favorites', '/profile', '/messages']
const VENDOR_ROUTES = ['/vendor']
const ADMIN_ROUTES = ['/admin']

function isPublicRoute(pathname: string) {
  if (PUBLIC_ROUTES.includes(pathname)) return true
  if (pathname.startsWith('/vendors/')) return true
  if (pathname.startsWith('/categories/')) return true
  if (pathname.startsWith('/api/v1/public/')) return true
  // City/category SEO pages
  if (/^\/[a-z-]+\/[a-z-]+/.test(pathname)) return true
  return false
}

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // Allow public routes without auth
  if (isPublicRoute(pathname)) {
    // Redirect logged-in users away from auth pages
    if (user && (pathname === '/login' || pathname === '/register')) {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  // No session — redirect to login
  if (!user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // Role-based route protection
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, is_active, is_suspended')
    .eq('id', user.id)
    .single()

  if (!profile) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (profile.is_suspended) {
    const url = request.nextUrl.clone()
    url.pathname = '/suspended'
    return NextResponse.redirect(url)
  }

  // Vendor routes require vendor role
  if (VENDOR_ROUTES.some((r) => pathname.startsWith(r)) && profile.role !== 'vendor') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Admin routes require admin role
  if (ADMIN_ROUTES.some((r) => pathname.startsWith(r)) && profile.role !== 'admin') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Customer routes require customer role (vendors redirect to /vendor/dashboard)
  if (CUSTOMER_ROUTES.some((r) => pathname.startsWith(r)) && profile.role === 'vendor') {
    if (pathname === '/dashboard') {
      const url = request.nextUrl.clone()
      url.pathname = '/vendor/dashboard'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
