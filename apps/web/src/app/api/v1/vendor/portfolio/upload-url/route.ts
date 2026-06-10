import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  const body = await request.json()
  const { file_name, content_type } = body

  if (!file_name || !content_type) {
    return NextResponse.json({ error: 'file_name and content_type required' }, { status: 422 })
  }

  const ext = file_name.split('.').pop()?.toLowerCase()
  const allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'mov']
  if (!ext || !allowedExts.includes(ext)) {
    return NextResponse.json({ error: 'File type not allowed' }, { status: 422 })
  }

  const storagePath = `${vendorProfile.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

  const { data, error } = await supabase.storage
    .from('portfolio')
    .createSignedUploadUrl(storagePath)

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to create upload URL' }, { status: 500 })
  }

  const { data: publicUrl } = supabase.storage.from('portfolio').getPublicUrl(storagePath)

  return NextResponse.json({
    success: true,
    signed_url: data.signedUrl,
    token: data.token,
    path: storagePath,
    public_url: publicUrl.publicUrl,
  })
}
