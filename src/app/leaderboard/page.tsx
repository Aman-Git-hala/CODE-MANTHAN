'use client'

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Trophy, Medal, Crown } from 'lucide-react';
import Image from 'next/image';

const YEAR_FILTERS = ['All', '1st Year', '2nd Year', '3rd Year'];

interface LeaderboardEntry {
    user_id: string;
    full_name: string;
    avatar_url: string | null;
    year: string | null;
    easy_solved: number;
    medium_solved: number;
    hard_solved: number;
    total_solved: number;
}

export default function LeaderboardPage() {
    const [rankings, setRankings] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [yearFilter, setYearFilter] = useState('All');
    const [supabase] = useState(() => createClient());

    useEffect(() => {
        async function fetchLeaderboard() {
            setLoading(true);
            try {
                let query = supabase
                    .from('leaderboard')
                    .select('*')
                    .order('total_solved', { ascending: false });

                if (yearFilter !== 'All') {
                    query = query.eq('year', yearFilter);
                }

                const { data, error } = await query;
                
                if (error) {
                    console.error('Error fetching leaderboard:', error);
                    setRankings([]);
                } else {
                    setRankings(data || []);
                }
            } catch (err) {
                console.error('Network or fetch error:', err);
                setRankings([]);
            } finally {
                setLoading(false);
            }
        }
        fetchLeaderboard();
    }, [yearFilter, supabase]);

    return (
        <div className="max-w-5xl mx-auto space-y-12">
            <header className="flex items-end justify-between flex-wrap gap-4">
                <div>
                    <div className="flex items-center gap-2 text-yellow-500 mb-2">
                        <Crown size={20} />
                        <span className="text-xs font-black uppercase tracking-widest">Hall of Fame</span>
                    </div>
                    <h1 className="text-4xl font-black tracking-tight text-white">Student Leaderboard</h1>
                    <p className="text-zinc-500 mt-2">Top students ranked by completed assignments.</p>
                </div>

                {/* Year Filter */}
                <div className="flex gap-1 bg-zinc-900/50 border border-zinc-800 rounded-xl p-1">
                    {YEAR_FILTERS.map(y => (
                        <button
                            key={y}
                            onClick={() => setYearFilter(y)}
                            className={`px-4 py-2 text-xs font-bold uppercase tracking-widest rounded-lg transition-all ${
                                yearFilter === y
                                    ? 'bg-white text-black shadow-lg'
                                    : 'text-zinc-500 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            {y}
                        </button>
                    ))}
                </div>
            </header>

            <div className="bg-[#0a0a0a]/40 border border-white/5 rounded-3xl overflow-hidden backdrop-blur-sm">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-white/5 bg-black/20">
                                <th className="px-8 py-6 text-left text-xs font-black uppercase tracking-widest text-zinc-500 w-24">Rank</th>
                                <th className="px-8 py-6 text-left text-xs font-black uppercase tracking-widest text-zinc-500">Student</th>
                                <th className="px-8 py-6 text-center text-xs font-black uppercase tracking-widest text-zinc-500">Year</th>
                                <th className="px-8 py-6 text-center text-xs font-black uppercase tracking-widest text-green-500">Easy</th>
                                <th className="px-8 py-6 text-center text-xs font-black uppercase tracking-widest text-yellow-500">Medium</th>
                                <th className="px-8 py-6 text-center text-xs font-black uppercase tracking-widest text-red-500">Hard</th>
                                <th className="px-8 py-6 text-right text-xs font-black uppercase tracking-widest text-zinc-500">Total Solved</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-8 py-12 text-center text-zinc-500">
                                        <div className="animate-pulse">Loading...</div>
                                    </td>
                                </tr>
                            ) : (!rankings || rankings.length === 0) ? (
                                <tr>
                                    <td colSpan={7} className="px-8 py-12 text-center text-zinc-500 italic">
                                        No data available. The arena is empty.
                                    </td>
                                </tr>
                            ) : (
                                rankings.map((user, index) => (
                                    <tr key={user.user_id} className="group hover:bg-white/5 transition-colors">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-2">
                                                {index === 0 && <Medal className="text-yellow-400" size={24} />}
                                                {index === 1 && <Medal className="text-zinc-400" size={24} />}
                                                {index === 2 && <Medal className="text-orange-400" size={24} />}
                                                <span className={`font-black text-xl ${index === 0 ? 'text-yellow-400' :
                                                    index === 1 ? 'text-zinc-400' :
                                                        index === 2 ? 'text-orange-400' :
                                                            'text-zinc-600'
                                                    }`}>
                                                    #{index + 1}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden border border-white/10 group-hover:border-white/20 transition-colors">
                                                    {user.avatar_url ? (
                                                        <Image src={user.avatar_url} alt={user.full_name} width={40} height={40} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-zinc-500 font-bold">
                                                            {user.full_name?.charAt(0) || '?'}
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-zinc-200 group-hover:text-white transition-colors">
                                                        {user.full_name || 'Anonymous Student'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 bg-zinc-800/50 px-2 py-1 rounded-lg">
                                                {user.year || '—'}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-center font-bold text-green-500/80">
                                            {user.easy_solved || 0}
                                        </td>
                                        <td className="px-8 py-6 text-center font-bold text-yellow-500/80">
                                            {user.medium_solved || 0}
                                        </td>
                                        <td className="px-8 py-6 text-center font-bold text-red-500/80">
                                            {user.hard_solved || 0}
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white font-bold text-sm">
                                                {user.total_solved || 0}
                                            </div>
                                        </td>
                                    </tr>

                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
