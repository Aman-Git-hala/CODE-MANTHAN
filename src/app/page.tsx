import { createClient } from '@/lib/supabase/server';
import { Trophy, Target, Zap, Flame, ArrowUpRight, Clock, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let rating = 0;
  let problemsSolved = 0;
  let rank = '—';
  let username = 'there';

  if (user) {
    const { data: stats } = await supabase
      .from('leaderboard')
      .select('username, rating, total_solved, rank')
      .eq('user_id', user.id)
      .single();

    if (stats) {
      rating = stats.rating || 1200;
      problemsSolved = stats.total_solved || 0;
      username = stats.username || 'there';
      rank = stats.rank ? `#${stats.rank}` : '—';
    }
  }

  const stats = [
    { label: 'Rank', value: rank, icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
    { label: 'Rating', value: rating.toLocaleString(), icon: StarIcon, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Problems Solved', value: problemsSolved.toString(), icon: Target, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Day Streak', value: '0', icon: Flame, color: 'text-red-500', bg: 'bg-red-500/10' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Welcome */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight mb-2">
            Hey, <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-600">{username}</span>.
          </h1>
          <p className="text-zinc-400 font-medium">Here&apos;s where you&apos;re at.</p>
        </div>
        <Link href="/problems">
          <button className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-xl font-bold hover:bg-zinc-200 transition-colors active:scale-95">
            <Zap size={18} fill="currentColor" />
            Practice
          </button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className="bg-[#0a0a0a]/50 backdrop-blur-sm border border-white/5 p-6 rounded-2xl hover:border-white/10 transition-colors group"
          >
            <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
              <stat.icon className={stat.color} size={24} />
            </div>
            <div className="text-3xl font-black text-white mb-1 tracking-tight">{stat.value}</div>
            <div className="text-xs font-bold uppercase tracking-widest text-zinc-500">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-[#0a0a0a]/50 backdrop-blur-sm border border-white/5 rounded-3xl p-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <Clock className="text-zinc-500" size={20} />
              Recent Activity
            </h2>
            <button className="text-xs font-bold uppercase tracking-widest text-zinc-500 hover:text-white transition-colors">View All</button>
          </div>
          <div className="text-zinc-500 text-sm">No activity yet. Go solve a problem!</div>
        </div>

        {/* Feature Card */}
        <div className="bg-gradient-to-br from-orange-600 to-red-600 rounded-3xl p-8 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-32 bg-white/10 blur-3xl rounded-full -mr-16 -mt-16 pointer-events-none" />

          <div className="relative z-10">
            <div className="bg-black/20 text-white text-xs font-bold px-3 py-1 rounded-full w-fit mb-4 backdrop-blur-sm">PICK OF THE DAY</div>
            <h3 className="text-3xl font-black text-white mb-2 leading-tight">Try a Hard One</h3>
            <p className="text-orange-100 font-medium text-sm">Push yourself — pick a problem above your comfort zone.</p>
          </div>

          <Link href="/problems">
            <button className="relative z-10 mt-8 bg-white text-orange-600 w-full py-4 rounded-xl font-bold hover:bg-orange-50 transition-colors flex items-center justify-center gap-2 group-hover:scale-105 duration-300">
              Browse Problems
              <ArrowUpRight size={18} />
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}