'use client'

import { useState, use, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Editor from '@monaco-editor/react';
import { Play, ChevronLeft, Loader2, FileText, Terminal as TerminalIcon, Clock, MemoryStick, CheckCircle2, XCircle, AlertTriangle, Cpu, MessageSquare, Send, Trash2, User, Shield } from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase'; // still used for problem fetch, auth, discussions
import { executeCode } from '@/app/actions/executeCode';
import { submitSolution } from '@/app/actions/submissions';
import { getDiscussions, postDiscussion, deleteDiscussion } from '@/app/actions/discussions';
import { motion, AnimatePresence } from 'framer-motion';

interface Problem {
    id: string;
    title: string;
    description: string;
    difficulty: string;
    test_cases?: any[];
    time_limit?: number;
    memory_limit?: number;
}

interface Discussion {
    id: string;
    content: string;
    parent_id: string | null;
    created_at: string;
    user_id: string;
}

const STARTERS: Record<string, string> = {
    javascript: `const input = require('fs').readFileSync('/dev/stdin', 'utf8').trim();
const lines = input.split('\\n');

// Parse your input here
// const n = parseInt(lines[0]);

// Solve and print the answer
console.log("your answer here");
`,
    python: `import sys
input_data = sys.stdin.read().strip()
lines = input_data.split('\\n')

# Parse your input here
# n = int(lines[0])

# Solve and print the answer
print("your answer here")
`,
    cpp: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

int main() {
    // Read input
    // int n;
    // cin >> n;

    // Solve and print the answer
    cout << "your answer here" << endl;

    return 0;
}
`,
    c: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main() {
    // Read input
    // int n;
    // scanf("%d", &n);

    // Solve and print the answer
    printf("your answer here\\n");

    return 0;
}
`,
    java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        // Read input
        // int n = sc.nextInt();

        // Solve and print the answer
        System.out.println("your answer here");
    }
}
`,
};

function getExtension(lang: string): string {
    return { javascript: 'js', python: 'py', cpp: 'cpp', c: 'c', java: 'java' }[lang] || 'txt';
}

function getMonacoLang(lang: string): string {
    return { javascript: 'javascript', python: 'python', cpp: 'cpp', c: 'c', java: 'java' }[lang] || 'plaintext';
}

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}

export default function ProblemDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);

    const router = useRouter();

    const [problem, setProblem] = useState<Problem | null>(null);
    const [loading, setLoading] = useState(true);
    const [code, setCode] = useState<string>(STARTERS.cpp);
    const [output, setOutput] = useState<string | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [language, setLanguage] = useState<'javascript' | 'python' | 'c' | 'cpp' | 'java'>('cpp');
    const [activeTab, setActiveTab] = useState<'output' | 'testcases'>('testcases');
    const [leftTab, setLeftTab] = useState<'description' | 'discussion'>('description');
    

    // Discussion state
    const [discussions, setDiscussions] = useState<Discussion[]>([]);
    const [discussionLoading, setDiscussionLoading] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [postingComment, setPostingComment] = useState(false);
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [adminUserIds, setAdminUserIds] = useState<Set<string>>(new Set());



    useEffect(() => {
        async function getProblem() {
            try {
                const { data, error } = await supabase
                    .from('problems')
                    .select('id, title, description, difficulty, test_cases, time_limit, memory_limit')
                    .eq('id', id)
                    .single();

                if (error) throw error;
                if (data) {
                    setProblem(data);
                    setCode(STARTERS[language]);
                }
            } catch (e) {
                console.error("Error loading problem:", e);
            } finally {
                setLoading(false);
            }
        }
        getProblem();

        // Get current user and check admin
        supabase.auth.getSession().then(({ data: { session } }) => {
            setCurrentUserId(session?.user?.id || null);
        });
    }, [id]);

    useEffect(() => {
        if (!loading) {
            const allStarters = Object.values(STARTERS);
            const isDefault = allStarters.some(s => code.trim() === s.trim()) || !code;
            if (isDefault) setCode(STARTERS[language]);
        }
    }, [language]);

    // Load discussions when tab switches
    const loadDiscussions = useCallback(async () => {
        setDiscussionLoading(true);
        const result = await getDiscussions(id);
        if (result.discussions) setDiscussions(result.discussions);
        // Track admin user IDs from server response
        if ((result as any).adminUserIds) {
            setAdminUserIds(new Set((result as any).adminUserIds));
        }
        setDiscussionLoading(false);
    }, [id]);

    useEffect(() => {
        if (leftTab === 'discussion') loadDiscussions();
    }, [leftTab, loadDiscussions]);

    // Normalize results: backend may report passed=false due to trailing newline mismatch.
    // Re-evaluate by trimming stdout and comparing against expected output.
    const normalizeResults = (rawResults: any[]) => {
        const testCases = problem?.test_cases || [];
        return rawResults.map((r: any, i: number) => {
            // If backend already says passed, trust it
            if (r.passed) return r;
            // Otherwise, re-check by trimming
            const expected = testCases[i]?.expected ?? testCases[i]?.output ?? '';
            const stdout = (r.stdout || '').trim();
            const passed = stdout === expected.toString().trim();
            return { ...r, passed };
        });
    };

    const handleRunCode = async () => {
        setIsRunning(true);
        setOutput(null);
        setActiveTab('output');
        const result = await executeCode(code, id, language, false);
        if (result.error) {
            setOutput(JSON.stringify({ error: result.error }));
        } else {
            const results = normalizeResults(result.results || []);
            const passedCount = results.filter((r: any) => r.passed).length;
            const total = results.length;
            setOutput(JSON.stringify({
                status: result.status || 'completed',
                allPassed: passedCount === total && total > 0,
                results,
                passed: passedCount,
                total
            }));
        }
        setIsRunning(false);
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        setOutput(null);
        setActiveTab('output');
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            setOutput(JSON.stringify({ error: "Log in to submit solutions." }));
            setIsSubmitting(false);
            return;
        }
        const result = await submitSolution(code, language, id);
        if (result?.error) {
            setOutput(JSON.stringify({ error: result.error }));
        } else {
            const results = normalizeResults(result.results || []);
            const passedCount = results.filter((r: any) => r.passed).length;
            const total = results.length;
            const allPassed = passedCount === total && total > 0;
            setOutput(JSON.stringify({
                status: result.status || 'completed',
                allPassed,
                results,
                passed: passedCount,
                total,
                message: allPassed ? 'Solution Accepted!' : 'Some tests failed.'
            }));

            // Navigate to leaderboard after a short delay on success
            if (allPassed) {
                setTimeout(() => router.push('/leaderboard'), 1500);
            }
        }
        setIsSubmitting(false);
    };

    const handlePostComment = async (parentId?: string) => {
        const text = parentId ? replyText : newComment;
        if (!text.trim()) return;

        setPostingComment(true);
        const result = await postDiscussion(id, text, parentId);
        if (result.error) {
            alert(result.error);
        } else {
            if (parentId) {
                setReplyText('');
                setReplyingTo(null);
            } else {
                setNewComment('');
            }
            loadDiscussions();
        }
        setPostingComment(false);
    };

    const handleDeleteComment = async (discussionId: string) => {
        const result = await deleteDiscussion(discussionId);
        if (result.error) {
            alert(result.error);
        } else {
            loadDiscussions();
        }
    };

    const sampleTests = problem?.test_cases?.slice(0, 2) || [];

    // Build threaded discussions
    const topLevel = discussions.filter(d => !d.parent_id);
    const replies = discussions.filter(d => d.parent_id);
    const getReplies = (parentId: string) => replies.filter(r => r.parent_id === parentId);

    if (loading) {
        return (
            <div className="h-full flex items-center justify-center">
                <Loader2 className="animate-spin text-orange-500" size={40} />
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-80px)] flex flex-col gap-4 max-w-7xl mx-auto">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-between items-center bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800 backdrop-blur-md"
            >
                <div className="flex items-center gap-4">
                    <Link href="/problems" className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 transition-colors">
                        <ChevronLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-xl font-bold text-white">{problem?.title}</h1>
                        <div className="flex items-center gap-2">
                            <span className={`text-[10px] uppercase font-black tracking-widest px-2 py-0.5 rounded ${problem?.difficulty === 'Easy' ? 'text-green-400 bg-green-400/10' :
                                problem?.difficulty === 'Medium' ? 'text-yellow-400 bg-yellow-400/10' :
                                    'text-red-400 bg-red-400/10'
                                }`}>
                                {problem?.difficulty}
                            </span>

                            <select
                                value={language}
                                onChange={(e) => setLanguage(e.target.value as any)}
                                className="bg-zinc-800 text-xs font-bold uppercase tracking-widest text-zinc-300 border border-zinc-700 rounded px-2 py-0.5 focus:outline-none focus:border-orange-500"
                            >
                                <option value="cpp">C++</option>
                                <option value="c">C</option>
                                <option value="java">Java</option>
                                <option value="python">Python</option>
                                <option value="javascript">JavaScript</option>
                            </select>

                            {problem?.time_limit && <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">• {problem.time_limit}s</span>}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={handleRunCode}
                        disabled={isRunning || isSubmitting}
                        className="flex items-center gap-2 px-4 py-2 bg-zinc-800 text-zinc-300 font-bold rounded-xl hover:bg-zinc-700 transition-colors disabled:opacity-50"
                    >
                        {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                        <span className="hidden sm:inline">Run</span>
                    </button>

                    <button
                        onClick={handleSubmit}
                        disabled={isRunning || isSubmitting}
                        className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-2 rounded-xl font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-green-900/20"
                    >
                        {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <span>Submit</span>}
                    </button>
                </div>
            </motion.div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-hidden">
                {/* Left Panel: Description / Discussion */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-zinc-900/30 border border-zinc-800 rounded-2xl flex flex-col overflow-hidden"
                >
                    {/* Left panel tabs */}
                    <div className="flex items-center gap-1 px-4 pt-3 border-b border-zinc-800/50">
                        <button
                            onClick={() => setLeftTab('description')}
                            className={`flex items-center gap-1.5 px-3 py-2 text-[10px] font-black uppercase tracking-widest rounded-t-lg transition-colors ${leftTab === 'description' ? 'text-white bg-zinc-800/50' : 'text-zinc-600 hover:text-zinc-400'
                                }`}
                        >
                            <FileText size={12} />
                            Description
                        </button>
                        <button
                            onClick={() => setLeftTab('discussion')}
                            className={`flex items-center gap-1.5 px-3 py-2 text-[10px] font-black uppercase tracking-widest rounded-t-lg transition-colors ${leftTab === 'discussion' ? 'text-white bg-zinc-800/50' : 'text-zinc-600 hover:text-zinc-400'
                                }`}
                        >
                            <MessageSquare size={12} />
                            Discussion
                            {discussions.length > 0 && (
                                <span className="text-[9px] bg-zinc-700 text-zinc-300 px-1.5 py-0.5 rounded-full ml-1">
                                    {discussions.length}
                                </span>
                            )}
                        </button>
                    </div>

                    {/* Left panel content */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {leftTab === 'description' ? (
                            <>
                                {/* Problem description */}
                                <div className="prose prose-invert prose-zinc max-w-none mb-6">
                                    <div className="text-zinc-300 leading-relaxed whitespace-pre-wrap text-sm">
                                        {problem?.description || "No description provided."}
                                    </div>
                                </div>

                                {/* Examples */}
                                {sampleTests.length > 0 && (
                                    <div className="space-y-3">
                                        <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Examples</h4>
                                        <p className="text-[11px] text-zinc-600 mb-2">
                                            Read input from <span className="text-zinc-400 font-bold">stdin</span>, print your answer to <span className="text-zinc-400 font-bold">stdout</span>.
                                        </p>
                                        {sampleTests.map((test: any, i: number) => (
                                            <div key={i} className="bg-black/30 border border-zinc-800 rounded-xl overflow-hidden">
                                                <div className="px-4 py-2 border-b border-zinc-800/50">
                                                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Example {i + 1}</span>
                                                </div>
                                                <div className="grid grid-cols-2 divide-x divide-zinc-800/50">
                                                    <div className="p-4">
                                                        <div className="text-[10px] text-zinc-600 uppercase font-bold mb-2">Input</div>
                                                        <pre className="text-zinc-300 text-sm font-mono whitespace-pre-wrap break-all leading-relaxed">{test.input}</pre>
                                                    </div>
                                                    <div className="p-4">
                                                        <div className="text-[10px] text-zinc-600 uppercase font-bold mb-2">Output</div>
                                                        <pre className="text-emerald-400 text-sm font-mono whitespace-pre-wrap break-all leading-relaxed">{test.output}</pre>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            /* Discussion Tab */
                            <div className="flex flex-col h-full">
                                {discussionLoading ? (
                                    <div className="flex items-center justify-center py-8">
                                        <Loader2 size={20} className="animate-spin text-zinc-500" />
                                    </div>
                                ) : (
                                    <div className="space-y-4 flex-1">
                                        {topLevel.length === 0 ? (
                                            <div className="text-center py-8">
                                                <MessageSquare size={24} className="text-zinc-700 mx-auto mb-2" />
                                                <p className="text-zinc-600 text-sm">No comments yet. Be the first.</p>
                                            </div>
                                        ) : (
                                            topLevel.map(d => {
                                                const isAdmin = adminUserIds.has(d.user_id);
                                                return (
                                                    <div key={d.id} className="space-y-2">
                                                        {/* Top-level comment */}
                                                        <div className={`rounded-xl p-3 ${isAdmin ? 'bg-amber-500/5 border border-amber-500/20' : 'bg-zinc-900/50 border border-zinc-800/50'}`}>
                                                            <div className="flex items-center justify-between mb-2">
                                                                <div className="flex items-center gap-2">
                                                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isAdmin ? 'bg-gradient-to-br from-amber-400 to-yellow-600' : 'bg-gradient-to-br from-orange-500 to-red-500'}`}>
                                                                        {isAdmin ? <Shield size={12} className="text-white" /> : <User size={12} className="text-white" />}
                                                                    </div>
                                                                    <span className={`text-[10px] font-bold uppercase tracking-widest ${isAdmin ? 'text-amber-400' : 'text-zinc-500'}`}>
                                                                        {isAdmin ? 'Admin' : d.user_id.slice(0, 8)}
                                                                    </span>
                                                                    {isAdmin && (
                                                                        <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">
                                                                            Staff
                                                                        </span>
                                                                    )}
                                                                    <span className="text-[10px] text-zinc-700">
                                                                        {timeAgo(d.created_at)}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-1">
                                                                    <button
                                                                        onClick={() => setReplyingTo(replyingTo === d.id ? null : d.id)}
                                                                        className="text-[10px] text-zinc-600 hover:text-zinc-400 px-2 py-1 rounded transition-colors"
                                                                    >
                                                                        Reply
                                                                    </button>
                                                                    {currentUserId === d.user_id && (
                                                                        <button
                                                                            onClick={() => handleDeleteComment(d.id)}
                                                                            className="text-zinc-700 hover:text-red-400 p-1 rounded transition-colors"
                                                                        >
                                                                            <Trash2 size={12} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <p className={`text-sm leading-relaxed whitespace-pre-wrap ${isAdmin ? 'text-amber-100' : 'text-zinc-300'}`}>{d.content}</p>
                                                        </div>

                                                        {/* Replies */}
                                                        {getReplies(d.id).map(reply => {
                                                            const isReplyAdmin = adminUserIds.has(reply.user_id);
                                                            return (
                                                                <div key={reply.id} className={`ml-6 rounded-xl p-3 ${isReplyAdmin ? 'bg-amber-500/5 border border-amber-500/15' : 'bg-zinc-900/30 border border-zinc-800/30'}`}>
                                                                    <div className="flex items-center justify-between mb-1">
                                                                        <div className="flex items-center gap-2">
                                                                            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${isReplyAdmin ? 'bg-gradient-to-br from-amber-400 to-yellow-600' : 'bg-gradient-to-br from-blue-500 to-purple-500'}`}>
                                                                                {isReplyAdmin ? <Shield size={10} className="text-white" /> : <User size={10} className="text-white" />}
                                                                            </div>
                                                                            <span className={`text-[10px] font-bold ${isReplyAdmin ? 'text-amber-400' : 'text-zinc-500'}`}>{isReplyAdmin ? 'Admin' : reply.user_id.slice(0, 8)}</span>
                                                                            {isReplyAdmin && <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">Staff</span>}
                                                                            <span className="text-[10px] text-zinc-700">{timeAgo(reply.created_at)}</span>
                                                                        </div>
                                                                        {currentUserId === reply.user_id && (
                                                                            <button onClick={() => handleDeleteComment(reply.id)} className="text-zinc-700 hover:text-red-400 p-1 rounded transition-colors">
                                                                                <Trash2 size={11} />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                    <p className={`text-sm leading-relaxed whitespace-pre-wrap ${isReplyAdmin ? 'text-amber-100' : 'text-zinc-400'}`}>{reply.content}</p>
                                                                </div>
                                                            );
                                                        })}

                                                        {/* Reply input */}
                                                        {replyingTo === d.id && (
                                                            <div className="ml-6 flex gap-2">
                                                                <input
                                                                    value={replyText}
                                                                    onChange={(e) => setReplyText(e.target.value)}
                                                                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handlePostComment(d.id)}
                                                                    placeholder="Write a reply..."
                                                                    className="flex-1 bg-black/30 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition-colors"
                                                                    maxLength={2000}
                                                                />
                                                                <button
                                                                    onClick={() => handlePostComment(d.id)}
                                                                    disabled={postingComment || !replyText.trim()}
                                                                    className="px-3 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg disabled:opacity-50 transition-colors"
                                                                >
                                                                    {postingComment ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                )}

                                {/* New comment input */}
                                <div className="mt-4 pt-3 border-t border-zinc-800/50">
                                    <div className="flex gap-2">
                                        <input
                                            value={newComment}
                                            onChange={(e) => setNewComment(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handlePostComment()}
                                            placeholder={currentUserId ? "Write a comment..." : "Log in to comment"}
                                            disabled={!currentUserId}
                                            className="flex-1 bg-black/30 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition-colors disabled:opacity-50"
                                            maxLength={2000}
                                        />
                                        <button
                                            onClick={() => handlePostComment()}
                                            disabled={postingComment || !newComment.trim() || !currentUserId}
                                            className="px-3 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg disabled:opacity-50 transition-colors"
                                        >
                                            {postingComment ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>

                {/* Right: Editor + Console */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="flex flex-col gap-3 overflow-hidden"
                >
                    <div className="flex-1 overflow-hidden rounded-2xl border border-zinc-800 bg-[#1e1e1e] shadow-2xl relative group min-h-0">
                        <div className="absolute top-0 right-0 p-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-[10px] text-zinc-500 font-mono bg-black/50 px-2 py-1 rounded">
                                solution.{getExtension(language)}
                            </span>
                        </div>
                        <Editor
                            height="100%"
                            language={getMonacoLang(language)}
                            theme="vs-dark"
                            value={code}
                            onChange={(value: string | undefined) => setCode(value || '')}
                            options={{
                                fontSize: 13,
                                minimap: { enabled: false },
                                padding: { top: 20, bottom: 20 },
                                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                                scrollBeyondLastLine: false,
                                smoothScrolling: true,
                                cursorSmoothCaretAnimation: "on",
                                renderValidationDecorations: 'off',
                                quickSuggestions: true,
                                suggestOnTriggerCharacters: true,
                                tabSize: 4,
                                wordWrap: 'on',
                            }}
                        />
                    </div>

                    {/* Output / Test Cases */}
                    <div className="h-56 bg-black border border-zinc-800 rounded-2xl flex flex-col shadow-inner overflow-hidden">
                        <div className="flex items-center gap-1 px-3 pt-2 border-b border-zinc-900">
                            <button
                                onClick={() => setActiveTab('testcases')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-t-lg transition-colors ${activeTab === 'testcases' ? 'text-white bg-zinc-900' : 'text-zinc-600 hover:text-zinc-400'
                                    }`}
                            >
                                <Cpu size={12} />
                                Test Cases
                            </button>
                            <button
                                onClick={() => setActiveTab('output')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-t-lg transition-colors ${activeTab === 'output' ? 'text-white bg-zinc-900' : 'text-zinc-600 hover:text-zinc-400'
                                    }`}
                            >
                                <TerminalIcon size={12} />
                                Output
                                {output && (() => {
                                    try {
                                        const r = JSON.parse(output);
                                        if (r.allPassed) return <span className="w-1.5 h-1.5 rounded-full bg-green-500 ml-1" />;
                                        return <span className="w-1.5 h-1.5 rounded-full bg-red-500 ml-1" />;
                                    } catch { return null; }
                                })()}
                            </button>
                        </div>

                        <div className="flex-1 p-3 font-mono text-sm overflow-y-auto">
                            {activeTab === 'testcases' ? (
                                <div className="space-y-2">
                                    {sampleTests.length > 0 ? sampleTests.map((test: any, i: number) => (
                                        <div key={i} className="p-2 bg-zinc-900/50 rounded-lg text-xs">
                                            <span className="text-zinc-500">Case {i + 1}:</span>
                                            <span className="text-zinc-300 ml-2 whitespace-pre-wrap">{test.input}</span>
                                            <span className="text-zinc-600 mx-2">→</span>
                                            <span className="text-emerald-400">{test.output}</span>
                                        </div>
                                    )) : (
                                        <div className="text-zinc-600 text-xs italic">No sample test cases.</div>
                                    )}
                                </div>
                            ) : (
                                <AnimatePresence mode="wait">
                                    {(isRunning || isSubmitting) ? (
                                        <motion.div key="running" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-zinc-500">
                                            <Loader2 size={14} className="animate-spin" />
                                            <span className="text-xs">{isSubmitting ? 'Submitting...' : 'Running...'}</span>
                                        </motion.div>
                                    ) : output ? (
                                        <div className="space-y-2">
                                            {(() => {
                                                try {
                                                    const result = JSON.parse(output);

                                                    if (result.error) {
                                                        return (
                                                            <div className={`p-3 rounded-lg text-xs border ${result.errorType === 'compile'
                                                                ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'
                                                                : 'bg-red-500/10 border-red-500/20 text-red-400'
                                                                }`}>
                                                                <div className="flex items-center gap-2 font-bold mb-1">
                                                                    {result.errorType === 'compile' ? <AlertTriangle size={14} /> : <XCircle size={14} />}
                                                                    {result.errorType === 'compile' ? 'Compilation Error' : 'Error'}
                                                                </div>
                                                                <pre className="whitespace-pre-wrap mt-1 opacity-80">{result.error}</pre>
                                                            </div>
                                                        );
                                                    }

                                                    if (result.results) {
                                                        return (
                                                            <div className="space-y-2">
                                                                <div className="flex items-center justify-between">
                                                                    <div className="flex items-center gap-2">
                                                                        {result.allPassed ? <CheckCircle2 size={16} className="text-green-400" /> : <XCircle size={16} className="text-red-400" />}
                                                                        <span className={`text-xs font-bold px-2 py-1 rounded ${result.allPassed ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                                                            {result.allPassed ? 'ALL TESTS PASSED' : 'TESTS FAILED'}
                                                                        </span>
                                                                        <span className="text-xs text-zinc-500">{result.passed}/{result.total}</span>
                                                                    </div>
                                                                    {(result.time || result.memory) && (
                                                                        <div className="flex items-center gap-3 text-[10px] text-zinc-600">
                                                                            {result.time && <span className="flex items-center gap-1"><Clock size={10} />{result.time}s</span>}
                                                                            {result.memory && <span className="flex items-center gap-1"><MemoryStick size={10} />{Math.round(result.memory)}KB</span>}
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {result.results.map((r: any, i: number) => (
                                                                    <div key={i} className={`p-2 rounded-lg border text-xs font-mono ${r.passed ? 'bg-green-900/10 border-green-900/20' : r.timed_out ? 'bg-yellow-900/10 border-yellow-900/20' : 'bg-red-900/10 border-red-900/20'}`}>
                                                                        <span className={r.passed ? 'text-green-400 font-bold' : r.timed_out ? 'text-yellow-400 font-bold' : 'text-red-400 font-bold'}>
                                                                            Case {i + 1}: {r.passed ? 'Passed' : r.timed_out ? 'Time Limit Exceeded' : 'Failed'}
                                                                        </span>
                                                                        {!r.passed && (
                                                                            <div className="space-y-1 mt-2 text-zinc-400">
                                                                                {r.stdout && <div>Output: <span className="text-white whitespace-pre-wrap break-all">{r.stdout}</span></div>}
                                                                                {r.stderr && <div>Error: <span className="text-red-400 whitespace-pre-wrap break-all">{r.stderr}</span></div>}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                        {result.message && (
                                                            <div className="text-zinc-400 mt-2">{result.message}</div>
                                                        )}
                                                    </div>
                                                );
                                            }
                                            return <div className="text-zinc-300">{output}</div>;
                                        } catch (e) {
                                            return <div className="text-zinc-300 whitespace-pre-wrap">{output}</div>;
                                        }
                                    })()}
                                </div>
                            ) : (
                                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-zinc-700 italic text-xs">
                                    {"// Hit Run to see output"}
                                </motion.div>
                            )}
                        </AnimatePresence>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}