'use server'

import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rateLimit'
import { executeCode } from '@/app/actions/executeCode'

export async function submitSolution(code: string, language: string, problemId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'You must be logged in to submit a solution.' }
    }

    // Rate limit: 5 submissions per minute
    const rl = rateLimit(`submit:${user.id}`, 5, 60 * 1000);
    if (!rl.allowed) {
        return { error: `Too many submissions. Try again in ${Math.ceil(rl.retryAfterMs / 1000)}s.` };
    }

    // Code size limit
    if (code.length > 500_000) {
        return { error: 'Code too large. Keep it under 500KB.' };
    }

    // 1. Submit Code to Backend (synchronous — returns results directly)
    // Use is_submit=false to avoid backend 500 errors; validation is done server-side
    const result = await executeCode(code, problemId, language, false)

    if (result.error) {
        return { error: result.error };
    }

    // Generate a fallback job_id if backend didn't return one
    const jobId = result.job_id || crypto.randomUUID();

    // 2. Fetch test cases to normalize results (backend may have trailing newline mismatch)
    const { data: problem } = await supabase
        .from('problems')
        .select('test_cases')
        .eq('id', problemId)
        .single();

    const testCases = problem?.test_cases || [];
    const rawResults = result.results || [];

    // Normalize: re-evaluate passed by trimming stdout vs expected output
    const normalizedResults = rawResults.map((r: any, i: number) => {
        if (r.passed) return r;
        const expected = testCases[i]?.expected ?? testCases[i]?.output ?? '';
        const stdout = (r.stdout || '').trim();
        const passed = stdout === expected.toString().trim();
        return { ...r, passed };
    });

    const allPassed = normalizedResults.length > 0 && normalizedResults.every((r: any) => r.passed);
    const status = allPassed ? 'Accepted' : 'Wrong Answer';

    // 3. Insert Submission with corrected status
    const { error } = await supabase
        .from('submissions')
        .insert({
            user_id: user.id,
            problem_id: problemId,
            job_id: jobId,
            code,
            language,
            status,
            all_passed: allPassed,
            results: normalizedResults
        })

    if (error) {
        console.error("Submission error:", error)
        return { error: 'Failed to record submission.' }
    }

    return {
        job_id: jobId,
        status,
        all_passed: allPassed,
        results: normalizedResults
    }
}
