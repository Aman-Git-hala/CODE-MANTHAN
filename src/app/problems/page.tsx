import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { ChevronRight, Zap, Trophy, Filter, Plus } from 'lucide-react';
import ProblemUploadForm from '@/components/ProblemUploadForm';

export default async function ProblemsPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const isSuperuser = user?.email === 'admin@du.ac.in';

    const { data: problems } = await supabase
        .from('problems')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: false });

    return (
        <div className="max-w-6xl mx-auto space-y-12">
            <header className="flex items-end justify-between">
                <div>
                    <div className="flex items-center gap-2 text-orange-500 mb-2">
                        <Trophy size={20} />
                        <span className="text-xs font-black uppercase tracking-widest">Problems</span>
                    </div>
                    <h1 className="text-4xl font-black tracking-tight text-white">Problems</h1>
                    <p className="text-zinc-500 mt-2">Pick one and start coding.</p>
                </div>

                <div className="flex gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors text-sm font-bold">
                        <Filter size={16} />
                        Filter
                    </button>
                    {isSuperuser && (
                        <Link href="#upload" className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 text-white hover:from-orange-500 hover:to-red-500 transition-colors text-sm font-bold shadow-lg shadow-orange-900/20">
                            <Plus size={16} />
                            Add Problem
                        </Link>
                    )}
                </div>
            </header>

            {isSuperuser && (
                <section id="upload" className="mb-12">
                    <ProblemUploadForm />
                </section>
            )}

            <div className="grid gap-4">
                {(!problems || problems.length === 0) ? (
                    <div className="text-center py-12 bg-white/5 rounded-3xl border border-white/5">
                        <Trophy className="mx-auto h-12 w-12 text-zinc-600 mb-4" />
                        <h3 className="text-xl font-bold text-zinc-400">Nothing here yet</h3>
                        <p className="text-zinc-500 mt-2">Problems will show up here once they&apos;re added.</p>
                    </div>
                ) : (
                    problems.map((problem) => (
                        <Link key={problem.id} href={`/problems/${problem.id}`} className="group block">
                            <div className="flex items-center justify-between p-6 bg-[#0a0a0a]/40 border border-white/5 rounded-2xl hover:border-orange-500/30 hover:bg-white/5 transition-all duration-300 backdrop-blur-sm group-hover:transform group-hover:scale-[1.01]">
                                <div className="flex items-center gap-6">
                                    <div className="w-12 h-12 rounded-xl bg-zinc-900/50 flex items-center justify-center border border-white/5 group-hover:border-orange-500/20 transition-colors">
                                        <Zap size={20} className="text-zinc-600 group-hover:text-orange-500 transition-colors" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-zinc-200 group-hover:text-white transition-colors">
                                            {problem.title}
                                        </h2>
                                        <div className="flex items-center gap-3 mt-1.5">
                                            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${problem.difficulty === 'Easy' ? 'text-green-400 bg-green-400/10' :
                                                problem.difficulty === 'Medium' ? 'text-yellow-400 bg-yellow-400/10' :
                                                    'text-red-400 bg-red-400/10'
                                                }`}>
                                                {problem.difficulty}
                                            </span>
                                            <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">• JavaScript</span>
                                            <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">• 50 XP</span>
                                        </div>
                                    </div>
                                </div>
                                <ChevronRight className="text-zinc-700 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" />
                            </div>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
}