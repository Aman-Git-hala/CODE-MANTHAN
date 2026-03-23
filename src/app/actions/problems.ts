'use server'

import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rateLimit'
import { revalidatePath } from 'next/cache'

export async function uploadProblem(formData: FormData) {
    const supabase = await createClient()

    // Auth check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    // Rate limit: 5 problems per minute
    const rl = rateLimit(`upload:${user.id}`, 5, 60 * 1000);
    if (!rl.allowed) return { error: `Slow down. Try again in ${Math.ceil(rl.retryAfterMs / 1000)}s.` };

    if (user.email !== 'admin@du.ac.in') {
        return { error: 'Only admins can create problems.' }
    }

    // Extract
    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const difficulty = formData.get('difficulty') as string
    const testCasesRaw = formData.get('test_cases') as string
    const timeLimit = parseFloat(formData.get('time_limit') as string) || 1.0
    const memoryLimit = parseInt(formData.get('memory_limit') as string) || 128000
    const isPublic = formData.get('is_public') === 'on'

    // Slug
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')

    // Parse test cases
    let testCases
    try {
        testCases = JSON.parse(testCasesRaw)
    } catch (e) {
        return { error: 'Invalid test cases data.' }
    }

    if (!title || !slug || !description || !testCases || testCases.length === 0) {
        return { error: 'Fill in all required fields and add at least one test case.' }
    }

    // Insert
    const { error } = await supabase
        .from('problems')
        .insert({
            title,
            slug,
            description,
            difficulty,
            test_cases: testCases,
            time_limit: timeLimit,
            memory_limit: memoryLimit,
            is_public: isPublic
        })

    if (error) {
        console.error("Upload Error:", error)
        return { error: error.message }
    }

    revalidatePath('/problems')
    return { success: true }
}
