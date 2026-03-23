import { Code2, Trophy, FolderOpen, LayoutDashboard, User, LogOut, Shield, Layers } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { logout } from '@/app/actions/auth';

const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, href: '/' },
    { name: 'Problems', icon: Layers, href: '/problems' },
    { name: 'Leaderboard', icon: Trophy, href: '/leaderboard' },
    { name: 'Contests', icon: Trophy, href: '/contests' },
    { name: 'Library', icon: FolderOpen, href: '/library' },
];

export default async function Sidebar() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const isSuperuser = user?.email === 'admin@du.ac.in';

    return (
        <aside className="w-64 h-screen bg-[#0a0a0a]/90 backdrop-blur-xl border-r border-white/5 flex flex-col fixed left-0 top-0 z-50">
            {/* Logo */}
            <div className="p-8 pb-4">
                <Link href="/" className="group block w-fit">
                    <h1 className="text-2xl font-black tracking-tighter transition-colors duration-300 flex items-center gap-0.5">
                        <span className="text-white">CODE</span>
                        <span className="text-orange-500">MANTHAN</span>
                        <span className="text-white ml-1">{'</>'}</span>
                    </h1>
                    <div className="h-0.5 w-12 bg-orange-500 rounded-full mt-2 group-hover:w-full transition-all duration-500" />
                </Link>
            </div>

            {/* Nav */}
            <nav className="flex-1 px-4 py-8 space-y-2">
                {menuItems.map((item) => (
                    <Link
                        key={item.name}
                        href={item.href}
                        className="flex items-center gap-4 px-4 py-3 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all duration-300 group relative overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <item.icon size={20} className="group-hover:text-orange-500 transition-colors relative z-10" />
                        <span className="text-sm font-bold tracking-wide relative z-10">{item.name}</span>
                    </Link>
                ))}
            </nav>

            {/* User */}
            <div className="p-4 border-t border-white/5">
                {user ? (
                    <div className="group relative">
                        <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-lg ${isSuperuser ? 'bg-gradient-to-tr from-red-600 to-purple-600 shadow-red-900/20' : 'bg-gradient-to-tr from-orange-500 to-red-600 shadow-orange-900/20'}`}>
                                {isSuperuser ? <Shield size={18} /> : user.email?.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-bold text-white truncate group-hover:text-orange-400 transition-colors">
                                    {user.email?.split('@')[0]}
                                </div>
                                <div className="text-xs text-zinc-500 font-mono flex items-center gap-1">
                                    {isSuperuser ? 'INSTRUCTOR' : 'STUDENT'}
                                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                </div>
                            </div>
                        </div>

                        <form action={logout}>
                            <button className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-zinc-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 bg-black/50 backdrop-blur-md rounded-lg">
                                <LogOut size={16} />
                            </button>
                        </form>
                    </div>
                ) : (
                    <Link href="/login">
                        <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group opacity-50 hover:opacity-100">
                            <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-zinc-500 group-hover:bg-zinc-700 group-hover:text-zinc-300 transition-colors">
                                <User size={20} />
                            </div>
                            <div className="flex-1">
                                <div className="text-sm font-bold text-zinc-400 group-hover:text-white transition-colors">Log In</div>
                                <div className="text-xs text-orange-500/70 font-mono group-hover:text-orange-400 transition-colors">Required for tracking</div>
                            </div>
                        </div>
                    </Link>
                )}
            </div>
        </aside>
    );
}