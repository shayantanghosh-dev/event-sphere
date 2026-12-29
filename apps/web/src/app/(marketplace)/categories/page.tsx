import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Vendor Categories' }

export default async function CategoriesPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('vendor_categories').select('id,name,slug,description,icon').eq('is_active',true).order('display_order')
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="text-2xl font-bold mb-6">Browse event vendor categories</h1>
      {error ? <p>Categories are temporarily unavailable.</p> : !data?.length ? <p>No active categories yet.</p> :
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map(category => (
            <Link key={category.id} href={`/vendors?category=${encodeURIComponent(category.slug)}`} className="rounded-xl border bg-card p-5 hover:border-primary">
              {category.icon && <span className="text-2xl">{category.icon}</span>}
              <h2 className="font-semibold mt-2">{category.name}</h2>
              {category.description && <p className="text-sm text-muted-foreground mt-1">{category.description}</p>}
            </Link>
          ))}
        </div>}
    </main>
  )
}
