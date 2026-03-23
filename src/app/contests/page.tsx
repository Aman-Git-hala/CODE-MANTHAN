import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Trophy, Calendar, Clock, Plus, ChevronRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ContestsPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const isSuperuser = user?.email === 'admin@du.ac.in';

    const { data: contests } = await supabase
        .from('contests')
        .select('*')
        .order('start_time', { ascending: false });

    const now = new Date();
    const activeContests = contests?.filter(c => new Date(c.start_time) <= now && new Date(c.end_time) > now) || [];
    const upcomingContests = contests?.filter(c => new Date(c.start_time) > now) || [];
    const pastContests = contests?.filter(c => new Date(c.end_time) <= now) || [];

    return (
        <div className="max-w-6xl mx-auto space-y-12 pb-20">
            <header className="flex items-end justify-between">
                <div>
                    <div className="flex items-center gap-2 text-orange-500 mb-2">
                        <Trophy size={20} />
                        <span className="text-xs font-black uppercase tracking-widest">Contests</span>
                    </div>
                    <h1 className="text-4xl font-black tracking-tight text-white">Contests</h1>
                    <p className="text-zinc-500 mt-2">Timed coding rounds. Join one to compete.</p>
                </div>

                {isSuperuser && (
                    <Link href="/contests/create" className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 text-white hover:from-orange-500 hover:to-red-500 transition-colors text-sm font-bold shadow-lg shadow-orange-900/20">
                        <Plus size={16} />
                        Create Contest
                    </Link>
                )}
            </header>

            <div className="space-y-12">
                {/* Active Contests */}
                {activeContests.length > 0 && (
                    <section>
                        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            Active Now
                        </h2>
                        <div className="grid gap-4">
                            {activeContests.map(contest => (
                                <ContestCard key={contest.id} contest={contest} status="active" />
                            ))}
                        </div>
                    </section>
                )}

                {/* Upcoming Contests */}
                {upcomingContests.length > 0 && (
                    <section>
                        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <Calendar size={18} className="text-zinc-500" />
                            Upcoming
                        </h2>
                        <div className="grid gap-4">
                            {upcomingContests.map(contest => (
                                <ContestCard key={contest.id} contest={contest} status="upcoming" />
                            ))}
                        </div>
                    </section>
                )}

                {/* Past Contests */}
                <section>
                    <h2 className="text-xl font-bold text-zinc-500 mb-6 flex items-center gap-2">
                        <Clock size={18} />
                        Past Contests
                    </h2>
                    <div className="grid gap-4 opacity-60 hover:opacity-100 transition-opacity">
                        {pastContests.length > 0 ? (
                            pastContests.map(contest => (
                                <ContestCard key={contest.id} contest={contest} status="past" />
                            ))
                        ) : (
                            <p className="text-zinc-600">No past contests.</p>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}

function ContestCard({ contest, status }: { contest: any, status: 'active' | 'upcoming' | 'past' }) {
    return (
        <Link href={`/contests/${contest.id}`} className="group block">
            <div className={`
                flex items-center justify-between p-6 rounded-2xl border transition-all duration-300 backdrop-blur-sm
                ${status === 'active'
                    ? 'bg-gradient-to-r from-orange-900/10 to-transparent border-orange-500/30 hover:border-orange-500/50'
                    : 'bg-[#0a0a0a]/40 border-white/5 hover:border-white/10 hover:bg-white/5'}
            `}>
                <div>
                    <h3 className="text-xl font-bold text-zinc-200 group-hover:text-white transition-colors">
                        {contest.title}
                    </h3>
                    <p className="text-sm text-zinc-500 mt-1 line-clamp-1">{contest.description}</p>
                    <div className="flex items-center gap-4 mt-3 text-xs font-mono text-zinc-400">
                        <span>Start: {new Date(contest.start_time).toLocaleString()}</span>
                        <span>End: {new Date(contest.end_time).toLocaleString()}</span>
                    </div>
                </div>
                <ChevronRight className="text-zinc-700 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" />
            </div>
        </Link>
    );
}
