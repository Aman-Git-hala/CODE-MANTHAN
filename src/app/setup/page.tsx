'use client'

import { useState, useEffect } from 'react'
import { setOfficialName } from '../actions/profile'
import { User, Loader2, GraduationCap } from 'lucide-react'
import { motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year'];

export default function SetupPage() {
    const [name, setName] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        async function fetchUserProfile() {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            
            if (user?.user_metadata?.full_name) {
                setName(user.user_metadata.full_name)
            }
        }
        fetchUserProfile()
    }, [])

    async function handleSubmit(formData: FormData) {
        setLoading(true)
        setError(null)

        const result = await setOfficialName(formData)

        if (result?.error) {
            setError(result.error)
            setLoading(false)
        }
        // Redirect happens automatically on success
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_70%,transparent_100%)]" />

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md p-8 bg-zinc-900/50 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl relative z-10"
            >
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-4">
                        <div className="w-16 h-16 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-900/20">
                            <User size={32} className="text-white" />
                        </div>
                    </div>
                    <h1 className="text-3xl font-black text-white tracking-tight mb-2">Almost there!</h1>
                    <p className="text-zinc-400 text-sm font-medium">Please provide your details to continue.</p>
                </div>

                <form action={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Official Name</label>
                        <div className="relative group">
                            <User className="absolute left-4 top-3.5 text-zinc-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <input
                                name="name"
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                minLength={2}
                                placeholder="Aman Sharma"
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all shadow-inner shadow-black/50"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">Year</label>
                        <div className="relative group">
                            <GraduationCap className="absolute left-4 top-3.5 text-zinc-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <select
                                name="year"
                                required
                                defaultValue=""
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all shadow-inner shadow-black/50 appearance-none cursor-pointer"
                            >
                                <option value="" disabled className="text-zinc-600">Select your year</option>
                                {YEAR_OPTIONS.map(y => (
                                    <option key={y} value={y} className="bg-zinc-900 text-white">{y}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs font-bold text-center">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-zinc-200 transition-all active:scale-95 flex items-center justify-center gap-2 mt-6"
                    >
                        {loading ? <Loader2 className="animate-spin" /> : 'Complete Setup'}
                    </button>
                    <p className="text-center text-xs text-zinc-600 pt-4 font-medium italic">Your official name and year are required for leaderboards and tracking.</p>
                </form>
            </motion.div>
        </div>
    )
}
