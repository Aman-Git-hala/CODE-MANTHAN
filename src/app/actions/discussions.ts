'use server'

import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rateLimit'

// Strip HTML and limit length
function sanitize(text: string, maxLength: number = 2000): string {
    return text
        .replace(/<[^>]*>/g, '')
        .trim()
        .slice(0, maxLength);
}

// Get discussions for a problem + identify admin user IDs
export async function getDiscussions(problemId: string) {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('discussions')
        .select('id, content, parent_id, created_at, user_id')
        .eq('problem_id', problemId)
        .order('created_at', { ascending: true });

    if (error) {
        return { error: error.message, discussions: [], adminUserIds: [] };
    }

    // Identify admin user IDs from the discussions
    // We check if the current user is admin, then their user_id is known
    // For a more robust solution, use a profiles table with a role field
    const adminUserIds: string[] = [];
    const adminEmail = 'admin@du.ac.in';

    if (adminEmail && data && data.length > 0) {
        // Get current user to check if they're admin
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email === adminEmail) {
            // Current user is admin — mark their user_id
            adminUserIds.push(user.id);
        }

        // Also check: if there are discussion user_ids that we haven't identified,
        // try to match them. We can use the supabase admin API if service role is available.
        // For now, we'll also try to look up users by checking submissions table
        // (which stores user_id) and cross-referencing. But the simplest is to just
        // identify based on current user.

        // Alternative: store admin user IDs in an env variable for quick lookup
        const adminUserIdEnv = process.env.ADMIN_USER_ID;
        if (adminUserIdEnv && !adminUserIds.includes(adminUserIdEnv)) {
            adminUserIds.push(adminUserIdEnv);
        }
    }

    return { discussions: data || [], adminUserIds };
}

// Post a discussion or reply
export async function postDiscussion(problemId: string, content: string, parentId?: string) {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'Log in to post.' };

    // Rate limit: 10 posts per minute
    const rl = rateLimit(`discussion:${user.id}`, 10, 60 * 1000);
    if (!rl.allowed) {
        return { error: `Slow down. Try again in ${Math.ceil(rl.retryAfterMs / 1000)}s.` };
    }

    const clean = sanitize(content);
    if (!clean || clean.length < 1) return { error: 'Write something first.' };

    const { data, error } = await supabase
        .from('discussions')
        .insert({
            problem_id: problemId,
            user_id: user.id,
            content: clean,
            parent_id: parentId || null
        })
        .select('id, content, parent_id, created_at, user_id')
        .single();

    if (error) {
        console.error('Discussion insert error:', error);
        return { error: 'Failed to post. Try again.' };
    }

    return { discussion: data };
}

// Delete own discussion
export async function deleteDiscussion(discussionId: string) {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'Log in first.' };

    const rl = rateLimit(`delete:${user.id}`, 20, 60 * 1000);
    if (!rl.allowed) return { error: 'Slow down.' };

    const { error } = await supabase
        .from('discussions')
        .delete()
        .eq('id', discussionId)
        .eq('user_id', user.id);

    if (error) return { error: 'Failed to delete.' };
    return { success: true };
}
