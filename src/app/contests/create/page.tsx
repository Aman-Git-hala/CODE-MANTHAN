'use client'

import { useState, useEffect } from 'react';
import { createContest } from '@/app/actions/contests';
import { useRouter } from 'next/navigation';
import { Loader2, Calendar, Trophy, Plus, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function CreateContestPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [availableProblems, setAvailableProblems] = useState<any[]>([]);
    const [selectedProblems, setSelectedProblems] = useState<string[]>([]);

    // Fetch available problems for selection
    useEffect(() => {
        const supabase = createClient();
        async function fetchProblems() {
            const { data } = await supabase.from('problems').select('id, title, difficulty');
            if (data) setAvailableProblems(data);
        }
        fetchProblems();
    }, []);

    const toggleProblem = (id: string) => {
        if (selectedProblems.includes(id)) {
            setSelectedProblems(selectedProblems.filter(p => p !== id));
        } else {
            setSelectedProblems([...selectedProblems, id]);
        }
    };

    async function handleSubmit(formData: FormData) {
        setLoading(true);
        formData.append('problem_ids', JSON.stringify(selectedProblems));

        const result = await createContest(formData);

        if (result?.error) {
            alert(result.error);
        } else {
            router.push('/contests');
        }
        setLoading(false);
    }

    return (
        <div className="max-w-2xl mx-auto py-10">
            <h1 className="text-3xl font-black text-white mb-8">Create New Contest</h1>

            <form action={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Title</label>
                    <input name="title" required className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Description</label>
                    <textarea name="description" rows={3} className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Start Time</label>
                        <input name="start_time" type="datetime-local" required className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">End Time</label>
                        <input name="end_time" type="datetime-local" required className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Select Problems</label>
                    <div className="bg-zinc-900/30 border border-white/10 rounded-xl p-4 max-h-60 overflow-y-auto space-y-2">
                        {availableProblems.map(problem => (
                            <div
                                key={problem.id}
                                onClick={() => toggleProblem(problem.id)}
                                className={`
                                    p-3 rounded-lg border cursor-pointer flex items-center justify-between transition-colors
                                    ${selectedProblems.includes(problem.id)
                                        ? 'bg-orange-500/20 border-orange-500/40 text-orange-200'
                                        : 'bg-black/20 border-white/5 text-zinc-400 hover:bg-white/5'}
                                `}
                            >
                                <span className="text-sm font-bold">{problem.title}</span>
                                <span className="text-xs uppercase px-2 py-0.5 rounded bg-black/40">{problem.difficulty}</span>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-zinc-500 mt-2">{selectedProblems.length} problems selected</p>
                </div>

                <button
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-orange-600 to-red-600 text-white font-bold py-4 rounded-xl hover:from-orange-500 hover:to-red-500 transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading ? <Loader2 size={20} className="animate-spin" /> : 'Create Contest'}
                </button>
            </form>
        </div>
    );
}
