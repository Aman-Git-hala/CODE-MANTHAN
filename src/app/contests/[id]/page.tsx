import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Calendar, Clock, Trophy, Play, CheckCircle2, Lock } from 'lucide-react';
import { joinContest } from '@/app/actions/contests';
import ContestTimer from '@/components/ContestTimer'; // We'll create this component
import JoinContestButton from '@/components/JoinContestButton'; // And this one

export default async function ContestDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Fetch Contest
    const { data: contest } = await supabase
        .from('contests')
        .select('*')
        .eq('id', id)
        .single();

    if (!contest) notFound();

    // Check if user joined
    let isParticipant = false;
    if (user) {
        const { data: participant } = await supabase
            .from('contest_participants')
            .select('contest_id')
            .eq('contest_id', id)
            .eq('user_id', user.id)
            .single();
        isParticipant = !!participant;
    }

    // Fetch Problems (only if active)
    const now = new Date();
    const startTime = new Date(contest.start_time);
    const endTime = new Date(contest.end_time);
    const isActive = now >= startTime && now <= endTime;
    const isUpcoming = now < startTime;
    const isEnded = now > endTime;

    let problems: any[] = [];
    if (isActive || isEnded) { // Allow viewing problems after contest too? Maybe.
        const { data } = await supabase
            .from('contest_problems')
            .select(`
                points,
                order,
                problems (
                    id,
                    title,
                    difficulty,
                    slug
                )
            `)
            .eq('contest_id', id)
            .order('order', { ascending: true });

        problems = data || [];
    }

    // Fetch user submissions for these problems to show status
    let submissions: any[] = [];
    if (user && (isActive || isEnded)) {
        const { data } = await supabase
            .from('contest_submissions')
            .select('problem_id, status')
            .eq('contest_id', id)
            .eq('user_id', user.id);
        submissions = data || [];
    }

    return (
        <div className="max-w-5xl mx-auto py-12 space-y-12">
            {/* Header */}
            <div className="bg-zinc-900/30 border border-white/5 rounded-3xl p-8 backdrop-blur-md">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <div className="flex items-center gap-2 text-orange-500 mb-2">
                            <Trophy size={18} />
                            <span className="text-xs font-black uppercase tracking-widest">Contest</span>
                        </div>
                        <h1 className="text-4xl font-black text-white mb-4">{contest.title}</h1>
                        <p className="text-zinc-400 max-w-2xl">{contest.description}</p>
                    </div>

                    <div className="text-right">
                        <ContestTimer startTime={contest.start_time} endTime={contest.end_time} />
                    </div>
                </div>

                <div className="flex items-center gap-6 text-sm text-zinc-500 font-mono border-t border-white/5 pt-6 mt-6">
                    <div className="flex items-center gap-2">
                        <Calendar size={16} />
                        <span>{startTime.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Clock size={16} />
                        <span>{endTime.toLocaleString()}</span>
                    </div>
                </div>

                <div className="mt-8 flex gap-4">
                    {!isParticipant && !isEnded && (
                        <JoinContestButton contestId={id} />
                    )}
                    {isParticipant && (
                        <div className="flex items-center gap-2 text-green-400 bg-green-900/20 px-4 py-2 rounded-xl font-bold border border-green-500/20">
                            <CheckCircle2 size={18} />
                            Registered
                        </div>
                    )}
                    <Link href={`/contests/${id}/leaderboard`} className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors font-bold text-white flex items-center gap-2">
                        <Trophy size={18} />
                        Leaderboard
                    </Link>
                </div>
            </div>

            {/* Problems List */}
            <div>
                <h2 className="text-2xl font-bold text-white mb-6">Problems</h2>
                {isUpcoming ? (
                    <div className="text-center py-20 bg-zinc-900/20 rounded-3xl border border-white/5">
                        <Lock className="mx-auto h-12 w-12 text-zinc-700 mb-4" />
                        <h3 className="text-xl font-bold text-zinc-500">Problems are locked</h3>
                        <p className="text-zinc-600 mt-2">Wait for the contest to start.</p>
                    </div>
                ) : (
                    <div className="grid gap-3">
                        {problems.length === 0 ? (
                            <p className="text-zinc-500">No problems added to this contest.</p>
                        ) : (
                            problems.map((item: any) => {
                                const solved = submissions.some(s => s.problem_id === item.problems.id && s.status === 'Accepted');
                                const attempted = submissions.some(s => s.problem_id === item.problems.id);

                                return (
                                    <Link
                                        key={item.problems.id}
                                        href={`/contests/${id}/problem/${item.problems.id}`}
                                        className="block group"
                                    >
                                        <div className="flex items-center justify-between p-4 bg-[#0a0a0a]/40 border border-white/5 rounded-xl hover:border-orange-500/30 hover:bg-white/5 transition-all">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${solved ? 'bg-green-500/10 border-green-500/20 text-green-500' : 'bg-zinc-900 border-white/5 text-zinc-600'}`}>
                                                    {solved ? <CheckCircle2 size={20} /> : <span className="font-mono font-bold">{item.order}</span>}
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-zinc-200 group-hover:text-white transition-colors">{item.problems.title}</h3>
                                                    <div className="flex gap-2 mt-1">
                                                        <span className={`text-[10px] uppercase font-black px-1.5 py-0.5 rounded ${item.problems.difficulty === 'Easy' ? 'text-green-400 bg-green-400/10' :
                                                                item.problems.difficulty === 'Medium' ? 'text-yellow-400 bg-yellow-400/10' :
                                                                    'text-red-400 bg-red-400/10'
                                                            }`}>{item.problems.difficulty}</span>
                                                        <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded text-orange-400 bg-orange-400/10">{item.points} PTS</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <Play size={16} className="text-zinc-700 group-hover:text-orange-500 transition-colors" />
                                        </div>
                                    </Link>
                                )
                            })
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
