import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { Trophy, Clock, Medal } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LeaderboardPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const supabase = await createClient();

    const { data: contest } = await supabase
        .from('contests')
        .select('title')
        .eq('id', id)
        .single();

    if (!contest) notFound();

    const { data: participants } = await supabase
        .from('contest_participants')
        .select(`
            score,
            last_submission_time,
            user_id
        `)
        .eq('contest_id', id)
        .order('score', { ascending: false })
        .order('last_submission_time', { ascending: true });

    // Fetch user details manually or via join if public profile exists
    // For now assuming we might not have a public profiles table joined easily, 
    // or we can fetch auth.users if we have permissions?
    // Actually auth.users is not typically selectable. 
    // We should have a 'profiles' table.
    // If profiles table exists, we join. If not, we might show Anonymous or User ID.
    // Let's assume we need to join 'profiles' if it exists, or just show ID/placeholder.
    // For this playground, let's try to fetch email from auth.users (likely restricted) or assume profiles.
    // I'll show "Participant {Last 4 of ID}" as fallback.

    return (
        <div className="max-w-4xl mx-auto py-12">
            <header className="text-center mb-12">
                <h2 className="text-orange-500 font-black uppercase tracking-widest text-xs mb-4">Live Standings</h2>
                <h1 className="text-4xl font-black text-white">{contest.title} Leaderboard</h1>
            </header>

            <div className="bg-zinc-900/30 border border-white/5 rounded-3xl overflow-hidden backdrop-blur-md">
                <table className="w-full text-left">
                    <thead className="bg-white/5 border-b border-white/5">
                        <tr>
                            <th className="p-6 text-xs font-black uppercase tracking-widest text-zinc-500">Rank</th>
                            <th className="p-6 text-xs font-black uppercase tracking-widest text-zinc-500">Participant</th>
                            <th className="p-6 text-xs font-black uppercase tracking-widest text-zinc-500 text-right">Score</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {participants && participants.length > 0 ? (
                            participants.map((p, index) => (
                                <tr key={p.user_id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-6">
                                        <div className={`
                                            w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm
                                            ${index === 0 ? 'bg-yellow-500 text-black' :
                                                index === 1 ? 'bg-zinc-400 text-black' :
                                                    index === 2 ? 'bg-orange-700 text-white' :
                                                        'bg-zinc-800 text-zinc-500'}
                                        `}>
                                            {index + 1}
                                        </div>
                                    </td>
                                    <td className="p-6 font-medium text-zinc-300">
                                        Participant <span className="font-mono text-zinc-600 text-xs ml-2">{p.user_id.slice(0, 8)}</span>
                                    </td>
                                    <td className="p-6 text-right">
                                        <div className="font-black text-white text-lg">{p.score}</div>
                                        {p.last_submission_time && (
                                            <div className="text-[10px] text-zinc-600 font-mono">
                                                Last: {new Date(p.last_submission_time).toLocaleTimeString()}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={3} className="p-12 text-center text-zinc-500">
                                    No participants yet. Be the first to join!
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
