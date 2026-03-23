'use client'

import { useState } from 'react'
import { uploadProblem } from '@/app/actions/problems'
import { motion } from 'framer-motion'
import { Loader2, CheckCircle2, AlertCircle, Plus, Trash2 } from 'lucide-react'

interface TestCase {
    input: string;
    output: string;
}

export default function ProblemUploadForm() {
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
    const [testCases, setTestCases] = useState<TestCase[]>([
        { input: '', output: '' }
    ])

    function addTestCase() {
        setTestCases([...testCases, { input: '', output: '' }])
    }

    function removeTestCase(index: number) {
        if (testCases.length <= 1) return
        setTestCases(testCases.filter((_, i) => i !== index))
    }

    function updateTestCase(index: number, field: 'input' | 'output', value: string) {
        const updated = [...testCases]
        updated[index][field] = value
        setTestCases(updated)
    }

    async function handleSubmit(formData: FormData) {
        setLoading(true)
        setMessage(null)

        // Validate test cases
        const validTests = testCases.filter(t => t.input.trim() || t.output.trim())
        if (validTests.length === 0) {
            setMessage({ type: 'error', text: 'Add at least one test case.' })
            setLoading(false)
            return
        }

        formData.append('test_cases', JSON.stringify(validTests))

        const result = await uploadProblem(formData)

        if (result?.error) {
            setMessage({ type: 'error', text: result.error })
        } else {
            setMessage({ type: 'success', text: 'Problem created!' })
            setTestCases([{ input: '', output: '' }])
        }
        setLoading(false)
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-black/40 border border-white/5 p-8 rounded-3xl backdrop-blur-md max-w-3xl mx-auto"
        >
            <h2 className="text-2xl font-black text-white mb-6">Add New Problem</h2>

            <form action={handleSubmit} className="space-y-6">
                {/* Title + Difficulty */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Title</label>
                        <input name="title" required className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors" placeholder="e.g. Two Sum" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Difficulty</label>
                        <select name="difficulty" className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors">
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                        </select>
                    </div>
                </div>

                {/* Description */}
                <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Description</label>
                    <textarea name="description" required rows={6} className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors text-sm leading-relaxed" placeholder="Describe the problem. Include input format, output format, and constraints." />
                </div>

                {/* Limits */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Time Limit (s)</label>
                        <input name="time_limit" type="number" step="0.1" defaultValue="1.0" className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Memory Limit (KB)</label>
                        <input name="memory_limit" type="number" defaultValue="128000" className="w-full bg-zinc-900/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
                    </div>
                </div>

                {/* Public toggle */}
                <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
                    <input type="checkbox" id="is_public" name="is_public" defaultChecked className="w-5 h-5 rounded border-white/20 bg-black/50 text-orange-500 focus:ring-orange-500 focus:ring-offset-0" />
                    <label htmlFor="is_public" className="text-sm font-bold text-zinc-300 cursor-pointer select-none">
                        Make this problem public
                    </label>
                </div>

                {/* Test Cases */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500">Test Cases</label>
                        <button
                            type="button"
                            onClick={addTestCase}
                            className="flex items-center gap-1 text-xs font-bold text-orange-500 hover:text-orange-400 uppercase tracking-wide"
                        >
                            <Plus size={14} />
                            Add
                        </button>
                    </div>
                    <p className="text-[11px] text-zinc-600 mb-3">
                        Each test case has an input (fed to stdin) and expected output (compared with stdout). First 2 are shown as examples to the solver.
                    </p>
                    <div className="space-y-3">
                        {testCases.map((tc, i) => (
                            <div key={i} className="bg-zinc-900/50 border border-white/10 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                                        Test Case {i + 1} {i < 2 && <span className="text-blue-400 ml-1">(visible as example)</span>}
                                    </span>
                                    {testCases.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeTestCase(i)}
                                            className="text-zinc-600 hover:text-red-400 transition-colors"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] text-zinc-600 font-bold mb-1">Input (stdin)</label>
                                        <textarea
                                            value={tc.input}
                                            onChange={(e) => updateTestCase(i, 'input', e.target.value)}
                                            rows={3}
                                            className="w-full bg-black/50 border border-white/5 rounded-lg p-2 text-sm font-mono text-white focus:outline-none focus:border-orange-500 transition-colors resize-none"
                                            placeholder={"5\n1 2 3 4 5"}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] text-zinc-600 font-bold mb-1">Expected Output (stdout)</label>
                                        <textarea
                                            value={tc.output}
                                            onChange={(e) => updateTestCase(i, 'output', e.target.value)}
                                            rows={3}
                                            className="w-full bg-black/50 border border-white/5 rounded-lg p-2 text-sm font-mono text-white focus:outline-none focus:border-orange-500 transition-colors resize-none"
                                            placeholder={"15"}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Status message */}
                {message && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}
                    >
                        {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                        <span className="font-bold text-sm">{message.text}</span>
                    </motion.div>
                )}

                <button
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-orange-600 to-red-600 text-white font-bold py-4 rounded-xl hover:from-orange-500 hover:to-red-500 transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading ? <Loader2 size={20} className="animate-spin" /> : 'Create Problem'}
                </button>
            </form>
        </motion.div>
    )
}
