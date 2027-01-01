import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { SupabaseClient } from '@supabase/supabase-js'
import { atlasClient } from '@/lib/atlas/query'
import type { Database } from '@/types/database'

export async function createClient() {
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') return await atlasClient() as unknown as SupabaseClient<Database>
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server component — cookies can't be set, ignored
          }
        },
      },
    }
  )
}
