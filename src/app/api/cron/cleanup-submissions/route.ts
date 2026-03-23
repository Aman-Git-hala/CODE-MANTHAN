import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic' // Ensure it's not cached

export async function GET(request: Request) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        // Basic protection, though Vercel Cron uses specific headers too.
        // For simplicity allow if no secret set (dev) or matches.
        if (process.env.CRON_SECRET) {
            return new NextResponse('Unauthorized', { status: 401 });
        }
    }

    const supabase = await createClient()

    // cleanup logic: set code to NULL for submissions older than 7 days
    // Note: 'contest_submissions' table

    // Calculate date 7 days ago
    const date = new Date()
    date.setDate(date.getDate() - 7)
    const sevenDaysAgo = date.toISOString()

    const { error } = await supabase
        .from('contest_submissions')
        .update({ code: null })
        .lt('created_at', sevenDaysAgo)
        .not('code', 'is', null) // Only update if not already null

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'Old submissions cleaned up' })
}
