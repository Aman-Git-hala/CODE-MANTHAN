'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const ALLOWED_DOMAINS = [
    'ce.du.ac.in',
    'ece.du.ac.in',
    'ee.du.ac.in',
    'fot.du.ac.in',
    'du.ac.in', // admin domain
];

export async function login(formData: FormData) {
    const supabase = await createClient()
    const email = (formData.get('email') as string)?.trim().toLowerCase()
    const password = formData.get('password') as string

    if (!email || !password) {
        return { error: 'Email and password are required.' }
    }

    // Restrict manual login strictly to the admin account
    if (email !== 'admin@du.ac.in') {
        return { error: 'Manual login is restricted to administrators. Please use Google Sign-In.' }
    }

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/', 'layout')
    redirect('/')
}

// Manual signup has been completely removed to enforce Google OAuth for students.

export async function logout() {
    const supabase = await createClient()
    await supabase.auth.signOut()
    revalidatePath('/', 'layout')
    redirect('/login')
}
