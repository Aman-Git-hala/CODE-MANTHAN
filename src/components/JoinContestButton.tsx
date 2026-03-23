'use client'

import { useState } from 'react';
import { joinContest } from '@/app/actions/contests';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function JoinContestButton({ contestId }: { contestId: string }) {
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleJoin = async () => {
        setLoading(true);
        await joinContest(contestId);
        router.refresh();
        setLoading(false);
    };

    return (
        <button
            onClick={handleJoin}
            disabled={loading}
            className="px-8 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold transition-all shadow-lg shadow-orange-900/20 disabled:opacity-50 flex items-center gap-2"
        >
            {loading ? <Loader2 size={18} className="animate-spin" /> : 'Join Contest'}
        </button>
    );
}
