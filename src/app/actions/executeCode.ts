'use server'

import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rateLimit'
import { headers } from 'next/headers'

export async function executeCode(sourceCode: string, problemId: string, language: string, submit: boolean = false) {
    // Rate limit
    const hdrs = await headers();
    const clientId = hdrs.get('x-forwarded-for') || hdrs.get('user-agent') || 'anonymous';
    const rl = rateLimit(`exec:${clientId}`, 15, 60 * 1000);
    if (!rl.allowed) {
        return { error: `Rate limited. Try again in ${Math.ceil(rl.retryAfterMs / 1000)}s.` };
    }

    // Limit source code size (500KB max)
    if (sourceCode.length > 500_000) {
        return { error: "Code too large. Keep it under 500KB." };
    }

    if (!sourceCode) return { error: "No code to execute." };
    if (!problemId) return { error: "Invalid problem ID." };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
        return { error: "You must be logged in to execute code." };
    }

    const backendUrl = process.env.NEXT_PUBLIC_EXECUTION_BACKEND_URL || 'https://ror-12-piston-api.hf.space';
    if (!backendUrl) {
        return { error: "Execution backend is not configured." };
    }

    const MAX_RETRIES = 2;
    const RETRY_DELAY_MS = 2000;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        // 30-second timeout per attempt
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30_000);

        try {
            const response = await fetch(`${backendUrl}/execute`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": process.env.EXECUTION_API_KEY || "super_secret_piston_key_2026"
                },
                body: JSON.stringify({
                    source_code: sourceCode,
                    language: language,
                    problem_id: problemId,
                    is_submit: submit,
                    user_id: user.id
                }),
                signal: controller.signal
            });

            clearTimeout(timeout);

            // Handle rate limiting from backend
            if (response.status === 429) {
                return { error: "Too many requests, try again in a second." };
            }

            // Retry on 500/502/503 (HF Spaces cold starts)
            if ([500, 502, 503].includes(response.status) && attempt < MAX_RETRIES) {
                console.warn(`Backend returned ${response.status}, retrying (attempt ${attempt + 1}/${MAX_RETRIES})...`);
                await new Promise(r => setTimeout(r, RETRY_DELAY_MS));
                continue;
            }

            if (!response.ok) {
                let errorMsg = `Backend Error (${response.status}): ${response.statusText}`;
                try {
                    const text = await response.text();
                    try {
                        const errData = JSON.parse(text);
                        if (errData.detail) {
                            errorMsg = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
                        }
                    } catch {
                        if (text && text.length < 500) {
                            errorMsg = text;
                        }
                    }
                } catch (e) {}
                console.error("Execute error:", errorMsg);
                return { error: errorMsg };
            }

            const data = await response.json();
            console.log("Execute response:", JSON.stringify(data).slice(0, 300));

            // Synchronous response: return full result directly
            return {
                job_id: data.job_id,
                status: data.status || 'completed',
                all_passed: data.all_passed ?? false,
                results: data.results || []
            };

        } catch (e: any) {
            clearTimeout(timeout);
            if (e.name === 'AbortError') {
                if (attempt < MAX_RETRIES) {
                    console.warn(`Request timed out, retrying (attempt ${attempt + 1}/${MAX_RETRIES})...`);
                    continue;
                }
                return { error: "Execution timed out after 30s. The server may be overloaded — try again." };
            }
            if (attempt < MAX_RETRIES) {
                console.warn(`Connection error, retrying (attempt ${attempt + 1}/${MAX_RETRIES})...`);
                await new Promise(r => setTimeout(r, RETRY_DELAY_MS));
                continue;
            }
            console.error("Code execution API error:", e);
            return { error: `Connection to execution engine failed: ${e.message}` };
        }
    }

    return { error: "Execution failed after multiple retries. The backend may be down." };
}
