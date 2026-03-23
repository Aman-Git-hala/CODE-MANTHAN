import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const adminSupabase = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY)

async function test() {
  console.log("Checking Admin View of job_status...")
  const res = await adminSupabase.from('job_status').select('*').order('created_at', { ascending: false }).limit(5)
  
  if (res.data) {
      console.log(`Found ${res.data.length} total rows in table!`)
      res.data.forEach((r, i) => {
          console.log(`Row ${i + 1}: Job ID: ${r.job_id} | Created: ${r.created_at}`)
          console.log(`Data JSON:`, JSON.stringify(r.data).substring(0, 100), '...')
      })
  } else {
      console.log("Error querying admin:", res.error)
  }
}

test()
