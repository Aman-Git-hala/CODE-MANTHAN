'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { executeCode } from '@/app/actions/executeCode'

// --- Types ---
export interface Contest {
    id: string
    title: string
    description: string
    start_time: string
    end_time: string
    created_by: string
}

export interface ContestProblem {
    problem_id: string
    points: number
    order: number
}

// --- Actions ---

export async function createContest(formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user || user.email !== 'admin@du.ac.in') {
        return { error: 'Unauthorized' }
    }

    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const startTime = formData.get('start_time') as string
    const endTime = formData.get('end_time') as string
    const problemIdsJson = formData.get('problem_ids') as string // JSON array of problem IDs

    if (!title || !startTime || !endTime || !problemIdsJson) {
        return { error: 'Missing required fields' }
    }

    let problemIds: string[] = []
    try {
        problemIds = JSON.parse(problemIdsJson)
    } catch (e) {
        return { error: 'Invalid problem selection' }
    }

    // 1. Create Contest
    const { data: contest, error: contestError } = await supabase
        .from('contests')
        .insert({
            title,
            description,
            start_time: new Date(startTime).toISOString(),
            end_time: new Date(endTime).toISOString(),
            created_by: user.id
        })
        .select()
        .single()

    if (contestError) {
        console.error('Error creating contest:', contestError)
        return { error: 'Failed to create contest' }
    }

    // 2. Link Problems
    if (problemIds.length > 0) {
        const contestProblems = problemIds.map((pid, index) => ({
            contest_id: contest.id,
            problem_id: pid,
            points: 100, // Default points, could be dynamic
            "order": index + 1
        }))

        const { error: linkError } = await supabase
            .from('contest_problems')
            .insert(contestProblems)

        if (linkError) {
            console.error('Error linking problems:', linkError)
            return { error: 'Contest created but failed to link problems.' }
        }
    }

    revalidatePath('/contests')
    return { success: true, contestId: contest.id }
}

export async function joinContest(contestId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Must be logged in' }

    // Check if already joined
    const { data: existing } = await supabase
        .from('contest_participants')
        .select('contest_id')
        .eq('contest_id', contestId)
        .eq('user_id', user.id)
        .single()

    if (existing) return { success: true, message: 'Already joined' }

    const { error } = await supabase
        .from('contest_participants')
        .insert({
            contest_id: contestId,
            user_id: user.id,
            score: 0
        })

    if (error) {
        return { error: 'Failed to join contest' }
    }

    revalidatePath(`/contests/${contestId}`)
    return { success: true }
}

export async function submitContestSolution(code: string, language: string, contestId: string, problemId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Unauthorized' }

    // 1. Verify Contest is Active
    const { data: contest } = await supabase
        .from('contests')
        .select('start_time, end_time')
        .eq('id', contestId)
        .single()

    if (!contest) return { error: 'Contest not found' }
    const now = new Date()
    if (now < new Date(contest.start_time)) return { error: 'Contest has not started yet' }
    if (now > new Date(contest.end_time)) return { error: 'Contest has ended' }

    // 2. Execute code (use is_submit=false to avoid backend 500; validation done server-side)
    const result = await executeCode(code, problemId, language, false)

    if (result.error) {
        return { error: result.error };
    }

    // Generate a fallback job_id if backend didn't return one
    const jobId = result.job_id || crypto.randomUUID();

    // Fetch test cases to normalize results (backend may have trailing newline mismatch)
    const { data: problemData } = await supabase
        .from('problems')
        .select('test_cases')
        .eq('id', problemId)
        .single();

    const testCases = problemData?.test_cases || [];
    const rawResults = result.results || [];

    // Normalize: re-evaluate passed by trimming stdout vs expected output
    const normalizedResults = rawResults.map((r: any, i: number) => {
        if (r.passed) return r;
        const expected = testCases[i]?.expected ?? testCases[i]?.output ?? '';
        const stdout = (r.stdout || '').trim();
        const passed = stdout === expected.toString().trim();
        return { ...r, passed };
    });

    const passedCount = normalizedResults.filter((r: any) => r.passed).length;
    const allPassed = normalizedResults.length > 0 && normalizedResults.every((r: any) => r.passed);
    const status = allPassed ? 'Accepted' : 'Wrong Answer';

    const { error: subError } = await supabase
        .from('contest_submissions')
        .insert({
            contest_id: contestId,
            problem_id: problemId,
            user_id: user.id,
            job_id: jobId,
            code,
            language,
            status,
            test_cases_passed: passedCount
        })

    if (subError) return { error: 'Failed to record submission' }

    // 4. Update participant score if all passed
    if (allPassed) {
        const { data: cpData } = await supabase
            .from('contest_problems')
            .select('points')
            .eq('contest_id', contestId)
            .eq('problem_id', problemId)
            .single()

        const points = cpData?.points || 100;

        // Check if this problem was already solved by the user
        const { data: prevAccepted } = await supabase
            .from('contest_submissions')
            .select('id')
            .eq('contest_id', contestId)
            .eq('problem_id', problemId)
            .eq('user_id', user.id)
            .eq('status', 'Accepted')
            .limit(2)

        // Only award points if this is the first accepted submission for this problem
        const isFirstAccepted = !prevAccepted || prevAccepted.length <= 1;
        if (isFirstAccepted) {
            await supabase.rpc('increment_score', {
                p_contest_id: contestId,
                p_user_id: user.id,
                p_points: points
            }).then(({ error }) => {
                // Fallback: direct update if RPC doesn't exist
                if (error) {
                    supabase
                        .from('contest_participants')
                        .update({
                            score: points,
                            last_submission_time: new Date().toISOString()
                        })
                        .eq('contest_id', contestId)
                        .eq('user_id', user.id)
                        .then(() => {});
                }
            });
        }
    }

    revalidatePath(`/contests/${contestId}`)

    return {
        job_id: jobId,
        status,
        all_passed: allPassed,
        results: normalizedResults
    }
}
