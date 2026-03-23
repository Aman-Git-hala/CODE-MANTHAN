'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

const VALID_YEARS = ['1st Year', '2nd Year', '3rd Year'];

export async function setOfficialName(formData: FormData) {
    const name = (formData.get('name') as string)?.trim()
    const year = formData.get('year') as string
    
    if (!name || name.length < 2) {
        return { error: "Please enter a valid official name." }
    }

    if (!year || !VALID_YEARS.includes(year)) {
        return { error: "Please select a valid year." }
    }

    const supabase = await createClient()
    
    const { error } = await supabase.auth.updateUser({
        data: { full_name: name, year }
    })

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/', 'layout')
    redirect('/')
}
