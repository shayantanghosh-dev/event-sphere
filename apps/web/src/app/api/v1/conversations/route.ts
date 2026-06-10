import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
  const offset = (page - 1) * limit

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  let query = supabase
    .from('conversations')
    .select(`
      *,
      inquiries (id, subject, status, category_id),
      customer:user_profiles!conversations_customer_id_fkey (id, full_name, avatar_url),
      vendor:user_profiles!conversations_vendor_id_fkey (id, full_name, avatar_url),
      messages (id, content, type, sender_id, created_at, read_at)
    `, { count: 'exact' })
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .range(offset, offset + limit - 1)

  if (profile?.role === 'customer') {
    query = query.eq('customer_id', user.id)
  } else if (profile?.role === 'vendor') {
    query = query.eq('vendor_id', user.id)
  } else {
    // admin sees all
  }

  const { data, error, count } = await query

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  // Attach last message and unread count
  const conversations = data?.map((conv: any) => {
    const msgs: any[] = conv.messages ?? []
    const lastMessage = msgs.sort(
      (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0] ?? null
    const unreadCount = msgs.filter(
      (m: any) => m.sender_id !== user.id && !m.read_at
    ).length

    return {
      ...conv,
      messages: undefined,
      last_message: lastMessage,
      unread_count: unreadCount,
    }
  }) ?? []

  return NextResponse.json({
    success: true,
    data: conversations,
    meta: { page, limit, total: count ?? 0, total_pages: Math.ceil((count ?? 0) / limit) },
  })
}
