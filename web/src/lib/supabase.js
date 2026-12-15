import { createClient } from '@supabase/supabase-js'

// Vite reads these from web/.env.local (which Git ignores).
// Only variables starting with VITE_ are allowed into browser code.
const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    'Supabase settings are missing. Copy web/.env.example to web/.env.local, ' +
      'fill in your project URL and publishable key, then restart "npm run dev".',
  )
}

// One shared connection to Supabase for the whole app
export const supabase = createClient(url, publishableKey)
