import { createClient } from '@/lib/supabase/server'
import { CategoryAdminManager } from '@/components/admin/category-admin-manager'

export const metadata = { title: 'Categories — Admin' }

export default async function AdminCategoriesPage() {
  const supabase = await createClient()

  const { data: categories } = await supabase
    .from('vendor_categories')
    .select('*')
    .order('display_order')

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Categories</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage vendor categories shown to customers</p>
      </div>
      <CategoryAdminManager categories={categories ?? []} />
    </div>
  )
}
