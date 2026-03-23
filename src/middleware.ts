import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

export async function middleware(request: NextRequest) {
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    // Keep Supabase session refresh working for pages that optionally use auth
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet: { name: string, value: string, options: CookieOptions }[]) {
                    cookiesToSet.forEach(({ name, value, options }) =>
                        request.cookies.set(name, value)
                    )
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    })
                    cookiesToSet.forEach(({ name, value, options }: { name: string, value: string, options: CookieOptions }) =>
                        response.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // Refresh session if it exists
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
        const hasName = !!user.user_metadata?.full_name
        const hasYear = !!user.user_metadata?.year
        const isProfileComplete = hasName && hasYear
        
        const pathname = request.nextUrl.pathname
        const isSetupPage = pathname === '/setup'
        const isLogin = pathname.startsWith('/login')
        const isApi = pathname.startsWith('/api')
        const isStatic = pathname.match(/\.(.*)$/)

        if (!isProfileComplete && !isSetupPage && !isLogin && !isApi && !isStatic) {
            const url = request.nextUrl.clone()
            url.pathname = '/setup'
            return NextResponse.redirect(url)
        }

        if (isProfileComplete && isSetupPage) {
            const url = request.nextUrl.clone()
            url.pathname = '/'
            return NextResponse.redirect(url)
        }
    }

    return response
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
