import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const ALLOWED_DOMAINS = [
    'ce.du.ac.in',
    'ece.du.ac.in',
    'ee.du.ac.in',
    'fot.du.ac.in',
    'du.ac.in'
]

export async function GET(request: Request) {
    const requestUrl = new URL(request.url)
    const code = requestUrl.searchParams.get('code')

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        
        if (!error) {
            const { data: { user } } = await supabase.auth.getUser()
            
            if (user && user.email) {
                const domain = user.email.split('@')[1]?.toLowerCase()
                
                if (!domain || !ALLOWED_DOMAINS.includes(domain)) {
                    // Invalid domain, sign out immediately
                    await supabase.auth.signOut()
                    
                    // Redirect to login with an error message
                    const errorUrl = new URL('/login', request.url)
                    errorUrl.searchParams.set('error', 'Access denied. Only university emails are allowed.')
                    return NextResponse.redirect(errorUrl)
                }
            }
            
            // Success, valid domain
            return NextResponse.redirect(new URL('/', request.url))
        } else {
            // Auth error
            const errorUrl = new URL('/login', request.url)
            errorUrl.searchParams.set('error', error.message || 'Authentication failed')
            return NextResponse.redirect(errorUrl)
        }
    }

    // Fallback if no code
    return NextResponse.redirect(new URL('/login', request.url))
}
