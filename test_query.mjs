import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function test() {
  console.log("Looking for ALL job_statuses as Anonymous User...")
  const res = await supabase.from('job_status').select('*')
  console.log("Without Auth:", res.data?.length, "rows found (Should be 0 if RLS works). Error:", res.error?.message)

  const adminSupabase = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY)
  const adminRes = await adminSupabase.from('job_status').select('*').order('created_at', { ascending: false }).limit(2)
  console.log("\nWith Admin Auth:")
  if (adminRes.data && adminRes.data.length > 0) {
      console.log(`Found ${adminRes.data.length} jobs. Latest Job ID:`, adminRes.data[0].job_id)
      console.log(`Latest Job Data:`, adminRes.data[0].data)
      console.log(`Latest Job user_id:`, adminRes.data[0].user_id)
  } else {
      console.log("DATABASE IS EMPTY! worker.py is still NOT writing!")
  }
}

test()
