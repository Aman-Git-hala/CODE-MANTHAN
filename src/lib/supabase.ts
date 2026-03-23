import { createBrowserClient } from '@supabase/ssr';

// These pull the values from your .env.local file
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// This creates the "bridge" between your code and your data, securely reading Cookies!
export const supabase = createBrowserClient(supabaseUrl, supabaseKey);