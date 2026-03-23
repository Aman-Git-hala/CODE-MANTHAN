'use client'

import { useState, useEffect } from 'react';

export default function ContestTimer({ startTime, endTime }: { startTime: string, endTime: string }) {
    const [timeLeft, setTimeLeft] = useState<{ status: string, time: string }>({ status: 'Loading', time: '--:--:--' });

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const start = new Date(startTime).getTime();
            const end = new Date(endTime).getTime();

            if (now < start) {
                // Upcoming
                const diff = start - now;
                setTimeLeft({ status: 'Starts In', time: formatTime(diff) });
            } else if (now < end) {
                // Active
                const diff = end - now;
                setTimeLeft({ status: 'Ends In', time: formatTime(diff) });
            } else {
                // Ended
                setTimeLeft({ status: 'Contest Ended', time: '00:00:00' });
                clearInterval(interval);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [startTime, endTime]);

    function formatTime(ms: number) {
        const seconds = Math.floor((ms / 1000) % 60);
        const minutes = Math.floor((ms / (1000 * 60)) % 60);
        const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
        const days = Math.floor(ms / (1000 * 60 * 60 * 24));

        if (days > 0) return `${days}d ${hours}h ${minutes}m`;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    return (
        <div className="bg-black/40 border border-white/10 px-6 py-4 rounded-xl inline-block backdrop-blur-sm">
            <div className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-1">{timeLeft.status}</div>
            <div className="text-3xl font-mono font-bold text-white tracking-wider">{timeLeft.time}</div>
        </div>
    );
}
