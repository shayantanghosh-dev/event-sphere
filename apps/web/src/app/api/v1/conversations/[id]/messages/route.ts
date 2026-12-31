import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const sendMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  type: z.enum(['text', 'file', 'image', 'document']).default('text'),
  metadata: z.record(z.string(), z.json()).optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify user is a participant
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, customer_id, vendor_id')
    .eq('id', id)
    .single()

  if (!conv || (conv.customer_id !== user.id && conv.vendor_id !== user.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const before = searchParams.get('before') // cursor-based pagination
  const requestedLimit = Number(searchParams.get('limit') ?? '50')
  const limit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit,100) : 50

  let query = supabase
    .from('messages')
    .select(`
      *,
      sender:user_profiles!messages_sender_id_fkey (id, full_name, avatar_url)
    `)
    .eq('conversation_id', id)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (before) {
    query = query.lt('created_at', before)
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  // Mark messages from the other party as read
  const unreadIds = data
    ?.filter((m: any) => m.sender_id !== user.id && !m.read_at)
    .map((m: any) => m.id) ?? []

  if (unreadIds.length > 0) {
    await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .in('id', unreadIds)
  }

  return NextResponse.json({
    success: true,
    data: (data ?? []).reverse(), // oldest first for display
    has_more: (data?.length ?? 0) === limit,
  })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify user is a participant
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, customer_id, vendor_id, is_archived')
    .eq('id', id)
    .single()

  if (!conv || (conv.customer_id !== user.id && conv.vendor_id !== user.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  if (conv.is_archived) {
    return NextResponse.json(
      { success: false, error: { code: 'ARCHIVED', message: 'Conversation is archived' } },
      { status: 400 }
    )
  }

  const body = await request.json().catch(() => null)
  const parsed = sendMessageSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: id,
      sender_id: user.id,
      type: parsed.data.type === 'file' ? 'document' : parsed.data.type,
      content: parsed.data.content,
      metadata: parsed.data.metadata ?? null,
    })
    .select(`*, sender:user_profiles!messages_sender_id_fkey (id, full_name, avatar_url)`)
    .single()

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  // Update conversation last_message_at
  await supabase
    .from('conversations')
    .update({ last_message_at: message.created_at })
    .eq('id', id)

  // Notify recipient
  const recipientId = conv.customer_id === user.id ? conv.vendor_id : conv.customer_id
  await supabase.from('notifications').insert({
    user_id: recipientId,
    type: 'new_message',
    title: 'New message',
    body: parsed.data.content.substring(0, 100),
    resource_type: 'conversation',
    resource_id: id,
    action_url: `/messages/${id}`,
  })

  return NextResponse.json({ success: true, data: message }, { status: 201 })
}
