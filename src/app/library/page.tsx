import { createClient } from '@/lib/supabase/server';
import { FolderOpen, FileText, Download, Clock, User as UserIcon } from 'lucide-react';
import LibraryUpload from '@/components/LibraryUpload';
import Link from 'next/link';

function formatBytes(bytes: number, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export default async function LibraryPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const isSuperuser = user?.email === 'admin@du.ac.in';

    // Fetch items
    const { data: items } = await supabase
        .from('library_items')
        .select('*')
        .order('created_at', { ascending: false });

    return (
        <div className="max-w-6xl mx-auto space-y-12">
            <header className="flex items-end justify-between">
                <div>
                    <div className="flex items-center gap-2 text-blue-500 mb-2">
                        <FolderOpen size={20} />
                        <span className="text-xs font-black uppercase tracking-widest">Knowledge Base</span>
                    </div>
                    <h1 className="text-4xl font-black tracking-tight text-white">Resource Library</h1>
                    <p className="text-zinc-500 mt-2">Access shared documents, tools, and references.</p>
                </div>

                {isSuperuser && <LibraryUpload />}
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(!items || items.length === 0) ? (
                    <div className="col-span-full text-center py-12 bg-white/5 rounded-3xl border border-white/5">
                        <FolderOpen className="mx-auto h-12 w-12 text-zinc-600 mb-4" />
                        <h3 className="text-xl font-bold text-zinc-400">Library is empty</h3>
                        <p className="text-zinc-500 mt-2">Be the first to upload a resource.</p>
                    </div>
                ) : (
                    items.map((item) => (
                        <div key={item.id} className="group bg-[#0a0a0a]/40 border border-white/5 rounded-2xl p-6 hover:border-blue-500/30 hover:bg-white/5 transition-all duration-300 backdrop-blur-sm relative overflow-hidden">
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-3 bg-zinc-900 rounded-xl border border-white/5 group-hover:border-blue-500/20 transition-colors">
                                    <FileText size={24} className="text-zinc-400 group-hover:text-blue-400 transition-colors" />
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 bg-white/5 px-2 py-1 rounded">
                                        {formatBytes(item.size)}
                                    </span>
                                </div>
                            </div>

                            <h3 className="text-lg font-bold text-zinc-200 group-hover:text-white transition-colors truncate mb-1" title={item.title}>
                                {item.title}
                            </h3>

                            <div className="flex items-center gap-4 text-xs text-zinc-500 mt-4 border-t border-white/5 pt-4">
                                <div className="flex items-center gap-1.5 overflow-hidden">
                                    <Clock size={12} />
                                    <span>{new Date(item.created_at).toLocaleDateString()}</span>
                                </div>
                            </div>

                            <a
                                href={item.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="absolute bottom-6 right-6 p-2 bg-blue-600/10 text-blue-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-blue-600 hover:text-white transform translate-y-2 group-hover:translate-y-0"
                            >
                                <Download size={18} />
                            </a>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
