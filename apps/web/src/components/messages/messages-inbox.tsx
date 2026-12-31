'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Send, Loader2, MessageSquare, ArrowLeft } from 'lucide-react'
import type { Database } from '@/types/database'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelativeTime, generateInitials, cn } from '@/lib/utils'

interface MessagesInboxProps {
  currentUserId: string
  currentUser: { id: string; full_name?: string | null; avatar_url?: string | null } | null
  activeConversationId?: string
}

type Party = { id: string; full_name: string; avatar_url: string | null };
type Message = Database['public']['Tables']['messages']['Row'] & { sender: Party | null };
type Conversation = { id: string; customer_id: string; vendor_id: string; customer: Party | null; vendor: Party | null; inquiries: { subject: string } | null; last_message: { created_at: string; content: string | null } | null; unread_count: number };
type Thread = { id: string; messages: Message[]; status: 'loading' | 'ready' | 'error' };
function mergeMessages(existing: Message[], incoming: Message[]) {
  return [...new Map([...existing, ...incoming].map(message => [message.id, message])).values()]
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function MessagesInbox({ currentUserId, currentUser, activeConversationId }: MessagesInboxProps) {
  const router = useRouter()
  const [supabase] = useState(createClient)

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [convLoading, setConvLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(activeConversationId ?? null)
  const [thread, setThread] = useState<Thread | null>(null)
  const messages = thread?.id === activeId ? thread?.messages ?? [] : []
  const msgLoading = !!activeId && (thread?.id !== activeId || thread.status === 'loading')
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Abort stale requests: never show one conversation's data in another.
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/v1/conversations?limit=50', { signal: controller.signal })
      .then(async r => {
        const json = await r.json()
        if (!r.ok || !json.success) throw new Error('Conversations unavailable')
        if (!controller.signal.aborted) setConversations(json.data)
      })
      .catch(() => { if (!controller.signal.aborted) toast.error('Unable to load conversations') })
      .finally(() => { if (!controller.signal.aborted) setConvLoading(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!activeId) return
    const id = activeId
    const controller = new AbortController()
    fetch(`/api/v1/conversations/${id}/messages`, { signal: controller.signal })
      .then(async r => {
        const json = await r.json()
        if (!r.ok || !json.success) throw new Error('Thread unavailable')
        if (!controller.signal.aborted) setThread(prev => ({
          id, status: 'ready', messages: mergeMessages(prev?.id === id ? prev.messages : [], json.data)
        }))
      })
      .catch(() => {
        if (!controller.signal.aborted) setThread({ id, status: 'error', messages: [] })
      })

    const channel = supabase.channel(`messages:${id}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}`,
      }, async payload => {
        const { data: msg } = await supabase.from('messages')
          .select('*, sender:user_profiles!messages_sender_id_fkey (id, full_name, avatar_url)')
          .eq('id', payload.new.id).eq('conversation_id', id).single()
        if (msg && !controller.signal.aborted) {
          setThread(prev => ({
            id, status: prev?.id === id ? prev.status : 'loading',
            messages: mergeMessages(prev?.id === id ? prev.messages : [], [msg]),
          }))
        }
      }).subscribe()
    return () => {
      controller.abort()
      void supabase.removeChannel(channel)
    }
  }, [activeId, supabase])

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage() {
    if (!input.trim() || !activeId || sending) return

    const content = input.trim()
    setInput('')
    setSending(true)

    try {
      const res = await fetch(`/api/v1/conversations/${activeId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, type: 'text' }),
      })
      const json = await res.json()

      if (!res.ok || !json.success) throw new Error('Message failed')
      setThread(prev => prev?.id === activeId ? { ...prev, messages: mergeMessages(prev.messages, [json.data]) } : prev)
    } catch {
      toast.error('Unable to send message. Please retry.')
      setInput(content)
    } finally {
      setSending(false)
    }
  }

  function selectConversation(id: string) {
    if (sending) return
    setInput('')
    setActiveId(id)
    router.push(`/messages/${id}`, { scroll: false })
  }

  const activeConv = conversations.find((c) => c.id === activeId)

  function getOtherParty(conv: Conversation) {
    return conv.customer_id === currentUserId ? conv.vendor : conv.customer
  }

  return (
    <div className="flex flex-1 overflow-hidden border-t">
      {/* Sidebar */}
      <div className={cn(
        'w-full sm:w-80 border-r flex flex-col shrink-0',
        activeId ? 'hidden sm:flex' : 'flex'
      )}>
        <div className="p-4 border-b">
          <h2 className="font-semibold">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {convLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No conversations yet
            </div>
          ) : (
            conversations.map((conv) => {
              const other = getOtherParty(conv)
              const isActive = conv.id === activeId
              return (
                <button
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left',
                    isActive && 'bg-muted'
                  )}
                >
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={other?.avatar_url ?? undefined} />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {generateInitials(other?.full_name ?? '?')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm truncate">
                        {other?.full_name ?? 'Unknown'}
                      </span>
                      {conv.last_message && (
                        <span className="text-xs text-muted-foreground shrink-0 ml-1">
                          {formatRelativeTime(conv.last_message.created_at)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <p className="text-xs text-muted-foreground truncate flex-1">
                        {conv.last_message?.content ?? conv.inquiries?.subject ?? 'New conversation'}
                      </p>
                      {conv.unread_count > 0 && (
                        <Badge className="h-4 min-w-4 px-1 text-[10px] bg-primary text-primary-foreground rounded-full">
                          {conv.unread_count}
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Message thread */}
      <div className={cn(
        'flex-1 flex flex-col',
        !activeId ? 'hidden sm:flex' : 'flex'
      )}>
        {!activeId ? (
          <div className="flex-1 flex items-center justify-center text-center p-8">
            <div>
              <MessageSquare className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">Select a conversation</p>
            </div>
          </div>
        ) : (
          <>
            {/* Thread header */}
            <div className="p-4 border-b flex items-center gap-3">
              <Button variant="ghost" size="icon" className="sm:hidden" aria-label="Back to conversations" disabled={sending} onClick={() => { setActiveId(null); setInput(''); router.push('/messages', { scroll: false }) }}><ArrowLeft className="h-4 w-4" /></Button>
              {activeConv && (() => {
                const other = getOtherParty(activeConv)
                return (
                  <>
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={other?.avatar_url ?? undefined} />
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {generateInitials(other?.full_name ?? '?')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-sm">{other?.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {activeConv.inquiries?.subject}
                      </p>
                    </div>
                  </>
                )
              })()}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {msgLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className={cn('h-10 rounded-2xl max-w-xs', i % 2 === 0 ? 'ml-auto' : '')} />
                  ))}
                </div>
              ) : thread?.status === 'error' ? (
                <p role="alert" className="text-center text-sm text-muted-foreground py-8">Unable to load this conversation.</p>
              ) : messages.length === 0 ? (
                <div className="text-center text-sm text-muted-foreground py-8">
                  No messages yet. Say hello!
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.sender_id === currentUserId
                  return (
                    <div key={msg.id} className={cn('flex gap-2 max-w-[80%]', isMine ? 'ml-auto flex-row-reverse' : '')}>
                      {!isMine && (
                        <Avatar className="h-7 w-7 shrink-0 mt-0.5">
                          <AvatarImage src={msg.sender?.avatar_url ?? undefined} />
                          <AvatarFallback className="text-[10px]">
                            {generateInitials(msg.sender?.full_name ?? '?')}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div>
                        <div className={cn(
                          'rounded-2xl px-3.5 py-2 text-sm',
                          isMine
                            ? 'bg-primary text-primary-foreground rounded-tr-sm'
                            : 'bg-muted rounded-tl-sm'
                        )}>
                          {msg.content}
                        </div>
                        <p className={cn(
                          'text-[10px] text-muted-foreground mt-0.5',
                          isMine ? 'text-right' : ''
                        )}>
                          {formatRelativeTime(msg.created_at)}
                          {isMine && msg.read_at && ' · Read'}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t">
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      sendMessage()
                    }
                  }}
                  aria-label="Message"
                  maxLength={5000}
                  placeholder="Type a message..."
                  rows={1}
                  className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none min-h-[40px] max-h-32"
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                    const t = e.currentTarget
                    t.style.height = 'auto'
                    t.style.height = `${Math.min(t.scrollHeight, 128)}px`
                  }}
                />
                <Button
                  size="icon"
                  onClick={sendMessage}
                  aria-label="Send message"
                  disabled={!input.trim() || sending}
                  className="h-10 w-10 shrink-0 rounded-xl"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
