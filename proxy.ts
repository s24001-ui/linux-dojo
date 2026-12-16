import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { isDemoDataEnabled } from '@/lib/demo-mode'

// ログイン判定：未ログインで /auth/login 以外を開いたら、ログイン画面へ移動する。
// ログイン済みで /auth/login を開いたら、トップページへ移動する。
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isTeacherDemoPath =
    pathname === '/admin' || pathname === '/admin/students' || pathname.startsWith('/admin/students/')
  if (isDemoDataEnabled() && isTeacherDemoPath) return NextResponse.next()

  let response = NextResponse.next({ request })

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data, error } = await supabase.auth.getClaims()
  const isAuthenticated = !error && Boolean(data?.claims.sub)

  if (!isAuthenticated && !pathname.startsWith('/auth/')) {
    return NextResponse.redirect(new URL('/auth/login', request.url))
  }
  if (isAuthenticated && pathname === '/auth/login') {
    return NextResponse.redirect(new URL('/', request.url))
  }
  return response
}

export const config = {
  // 静的ファイル・画像・認証の戻り先（/auth/callback）は対象外
  matcher: ['/((?!_next/static|_next/image|favicon.ico|auth/callback|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
